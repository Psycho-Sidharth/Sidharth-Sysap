import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Initialize GoogleGenAI client lazy-style
let aiClient: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Help clean HTML/XML tags from string
function cleanXmlString(str: string): string {
  if (!str) return "";
  return str
    .replace(/<[^>]+>/g, "") // Remove HTML tags
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// 1. Generate optimized queries, exclusion/inclusion criteria, and objective
app.post("/api/gemini/generate-queries", async (req, res) => {
  try {
    const { title, criteria } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Research title is required" });
    }

    const ai = getAI();
    const prompt = `You are an elite clinical research information specialist helping to design a Systematic Review.
Review Title: "${title}"
Additional Guidelines/Context provided by user: "${criteria || 'None'}"

Perform the following:
1. Formulate a clear, highly academic "Objective" or "Research Question" based on the PICO framework (Population, Intervention, Comparison, Outcomes).
2. Establish explicit Clinical "Inclusion Criteria" and "Exclusion Criteria".
3. Formulate three optimized, diverse PubMed Search Queries:
   - Query 1: Broad high-sensitivity query (captures all potential studies).
   - Query 2: Focused high-specificity query (using key mesh terms, AND, OR, brackets, and title/abstract tags like [tiab]).
   - Query 3: Alternative/comparative query (focusing on comparison and outcomes specifically).

Return the response in the following JSON format:
{
  "objective": "A precise research question...",
  "inclusionCriteria": "Bullet points detailing inclusion guidelines...",
  "exclusionCriteria": "Bullet points detailing exclusion guidelines...",
  "queries": [
    {
      "query": "(Insomnia[Mesh] OR insomnia[tiab]) AND (Cognitive Behavioral Therapy[Mesh] OR CBT[tiab])",
      "description": "MeSH and Title/Abstract focused specificity search query"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["objective", "inclusionCriteria", "exclusionCriteria", "queries"],
          properties: {
            objective: { type: Type.STRING },
            inclusionCriteria: { type: Type.STRING },
            exclusionCriteria: { type: Type.STRING },
            queries: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["query", "description"],
                properties: {
                  query: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Error generating queries:", error);
    res.status(500).json({ error: error.message || "Failed to generate research strategy" });
  }
});

// 2. Proxy and parse PubMed Searches
app.post("/api/pubmed/search", async (req, res) => {
  try {
    const { query, limit = 20 } = req.body;
    if (!query) {
      return res.status(400).json({ error: "Query term is required" });
    }

    // Phase A: Search for IDs on PubMed
    const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(
      query
    )}&retmode=json&retmax=${limit}`;

    const searchResponse = await fetch(searchUrl);
    if (!searchResponse.ok) {
      throw new Error(`PubMed Search API responded with status ${searchResponse.status}`);
    }

    const searchData: any = await searchResponse.json();
    const idList: string[] = searchData.esearchresult?.idlist || [];

    if (idList.length === 0) {
      return res.json({ results: [] });
    }

    // Phase B: Fetch abstracts and metadata
    const fetchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${idList.join(
      ","
    )}&retmode=xml`;

    const fetchResponse = await fetch(fetchUrl);
    if (!fetchResponse.ok) {
      throw new Error(`PubMed Fetch API responded with status ${fetchResponse.status}`);
    }

    const xmlText = await fetchResponse.text();

    // Custom regex parser to extract metadata from the XML
    const articles = xmlText.split("<PubmedArticle>");
    // Skip the first element as it's the header before any <PubmedArticle>
    articles.shift();

    const results = articles.map((article) => {
      // Extract PMID
      const pmidMatch = article.match(/<PMID[^>]*>(\d+)<\/PMID>/);
      const pmid = pmidMatch ? pmidMatch[1] : "";

      // Extract Title
      const titleMatch = article.match(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/);
      const rawTitle = titleMatch ? titleMatch[1] : "Untitled Study";
      const title = cleanXmlString(rawTitle);

      // Extract AbstractText tags (structured or simple abstracts)
      const abstractParts: string[] = [];
      const abstractRegex = /<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g;
      let abstractMatch;
      while ((abstractMatch = abstractRegex.exec(article)) !== null) {
        abstractParts.push(abstractMatch[1]);
      }
      const abstract = abstractParts.length > 0 ? cleanXmlString(abstractParts.join(" ")) : "No abstract available.";

      // Extract Journal Title
      const journalMatch = article.match(/<Journal>[\s\S]*?<Title>([\s\S]*?)<\/Title>/);
      const journal = journalMatch ? cleanXmlString(journalMatch[1]) : "Unknown Journal";

      // Extract Authors
      const authorsList: string[] = [];
      const authorRegex = /<Author[^>]*>([\s\S]*?)<\/Author>/g;
      let authorBlock;
      while ((authorBlock = authorRegex.exec(article)) !== null) {
        const lastNameMatch = authorBlock[1].match(/<LastName>([\s\S]*?)<\/LastName>/);
        const initialsMatch = authorBlock[1].match(/<Initials>([\s\S]*?)<\/Initials>/);
        if (lastNameMatch) {
          const lastName = lastNameMatch[1];
          const initials = initialsMatch ? initialsMatch[1] : "";
          authorsList.push(`${lastName} ${initials}`.trim());
        }
      }
      // If author list is long, truncate or fallback
      const authors = authorsList.length > 0 ? authorsList.join(", ") : "Collaborative Research Group";

      // Extract Year of publication
      const yearMatch = article.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>/) || article.match(/<Year>(\d{4})<\/Year>/);
      const medlineDateMatch = article.match(/<PubDate>[\s\S]*?<MedlineDate>([\s\S]*?)<\/MedlineDate>/);
      let pubDate = "Unknown Date";
      if (yearMatch) {
        pubDate = yearMatch[1];
      } else if (medlineDateMatch) {
        pubDate = cleanXmlString(medlineDateMatch[1]).substring(0, 4); // Standardize to year or range
      }

      return {
        pmid,
        title,
        authors,
        journal,
        pubDate,
        abstract,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}`,
      };
    });

    res.json({ results });
  } catch (error: any) {
    console.error("Error fetching PubMed records:", error);
    res.status(500).json({ error: error.message || "Failed to fetch medical literature" });
  }
});

// 3. Batch Screening of papers
app.post("/api/gemini/screen-papers", async (req, res) => {
  try {
    const { papers, objective, inclusionCriteria, exclusionCriteria } = req.body;
    if (!papers || !Array.isArray(papers)) {
      return res.status(400).json({ error: "An array of papers is required" });
    }

    const ai = getAI();
    const prompt = `You are a clinical trials screening expert. You are evaluating literature for a systematic review with the following parameters:
Objective: "${objective}"
Inclusion Criteria: "${inclusionCriteria}"
Exclusion Criteria: "${exclusionCriteria}"

For each of the following ${papers.length} papers, decide whether they should be INCLUDED or EXCLUDED from the systematic review.
Also provide a 1-sentence rigorous scientific justification and a Relevance Score (0 to 100) based on how perfectly it fits the target clinical trial guidelines.

Papers to evaluate:
${papers
  .map(
    (p, i) => `--- PAPER #${i + 1} ---
PMID: ${p.pmid}
Title: ${p.title}
Abstract: ${p.abstract}`
  )
  .join("\n\n")}

Return a JSON object containing an array matching each paper by its PMID. Keep your decisions clinical and objective.
Format:
{
  "decisions": [
    {
      "pmid": "123456",
      "included": true,
      "reason": "Meets criteria as a randomized controlled trial investigating CBT-I in older patients (aged 65+) with objective sleep measures.",
      "relevanceScore": 95
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["decisions"],
          properties: {
            decisions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["pmid", "included", "reason", "relevanceScore"],
                properties: {
                  pmid: { type: Type.STRING },
                  included: { type: Type.BOOLEAN },
                  reason: { type: Type.STRING },
                  relevanceScore: { type: Type.INTEGER },
                },
              },
            },
          },
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Error screening papers:", error);
    res.status(500).json({ error: error.message || "Failed to screen clinical publications" });
  }
});

// 4. Extract PICO data for an included paper
app.post("/api/gemini/extract-pico", async (req, res) => {
  try {
    const { paper, title } = req.body;
    if (!paper) {
      return res.status(400).json({ error: "Paper object is required" });
    }

    const ai = getAI();
    const prompt = `You are an expert clinical data extractor for systematic reviews and meta-analyses.
Review Scope Title: "${title}"

Extract detailed PICO (Population, Intervention, Comparison, Outcome) details, along with methodology traits, sample sizes, and a rigorous risk-of-bias/quality appraisal based on the Cochrane Risk of Bias tool.

Paper Details:
PMID: ${paper.pmid}
Title: ${paper.title}
Journal: ${paper.journal} (${paper.pubDate})
Abstract: ${paper.abstract}

Extract precisely and return in this JSON format:
{
  "population": "Demographics, ages, clinical condition, sample description...",
  "intervention": "The active treatment, protocol details, duration, frequency...",
  "comparison": "The control group, placebo, active control, or standard care...",
  "outcome": "Primary and secondary sleep/clinical metrics evaluated and key results...",
  "studyDesign": "e.g., Randomized Controlled Trial, Cohort Study, Non-randomized trial, Case-control...",
  "sampleSize": "e.g., 148 participants (74 intervention, 74 control)",
  "biasAssessment": "Low" | "Medium" | "High",
  "biasJustification": "Cochrane RoB assessment: 1-2 sentence scientific justification regarding selection, performance, detection or attrition bias risks evident in abstract...",
  "keyFindings": "Direct summary of findings (e.g. CBT-I resulted in significant reduction in sleep onset latency vs active control)..."
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "population",
            "intervention",
            "comparison",
            "outcome",
            "studyDesign",
            "sampleSize",
            "biasAssessment",
            "biasJustification",
            "keyFindings",
          ],
          properties: {
            population: { type: Type.STRING },
            intervention: { type: Type.STRING },
            comparison: { type: Type.STRING },
            outcome: { type: Type.STRING },
            studyDesign: { type: Type.STRING },
            sampleSize: { type: Type.STRING },
            biasAssessment: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
            biasJustification: { type: Type.STRING },
            keyFindings: { type: Type.STRING },
          },
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Error extracting PICO data:", error);
    res.status(500).json({ error: error.message || "Failed to extract structured data from paper" });
  }
});

// 5. Synthesize report and generate PRISMA data
app.post("/api/gemini/synthesize", async (req, res) => {
  try {
    const { title, objective, inclusionCriteria, exclusionCriteria, targetJournal, targetWordCount, selectedPapers, allPapersCount } = req.body;
    if (!selectedPapers || !Array.isArray(selectedPapers) || selectedPapers.length === 0) {
      return res.status(400).json({ error: "At least one selected paper with PICO extraction is required for synthesis" });
    }

    const ai = getAI();
    const papersDescription = selectedPapers
      .map(
        (p, idx) => `--- STUDY #${idx + 1} ---
Title: ${p.title}
PMID: ${p.pmid}
Authors: ${p.authors}
Journal: ${p.journal} (${p.pubDate})
Study Design: ${p.pico?.studyDesign}
Sample Size: ${p.pico?.sampleSize}
Population: ${p.pico?.population}
Intervention: ${p.pico?.intervention}
Comparison: ${p.pico?.comparison}
Outcome/Findings: ${p.pico?.outcome}
Risk of Bias: ${p.pico?.biasAssessment} (${p.pico?.biasJustification})
Key Findings: ${p.pico?.keyFindings}`
      )
      .join("\n\n");

    const prompt = `You are a world-class academic writing assistant specializing in systematic reviews (such as Cochrane Reviews).
Title of Review: "${title}"
Objective: "${objective}"
Inclusion Criteria: "${inclusionCriteria}"
Exclusion Criteria: "${exclusionCriteria}"

Target Journal for Submission: "${targetJournal || 'A Reputable Academic Medical Journal'}"
Target Word Count: "${targetWordCount || '3000 words'}"

Synthesize the findings from the following ${selectedPapers.length} included clinical trials into a highly rigorous, academic, publication-ready Systematic Review Report.

Included Studies Evidence Base:
${papersDescription}

Write a comprehensive report structured in the standard academic IMRaD (Introduction, Methods, Results, and Discussion) format using Markdown:
1. Title Page Headers (including Target Journal: "${targetJournal || 'A Reputable Academic Medical Journal'}", Target Word Count: "${targetWordCount || '3000 words'}", Title, Objective, Authors, and PICO Research Question).
2. Abstract: A structured abstract summarizing Background, Methods, Results, and Discussion.
3. Introduction:
   - Detailed Clinical Background and Significance.
   - Formulated Clinical Hypothesis and Objective.
   - The PICO Frame (Population/Problem, Intervention, Comparison/Control, Outcome) explicitly delineated in a clean sub-section.
4. Methods:
   - Search Strategy (documenting PubMed/MEDLINE sweeps, database settings, queries).
   - Inclusion and Exclusion Criteria mapped clearly (e.g. study designs, patient specifications, intervention constraints).
   - Study Selection Process (describing screening phases corresponding to the PRISMA workflow).
   - Data Extraction protocol and Risk of Bias assessment methodology.
5. Results:
   - PRISMA Selection Workflow Narrative (quantifying identification, screening, exclusion, and inclusion).
   - Study Characteristics Table: An elegant Markdown table representing Authors (Year), Study Design, Sample Size, Population (P), Intervention (I), Comparison (C), Outcome/Findings (O), and Risk of Bias Assessment.
   - Synthesis of Outcomes (Narrative review segmented by core clinical/therapeutic themes, detailing comparative clinical outcomes, sleep efficiency/quality, or specific intervention endpoints with statistical references).
   - Quality and Risk of Bias Appraisal Synthesis across all included studies.
6. Discussion:
   - Principal Findings and clinical interpretation.
   - Strengths and Limitations of the review (addressing sample sizes, study heterogeneity, and clinical gaps).
   - Clinical Practice & Healthcare Policy Implications.
   - Future Research Directions and Conclusions.
7. References / Bibliography: A complete, formally structured citation bibliography list mapping all included studies with PMIDs, authors, and journals.

Submission Guidelines Compliance Instructions:
- Compose this document specifically targeting the submission style, tone, and guidelines of the journal: "${targetJournal || 'A Reputable Academic Medical Journal'}". Use appropriate formal scientific language, structural formatting, and standard nomenclature.
- Strictly adhere to the requested length: "${targetWordCount || '3000 words'}". Ensure the narrative is comprehensive, thoroughly elaborating on comparative patient cohorts, intervention protocols, and sleep efficiency or clinical outcome metrics.
- INTEGRATE EXPLICIT IN-TEXT CITATIONS (e.g., McCrae et al. (2019), Rybarczyk et al. (2020)) throughout your clinical background, methodology, results, and discussion. Every paper in the evidence base must be cited in the text at least once.
- Ensure the resulting Markdown file is entirely complete, polished, and directly SUBMITTABLE for peer review. Do not use placeholders or generic commentary. Ensure that PICO definitions are explicitly mapped and integrated into the fabric of the IMRaD report.

At the very end, generate a structured PRISMA flowchart data breakdown of counts:
- Total records identified: ${allPapersCount}
- Records screened: ${allPapersCount}
- Records excluded: ${allPapersCount - selectedPapers.length}
- Full-text reports assessed for eligibility: ${selectedPapers.length}
- Full-text reports excluded: 0
- Studies included in review: ${selectedPapers.length}

Format the response strictly in JSON:
{
  "report": "Complete formatted Markdown report here...",
  "prisma": {
    "identified": ${allPapersCount},
    "screened": ${allPapersCount},
    "excluded": ${allPapersCount - selectedPapers.length},
    "fullTextAssessed": ${selectedPapers.length},
    "fullTextExcluded": 0,
    "included": ${selectedPapers.length}
  }
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["report", "prisma"],
          properties: {
            report: { type: Type.STRING },
            prisma: {
              type: Type.OBJECT,
              required: ["identified", "screened", "excluded", "fullTextAssessed", "fullTextExcluded", "included"],
              properties: {
                identified: { type: Type.INTEGER },
                screened: { type: Type.INTEGER },
                excluded: { type: Type.INTEGER },
                fullTextAssessed: { type: Type.INTEGER },
                fullTextExcluded: { type: Type.INTEGER },
                included: { type: Type.INTEGER },
              },
            },
          },
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Error synthesizing findings:", error);
    res.status(500).json({ error: error.message || "Failed to synthesize systematic review report" });
  }
});

// Serve Vite dev server or production build
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
