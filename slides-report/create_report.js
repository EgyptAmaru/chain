//Slides Report/create_report.gs

/**
 * TODO [Error Handling Cleanup]: error handling is inconsistent across the Slides Report project.
 * Silent failures in image insertion can produce incomplete slides with no feedback to the researcher.
 * Standardization pass tracked in the implementation backlog.
 */

/**
 * Generates a Google Slides research report from the pipeline data object.
 * Appends slides in sequence: title, opening overview, insights by group, closing recommendations.
 * @param {Object} data - Full pipeline data object
 * @returns {string} Slides file ID
 */

function createSlidesReport(data){
  const reportName = "Research Report: " + data.overview.project_details.project_name;
  let reportSlidesFile = SlidesApp.create(reportName);
  const template = getTemplate(data.report_template_url);

  createTitle(reportSlidesFile,data.overview.project_details,template);

  //Opening
  reportSlidesFile.appendSlide(template.overview); //append a copy of the section/dividing slide
  createTopicDescription(reportSlidesFile,data.overview.topic,template);
  createStudyDescription(reportSlidesFile,data.overview.project_details,template);
  createResearchQs(reportSlidesFile,data.overview.project_details.research_questions,template);
  createInsightsTldr(reportSlidesFile,data.overview.summary.insights.tldr,template);
  createTopInsights(reportSlidesFile,data.overview.summary.insights.top_items,template);

  //Insights
  reportSlidesFile.appendSlide(template.insights);
  createInsights(reportSlidesFile,data,template);

  //Closing
  reportSlidesFile.appendSlide(template.recommendations);
  createRecommendationsTldr(reportSlidesFile,data.overview.summary.recommendations.tldr,template);
  createTopRecommendations(reportSlidesFile,data.overview.summary.recommendations.top_items,template);

  return reportSlidesFile.getId();
}

function createTitle(reportSlidesFile,project_details,template) {
  let slide = reportSlidesFile.appendSlide(template.title);
  reportSlidesFile.getSlides()[0].remove(); // removes the default blank slide created with the new Slides file

  // Placeholder strings must match template text exactly.
  slide.replaceAllText("[Project Name]",project_details.project_name);
  slide.replaceAllText("[Researchers]",project_details.researchers);
  slide.replaceAllText("[Stakeholders]",project_details.stakeholders);
  slide.replaceAllText("[Date]",project_details.date);

  trimSlide(slide);
}

function createTopicDescription(reportSlidesFile,topic,template) {
  let topic_description = topic.name + topic.description + topic.image_urls;

  if(!isPlaceholder(topic_description)) {
    let slide = reportSlidesFile.appendSlide(template.topicDescription);

    slide.replaceAllText("[Topic]",topic.name);
    slide.replaceAllText("[TopicDescription]",topic.description);
    insertDriveImages(slide,topic.image_urls);
  }
}

function createStudyDescription(reportSlidesFile,project_details,template) {
  let formatted_methodology = getFormattedMethodology(project_details);
  let study_description = project_details.objective + formatted_methodology + project_details.research_plan_url;

  if(!isPlaceholder(study_description)) {
    let slide = reportSlidesFile.appendSlide(template.studyDescription);

    slide.replaceAllText("[Objective]",project_details.objective);
    slide.replaceAllText("[Methodology]",formatted_methodology);
    
    let regex = "Research\\sPlan:\\s"; // must match text in the Slides template exactly
    let linkLabel = "Link to research plan";
    
    let textRange = getTextRange(slide,regex);
    setLink(linkLabel,project_details.research_plan_url,textRange);
  }   
}

function getFormattedMethodology(project_details) {
  let formatted_methodology = project_details.research_method + ` (n=${project_details.sample_size}) in ${project_details.location}.`;

  return formatted_methodology;
}

function createResearchQs(reportSlidesFile,research_questions,template) {
  let formatted_research_questions = getSingleStringFromArray(research_questions); 
  if(!isPlaceholder(formatted_research_questions)) {
    let slide = reportSlidesFile.appendSlide(template.researchQs);
    slide.replaceAllText("[Research Questions]",formatted_research_questions);
  }
}

function createInsightsTldr(reportSlidesFile,insights_tldr,template) {
  if(!isPlaceholder(insights_tldr)) {
    let slide = reportSlidesFile.appendSlide(template.insightsTldr);  
    slide.replaceAllText("[InsightsTLDR]",insights_tldr);
  }
}

function createTopInsights(reportSlidesFile,top_items,template) {
  if (top_items.length !=0 ) {
    let slide = reportSlidesFile.appendSlide(template.topInsights);
    
    addTopInsights(slide,top_items);
    trimSlide(slide); 
  }
}
function createInsights(reportSlidesFile,data,template) {
  let groups = data.groups;

  for (let s = 0; s < groups.length; s++) {
    let group = groups[s];
    let group_slide = reportSlidesFile.appendSlide(template.group);
    group_slide.replaceAllText("[Group]",group.name);

    let group_insights = getInsightsByGroup(data, group.name);
    for (let i = 0; i < group_insights.length; i++) {
      let insight = group_insights[i];
      let layout_slide = determineSlideLayout(template,insight.layout);
      let slide = reportSlidesFile.appendSlide(layout_slide);
      slide.replaceAllText("[Insight]",insight.primary_insight);
      slide.replaceAllText("[Description]",insight.details);

      if (!isPlaceholder(insight.recommendation)) {
        slide.replaceAllText("[Header]","Recommendation");
        slide.replaceAllText("[Recommendation]",insight.recommendation);
      }
      let images = insight.images.map(item => item.url);
      let imagesInserted = insertDriveImages(slide,images);  

      if (!isPlaceholder(insight.quote)) {
        if(imagesInserted) { //and images were inserted
          let quote_slide = reportSlidesFile.appendSlide(template.quote);
          quote_slide.replaceAllText("[Quote]",insight.quote);
        }
        else {
          slide.replaceAllText("[Quote]",insight.quote);
        }
      }

      trimSlide(slide);
    }
  }
}

function createRecommendationsTldr(reportSlidesFile,recs_tldr,template) {
  if(!isPlaceholder(recs_tldr)) {
    let slide = reportSlidesFile.appendSlide(template.recommendationsTldr);
    slide.replaceAllText("[RecsTLDR]",recs_tldr);
  }
}

function createTopRecommendations(reportSlidesFile,top_items,template) { 
  let formatted_top_recs = getSingleStringFromArray(top_items);
  if(!isPlaceholder(formatted_top_recs)) {
    let slide = reportSlidesFile.appendSlide(template.topRecommendations);
    slide.replaceAllText("[Recommendations]",formatted_top_recs);
  }
}

function getTemplate(templateUrl) {
  const templateId = SharedUtilities.getFileId(templateUrl);
  const templateSlidesFile = SlidesApp.openById(templateId);
  const templateSlides = templateSlidesFile.getSlides();
  let template = new Template(templateSlides);
  return template;
}

/**
 * Maps template slides by position. Slide order in the Google Slides template must match this constructor exactly.
 * TODO [Template Constructor Fix]: replace positional indexing with identifier-based lookup to prevent
 * silent failures when a client template has slides in a different order.
 */

function Template(slides) {
  this.title = slides[0];
  this.overview = slides[1];
  this.topicDescription = slides[2];
  this.studyDescription = slides[3];
  this.researchQs = slides[4];
  this.insightsTldr = slides[5];
  this.topInsights = slides[6];
  this.insights = slides[7];
  this.group = slides[8];
  this.layout1 = slides[9];
  this.layout2 = slides[10];
  this.layout3 = slides[11];
  this.layout4 = slides[12];
  this.layout5 = slides[13];
  this.layout6 = slides[14];
  this.quote = slides[15];
  this.recommendations = slides[16];
  this.recommendationsTldr = slides[17];
  this.topRecommendations = slides[18];
}