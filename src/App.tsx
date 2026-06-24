import React, { useState, useEffect } from "react";
import { getProjects, saveProject, deleteProject } from "./utils/localDatabase";
import { SystematicReviewProject } from "./types";
import ProjectSelection from "./components/ProjectSelection";
import SearchTermGenerator from "./components/SearchTermGenerator";
import LiteratureScreening from "./components/LiteratureScreening";
import DataExtraction from "./components/DataExtraction";
import SynthesisReport from "./components/SynthesisReport";
import ApkCommercialization from "./components/ApkCommercialization";

import { Layers, Search, Filter, Database, Sparkles, Smartphone, Activity, FileText, BookOpen, Loader2, HelpCircle } from "lucide-react";

export default function App() {
  const [projects, setProjects] = useState<SystematicReviewProject[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [isGenerating, setIsGenerating] = useState(false);
  const [initFeedback, setInitFeedback] = useState<string | null>(null);

  // Load initial projects
  useEffect(() => {
    const loaded = getProjects();
    setProjects(loaded);
    if (loaded.length > 0) {
      setCurrentProjectId(loaded[0].id);
    }
  }, []);

  const activeProject = projects.find((p) => p.id === currentProjectId) || null;

  // Handle creating a new research campaign (calls Gemini backend)
  const handleCreateProject = async (title: string, criteria: string, targetJournal?: string, targetWordCount?: string) => {
    setIsGenerating(true);
    setInitFeedback("Formulating clinical protocols and PICO parameters via Gemini...");
    try {
      const response = await fetch("/api/gemini/generate-queries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, criteria }),
      });

      if (!response.ok) {
        throw new Error("Systematic query generator service offline.");
      }

      setInitFeedback("Structuring optimized PubMed search logic...");
      const data = await response.json();

      const newProject: SystematicReviewProject = {
        id: `proj-${Date.now()}`,
        title,
        objective: data.objective,
        inclusionCriteria: data.inclusionCriteria,
        exclusionCriteria: data.exclusionCriteria,
        targetJournal,
        targetWordCount,
        queries: data.queries.map((q: any, idx: number) => ({
          id: `q-${Date.now()}-${idx}`,
          query: q.query,
          description: q.description,
        })),
        papers: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      saveProject(newProject);
      const updatedList = getProjects();
      setProjects(updatedList);
      setCurrentProjectId(newProject.id);
      setActiveTab("search"); // Advance to search tab instantly
    } catch (error: any) {
      console.error(error);
      alert(`Initialization Failed: ${error.message || "Unknown error occured."}`);
    } finally {
      setIsGenerating(false);
      setInitFeedback(null);
    }
  };

  const handleUpdateProject = (updated: SystematicReviewProject) => {
    saveProject(updated);
    const updatedList = getProjects();
    setProjects(updatedList);
  };

  const handleDeleteProject = (id: string) => {
    deleteProject(id);
    const updatedList = getProjects();
    setProjects(updatedList);
    if (currentProjectId === id) {
      setCurrentProjectId(updatedList[0]?.id || null);
      setActiveTab("dashboard");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans text-slate-800 antialiased selection:bg-teal-500/20 selection:text-teal-900">
      
      {/* Upper Navigation Header */}
      <header className="bg-white border-b border-slate-100 shrink-0 sticky top-0 z-30 shadow-3xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-teal-600 to-cyan-500 text-white rounded-xl shadow-xs">
              <Activity className="h-5.5 w-5.5 animate-pulse" />
            </div>
            <div>
              <span className="text-xs font-bold text-teal-600 uppercase tracking-widest leading-none block">
                Cochrane-grade AI Platform
              </span>
              <h1 className="text-base font-extrabold text-slate-800 tracking-tight mt-0.5">
                Systematic Research Assistant
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeProject && (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-xs font-semibold text-slate-600 max-w-xs">
                <span className="h-2 w-2 bg-teal-500 rounded-full shrink-0" />
                <span className="truncate">Active: {activeProject.title}</span>
              </div>
            )}
            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded font-mono">
              Version 1.0.3-PRO
            </span>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
        {/* Workspace Toolbar / Steps Tab bar */}
        {activeProject && (
          <div className="bg-white border border-slate-100 rounded-xl p-2 shadow-3xs flex flex-wrap items-center gap-1">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Campaigns
            </button>

            <button
              onClick={() => setActiveTab("search")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "search"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Search className="h-4 w-4" />
              Search & Retrieve
            </button>

            <button
              onClick={() => setActiveTab("screening")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "screening"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Filter className="h-4 w-4" />
              Screen Literature
            </button>

            <button
              onClick={() => setActiveTab("extraction")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "extraction"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <Database className="h-4 w-4" />
              Extract Data
            </button>

            <button
              onClick={() => setActiveTab("report")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "report"
                  ? "bg-teal-600 text-white shadow-xs"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              }`}
            >
              <FileText className="h-4 w-4" />
              Synthesis Report
            </button>

            <button
              onClick={() => setActiveTab("apk")}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ml-auto bg-gradient-to-tr from-slate-900 to-slate-800 text-slate-100 hover:from-slate-800 hover:to-slate-700 shadow-xs ${
                activeTab === "apk" ? "ring-2 ring-teal-500 ring-offset-2" : ""
              }`}
            >
              <Smartphone className="h-4 w-4 text-teal-400" />
              APK & Commercialization
            </button>
          </div>
        )}

        {/* Campaign generator Loading overlay */}
        {isGenerating && (
          <div className="bg-white border border-slate-100 rounded-xl p-8 text-center space-y-4 shadow-xs flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="h-10 w-10 text-teal-600 animate-spin" />
            <div>
              <h3 className="text-sm font-semibold text-slate-700">Synthesizing Protocol Boundaries...</h3>
              <p className="text-xs text-slate-400 mt-1">{initFeedback || "Generating MeSH queries..."}</p>
            </div>
          </div>
        )}

        {/* Tab Router Switch */}
        {!isGenerating && (
          <div className="flex-1">
            {activeTab === "dashboard" || !activeProject ? (
              <ProjectSelection
                projects={projects}
                currentProjectId={currentProjectId}
                onSelectProject={(id) => {
                  setCurrentProjectId(id);
                  setActiveTab("search"); // Proceed instantly to workspace
                }}
                onCreateProject={handleCreateProject}
                onDeleteProject={handleDeleteProject}
                isGenerating={isGenerating}
              />
            ) : activeTab === "search" && activeProject ? (
              <SearchTermGenerator project={activeProject} onUpdateProject={handleUpdateProject} />
            ) : activeTab === "screening" && activeProject ? (
              <LiteratureScreening project={activeProject} onUpdateProject={handleUpdateProject} />
            ) : activeTab === "extraction" && activeProject ? (
              <DataExtraction project={activeProject} onUpdateProject={handleUpdateProject} />
            ) : activeTab === "report" && activeProject ? (
              <SynthesisReport project={activeProject} onUpdateProject={handleUpdateProject} />
            ) : activeTab === "apk" && activeProject ? (
              <ApkCommercialization project={activeProject} />
            ) : null}
          </div>
        )}
      </main>

      {/* Humble Footer */}
      <footer className="bg-white border-t border-slate-100 py-4 shrink-0 text-center text-[10px] text-slate-400 font-medium">
        Systematic Research Assistant © 2026. Made with advanced natural language parsing pipelines for global clinical research optimization.
      </footer>
    </div>
  );
}
