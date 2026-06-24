import React, { useState } from "react";
import { SystematicReviewProject, PubMedPaper } from "../types";
import { Sparkles, Loader2, Download, ClipboardCopy, Layers, FileText, CheckCircle, Network, ArrowDown, Share2, HelpCircle, Quote, Check } from "lucide-react";

interface SynthesisReportProps {
  project: SystematicReviewProject;
  onUpdateProject: (proj: SystematicReviewProject) => void;
}

// Simple custom line-by-line Markdown to HTML renderer for publication reports
function CustomMarkdownRenderer({ text }: { text: string }) {
  if (!text) return null;

  const lines = text.split("\n");
  let inList = false;
  let listItems: string[] = [];
  let inTable = false;
  let tableHeaders: string[] = [];
  let tableRows: string[][] = [];

  const renderedElements: React.ReactNode[] = [];

  const flushList = (key: string) => {
    if (listItems.length > 0) {
      renderedElements.push(
        <ul key={`list-${key}`} className="list-disc pl-5 my-3 space-y-1 text-slate-600 text-xs leading-relaxed font-medium">
          {listItems.map((item, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: renderInline(item) }} />
          ))}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  };

  const flushTable = (key: string) => {
    if (tableHeaders.length > 0 || tableRows.length > 0) {
      renderedElements.push(
        <div key={`table-${key}`} className="overflow-x-auto my-4 rounded-lg border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {tableHeaders.map((h, idx) => (
                  <th key={idx} className="p-2.5 font-semibold text-slate-700 uppercase tracking-wider text-[10px]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {tableRows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-slate-50/50 transition-colors">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="p-2.5 text-slate-600 leading-relaxed font-medium" dangerouslySetInnerHTML={{ __html: renderInline(cell) }} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableHeaders = [];
      tableRows = [];
      inTable = false;
    }
  };

  const renderInline = (str: string) => {
    return str
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") // Bold
      .replace(/\*(.*?)\*/g, "<em>$1</em>") // Italic
      .replace(/`(.*?)`/g, "<code class='font-mono text-[10px] bg-slate-100 px-1 py-0.5 rounded text-rose-600'>$1</code>"); // Inline code
  };

  lines.forEach((line, lineIdx) => {
    const trimmedLine = line.trim();

    // Handle Table rows
    if (trimmedLine.startsWith("|")) {
      flushList(`flush-${lineIdx}`);
      const cells = trimmedLine
        .split("|")
        .map((c) => c.trim())
        .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);

      // Check if this is a divider row (e.g. | :--- | :--- |)
      const isDivider = cells.every((c) => c.startsWith(":") || c.startsWith("-") || c.endsWith("-"));

      if (isDivider) {
        // Just skip divider rows
        inTable = true;
      } else if (!inTable) {
        tableHeaders = cells;
        inTable = true;
      } else {
        tableRows.push(cells);
      }
      return;
    } else if (inTable) {
      flushTable(`flush-${lineIdx}`);
    }

    // Handle Headers
    if (trimmedLine.startsWith("# ")) {
      flushList(`h1-${lineIdx}`);
      renderedElements.push(
        <h1 key={lineIdx} className="text-lg font-bold text-slate-900 mt-6 mb-3 border-b border-slate-100 pb-1 flex items-center gap-2">
          {trimmedLine.replace("# ", "")}
        </h1>
      );
    } else if (trimmedLine.startsWith("## ")) {
      flushList(`h2-${lineIdx}`);
      renderedElements.push(
        <h2 key={lineIdx} className="text-sm font-semibold text-teal-800 mt-5 mb-2 flex items-center gap-1.5">
          {trimmedLine.replace("## ", "")}
        </h2>
      );
    } else if (trimmedLine.startsWith("### ")) {
      flushList(`h3-${lineIdx}`);
      renderedElements.push(
        <h3 key={lineIdx} className="text-xs font-bold text-slate-800 mt-4 mb-2">
          {trimmedLine.replace("### ", "")}
        </h3>
      );
    }
    // Handle Bullet points
    else if (trimmedLine.startsWith("* ") || trimmedLine.startsWith("- ")) {
      inList = true;
      const content = trimmedLine.replace(/^[\*\-]\s+/, "");
      listItems.push(content);
    } else {
      if (inList) {
        flushList(`para-${lineIdx}`);
      }

      if (trimmedLine === "") {
        return;
      }

      renderedElements.push(
        <p
          key={lineIdx}
          className="text-xs text-slate-600 leading-relaxed my-2.5 font-medium select-text"
          dangerouslySetInnerHTML={{ __html: renderInline(trimmedLine) }}
        />
      );
    }
  });

  // Final flushes
  flushList("final");
  flushTable("final");

  return <div className="prose max-w-none">{renderedElements}</div>;
}

function generateBibTeXKey(paper: PubMedPaper): string {
  const firstAuthor = paper.authors.split(",")[0]?.trim() || "Unknown";
  let lastName = firstAuthor.split(" ")[0]?.trim() || "Author";
  lastName = lastName.replace(/[^a-zA-Z0-9]/g, "");
  
  const yearMatch = paper.pubDate?.match(/\d{4}/);
  const year = yearMatch ? yearMatch[0] : "2026";
  
  return `${lastName}${year}_${paper.pmid}`;
}

function convertPapersToBibTeX(papers: PubMedPaper[]): string {
  if (papers.length === 0) {
    return "% No bibliography entries available.";
  }
  return papers.map((paper) => {
    const key = generateBibTeXKey(paper);
    
    const cleanTitle = paper.title.replace(/[{}]/g, "").replace(/"/g, '\\"');
    const cleanAuthors = paper.authors.replace(/"/g, '\\"');
    const cleanJournal = paper.journal.replace(/"/g, '\\"');
    
    const yearMatch = paper.pubDate?.match(/\d{4}/);
    const year = yearMatch ? yearMatch[0] : "2026";
    
    return `@article{${key},
  author  = {${cleanAuthors}},
  title   = {${cleanTitle}},
  journal = {${cleanJournal}},
  year    = {${year}},
  note    = {PMID: ${paper.pmid}},
  url     = {${paper.url}}
}`;
  }).join("\n\n");
}

export default function SynthesisReport({ project, onUpdateProject }: SynthesisReportProps) {
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [bibtexExportType, setBibtexExportType] = useState<"included" | "all">("included");
  const [isBibtexCopied, setIsBibtexCopied] = useState(false);
  const selectedPapers = project.papers.filter((p) => p.screenDecision?.included === true && !!p.pico);

  const handleSynthesizeReport = async () => {
    if (selectedPapers.length === 0) {
      alert("At least one paper must have completed PICO data extraction before synthesis can occur.");
      return;
    }

    setIsSynthesizing(true);
    try {
      const response = await fetch("/api/gemini/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: project.title,
          objective: project.objective,
          inclusionCriteria: project.inclusionCriteria,
          exclusionCriteria: project.exclusionCriteria,
          targetJournal: project.targetJournal,
          targetWordCount: project.targetWordCount,
          selectedPapers,
          allPapersCount: project.papers.length,
        }),
      });

      if (!response.ok) {
        throw new Error("Gemini narrative synthesis request failed.");
      }

      const data = await response.json();

      onUpdateProject({
        ...project,
        report: data.report,
        prismaData: data.prisma,
        updatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error(error);
      alert(`Synthesis Failed: ${error.message || "Unknown server error."}`);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleDownloadReport = () => {
    if (!project.report) return;
    const blob = new Blob([project.report], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${project.title.toLowerCase().replace(/\s+/g, "_")}_systematic_report.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyToClipboard = () => {
    if (!project.report) return;
    navigator.clipboard.writeText(project.report);
    alert("Systematic Review Report copied to clipboard!");
  };

  const handleDownloadCovidenceCsv = () => {
    // Covidence standard import format requires specific columns
    const headers = ["Title", "Authors", "Journal", "Year", "Volume", "Issue", "Pages", "Abstract", "PMID", "URL"];
    const rows = project.papers.map((p) => {
      // Get publication year
      const year = p.pubDate || "";
      const cleanedTitle = p.title.replace(/"/g, '""');
      const cleanedAuthors = p.authors.replace(/"/g, '""');
      const cleanedJournal = p.journal.replace(/"/g, '""');
      const cleanedAbstract = p.abstract.replace(/"/g, '""');

      return [
        `"${cleanedTitle}"`,
        `"${cleanedAuthors}"`,
        `"${cleanedJournal}"`,
        `"${year}"`,
        '""', // Volume
        '""', // Issue
        '""', // Pages
        `"${cleanedAbstract}"`,
        `"${p.pmid}"`,
        `"${p.url}"`,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${project.title.toLowerCase().replace(/\s+/g, "_")}_covidence_citations.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const papersToExport = bibtexExportType === "included" 
    ? project.papers.filter((p) => p.screenDecision?.included === true) 
    : project.papers;

  const handleCopyBibtex = () => {
    if (papersToExport.length === 0) {
      alert("No papers found matching the selected export filter.");
      return;
    }
    const bibtexString = convertPapersToBibTeX(papersToExport);
    navigator.clipboard.writeText(bibtexString);
    setIsBibtexCopied(true);
    setTimeout(() => setIsBibtexCopied(false), 2000);
  };

  const handleDownloadBibtex = () => {
    if (papersToExport.length === 0) {
      alert("No papers found matching the selected export filter.");
      return;
    }
    const bibtexString = convertPapersToBibTeX(papersToExport);
    const blob = new Blob([bibtexString], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${project.title.toLowerCase().replace(/\s+/g, "_")}_${bibtexExportType}_references.bib`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const prisma = project.prismaData || {
    identified: project.papers.length,
    screened: project.papers.length,
    excluded: project.papers.filter((p) => p.screenDecision && !p.screenDecision.included).length,
    fullTextAssessed: selectedPapers.length,
    fullTextExcluded: 0,
    included: selectedPapers.length,
  };

  return (
    <div className="space-y-6">
      {/* Overview & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100 p-5 rounded-xl shadow-2xs">
        <div>
          <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Layers className="h-4.5 w-4.5 text-teal-600" />
            Meta-Synthesis & PRISMA Report Dashboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Synthesize clinically extracted trials into a structured Cochrane-style evidence report and review citation mappings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {project.papers.length > 0 && (
            <button
              onClick={handleDownloadCovidenceCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              title="Export standard format compatible with Covidence import utility"
            >
              <Share2 className="h-3.5 w-3.5 text-orange-500" />
              Export to Covidence CSV
            </button>
          )}

          <button
            onClick={handleSynthesizeReport}
            disabled={isSynthesizing || selectedPapers.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer transition-all"
          >
            {isSynthesizing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Synthesizing Literature Base...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Synthesize Review Report ({selectedPapers.length} trials)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Synthesis warning for empty selected papers */}
      {selectedPapers.length === 0 && (
        <div className="p-4 bg-amber-50/15 border border-amber-500/10 rounded-xl text-xs text-slate-600 leading-relaxed flex items-start gap-2.5 shadow-2xs">
          <HelpCircle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Missing Synthesis Evidence Base:</span> You currently have 0 selected trials with fully extracted PICO characteristics. Please navigate to the <span className="font-semibold text-teal-700">Extract Data</span> tab, launch the "Auto-Extract PICO Data" on your included publications, and return here to generate the final systematic report.
          </div>
        </div>
      )}

      {/* Structured Content Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Report Viewport */}
        <div className="xl:col-span-8 bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-teal-600" />
              Qualitative Systematic Report Output
            </h3>

            {project.report && (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleCopyToClipboard}
                  className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-slate-50 rounded-md transition-colors"
                  title="Copy Report to Clipboard"
                >
                  <ClipboardCopy className="h-4 w-4" />
                </button>
                <button
                  onClick={handleDownloadReport}
                  className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-slate-50 rounded-md transition-colors"
                  title="Download Markdown Report"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="min-h-96 select-text space-y-4">
            {project.report && (project.targetJournal || project.targetWordCount) && (
              <div className="bg-teal-50/40 border border-teal-100 rounded-xl p-3 flex items-center justify-between text-xs font-semibold text-teal-800">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] text-teal-600 uppercase tracking-wider font-bold">SUBMISSION PROFILE</span>
                  <span className="text-slate-800 font-bold">
                    {project.targetJournal ? `Target: ${project.targetJournal}` : "No Target Journal set"}
                    {project.targetWordCount ? ` (${project.targetWordCount})` : ""}
                  </span>
                </div>
                <span className="bg-teal-100/80 text-teal-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  SUBMITTABLE MARKDOWN
                </span>
              </div>
            )}

            {project.report ? (
              <CustomMarkdownRenderer text={project.report} />
            ) : (
              <div className="text-center py-24 text-slate-400">
                <FileText className="h-12 w-12 text-slate-200 mx-auto mb-3" />
                <h4 className="text-xs font-semibold text-slate-700">No Systematic Synthesis Compiled</h4>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto mt-0.5 leading-relaxed">
                  Click "Synthesize Review Report" above to trigger Gemini's narrative synthesizer across all trial populations, interventions, and results.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Interactive PRISMA Flowchart & Citation Bibliography Export */}
        <div className="xl:col-span-4 space-y-6">
          {/* PRISMA Flow Diagram Checklist */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Network className="h-4 w-4 text-teal-600" />
              PRISMA Flow Diagram Checklist
            </h3>

            <div className="space-y-4 text-center">
              
              {/* Box 1: Identification */}
              <div className="bg-teal-50/20 border border-teal-600/10 rounded-xl p-3 max-w-xs mx-auto shadow-3xs">
                <div className="text-[9px] font-bold text-teal-800 uppercase tracking-widest">Identification</div>
                <div className="text-xs font-bold text-slate-800 mt-1">Records identified through PubMed Database</div>
                <div className="text-base font-bold font-mono text-teal-600 mt-0.5">n = {prisma.identified}</div>
              </div>

              <ArrowDown className="h-4 w-4 text-slate-300 mx-auto" />

              {/* Box 2: Screening */}
              <div className="bg-slate-50 border border-slate-200/50 rounded-xl p-3 max-w-xs mx-auto shadow-3xs relative">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Screening</div>
                <div className="text-xs font-bold text-slate-800 mt-1">Records screened (Title & Abstract)</div>
                <div className="text-base font-bold font-mono text-slate-700 mt-0.5">n = {prisma.screened}</div>
                
                {/* Exclusion arrow to the right */}
                <div className="absolute left-[92%] top-1/2 -translate-y-1/2 flex items-center">
                  <div className="h-0.5 w-6 bg-rose-200" />
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-1.5 text-left text-[9px] font-semibold text-rose-800 shadow-3xs max-w-[80px] leading-tight">
                    Excluded<br/>n = {prisma.excluded}
                  </div>
                </div>
              </div>

              <ArrowDown className="h-4 w-4 text-slate-300 mx-auto" />

              {/* Box 3: Eligibility */}
              <div className="bg-slate-50 border border-slate-200/50 rounded-xl p-3 max-w-xs mx-auto shadow-3xs relative">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Eligibility</div>
                <div className="text-xs font-bold text-slate-800 mt-1">Full-text reports assessed for suitability</div>
                <div className="text-base font-bold font-mono text-slate-700 mt-0.5">n = {prisma.fullTextAssessed}</div>

                {/* Exclusion arrow to the right */}
                <div className="absolute left-[92%] top-1/2 -translate-y-1/2 flex items-center">
                  <div className="h-0.5 w-6 bg-rose-200" />
                  <div className="bg-rose-50 border border-rose-200 rounded-lg p-1.5 text-left text-[9px] font-semibold text-rose-800 shadow-3xs max-w-[80px] leading-tight">
                    Excluded<br/>n = {prisma.fullTextExcluded}
                  </div>
                </div>
              </div>

              <ArrowDown className="h-4 w-4 text-slate-300 mx-auto" />

              {/* Box 4: Included */}
              <div className="bg-emerald-50/20 border border-emerald-600/10 rounded-xl p-3.5 max-w-xs mx-auto shadow-3xs">
                <div className="text-[9px] font-bold text-emerald-800 uppercase tracking-widest">Inclusion</div>
                <div className="text-xs font-bold text-slate-800 mt-1">Studies included in qualitative meta-synthesis</div>
                <div className="text-base font-bold font-mono text-emerald-600 mt-0.5">n = {prisma.included}</div>
              </div>

            </div>

            <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-500 leading-relaxed font-medium">
              <span className="font-bold text-slate-600">Standard Compliance:</span> PRISMA counts are mapped programmatically from search sweeps, screening deciders, and clinical inclusion boundaries. Excellent for insertion into final publication manuscripts.
            </div>
          </div>

          {/* BibTeX Bibliography Export Panel */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Quote className="h-4 w-4 text-teal-600" />
                Bibliography & Citations
              </h3>
              <span className="text-[10px] text-slate-400 font-mono font-bold">BibTeX Format</span>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Export review bibliography into standard BibTeX references compatible with EndNote, Zotero, Mendeley, and LaTeX.
              </p>

              {/* Filter selector */}
              <div className="bg-slate-50/50 p-2 border border-slate-100 rounded-lg flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 pl-1">Export Filter:</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setBibtexExportType("included")}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-colors ${
                      bibtexExportType === "included"
                        ? "bg-teal-600 text-white"
                        : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    Included ({project.papers.filter((p) => p.screenDecision?.included === true).length})
                  </button>
                  <button
                    onClick={() => setBibtexExportType("all")}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-colors ${
                      bibtexExportType === "all"
                        ? "bg-teal-600 text-white"
                        : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    All Swept ({project.papers.length})
                  </button>
                </div>
              </div>

              {/* Export Trigger Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleDownloadBibtex}
                  disabled={papersToExport.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-colors shadow-3xs"
                  title="Download bibliography file as .bib"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .bib
                </button>
                <button
                  onClick={handleCopyBibtex}
                  disabled={papersToExport.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 disabled:text-slate-400 text-slate-700 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                  title="Copy BibTeX text to clipboard"
                >
                  {isBibtexCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-3.5 w-3.5 text-slate-500" />
                      Copy BibTeX
                    </>
                  )}
                </button>
              </div>

              {/* Real-time Code Block Preview */}
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold">
                  <span>BIBTEX PREVIEW</span>
                  <span>{papersToExport.length} entry/entries</span>
                </div>
                <div className="bg-slate-950/95 text-teal-400 border border-slate-800 rounded-lg p-3 font-mono text-[10px] leading-normal max-h-48 overflow-y-auto select-all shadow-inner">
                  {papersToExport.length === 0 ? (
                    <span className="text-slate-500 italic">% No matching papers available to format.</span>
                  ) : (
                    <pre className="whitespace-pre-wrap">{convertPapersToBibTeX(papersToExport)}</pre>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
