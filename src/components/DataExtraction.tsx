import React, { useState } from "react";
import { SystematicReviewProject, PubMedPaper, PICOData } from "../types";
import { Sparkles, Loader2, Heart, ShieldCheck, CheckSquare, Layers, HelpCircle, FileSpreadsheet, ShieldAlert } from "lucide-react";

interface DataExtractionProps {
  project: SystematicReviewProject;
  onUpdateProject: (proj: SystematicReviewProject) => void;
}

export default function DataExtraction({ project, onUpdateProject }: DataExtractionProps) {
  const includedPapers = project.papers.filter((p) => p.screenDecision?.included === true);
  const [selectedPmid, setSelectedPmid] = useState<string | null>(includedPapers[0]?.pmid || null);
  const [isExtracting, setIsExtracting] = useState(false);

  // Fallback to first if selected isn't in list anymore
  const activePaper = includedPapers.find((p) => p.pmid === selectedPmid) || includedPapers[0] || null;

  const handleExtractPICO = async (pmid: string) => {
    const paper = includedPapers.find((p) => p.pmid === pmid);
    if (!paper) return;

    setIsExtracting(true);
    try {
      const response = await fetch("/api/gemini/extract-pico", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paper, title: project.title }),
      });

      if (!response.ok) {
        throw new Error("PICO data extraction request failed.");
      }

      const extractedPico: PICOData = await response.json();

      const updatedPapers = project.papers.map((p) => {
        if (p.pmid === pmid) {
          return { ...p, pico: extractedPico };
        }
        return p;
      });

      onUpdateProject({
        ...project,
        papers: updatedPapers,
        updatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error(error);
      alert(`Extraction Failed: ${error.message || "Unknown server error."}`);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFieldChange = (field: keyof PICOData, value: string) => {
    if (!activePaper || !activePaper.pico) return;

    const updatedPico = { ...activePaper.pico, [field]: value };
    const updatedPapers = project.papers.map((p) => {
      if (p.pmid === activePaper.pmid) {
        return { ...p, pico: updatedPico };
      }
      return p;
    });

    onUpdateProject({
      ...project,
      papers: updatedPapers,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="bg-white border border-slate-100 p-5 rounded-xl shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
          <Layers className="h-4.5 w-4.5 text-teal-600" />
          PICO Characteristics & Quality Extraction
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Extract demographics, therapeutic protocols, controls, endpoints, and bias parameters for included literature.
        </p>
      </div>

      {includedPapers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 p-12 text-center text-slate-400 shadow-2xs">
          <ShieldAlert className="h-12 w-12 mx-auto mb-3 text-slate-300" />
          <h3 className="text-sm font-semibold text-slate-700">No Included Trials</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            There are no papers marked as "Included" in your evidence base yet. Please screen your fetched literature on the "Screen Literature" tab.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Dual-pane: Left List of Included Papers */}
          <div className="lg:col-span-4 bg-white border border-slate-100 rounded-xl overflow-hidden shadow-2xs h-[520px] flex flex-col">
            <div className="p-3 bg-slate-50/40 border-b border-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-between">
              <span>Included Clinical Trials ({includedPapers.length})</span>
              <span className="text-[10px] text-slate-400 font-mono">Data State</span>
            </div>

            <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
              {includedPapers.map((paper) => {
                const isSelected = paper.pmid === selectedPmid;
                const hasPico = !!paper.pico;

                return (
                  <div
                    key={paper.pmid}
                    onClick={() => setSelectedPmid(paper.pmid)}
                    className={`p-3.5 cursor-pointer text-left transition-colors relative ${
                      isSelected ? "bg-teal-50/10 border-l-3 border-teal-600" : "hover:bg-slate-50/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[9px] font-mono font-bold text-slate-400">
                        PMID: {paper.pmid}
                      </span>
                      {hasPico ? (
                        <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-sm flex items-center gap-0.5">
                          ✓ PICO READY
                        </span>
                      ) : (
                        <span className="text-[9px] bg-amber-50 text-amber-800 px-1.5 py-0.2 rounded-sm font-semibold">
                          UNEXTRACTED
                        </span>
                      )}
                    </div>

                    <h4 className="text-[11px] font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                      {paper.title}
                    </h4>

                    <p className="text-[10px] text-slate-400 truncate mt-1">
                      {paper.journal} ({paper.pubDate})
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dual-pane: Right PICO Dashboard */}
          <div className="lg:col-span-8 bg-white border border-slate-100 rounded-xl p-5 shadow-2xs h-[520px] overflow-y-auto">
            {activePaper ? (
              <div className="space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-sm">
                    PMID: {activePaper.pmid}
                  </span>
                  <h3 className="text-sm font-bold text-slate-800 leading-snug mt-1">
                    {activePaper.title}
                  </h3>
                </div>

                {activePaper.pico ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Population */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Population (P)</label>
                      <textarea
                        value={activePaper.pico.population}
                        onChange={(e) => handleFieldChange("population", e.target.value)}
                        rows={2}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 leading-relaxed font-medium"
                      />
                    </div>

                    {/* Intervention */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Intervention (I)</label>
                      <textarea
                        value={activePaper.pico.intervention}
                        onChange={(e) => handleFieldChange("intervention", e.target.value)}
                        rows={2}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 leading-relaxed font-medium"
                      />
                    </div>

                    {/* Comparison */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Comparison (C)</label>
                      <textarea
                        value={activePaper.pico.comparison}
                        onChange={(e) => handleFieldChange("comparison", e.target.value)}
                        rows={2}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 leading-relaxed font-medium"
                      />
                    </div>

                    {/* Outcome */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Outcome (O)</label>
                      <textarea
                        value={activePaper.pico.outcome}
                        onChange={(e) => handleFieldChange("outcome", e.target.value)}
                        rows={2}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 leading-relaxed font-medium"
                      />
                    </div>

                    {/* Design */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Study Design</label>
                      <input
                        type="text"
                        value={activePaper.pico.studyDesign}
                        onChange={(e) => handleFieldChange("studyDesign", e.target.value)}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium"
                      />
                    </div>

                    {/* Sample Size */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Sample Size</label>
                      <input
                        type="text"
                        value={activePaper.pico.sampleSize}
                        onChange={(e) => handleFieldChange("sampleSize", e.target.value)}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium"
                      />
                    </div>

                    {/* Key Findings - full span */}
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Key Findings Summary</label>
                      <textarea
                        value={activePaper.pico.keyFindings}
                        onChange={(e) => handleFieldChange("keyFindings", e.target.value)}
                        rows={3}
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 leading-relaxed font-medium"
                      />
                    </div>

                    {/* Bias Assessment Header */}
                    <div className="md:col-span-2 pt-3 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Risk of Bias (Cochrane Quality Appraisal)</label>
                        <div className="flex items-center gap-1.5">
                          {(["Low", "Medium", "High"] as const).map((level) => (
                            <button
                              key={level}
                              onClick={() => handleFieldChange("biasAssessment", level)}
                              className={`px-3 py-1 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                                activePaper.pico?.biasAssessment === level
                                  ? level === "Low"
                                    ? "bg-emerald-600 text-white"
                                    : level === "Medium"
                                    ? "bg-amber-500 text-white"
                                    : "bg-rose-600 text-white"
                                  : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              {level}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex-1 space-y-1 md:max-w-md">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Bias Rating Justification</label>
                        <input
                          type="text"
                          value={activePaper.pico.biasJustification}
                          onChange={(e) => handleFieldChange("biasJustification", e.target.value)}
                          className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 font-medium"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-20 bg-slate-50/50 rounded-xl border border-slate-100 space-y-4">
                    <Heart className="h-10 w-10 text-slate-300 mx-auto animate-pulse" />
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700">PICO Data Not Extracted</h4>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-0.5 leading-relaxed">
                        Use Gemini's clinical data extraction pipeline to read the abstract and parse trials into structured study characteristics on the fly.
                      </p>
                    </div>

                    <button
                      onClick={() => handleExtractPICO(activePaper.pmid)}
                      disabled={isExtracting}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      {isExtracting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Extracting Clinical Data...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Auto-Extract PICO Data
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-24 text-slate-400">
                <FileSpreadsheet className="h-10 w-10 mx-auto mb-2 text-slate-200" />
                <p className="text-xs font-medium">Select an included paper to review or extract characteristics.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
