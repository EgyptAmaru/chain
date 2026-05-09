//Slides Report/images.gs

/**
 * Inserts Drive images into a slide's frame placeholder and sizes them to fit.
 * @returns {boolean} false if no frame or images found. Return value determines whether createInsights() adds a quote slide.
 */

function insertDriveImages(slide,image_urls) {
  let frameDimensions = getFrameDimensions(slide);
  let imageSources = getImageSources(image_urls);

  if (frameDimensions == false || imageSources.length == 0) { 
    return false; //return false so insertQuote() does not create a quotes slide
  }

  let images = insertImages(slide,imageSources);
  let imageDimensions = getImageDimensions(images);
  adjustImages(imageDimensions,frameDimensions);
  
  return true;
}

function getFrameDimensions(slide) {
  let frameDims = iterateShapesGet(slide,frameDimensions);
  return frameDims;
}

function frameDimensions(shape) {
  if (isFrame(shape)) {
    let frameDimensions = new Dimensions(shape);
    return [frameDimensions];
  }
  return false; //return false if the shape is not a frame
}

function getImageSources(image_urls) {
  let imageSources = [];

  for (let i = 0;i < image_urls.length; i++) {
    let id = SharedUtilities.getFileId(image_urls[i]);

    try { //try opening the image on Drive
      let imageDriveFile = DriveApp.getFileById(id);
      imageSources.push(imageDriveFile);
    }
    catch(err) {
      // TODO [Error Handling Cleanup]: silent failure if Drive file is inaccessible.
    }
  }
  return imageSources;
}

function insertImages(slide,imageSources) {
  let images = [];
  
  for (let i = 0; i < imageSources.length; i++) { 
    try {
      let image = slide.insertImage(imageSources[i]); //insert an image from the provided source and return an Image object
      images.push(image);
    }
    catch(err) {
      // TODO [Error Handling Cleanup]: silent failure if Drive file is inaccessible.
    }
  }
  
  return images; 
}

function getImageDimensions(images) {
  let imageDimensions = [];

  for (let i = 0; i < images.length; i++) { 
    let dimensions = new Dimensions(images[i]);
    imageDimensions.push(dimensions);
  }
  
  return imageDimensions;
}

function adjustImages(imageDimensions,frameDimensions) {
  let numberOfImages = imageDimensions.length;
  if (numberOfImages > 1) {
    let isWide = getCombinedRatios(imageDimensions,frameDimensions[0]); //get combined ratios to determine how the frame should be split
    frameDimensions = getSplitFrameDimensions(isWide,frameDimensions[0],numberOfImages);
  }

  for (let i = 0; i < numberOfImages; i++) {
    adjustImage(imageDimensions[i],frameDimensions[i]);
  }
}

function adjustImage(imageDimensions,frameDimensions) {
  let isWide = getRatios(imageDimensions,frameDimensions);
  let adjusted = adjustSize(imageDimensions,frameDimensions,isWide);
  
  adjustPosition(imageDimensions,frameDimensions,adjusted);
}

function getRatios(imageDimensions,frameDimensions) {
  let imageRatio = imageDimensions.height/imageDimensions.width;
  let frameRatio = frameDimensions.height/frameDimensions.width;

  let isWide = imageRatio < frameRatio; // true when image is proportionally wider than the frame
  return isWide;
}

function getCombinedRatios(imageDimensions,frameDimensions) {
  let combinedHeight = 0;
  let combinedWidth = 0;

  for (let i = 0; i < imageDimensions.length; i++) {
    combinedHeight += imageDimensions[i].height;
    combinedWidth += imageDimensions[i].width;
  }

  let combinedRatio = combinedHeight/combinedWidth;
  let frameRatio = frameDimensions.height/frameDimensions.width;
  
  let isWide = combinedRatio < frameRatio; 
  return isWide;
}

function adjustSize(imageDimensions,frameDimensions,isWide) {
  const framePercent = 0.95; // slight margin to prevent image from touching frame edges
  let adjustedHeight = 0;
  let adjustedWidth = 0;

  if (isWide){
    adjustedWidth = frameDimensions.width*framePercent; //maximize the width of the image by scaling to a percent of frame's width
    adjustedHeight = (adjustedWidth/imageDimensions.width)*imageDimensions.height; //scale the height of the image to the proportion of the width increase/decrease
  }
  else {
    adjustedHeight = frameDimensions.height*framePercent; //maximize the height of the image by scaling to a percent of frame's height
    adjustedWidth = (adjustedHeight/imageDimensions.height)*imageDimensions.width; //scale the width of the image to the proportion of the height increase/decrease
  }

  imageDimensions.object.setHeight(adjustedHeight);
  imageDimensions.object.setWidth(adjustedWidth);
  
  let adjusted = {width: adjustedWidth,height: adjustedHeight};
  return adjusted;
}

function adjustPosition(imageDimensions,frameDimensions,adjusted) {
  let adjustedLeft = frameDimensions.left + (frameDimensions.width - adjusted.width)/2; //center horizontally
  let adjustedTop = frameDimensions.top + (frameDimensions.height - adjusted.height)/2; //center vertically
  
  imageDimensions.object.setLeft(adjustedLeft);
  imageDimensions.object.setTop(adjustedTop);
}

function getSplitFrameDimensions(isWide,frameDimensions,numberOfImages) {
  let width = frameDimensions.width;
  let height = frameDimensions.height;
  let left = frameDimensions.left;
  let top = frameDimensions.top;
  let splitWidth = width/numberOfImages;
  let splitHeight = height/numberOfImages;

  frameDimensions = [];

  if (isWide) { //if the combined images are wider than the frame
    for (let i = 0; i <numberOfImages;i++) {
      let frame = {width: width,height: splitHeight,left: left,top: top};
      frameDimensions.push(frame);
      top += splitHeight; //adjust the top position so the image moves down the frame
    }
  }

  else {  //if the combined images are taller than the frame
    for (let i = 0; i <numberOfImages;i++) {
      let frame = {width: splitWidth,height: height,left: left,top: top};
      frameDimensions.push(frame);
      left += splitWidth; //adjust the left position so the image moves the the right
    }
  }

  return frameDimensions;
}

function Dimensions(object) {
  this.object = object;
  this.width = object.getWidth();
  this.height = object.getHeight();
  this.left = object.getLeft();
  this.top = object.getTop();
}