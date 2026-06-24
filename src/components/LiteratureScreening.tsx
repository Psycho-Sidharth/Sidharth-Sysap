import React, { useState } from "react";
import { SystematicReviewProject, PubMedPaper } from "../types";
import { Sparkles, Loader2, Check, X, ShieldAlert, FileSearch, Filter, ThumbsUp, ThumbsDown, AlertCircle } from "lucide-react";

interface LiteratureScreeningProps {
  project: SystematicReviewProject;
  onUpdateProject: (proj: SystematicReviewProject) => void;
}

export default function LiteratureScreening({ project, onUpdateProject }: LiteratureScreeningProps) {
  const [selectedPmid, setSelectedPmid] = useState<string | null>(project.papers[0]?.pmid || null);
  const [isScreening, setIsScreening] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "included" | "excluded" | "unscreened">("all");

  const selectedPaper = project.papers.find((p) => p.pmid === selectedPmid) || project.papers[0] || null;

  // Filter papers list based on tab
  const filteredPapers = project.papers.filter((p) => {
    if (activeFilter === "included") return p.screenDecision?.included === true;
    if (activeFilter === "excluded") return p.screenDecision?.included === false;
    if (activeFilter === "unscreened") return !p.screenDecision;
    return true;
  });

  const handleManualScreen = (pmid: string, included: boolean, reason: string = "Manually screened by primary researcher.") => {
    const updatedPapers = project.papers.map((p) => {
      if (p.pmid === pmid) {
        return {
          ...p,
          screenDecision: {
            included,
            reason,
          },
          relevanceScore: p.relevanceScore !== undefined ? p.relevanceScore : (included ? 90 : 30)
        };
      }
      return p;
    });

    onUpdateProject({
      ...project,
      papers: updatedPapers,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAIScreenAll = async () => {
    const unscreened = project.papers.filter((p) => !p.screenDecision);
    if (unscreened.length === 0) {
      alert("All current literature has already been screened. Adjust selections manually if needed.");
      return;
    }

    setIsScreening(true);
    try {
      // Chunk requests if there are too many (e.g., more than 15) to prevent token limits
      const maxBatchSize = 10;
      const batchedUnscreened = unscreened.slice(0, maxBatchSize);

      const response = await fetch("/api/gemini/screen-papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          papers: batchedUnscreened,
          objective: project.objective,
          inclusionCriteria: project.inclusionCriteria,
          exclusionCriteria: project.exclusionCriteria,
        }),
      });

      if (!response.ok) {
        throw new Error("Gemini trial screening request failed.");
      }

      const data = await response.json();
      const decisions: Array<{ pmid: string; included: boolean; reason: string; relevanceScore: number }> = data.decisions || [];

      const decisionMap = new Map(decisions.map((d) => [d.pmid, d]));

      const updatedPapers = project.papers.map((p) => {
        const match = decisionMap.get(p.pmid);
        if (match) {
          return {
            ...p,
            screenDecision: {
              included: match.included,
              reason: match.reason,
            },
            relevanceScore: match.relevanceScore,
          };
        }
        return p;
      });

      onUpdateProject({
        ...project,
        papers: updatedPapers,
        updatedAt: new Date().toISOString(),
      });

      if (unscreened.length > maxBatchSize) {
        alert(`Successfully screened first batch of ${maxBatchSize} papers. Please run again to screen the remaining papers.`);
      }
    } catch (error: any) {
      console.error(error);
      alert(`Screening Failed: ${error.message || "Unknown server error."}`);
    } finally {
      setIsScreening(false);
    }
  };

  const unscreenedCount = project.papers.filter((p) => !p.screenDecision).length;

  return (
    <div className="space-y-6">
      {/* Screening Panel Header actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-100 p-5 rounded-xl shadow-2xs">
        <div>
          <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Filter className="h-4.5 w-4.5 text-teal-600" />
            Literature Screening & Selection Center
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluate studies against the protocol's inclusion/exclusion criteria. Use AI to auto-screen the imported database.
          </p>
        </div>

        {unscreenedCount > 0 && (
          <button
            onClick={handleAIScreenAll}
            disabled={isScreening}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 disabled:from-slate-300 disabled:to-slate-300 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            {isScreening ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                AI Screening {unscreenedCount} Papers...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                AI Screen Unscreened Papers ({unscreenedCount})
              </>
            )}
          </button>
        )}
      </div>

      {project.papers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center text-slate-400 shadow-2xs">
          <FileSearch className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <h3 className="text-sm font-semibold text-slate-700">No Publications Imported</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Please navigate to the "Search & Retrieve" tab to run PubMed query sweeps and fetch candidate medical publications first.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Dual-pane: Left side list */}
          <div className="lg:col-span-5 bg-white border border-slate-100 rounded-xl overflow-hidden shadow-2xs flex flex-col h-[550px]">
            <div className="p-3 border-b border-slate-100 bg-slate-50/40 flex items-center gap-1.5 overflow-x-auto">
              {(["all", "unscreened", "included", "excluded"] as const).map((filter) => {
                const count = project.papers.filter((p) => {
                  if (filter === "included") return p.screenDecision?.included === true;
                  if (filter === "excluded") return p.screenDecision?.included === false;
                  if (filter === "unscreened") return !p.screenDecision;
                  return true;
                }).length;

                return (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize whitespace-nowrap transition-colors ${
                      activeFilter === filter
                        ? "bg-teal-600 text-white"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                    }`}
                  >
                    {filter} ({count})
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
              {filteredPapers.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <p className="text-xs font-medium">No publications match this filter.</p>
                </div>
              ) : (
                filteredPapers.map((paper) => {
                  const isSelected = paper.pmid === selectedPmid;
                  const score = paper.relevanceScore;
                  const decision = paper.screenDecision;

                  return (
                    <div
                      key={paper.pmid}
                      onClick={() => setSelectedPmid(paper.pmid)}
                      className={`p-3.5 cursor-pointer text-left transition-colors relative ${
                        isSelected ? "bg-teal-50/10 border-l-3 border-teal-600" : "hover:bg-slate-50/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[9px] font-mono font-bold text-slate-400 uppercase">
                          PMID: {paper.pmid}
                        </span>
                        
                        {/* Decision badge */}
                        {decision ? (
                          decision.included ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-sm">
                              <Check className="h-2.5 w-2.5" /> INCLUDED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[9px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.2 rounded-sm">
                              <X className="h-2.5 w-2.5" /> EXCLUDED
                            </span>
                          )
                        ) : (
                          <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-sm font-semibold animate-pulse">
                            PENDING
                          </span>
                        )}
                      </div>

                      <h4 className="text-[11px] font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                        {paper.title}
                      </h4>

                      <div className="flex items-center justify-between gap-4 mt-2 text-[10px] text-slate-400">
                        <span className="truncate max-w-[140px]">{paper.authors}</span>
                        {score !== undefined && (
                          <span
                            className={`font-mono font-bold ${
                              score >= 80 ? "text-emerald-600" : score >= 50 ? "text-amber-500" : "text-rose-500"
                            }`}
                          >
                            Fit Score: {score}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Dual-pane: Right side details */}
          <div className="lg:col-span-7 bg-white border border-slate-100 rounded-xl p-5 shadow-2xs h-[550px] overflow-y-auto space-y-4">
            {selectedPaper ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm">
                      PMID: {selectedPaper.pmid}
                    </span>
                    <h3 className="text-sm font-bold text-slate-800 leading-snug">
                      {selectedPaper.title}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                      {selectedPaper.authors} — <span className="font-semibold">{selectedPaper.journal}</span> ({selectedPaper.pubDate})
                    </p>
                  </div>
                </div>

                {/* Screening status and details */}
                <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Screening Disposition</span>
                    {selectedPaper.relevanceScore !== undefined && (
                      <span className="text-xs font-bold text-slate-600">
                        Protocol Relevancy Score:{" "}
                        <span
                          className={`font-mono ${
                            selectedPaper.relevanceScore >= 80
                              ? "text-emerald-600"
                              : selectedPaper.relevanceScore >= 50
                              ? "text-amber-500"
                              : "text-rose-500"
                          }`}
                        >
                          {selectedPaper.relevanceScore}%
                        </span>
                      </span>
                    )}
                  </div>

                  {selectedPaper.screenDecision ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5">
                        {selectedPaper.screenDecision.included ? (
                          <div className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-sm inline-flex items-center gap-1">
                            <Check className="h-3 w-3" /> Included in Evidence Base
                          </div>
                        ) : (
                          <div className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded-sm inline-flex items-center gap-1">
                            <X className="h-3 w-3" /> Excluded from Study
                          </div>
                        )}
                        <span className="text-[10px] text-slate-400 font-medium">AI Screening Review Completed</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed bg-white border border-slate-100/50 p-2.5 rounded-lg whitespace-pre-line font-medium">
                        <span className="font-bold text-slate-700">Justification: </span>
                        {selectedPaper.screenDecision.reason}
                      </p>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic bg-amber-50/15 border border-amber-500/10 p-3 rounded-lg flex items-start gap-1.5">
                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>This paper is pending clinical review. Use the auto-screening tool or set decision below to continue.</span>
                    </div>
                  )}

                  {/* Manual actions toggler */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100/50">
                    <span className="text-xs text-slate-600 font-semibold mr-2">Override Decision:</span>
                    <button
                      onClick={() => handleManualScreen(selectedPaper.pmid, true)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                        selectedPaper.screenDecision?.included === true
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Include
                    </button>
                    <button
                      onClick={() => handleManualScreen(selectedPaper.pmid, false)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                        selectedPaper.screenDecision?.included === false
                          ? "bg-rose-600 text-white"
                          : "bg-slate-50 border border-slate-200 text-slate-600 hover:bg-rose-50"
                      }`}
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                      Exclude
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Publication Abstract</h4>
                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 font-medium whitespace-pre-line select-text">
                    {selectedPaper.abstract}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-24 text-slate-400">
                <ShieldAlert className="h-10 w-10 mx-auto mb-2 text-slate-200" />
                <p className="text-xs font-medium">Select a paper from the panel to inspect clinical abstract.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
