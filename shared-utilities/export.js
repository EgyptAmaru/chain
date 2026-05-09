//Utilities/export.gs

/** 
 * Creates an HTML file in Drive and moves it to the pipeline output folder if folder_id is provided.
 * folder_id is null when the HTML Report runs standalone, outside the main pipeline.
*/ 
function exportHtml(html, folder_id) {
  let filename = "index";
  let html_file = DriveApp.createFile(filename,html, MimeType.HTML);
  let html_file_id = html_file.getId();

  if (folder_id) {
    moveFileToFolder(html_file_id,folder_id);
  }
}


/**
 * Orchestrates export generation after pipeline completion.
 * Creates a timestamped Drive folder and generates Slides and spreadsheet exports.
 * @param {Object} data - Full pipeline data object
 * @returns {{folder_id: string, spreadsheet_id: string}} IDs used by the frontend to construct Drive links
 */
function createExports(data) {
  let project_name = data.overview.project_details.project_name;
  let egypt_ai_folder = createDriveFolder("Egypt AI | " + project_name  + " - " + new Date().toLocaleString());
  let folder_id = egypt_ai_folder.getId();

  let slides_file_id = SlidesReport.createSlidesReport(data);
  let spreadsheet_file_id = createEgyptAISpreadsheet(data,project_name);
  // HTML Report is generated at runtime by the HTML Report web app.
  // It reads the spreadsheet export directly and renders client-side to preserve portability.

  moveFileToFolder(slides_file_id,folder_id);
  moveFileToFolder(spreadsheet_file_id,folder_id);

  return {
    folder_id: folder_id,
    spreadsheet_id: spreadsheet_file_id
  };
}


/**
 * Creates a new Google Sheet and populates it with data based on the provided schema object.
 *
 * The function handles the following top-level keys:
 * - "insights" and "groups": Each element of these arrays is written as a new row.
 * - "overview": This nested object is flattened into a "Key" and "Value" pair format.
 */
function createEgyptAISpreadsheet(data,project_name) {
  const spreadsheetName = "Report Data: " + project_name;
  const spreadsheet = SpreadsheetApp.create(spreadsheetName);
  const defaultSheet = spreadsheet.getSheets()[0]; // Get the default sheet created by the new spreadsheet.

  for (const key in data) {
    if (data.hasOwnProperty(key)) {
      const currentData = data[key];

      if (Array.isArray(currentData) && currentData.length > 0) {
        createSheetFromArray(spreadsheet, key, currentData);
      } else if (typeof currentData === 'object' && currentData !== null) {
        createOverviewSheet(spreadsheet, key, currentData);
      }
    }
  }

  // Remove the default sheet.
  defaultSheet.getParent().deleteSheet(defaultSheet);

  return spreadsheet.getId();
}

/**
 * Creates and populates a sheet from an array of objects.
 * Each object in the array becomes a row in the sheet.
 */
function createSheetFromArray(spreadsheet, sheetName, dataArray) {
  const sheet = spreadsheet.insertSheet(sheetName);

  // Use the keys of the first object to create column headers.
  const headers = Object.keys(dataArray[0]);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  // Prepare the values for the rows, stringifying nested objects.
  const rows = dataArray.map(item => {
    return headers.map(header => {
      let value = item[header];
      if (typeof value === 'object' && value !== null) {
        return JSON.stringify(value);
      }
      return value;
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows); // Write the data to the sheet.
}

/**
 * Creates and populates a sheet from a nested object, flattening it into key-value pairs.
 */
function createOverviewSheet(spreadsheet, sheetName, dataObject) {
  const sheet = spreadsheet.insertSheet(sheetName);

  const headers = ["Key", "Value"]; // Create a two-column header for key-value pairs.
  sheet.getRange(1, 1, 1, 2).setValues([headers]);

  const flatData = flattenObject(dataObject); // Flatten the object to get all keys and their corresponding values.

  const rows = Object.keys(flatData).map(flatKey => { // Prepare the rows from the flattened data.
    let value = flatData[flatKey];
    if (typeof value === 'object' && value !== null) {
      value = JSON.stringify(value);
    }
    return [flatKey, value];
  });

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, 2).setValues(rows); // Write the flattened data to the sheet.
  }
}

/**
 * Recursively flattens a nested object into dot-separated key-value pairs
 * (e.g., "project_details.research_method").
 * Paired with unflattenObject() in read_data.gs. Together they enable bidirectional
 * spreadsheet serialization: export to Sheets and re-entry into the pipeline without re-running analysis.
 */
function flattenObject(obj, parentKey = '') {
  let flattened = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      const newKey = parentKey ? `${parentKey}.${key}` : key;
      const value = obj[key];
      // Recursively flatten nested objects, but stop at arrays.
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        Object.assign(flattened, flattenObject(value, newKey));
      } else {
        flattened[newKey] = value;
      }
    }
  }
  return flattened;
}
