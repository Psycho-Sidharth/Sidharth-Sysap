import React, { useState } from "react";
import { SystematicReviewProject } from "../types";
import { Plus, Trash2, FolderPlus, HelpCircle, FileSpreadsheet, Layers } from "lucide-react";

interface ProjectSelectionProps {
  projects: SystematicReviewProject[];
  currentProjectId: string | null;
  onSelectProject: (id: string) => void;
  onCreateProject: (title: string, criteria: string, targetJournal?: string, targetWordCount?: string) => void;
  onDeleteProject: (id: string) => void;
  isGenerating: boolean;
}

export default function ProjectSelection({
  projects,
  currentProjectId,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  isGenerating
}: ProjectSelectionProps) {
  const [newTitle, setNewTitle] = useState("");
  const [newCriteria, setNewCriteria] = useState("");
  const [targetJournal, setTargetJournal] = useState("");
  const [targetWordCount, setTargetWordCount] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateProject(newTitle, newCriteria, targetJournal, targetWordCount);
    setNewTitle("");
    setNewCriteria("");
    setTargetJournal("");
    setTargetWordCount("");
    setShowCreateModal(false);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
      <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <Layers className="h-5 w-5 text-teal-600" />
            Systematic Review Projects
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select or create a research campaign to begin structured clinical literature analysis.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors shadow-xs"
        >
          <Plus className="h-4 w-4" />
          New Systematic Review
        </button>
      </div>

      <div className="p-5">
        {projects.length === 0 ? (
          <div className="text-center py-12">
            <FolderPlus className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-medium text-slate-700">No Projects Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Create your first systematic review campaign to search, extract, and synthesize PubMed clinical outcomes.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => {
              const isSelected = proj.id === currentProjectId;
              const hasReport = !!proj.report;
              const includedCount = proj.papers.filter((p) => p.screenDecision?.included).length;

              return (
                <div
                  key={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  className={`relative p-5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? "border-teal-500 bg-teal-50/20 shadow-xs"
                      : "border-slate-100 bg-white hover:border-slate-200 hover:shadow-xs"
                  }`}
                >
                  <div className="flex justify-between items-start gap-4 mb-2">
                    <h3 className="text-sm font-semibold text-slate-800 line-clamp-1 pr-6">
                      {proj.title}
                    </h3>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Are you sure you want to delete the research campaign "${proj.title}"?`)) {
                          onDeleteProject(proj.id);
                        }
                      }}
                      className="absolute top-4 right-4 p-1 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded transition-colors"
                      title="Delete Campaign"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {(proj.targetJournal || proj.targetWordCount) && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {proj.targetJournal && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-100/50">
                          Journal: {proj.targetJournal}
                        </span>
                      )}
                      {proj.targetWordCount && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100/50">
                          Limit: {proj.targetWordCount}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                    {proj.objective || "No research objective formulated yet."}
                  </p>

                  <div className="flex items-center gap-3 border-t border-slate-50 pt-3 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1">
                      <FileSpreadsheet className="h-3.5 w-3.5 text-teal-600" />
                      {proj.papers.length} Papers Found
                    </span>
                    <span className="h-1 w-1 bg-slate-300 rounded-full" />
                    <span>
                      {includedCount} Screened In
                    </span>
                    {hasReport && (
                      <>
                        <span className="h-1 w-1 bg-slate-300 rounded-full" />
                        <span className="px-1.5 py-0.5 bg-teal-100 text-teal-800 rounded font-semibold text-[10px]">
                          REPORT READY
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-base font-semibold text-slate-800">
                Create New Research Campaign
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Set up a title and clinical parameters to auto-generate PubMed search strategies.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Research Review Title (or Question) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Efficacy of Cognitive Behavioral Therapy for Insomnia in Older Adults"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 placeholder-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                  Custom Review Guidelines / Context
                  <HelpCircle className="h-3 w-3 text-slate-400" title="Optional details on target populations, specific drugs or comparative metrics." />
                </label>
                <textarea
                  placeholder="e.g. Focus on RCTs from 2015-present. Highlight digital CBT-I and compare with Zolpidem pharmacotherapy where available."
                  value={newCriteria}
                  onChange={(e) => setNewCriteria(e.target.value)}
                  rows={3}
                  className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 placeholder-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Journal Name (Format & Style)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. The Lancet, JAMA, Nature"
                    value={targetJournal}
                    onChange={(e) => setTargetJournal(e.target.value)}
                    className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 placeholder-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Word Count
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 3000 words"
                    value={targetWordCount}
                    onChange={(e) => setTargetWordCount(e.target.value)}
                    className="w-full text-sm px-3.5 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500 placeholder-slate-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 mt-5">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="px-4 py-2 bg-teal-600 text-white hover:bg-teal-700 rounded-lg text-sm font-medium transition-colors shadow-xs disabled:opacity-50"
                >
                  {isGenerating ? "Analyzing..." : "Initialize Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
