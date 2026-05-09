//Utilities/other_utilities.gs
/**
 * TODO [Error Handling Cleanup]: error handling is inconsistent across this file and the Utilities project.
 * Standardization pass tracked in the implementation backlog.
 */

/**
 * Creates a new folder at the Drive root. Returns the folder object — callers call .getId() for the ID.
 */

function createDriveFolder(folder_name) {
  try {
    const root_folder = DriveApp.getRootFolder();
    const new_folder = root_folder.createFolder(folder_name);
    return new_folder;

  // TODO [Error Handling Cleanup]: logs error but returns undefined on failure. Callers should handle null return.
  } catch (e) {
    Logger.log(`Error creating folder: ${e.message}`);
  }
}

function openFolderById(id) {
  try {
    let folder = DriveApp.getFolderById(id);
    return folder;
  }
  catch(err) {
    return null; 
  }
}

function getSpreadsheet(id) {
  let spreadsheet = "";
  try { 
    spreadsheet = SpreadsheetApp.openById(id);
  }
  catch(err) {
    throw err; // TODO [Error Handling Cleanup]: replace generic re-throw with a descriptive error message.
  }
  return spreadsheet;
}

/**
 * Extracts the folder ID from a Google Drive folder URL.
 */

function getFolderId(url) {
  try {
    let regex =/(folders\/)([^?]+)/;
    let id = regex.exec(url)[2];
    return id;
  }
  catch(err) {
    return null;
  }
}

/** 
 * Extracts the file ID from a Google Drive file URL.
 */

function getFileId(url) { 
  // TODO [Deduplicate Shared Utilities]: duplicated across multiple projects.

  try {
    let regex =/(d\/)(.+)(\/)/;
    let id = regex.exec(url)[2];
    return id;
  }
  catch(err) {
    return null;
  }
}

function moveFileToFolder(fileId, destinationFolderId) {
  try { 
    const file = DriveApp.getFileById(fileId);
    const destinationFolder = DriveApp.getFolderById(destinationFolderId);

    file.moveTo(destinationFolder);

  // TODO [Error Handling Cleanup]: logs error on failure but continues silently.
  } catch (e) {
    Logger.log(`Error moving file with ID ${fileId}: ${e.message}`);
  }
}

/**
 * Converts a delimited string to title case (e.g. 'project_details' + '_' → 'Project Details').
 */

function prettifyLabel(label,delimiter) {
  // TODO [Deduplicate Shared Utilities]: duplicated across multiple projects.

  return label.split(delimiter).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}