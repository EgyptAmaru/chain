//HTML Report/main.gs

/**
 * Server-side entry point for the HTML Report web app.
 * Exposes Shared Utilities library functions to the client via google.script.run.
 */

/**
 * Serves the HTML Report web app.
 * Injects spreadsheet_id and folder_id URL params into the template.
 * When params are present, init() triggers automatic report generation.
 * When absent, the standalone input form is shown.
 */

function doGet(e) {
  let template = HtmlService.createTemplateFromFile('index');
  template.spreadsheet_id = e.parameter.spreadsheet_id || '';
  template.folder_id = e.parameter.folder_id || '';
  return template.evaluate();
}

function include(filename) {
  // Uses createHtmlOutputFromFile. Included files are not processed as templates.
  return HtmlService.createHtmlOutputFromFile(filename)
      .getContent();
}

function getSpreadsheetData(id) {
  let stringified_data = SharedUtilities.getSpreadsheetData(id);
  return stringified_data;
}

function exportHtml(html, folder_id) {
  SharedUtilities.exportHtml(html, folder_id);
}