//Utilities/read_data.gs

/**
 * Retrieves file content from a Drive folder.
 * Routes to image or document extraction based on file_type.
 * @param {string} url - Drive folder URL
 * @param {string} file_type - Must match UI input type values: 'session transcripts', 'research findings', 'data visualizations'
 * @returns {Object|string} File content keyed by type and index, or an error string on failure
 */
function getDataFromFolder(url,file_type) {
  try {
    let id = getFolderId(url);
    let folder = openFolderById(id);
    let type_files = getFilesByType(folder,file_type);
    let file_data = getDataFromFiles(type_files,file_type);
    
    return file_data;
  }
  catch(err) {
    return `Unable to pull data from ${url}`;
  }
}

function getFilesByType(folder,file_type) {
  // TODO [PDF / Slides Input Support]: extend to support PDF and Google Slides file types.

  if (file_type.includes("data visualizations")) { // file_type 'data visualizations' routes to image search; all other types route to Google Docs.
    const searchQuery = 
    `mimeType = '${MimeType.JPEG}' or ` +
    `mimeType = '${MimeType.PNG}' or ` +
    `mimeType = '${MimeType.GIF}'`;

    let image_files = folder.searchFiles(searchQuery);
    return image_files;
  }
  else {
    const searchQuery = `mimeType = '${MimeType.GOOGLE_DOCS}'`;
    let doc_files = folder.searchFiles(searchQuery);
    return doc_files;
  }
}

function getDataFromFiles(type_files, file_type) {
  let data = {};
  let n = 1;

  while (type_files.hasNext()) {
    let file = type_files.next();
    let content = "";

    if (file_type.includes("data visualizations")) {
      content = getImageContentAsBase64(file.getId());
      let url = file.getUrl();
      data[file_type + "_" + n] = {base_64_content: content, url: url}; // Keys formatted as [file_type]_[n] starting at 1 (e.g. 'session_transcripts_1').
    }
    else {
      content = getDocContent(file.getId());
      data[file_type + "_" + n] = content;
    }

    n +=1
  }
  
  return data;
}

function getImageContentAsBase64(id) {
  try {
    const file = DriveApp.getFileById(id);
    const blob = file.getBlob();
    const base64Content = Utilities.base64Encode(blob.getBytes());
    return base64Content;
  }
  catch(err) {
    return `Unable to pull data for the following file: ${id}`;
  }
}

function getDocContent(id) {
  try { 
    let file = DocumentApp.openById(id);
    let content = file.getBody().getText();
    return content;
  }
  catch(err) {
    return `Unable to pull data for the following file: ${id}`;
  }
}

function getDocData(url) {
  let id = getFileId(url);
  let content = getDocContent(id);

  return content;
} 

/**
 * Reconstructs the pipeline data object from a CHaiN-formatted spreadsheet.
 * Expects 3 sheets: 'overview' (key-value dot-notation pairs), 'insights' (row array), 'groups' (row array).
 * @param {string} id - Spreadsheet file ID
 * @returns {string|null} Stringified pipeline data object. Stringified because google.script.run requires serializable return values.
 */

function getSpreadsheetData(id) {
  const spreadsheet = getSpreadsheet(id);
  const sheets = spreadsheet.getSheets();
  let data = {};

  try{
    sheets.forEach(sheet => {
      const sheetName = sheet.getName();
      if (sheetName === 'insights' || sheetName === 'groups') {
        data[sheetName] = readArraySheet(sheet);
      } else if (sheetName === 'overview') {
        data[sheetName] = readOverviewSheet(sheet);
      }
    });

    let overviewSchema = getFilteredOverviewSchema();
    let schema = getJSONSchema();
    let all_data = {data: data,overview_schema: overviewSchema,schema: schema};

    return JSON.stringify(all_data);
  } catch (e) { // TODO [Error Handling Cleanup]: returns null here; other functions in this file return error strings.
    Logger.log("Error reconstructing object: " + e.message);
    return null;
  }
}

/**
 * Reads a sheet formatted as a list of objects and converts it to an array of objects.
 * Handles the parsing of stringified JSON in cells.
 */
function readArraySheet(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return []; // No data rows
  }

  const headers = data[0]; // First row is headers
  const rows = data.slice(1); // Remaining rows are data

  return rows.map(row => {
    let rowObject = {};
    headers.forEach((header, index) => {
      let value = row[index];
      // Try to parse the value as JSON if it's a string
      if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
        try {
          value = JSON.parse(value);
        } catch (e) {
          // If parsing fails, just use the original string value
        }
      }
      rowObject[header] = value;
    });
    return rowObject;
  });
}

/**
 * Reads a sheet formatted in a key-value pair and converts it to a nested object.
 */
function readOverviewSheet(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) {
    return {};
  }

  const flatData = {};
  const rows = data.slice(1);
  rows.forEach(row => {
    flatData[row[0]] = row[1];
  });

  return unflattenObject(flatData);
}

/**
 * Reconstructs a nested object from dot-separated key-value pairs.
 * Inverse of the flattening applied during spreadsheet export.
 * Enables re-entry into the CHaiN pipeline from a formatted spreadsheet without re-running analysis.
 */
function unflattenObject(flatObject) {
  const nestedObject = {};
  for (const key in flatObject) {
    const parts = key.split('.');
    let current = nestedObject;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current)) {
        current[part] = {};
      }
      current = current[part];
    }

    const lastPart = parts[parts.length - 1];
    let value = flatObject[key];
    // Try to parse the value as JSON if it's a string
    if (typeof value === 'string' && (value.startsWith('{') || value.startsWith('['))) {
      try {
        value = JSON.parse(value);
      } catch (e) {
        // If parsing fails, use original string
      }
    }
    current[lastPart] = value;
  }
  return nestedObject;
}