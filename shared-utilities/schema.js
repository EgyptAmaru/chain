//Utilities/schema.gs

/**
 * Used for project detail extraction (pre-pipeline API call, Gate 1).
 * Removes summary (generated later), research_plan_url and date (supplied by the researcher, not generated).
 */
 
function getFilteredOverviewSchema() {
  // Read the full schema.
  let fullSchema = getJSONSchema();

  // Access the overview component directly.
  let overviewSchema = fullSchema.properties.overview;

  // Use the 'delete' operator to remove the unwanted keys. 
  // getJSONSchema() returns a new object on each call, so delete mutates safely without side effects.
  delete overviewSchema.properties.summary;
  delete overviewSchema.properties.project_details.properties.research_plan_url;
  delete overviewSchema.properties.project_details.properties.date;

  return overviewSchema;
}

/**
 * Returns the insights schema filtered by pipeline stage and input type.
 * @param {string} task - Pipeline stage identifier. Must include 'themes' to retain the group field.
 * @param {string} file_type - Input type. 'data visualizations' removes quote field; all other types remove images field.
 */

function getFilteredInsightsSchema(task,file_type = "generic") {
  let fullSchema = getJSONSchema();
  let insightsSchema = fullSchema.properties.insights;

  delete insightsSchema.items.properties.layout; // getJSONSchema() returns a new object on each call, so delete mutates safely without side effects.

  if (!task.includes("themes")) { 
    delete insightsSchema.items.properties.group;
  }

  // Filtering by input type prevents the model from generating fields that don't apply
  // image inputs have no quotes; text inputs have no image URLs.
  if (file_type.includes("data visualizations")) { 
    delete insightsSchema.items.properties.quote;
  }
  else {
    delete insightsSchema.items.properties.images;
  }
  
  return insightsSchema;
}

/**
 * Used for executive summary generation.
 */

function getFilteredSummarySchema() {
  let fullSchema = getJSONSchema();

  let summarySchema = fullSchema.properties.overview.properties.summary;
  return summarySchema;
}
/**
 * Used for thematic group data generation.
 */

function getFilteredGroupSchema() {
  let fullSchema = getJSONSchema();

  let groupSchema = fullSchema.properties.groups;
  return groupSchema;
}

/**
 * Returns the complete data contract for all CHaiN pipeline outputs.
 * All pipeline stages and export formats read from this structure.
 * Filter functions (getFiltered*) pare it down per stage and input type —
 * each stage receives only relevant fields, reducing hallucination of irrelevant ones.
 * TODO [Data Contract Documentation]: full field-level documentation (types, constraints, stage producers/consumers) tracked in implementation backlog.
 */

function getJSONSchema() {
  const schema = {
    "type": "OBJECT",
    "properties": {
      "insights": {
        "type": "ARRAY",
        "items": {
          "type": "OBJECT",
          "properties": {
            "primary_insight": { "type": "STRING", "maxLength": 110}, // Constrained to fit Slides template text box
            "details": { "type": "STRING" },
            "quote": { "type": "STRING" },
            "recommendation": { "type": "STRING", "maxLength": 180}, // Constrained to fit Slides template text box
            "images": {
              "type": "ARRAY",
              "items": {
                "type": "OBJECT",
                "properties": {
                  "url": { "type": "STRING" },
                  "description": { "type": "STRING" }
                }
              }
            },
            "layout": { "type": "STRING" },
            "group": { "type": "STRING" }
          }
        }
      },
      "groups": {
        "type": "ARRAY",
        "items": {
          "type": "OBJECT",
          "properties": {
            "name": { "type": "STRING" },
            "quiz": {
              "type": "OBJECT",
              "properties": {
                "question": { "type": "STRING" },
                "options": { "type": "ARRAY", "items": { "type": "STRING" } },
                "correct_answer": { "type": "STRING" }
              }
            }
          }
        }
      },
      "overview": {
        "type": "OBJECT",
        "properties": {
          "project_details": {
            "type": "OBJECT",
            "properties": {
              "project_name": { "type": "STRING" },
              "researchers": { "type": "STRING" },
              "stakeholders": { "type": "STRING" },
              "date": { "type": "STRING" },
              "objective": { "type": "STRING" },
              "research_questions": { "type": "ARRAY", "items": { "type": "STRING" } },
              "research_method": { "type": "STRING" },
              "sample_size": { "type": "STRING" },
              "location": { "type": "STRING" },
              "research_plan_url": { "type": "STRING" },
            }
          },
          "topic": {
            "type": "OBJECT",
            "properties": {
              "name": { "type": "STRING" },
              "description": { "type": "STRING" },
              "image_urls": {
                "type": "ARRAY",
                "items": { "type": "STRING"}
              }
            },
          },
          "summary": {
            "type": "OBJECT",
            "properties": {
              "recommendations": {
                "type": "OBJECT",
                "properties": {
                  "tldr": { "type": "STRING" },
                  "top_items": { "type": "ARRAY", "items": { "type": "STRING" } }
                }
              },
              "insights": {
                "type": "OBJECT",
                "properties": {
                  "tldr": { "type": "STRING" },
                  "top_items": { "type": "ARRAY", "items": { "type": "STRING" } }
                }
              }
            }
          }
        }
      }
    }
  };
  return schema;
}

/**
 * Returns mock overview data formatted for Gate 1 review.
 */

function getMockOverview() {
  let mock_data = getMockData();
  delete mock_data.overview.summary; 
  delete mock_data.overview.project_details.date;
  delete mock_data.overview.project_details.research_plan_url;

  return mock_data.overview;
}

/**
 * Returns mock analysis results formatted for Gate 2 review.
 * Preserves project details and topic from the provided overview.
 */

function getMockAnalysisResults(overview) {
  let mock_data = getMockData();

  delete mock_data.overview.project_details;
  delete mock_data.overview.topic;
  
  mock_data.overview.project_details = overview.project_details;
  mock_data.overview.topic = overview.topic;

  return mock_data;
}

/**
 * Returns a complete mock pipeline data object for demo and UI testing.
 * Enables the full program flow without API calls or Drive file dependencies.
 * TODO [Demo Mode]: connect to a UI toggle to bypass google.script.run calls pipeline-wide.
 */

function getMockData() {
  const mockData = {
    insights: [
      {
        primary_insight: "Users report significant challenges with tool documentation.",
        details: "A key finding from the research is that many developers struggle to find centralized and organized resources. This leads to a loss of time and efficiency.",
        recommendation: "Centralize all tool documentation into a single, searchable repository.",
        layout: "Layout 1",
        images: [
          {
            url: "https://placehold.co/600x400/000000/FFFFFF?text=Insight+Image+1",
            description: "Example image showing a cluttered desktop."
          }
        ],
        quote: "It's like searching for a needle in a haystack. I waste a ton of time just trying to find the right document.",
        group: "Documentation and Resources"
      },
      {
        primary_insight: "Lack of standardization for frameworks hinders cross-team collaboration.",
        details: "Interviews revealed that different teams using different frameworks creates silos. This makes it difficult to share code, knowledge, and best practices.",
        recommendation: "Implement standardized frameworks and establish clear guidelines for best practices across all teams.",
        layout: "Layout 2",
        images: [
          {
            url: "https://placehold.co/600x400/000000/FFFFFF?text=Insight+Image+2",
            description: "Illustration of disconnected teams."
          }
        ],
        quote: "Every team reinvents the wheel. If we had a shared set of tools, we could move so much faster.",
        group: "Collaboration and Standardization"
      },
      {
        primary_insight: "Access to specialized resources like TPUs is a top issue for developers.",
        details: "The research found that limited access and a lack of clarity around the resource allocation process for TPUs are a primary source of frustration. This directly impacts project timelines.",
        recommendation: "Create a transparent process for requesting and allocating specialized resources like TPUs.",
        layout: "Layout 1",
        images: [
          {
            url: "https://placehold.co/600x400/000000/FFFFFF?text=Insight+Image+3",
            description: "Chart showing resource allocation bottlenecks."
          }
        ],
        quote: "The waiting time for a TPU can add days or even weeks to our development cycle.",
        group: "Documentation and Resources"
      }
    ],
    groups: [
      {
        name: "Documentation and Resources",
        quiz: {
          question: "What is the primary pain point for developers regarding tool documentation?",
          options: [
            "The documentation is too technical.",
            "The documentation is not centralized or organized.",
            "The documentation is outdated.",
            "The documentation is too long."
          ],
          correct_answer: "The documentation is not centralized or organized."
        }
      },
      {
        name: "Collaboration and Standardization",
        quiz: {
          question: "What issue arises from a lack of standardized frameworks?",
          options: [
            "It increases competition between teams.",
            "It makes it difficult to find new talent.",
            "It hinders cross-team collaboration and knowledge sharing.",
            "It reduces overall project budgets."
          ],
          correct_answer: "It hinders cross-team collaboration and knowledge sharing."
        }
      }
    ],
    overview: {
      project_details: {
        research_method: "Qualitative Interviews & Survey",
        objective: "Understand developer pain points in the project lifecycle.",
        stakeholders: "Product Managers, Team Leads",
        research_questions: ["What are the biggest challenges?", "How can we improve documentation?", "What resources are hard to access?"],
        sample_size: "100",
        location: "San Francisco",
        date: "August 14, 2025",
        researchers: "Jane Doe, John Smith",
        project_name: "Developer Experience Report",
        research_plan_url: "https://example.com/research-plan"
      },
      topic: {
        name: "Developer Tools and Infrastructure",
        description: "This report focuses on identifying and analyzing key pain points related to the internal tools and infrastructure used by developers.",
        image_urls: ["https://placehold.co/600x400/000000/FFFFFF?text=Topic+Image+1"]
      },
      summary: {
        recommendations: {
          top_items: [
            "Centralize all documentation.",
            "Standardize development frameworks.",
            "Improve the resource allocation process."
          ],
          tldr: "Key recommendations include improving documentation, standardizing frameworks for better collaboration, and streamlining resource allocation for specialized hardware."
        },
        insights: {
          top_items: [
            "Challenges with tool documentation.",
            "Lack of standardization for frameworks.",
            "Difficulty accessing specialized resources."
          ],
          tldr: "More challenges were reported by users responsible for part of the development cycle and users with a productionization goal. Feedback on developer tools and infrastructure point to a need for centralized and organized resources, i.e. tool documentation."
        }
      }
    }
  };
  return mockData;
}