//Gemini/gemini.gs

/**
 * Extracts project details from a research plan document. Pre-pipeline call that feeds Gate 1.
 * Uses Flash-lite: single-document extraction does not require a stronger model.
 * @param {string} url - Google Drive URL of the research plan document
 * @returns {{data: Object, overview_schema: Object}} Extracted overview and schema for frontend validation
 */

function getOverviewJSON(url) {
  let data = SharedUtilities.getDocData(url);
  let overviewSchema = SharedUtilities.getFilteredOverviewSchema();
  const systemInstruction = getSystemInstruction();
  const userPrompt = `Extract the requested details from the following UX research plan:\n\n${data}`;
  let endpoint = getEndpoint("gemini-2.5-flash-lite");

  let overview = callGeminiAPI(userPrompt, overviewSchema, systemInstruction,endpoint);
  return {data: overview,overview_schema: overviewSchema};

  // TODO [Demo Mode]: replace with getMockOverview() / getMockAnalysisResults() calls when demo toggle is active.
}

function getAnalysisResultsJSON(folder_url,file_type,overview) {  
  let research_data = SharedUtilities.getDataFromFolder(folder_url,file_type);
  let systemInstruction = getSystemInstruction(overview); 

  // Stage 1: Batch analysis — one API call per file
  let batch_insights = getBatchInsights(research_data,systemInstruction,file_type);

  // Stage 2: Cross-file synthesis
  let synthesized_insights = getSynthesizedInsights(batch_insights, systemInstruction,file_type);

  // Stage 3: Thematic grouping
  let insights_with_group_themes = getGroupThemes(synthesized_insights,systemInstruction);

  // Stage 4: Group data generation
  let group_data = getGroupData(insights_with_group_themes,systemInstruction);

  // Stage 5: Executive summary
  let summary = getSummary(insights_with_group_themes,systemInstruction);
  
  overview.summary = summary;

  let analysis_results = {
    insights: insights_with_group_themes,
    groups: group_data,
    overview: overview
  }

  let schema = SharedUtilities.getJSONSchema();
  return {data: analysis_results, schema: schema};
  
  // TODO [Demo Mode]: replace with getMockOverview() / getMockAnalysisResults() calls when demo toggle is active.
}

function getBatchInsights(research_data,systemInstruction,file_type) {
  let task = `Analyze the provided ${file_type}`;
  task = modifyBatchInsightsTask(task,file_type);
  let insightsSchema = SharedUtilities.getFilteredInsightsSchema(task,file_type);
  let endpoint = getEndpoint("gemini-2.5-flash-lite");  // Flash-lite: cost compounds per file — a stronger model is not justified for single-file extraction.

  let batchInsights = [];
  // Iterate through each file and send it as a separate API call.
  for (const [key, file_data] of Object.entries(research_data)) {
    try {
      let userPrompt = getUserPromptForInsights(task,file_type,file_data);
      const insights = callGeminiAPI(userPrompt, insightsSchema, systemInstruction, endpoint); 
      if (insights && insights.length > 0) {
        batchInsights.push(...insights);
      }
    } catch (error) {
      // Log the error but continue processing the next file.
      Logger.log(`Error analyzing file for ${key}: ${error.message}`);
    }
  }

  return batchInsights;
}

function getSynthesizedInsights(batch_insights, systemInstruction, file_type) {
  let target_number = getTargetNumberOfInsights(batch_insights.length);
  let endpoint = getEndpoint("gemini-2.5-flash"); // Flash: synthesis runs once and has no human review gate, so quality preservation takes priority over cost.

  if (target_number == batch_insights.length) {
    return batch_insights; // If reduction target equals current count, synthesis is not needed — return as-is.
  }
  else {
    let task = `Synthesize the insights derived from the analysis of various ${file_type} so that we end up with about ${target_number} insights`;
    let userPrompt = getUserPromptForSynthesis(task,batch_insights);
    let insightsSchema = SharedUtilities.getFilteredInsightsSchema(task,file_type);

    let synthesized_insights = callGeminiAPI(userPrompt, insightsSchema, systemInstruction, endpoint);
    return synthesized_insights;
  }
}

function getGroupThemes(insights,systemInstruction) {
  let [target_min, target_max] = getTargetNumberOfGroups(insights.length);

  // Edge case: if insight count is too low to warrant multiple themes, assign all insights to a general group.
  if (target_max == 1) {
    createGeneralGroup(insights);
    return insights;
  }
  else {
    let task = `Define a set of ${target_min} to ${target_max} themes based on the provided research insights,
                assign one of these themes per insight, and add the assigned theme to the insight's 'group' key`;
    let userPrompt = getUserPromptForGroupThemes(task,insights);
    let insightsSchema = SharedUtilities.getFilteredInsightsSchema(task);
    let endpoint = getEndpoint("gemini-2.5-flash");

    // Temperature 0.3: lower temperature produces more consistent theme labels.
    // Inconsistent labels cause the downstream grouping logic to fail.
    let insights_with_group_themes = callGeminiAPI(userPrompt, insightsSchema, systemInstruction, endpoint, 0.3); 

    return insights_with_group_themes;
  }
}

function getGroupData(insights,systemInstruction) {
  let task = "Generate the requested data using the 'group' values in the provided research insights";
  let userPrompt = getUserPromptForGroupData(task,insights);
  let groupSchema = SharedUtilities.getFilteredGroupSchema();
  let endpoint = getEndpoint("gemini-2.5-flash"); // Flash: runs once, no review gate.

  let group_data = callGeminiAPI(userPrompt, groupSchema, systemInstruction, endpoint);

  return group_data;
}

function getSummary(insights,systemInstruction) {
  let task = "Summarize a set of distilled insights";
  let userPrompt = getUserPromptForSummary(task,insights);
  let summarySchema = SharedUtilities.getFilteredSummarySchema();
  let endpoint = getEndpoint("gemini-2.5-flash"); // Flash: runs once, no review gate.

  let summary = callGeminiAPI(userPrompt, summarySchema, systemInstruction, endpoint);

  return summary;
}