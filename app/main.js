//App/main.gs

/**
 * Server-side entry point for google.script.run calls from the frontend.
 * google.script.run can only call functions in the web app's own .gs files, not library functions directly.
 * These wrappers expose Gemini and Shared Utilities library functions to the client.
 */

function doGet() {
  return HtmlService.createTemplateFromFile('index').evaluate();
}

function include(filename) {
  // Uses createHtmlOutputFromFile. Included files are not processed as templates.
  // To include files with <?= ?> templating, use createTemplateFromFile().evaluate() instead.
  return HtmlService.createHtmlOutputFromFile(filename)
      .getContent();
}

function getOverviewJSON(url_value) {
  let overviewResults = Gemini.getOverviewJSON(url_value);
  return overviewResults;
}

function getAnalysisResultsJSON(folder_url_value,file_type,overview) {
  let stringified_results = Gemini.getAnalysisResultsJSON(folder_url_value,file_type,overview);
  return stringified_results;
}

function getSpreadsheetData(id) {
  let stringified_data = SharedUtilities.getSpreadsheetData(id);
  return stringified_data;
}

function createExports(data) {
  let export_content = SharedUtilities.createExports(data);
  return export_content;
}