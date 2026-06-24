import React, { useState } from "react";
import { SystematicReviewProject, PubMedPaper, SearchQuery } from "../types";
import { Search, Loader2, Database, ShieldCheck, CheckCircle2, AlertTriangle, Play, HelpCircle, FileText, ChevronRight } from "lucide-react";

interface SearchTermGeneratorProps {
  project: SystematicReviewProject;
  onUpdateProject: (proj: SystematicReviewProject) => void;
}

export default function SearchTermGenerator({ project, onUpdateProject }: SearchTermGeneratorProps) {
  const [activeQueryId, setActiveQueryId] = useState<string>(project.queries[0]?.id || "");
  const [customQueryText, setCustomQueryText] = useState<string>(project.queries[0]?.query || "");
  const [searchLimit, setSearchLimit] = useState<number>(20);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);

  const handleQueryChange = (id: string) => {
    setActiveQueryId(id);
    const selected = project.queries.find((q) => q.id === id);
    if (selected) {
      setCustomQueryText(selected.query);
    }
  };

  const handleRunPubMedSearch = async () => {
    if (!customQueryText.trim()) return;
    setIsSearching(true);
    setSearchFeedback("Connecting to NCBI PubMed Gateway...");

    try {
      const response = await fetch("/api/pubmed/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: customQueryText, limit: searchLimit }),
      });

      if (!response.ok) {
        throw new Error("NCBI Search Gateway failed to return clinical records.");
      }

      setSearchFeedback("Parsing XML literature streams & abstracts...");
      const data = await response.json();
      const results: PubMedPaper[] = data.results || [];

      if (results.length === 0) {
        setSearchFeedback("Search completed. Zero matching clinical records identified.");
        setIsSearching(false);
        return;
      }

      // Merge results with existing papers in project (prevent duplicates by pmid)
      const existingPmids = new Set(project.papers.map((p) => p.pmid));
      const newPapers = [...project.papers];
      let addedCount = 0;

      results.forEach((paper) => {
        if (!existingPmids.has(paper.pmid)) {
          newPapers.push(paper);
          addedCount++;
        }
      });

      // Update project queries with result counts
      const updatedQueries = project.queries.map((q) => {
        if (q.id === activeQueryId) {
          return { ...q, estimatedResults: results.length };
        }
        return q;
      });

      const updatedProject: SystematicReviewProject = {
        ...project,
        queries: updatedQueries,
        papers: newPapers,
        updatedAt: new Date().toISOString(),
      };

      onUpdateProject(updatedProject);
      setSearchFeedback(
        `Search Complete. Successfully retrieved ${results.length} papers. Added ${addedCount} new unique records to your evidence database.`
      );
    } catch (error: any) {
      console.error(error);
      setSearchFeedback(`Error: ${error.message || "PubMed connection lost."}`);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Parameters & Parameters Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Objectives / Inclusion Criteria column */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-100 p-5 space-y-4 shadow-2xs">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 pb-2.5 border-b border-slate-100">
            <ShieldCheck className="h-4.5 w-4.5 text-teal-600" />
            Clinical Protocol Boundaries
          </h3>

          <div>
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">
              Systematic Objective
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed bg-slate-50/50 p-2.5 rounded-lg border border-slate-100/50">
              {project.objective}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Inclusion Criteria
            </h4>
            <div className="text-[11px] text-slate-500 leading-relaxed bg-emerald-50/10 border border-emerald-500/10 p-2.5 rounded-lg whitespace-pre-line">
              {project.inclusionCriteria}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              Exclusion Criteria
            </h4>
            <div className="text-[11px] text-slate-500 leading-relaxed bg-amber-50/10 border border-amber-500/10 p-2.5 rounded-lg whitespace-pre-line">
              {project.exclusionCriteria}
            </div>
          </div>
        </div>

        {/* PubMed Query Interface Column */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 p-5 space-y-4 shadow-2xs">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5 pb-2.5 border-b border-slate-100">
            <Database className="h-4.5 w-4.5 text-teal-600" />
            PubMed Literature Query Orchestrator
          </h3>

          {/* Selector of generated query profiles */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-600">
              Select AI-Formulated Search Queries (Generated based on review title)
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {project.queries.map((q, idx) => (
                <div
                  key={q.id}
                  onClick={() => handleQueryChange(q.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    activeQueryId === q.id
                      ? "border-teal-500 bg-teal-50/25"
                      : "border-slate-100 bg-slate-50/30 hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                      Query #{idx + 1}
                    </span>
                    {q.estimatedResults !== undefined && (
                      <span className="text-[10px] bg-teal-100 text-teal-800 px-1.5 py-0.2 rounded-full font-semibold">
                        {q.estimatedResults} hits
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium line-clamp-2">
                    {q.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Active search edit box */}
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">
                PubMed Query Syntax (MeSH and Abstract tag compatible)
              </label>
              <span className="text-[10px] text-slate-400 font-mono">
                PubMed Gateway Interface
              </span>
            </div>
            <textarea
              rows={4}
              value={customQueryText}
              onChange={(e) => setCustomQueryText(e.target.value)}
              className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 text-slate-700 leading-relaxed shadow-inner"
              placeholder="e.g. (Insomnia[Mesh] OR insomnia[tiab]) AND Cognitive Behavioral Therapy[Mesh]"
            />
          </div>

          {/* Search triggers */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Fetch limit:</span>
              <select
                value={searchLimit}
                onChange={(e) => setSearchLimit(Number(e.target.value))}
                className="text-xs border border-slate-200 rounded-lg p-1.5 focus:outline-none focus:border-teal-500 text-slate-600 font-medium"
              >
                <option value={10}>10 records</option>
                <option value={20}>20 records</option>
                <option value={50}>50 records</option>
              </select>
            </div>

            <button
              onClick={handleRunPubMedSearch}
              disabled={isSearching || !customQueryText.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              {isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Querying NCBI E-utilities...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Search and Import PubMed Literature
                </>
              )}
            </button>
          </div>

          {/* Live Search status feedback */}
          {searchFeedback && (
            <div className="p-3 bg-slate-50/50 rounded-lg border border-slate-100 text-xs text-slate-600 leading-relaxed flex items-start gap-2 animate-in fade-in duration-200">
              <Play className="h-3.5 w-3.5 text-teal-600 mt-0.5 fill-teal-600" />
              <span>{searchFeedback}</span>
            </div>
          )}
        </div>
      </div>

      {/* Imported Publications list */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden shadow-2xs">
        <div className="p-4 bg-slate-50/30 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <FileText className="h-4.5 w-4.5 text-teal-600" />
            Imported Evidence Base ({project.papers.length} publications cached)
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            Clinical Repository
          </span>
        </div>

        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {project.papers.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Database className="h-10 w-10 mx-auto mb-2 text-slate-200" />
              <p className="text-xs font-medium">No medical papers imported yet.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Use the query builder above to fetch articles from PubMed.</p>
            </div>
          ) : (
            project.papers.map((paper, idx) => (
              <div key={paper.pmid} className="p-4 hover:bg-slate-50/40 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-sm">
                        PMID: {paper.pmid}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {paper.journal} — {paper.pubDate}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-800">
                      {idx + 1}. {paper.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium">
                      {paper.authors}
                    </p>
                  </div>
                  <a
                    href={paper.url}
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="text-[10px] text-teal-600 hover:underline font-bold whitespace-nowrap flex items-center gap-0.5"
                  >
                    PubMed Link <ChevronRight className="h-3 w-3" />
                  </a>
                </div>

                <details className="mt-2 group">
                  <summary className="text-[11px] text-teal-600 hover:text-teal-700 cursor-pointer font-bold list-none flex items-center gap-1">
                    <span className="group-open:hidden">▶ Show Abstract</span>
                    <span className="hidden group-open:inline">▼ Hide Abstract</span>
                  </summary>
                  <p className="text-[11px] text-slate-500 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100 mt-1.5 font-medium whitespace-pre-line">
                    {paper.abstract}
                  </p>
                </details>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
