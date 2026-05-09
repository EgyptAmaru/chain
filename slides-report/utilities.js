//Slides Report/utilities.gs

function trimSlide(slide) {
  iterateShapes(slide,trim);
}

function trim(shape) {
  let text = shape.getText().asString();
  
  let match1 = isPlaceholder(text);
  let match2 = isPlaceholderQuotes(text);
  let match3 = isFrame(shape);
  
  if (match3 == false) {
    if(match1 == true || match2 == true) { //if the element is empty or is a placeholder
        shape.remove();
    }
  }
}

function isPlaceholder(text) {
  let regex = /^\[[\s\S]+\]\n*$/; //the "\n*" was added to match newline characters added by the asString() method when it pulls from a cell with text. "[\s\S]+" was added to count newline characters in between brackets
  let match = text.trim().length == 0 || regex.test(text);
  
  return match;
}

/**
 * Tests for a bracket placeholder exclusively. Unlike isPlaceholder(), empty strings return false.
 */

function isPlaceholderEx(text) {
  let regex = /^\[[\s\S]+\]\n*$/;
  let match = regex.test(text);
  
  return match;
}

function isPlaceholderQuotes(text) {
  let regex1 = /^“\s*\[[\s\S]+\]\s*”\n*$/; 
  let regex2 = /^“\s*”\n*$/; //just quotes
  let match = text.trim().length == 0 || regex1.test(text) || regex2.test(text);
  
  return match;
}

function isFrame(shape) {
  let fillType = shape.getFill().getType().toString();
  let textContent = shape.getText().asString().trim();

  if (fillType == "NONE") { //if the shape has a transparent background color
    return false;
  }
  else if (textContent != "") { //even if it has a colored background, if the shape contains text
    return false;
  }
  else { //if the shape has a colored background and does not contain text
    return true;
  }
}

function getTextRange(slide,regex) {
  let shapes = slide.getShapes();
  
  for (let i = 0; i < shapes.length;i++) {
    let shape = shapes[i];
    let textRange = shape.getText();
    let textRangeMatches = textRange.find(regex);
    
    if (textRangeMatches.length > 0) {
      return textRangeMatches[0]; 
    }
  }
  
  return null;
}

function setLink(linkLabel,url,textRange) {
  if (textRange != null) { 
    let labelTextRange = insertText(linkLabel,textRange); //insert the link label
    let labelTextStyle = labelTextRange.getTextStyle(); //return the text style of the link label TextRange
    labelTextStyle.setLinkUrl(url); //hyperlink the text using the provided URL
    
    return labelTextRange;
  }
  return null;
}

function insertText(text,textRange) {
  if (textRange != null) { 
    let textTextRange = textRange.appendText(text);

    return textTextRange;
  }
  return null; 
}

/**
 * Iterates over all shapes on a slide and applies a callback to each.
 */

function iterateShapes(slide, action) {
  let shapes = slide.getShapes();
  
  for (let i = 0; i < shapes.length;i++) {
    let shape = shapes[i];
    action(shape);
  }
}

/**
 * Iterates over all shapes on a slide, applying a callback until a truthy value is returned.
 * @returns {*} The first truthy value returned by the callback, or false if none found.
 */

function iterateShapesGet(slide,getSomething) {
  let shapes = slide.getShapes(); 
  
  for (let i = 0; i < shapes.length;i++) {
    let shape = shapes[i];
    let got = getSomething(shape);
    if (got) {return got};
  }
  return false;
}

function addTopInsights(slide,top_items) {
  let num_insights = top_items.length;
  let shapes = slide.getShapes();
  let regex = /(\[Insight)(\d)(\])/; // matches template placeholders [Insight1], [Insight2], etc.
  
  for (let i = 0; i < shapes.length;i++) {
    let shape = shapes[i];
    let textObject = shape.getText();
    let text = textObject.asString();

    if (regex.test(text)) {
      let insight_num = regex.exec(text)[2];

      if (insight_num <= num_insights) {
        let insight = top_items[insight_num - 1];     
        textObject.replaceAllText(text,insight);
      }
    }
  }
}

function determineSlideLayout(template,layout) {
  // TODO [Content-Aware Layout Selection]: replace manual selection with automatic layout scoring.

  if (layout == 'Layout 1') {
    return template.layout1;
  }
  else if (layout == 'Layout 2') {
    return template.layout2;
  }
  else if (layout == 'Layout 3') {
    return template.layout3;
  }
  else if (layout == 'Layout 4') {
    return template.layout4;
  }
  else if (layout == 'Layout 5') {
    return template.layout5;
  }
  else if (layout == 'Layout 6') {
    return template.layout6;
  }
  else {
    return template.layout1; // default fallback if layout value is unrecognized
  }
}

function getInsightsByGroup(data, groupName) {
  // TODO [Deduplicate Shared Utilities]: duplicated across multiple projects.
  return data.insights.filter(insight => insight.group === groupName);
}

function getSingleStringFromArray(array,delimiter ="\n") {
  return array.join(delimiter);
}