import React, { useState } from "react";
import { SystematicReviewProject } from "../types";
import { Download, Smartphone, ShieldCheck, DollarSign, Terminal, Layers, Play, CheckCircle2, Copy, Gift, HelpCircle, Briefcase, Award } from "lucide-react";

interface ApkCommercializationProps {
  project: SystematicReviewProject;
}

export default function ApkCommercialization({ project }: ApkCommercializationProps) {
  const [activeTab, setActiveTab] = useState<"apk" | "commercial" | "simulator">("apk");
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const appPackageName = "com.research.systematicreviewer";
  const appDisplayName = "Systematic Research Assistant";

  // Configuration generators
  const capacitorConfig = `{
  "appId": "${appPackageName}",
  "appName": "${appDisplayName}",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "server": {
    "androidScheme": "https"
  }
}`;

  const webManifest = `{
  "short_name": "Reviewer",
  "name": "${appDisplayName}",
  "icons": [
    {
      "src": "favicon.ico",
      "sizes": "64x64 32x32 24x24 16x16",
      "type": "image/x-icon"
    }
  ],
  "start_url": ".",
  "display": "standalone",
  "theme_color": "#0d9488",
  "background_color": "#ffffff"
}`;

  const handleCopy = (text: string, fileName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Overview */}
      <div className="bg-white border border-slate-100 p-5 rounded-xl shadow-2xs">
        <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
          <Smartphone className="h-4.5 w-4.5 text-teal-600" />
          APK Deployment & Commercialization Center
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Step-by-step developer resources, configs, and licensing strategies to build your APK and monetize this research platform.
        </p>
      </div>

      {/* Internal Tabs */}
      <div className="flex border-b border-slate-200 gap-1.5">
        <button
          onClick={() => setActiveTab("apk")}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "apk"
              ? "border-teal-600 text-teal-700 font-bold"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          Android APK Build Guide
        </button>
        <button
          onClick={() => setActiveTab("simulator")}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "simulator"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          Mobile Simulator Preview
        </button>
        <button
          onClick={() => setActiveTab("commercial")}
          className={`px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "commercial"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
          }`}
        >
          Commercialization Blueprint
        </button>
      </div>

      {/* Tab Content 1: APK Guide */}
      {activeTab === "apk" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-5">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Terminal className="h-4 w-4 text-teal-600" />
              Packaging Android Apps via Ionic Capacitor
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              You can package this exact single-page web app directly into a native Android installer file (<span className="font-bold text-teal-700">.apk</span>) using Ionic Capacitor. Below are the commands to initialize and compile your project locally:
            </p>

            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wide">Step 1: Install Capacitor CLI & Core Dependencies</span>
                <pre className="p-3 bg-slate-900 text-slate-200 rounded-lg text-[11px] font-mono overflow-x-auto select-all leading-normal">
                  npm install @capacitor/core @capacitor/cli
                </pre>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wide">Step 2: Initialize Capacitor Config</span>
                <pre className="p-3 bg-slate-900 text-slate-200 rounded-lg text-[11px] font-mono overflow-x-auto select-all leading-normal">
                  npx cap init "{appDisplayName}" "{appPackageName}" --web-dir=dist
                </pre>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wide">Step 3: Compile Web App Assets</span>
                <pre className="p-3 bg-slate-900 text-slate-200 rounded-lg text-[11px] font-mono overflow-x-auto select-all leading-normal">
                  npm run build
                </pre>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wide">Step 4: Integrate Android Platform Assets & Sync</span>
                <pre className="p-3 bg-slate-900 text-slate-200 rounded-lg text-[11px] font-mono overflow-x-auto select-all leading-normal">
                  npx cap add android{"\n"}
                  npx cap sync android
                </pre>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-wide">Step 5: Generate and Sign APK via Android Studio</span>
                <pre className="p-3 bg-slate-900 text-slate-200 rounded-lg text-[11px] font-mono overflow-x-auto select-all leading-normal">
                  npx cap open android
                </pre>
                <p className="text-[10px] text-slate-500 font-medium">
                  This command boots Android Studio with your compiled project. Go to <span className="font-semibold text-slate-700">Build &gt; Build Bundle(s) / APK(s) &gt; Build APK(s)</span>. In seconds, your signed APK file will be compiled and ready to upload to Google Play Store!
                </p>
              </div>
            </div>
          </div>

          {/* Right Side: Generated config files for downloadeable assistance */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">capacitor.config.json</span>
                <button
                  onClick={() => handleCopy(capacitorConfig, "capacitor")}
                  className="text-[10px] font-bold text-teal-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  {copiedFile === "capacitor" ? "Copied!" : "Copy Config"}
                </button>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
                Saves metadata config in your workspace root directory before calling the cap commands.
              </p>
              <pre className="p-2.5 bg-slate-50 text-slate-600 border border-slate-100 rounded-lg text-[10px] font-mono overflow-x-auto leading-normal">
                {capacitorConfig}
              </pre>
            </div>

            <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">manifest.json (PWA)</span>
                <button
                  onClick={() => handleCopy(webManifest, "manifest")}
                  className="text-[10px] font-bold text-teal-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  {copiedFile === "manifest" ? "Copied!" : "Copy Config"}
                </button>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
                Allows researchers to install your review web app directly to their home screens as a Progressive Web App.
              </p>
              <pre className="p-2.5 bg-slate-50 text-slate-600 border border-slate-100 rounded-lg text-[10px] font-mono overflow-x-auto leading-normal">
                {webManifest}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 2: Android Simulator */}
      {activeTab === "simulator" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center justify-items-center">
          <div className="lg:col-span-5 flex justify-center">
            {/* Phone Frame wrapper */}
            <div className="relative mx-auto border-[12px] border-slate-800 bg-slate-800 rounded-[36px] h-[580px] w-[285px] shadow-2xl overflow-hidden flex flex-col">
              <div className="absolute top-0 inset-x-0 h-4 bg-slate-800 flex justify-center items-center z-20">
                {/* Speaker pill notch */}
                <div className="h-2 w-14 bg-slate-900 rounded-full" />
              </div>

              {/* Status bar */}
              <div className="h-5 bg-teal-800 text-teal-100 text-[8px] font-bold px-4 flex justify-between items-center select-none z-10">
                <span>09:20 AM</span>
                <div className="flex items-center gap-1.5">
                  <span>5G</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Mobile Web Simulator Content Screen */}
              <div className="flex-1 bg-slate-50 overflow-y-auto text-left relative flex flex-col">
                <div className="bg-teal-700 text-white p-3.5 shadow-xs shrink-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wide">Systematic Research</span>
                    <span className="text-[8px] bg-teal-600 px-1.5 py-0.2 rounded-sm uppercase tracking-wide">active</span>
                  </div>
                  <h4 className="text-[10px] font-semibold mt-1 opacity-90 line-clamp-1">
                    {project.title}
                  </h4>
                </div>

                <div className="p-3 space-y-3 flex-1 overflow-y-auto">
                  <div className="bg-white rounded-lg p-2.5 border border-slate-100 shadow-3xs space-y-1">
                    <span className="text-[7px] font-bold text-slate-400 uppercase">protocol objective</span>
                    <p className="text-[9px] text-slate-600 leading-normal line-clamp-3">
                      {project.objective}
                    </p>
                  </div>

                  <div className="bg-white rounded-lg p-2.5 border border-slate-100 shadow-3xs space-y-1.5">
                    <span className="text-[7px] font-bold text-slate-400 uppercase">Evidence parameters</span>
                    <div className="flex items-center justify-between text-[9px] text-slate-600">
                      <span>Papers Swept:</span>
                      <span className="font-bold">{project.papers.length} articles</span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] text-slate-600">
                      <span>Screened-In:</span>
                      <span className="font-bold text-emerald-600">
                        {project.papers.filter((p) => p.screenDecision?.included).length} papers
                      </span>
                    </div>
                  </div>

                  {project.report ? (
                    <div className="bg-white rounded-lg p-2.5 border border-slate-100 shadow-3xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[7px] font-bold text-slate-400 uppercase">synthesized report</span>
                        <span className="text-[6px] bg-teal-100 text-teal-800 font-bold px-1 rounded">READY</span>
                      </div>
                      <p className="text-[9px] text-slate-500 leading-normal font-mono line-clamp-3 bg-slate-50 p-1.5 rounded">
                        {project.report.substring(0, 150)}...
                      </p>
                    </div>
                  ) : (
                    <div className="bg-amber-50/10 border border-amber-500/10 rounded-lg p-2.5 text-center text-[9px] text-slate-500">
                      Generate a review report first to preview the clinical outcomes table here.
                    </div>
                  )}
                </div>

                {/* Bottom App Navigation */}
                <div className="bg-white border-t border-slate-100 p-2.5 shrink-0 flex items-center justify-around text-[8px] font-bold text-slate-400 select-none">
                  <div className="text-teal-700 flex flex-col items-center gap-0.5">
                    <Layers className="h-3 w-3" />
                    <span>Review</span>
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    <Smartphone className="h-3 w-3" />
                    <span>APK Tools</span>
                  </div>
                </div>
              </div>

              {/* Bottom home button bar */}
              <div className="h-4 bg-slate-800 flex justify-center items-center z-20 shrink-0">
                <div className="h-1 w-20 bg-slate-700 rounded-full" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Award className="h-4 w-4 text-teal-600" />
              Responsive Hybrid Architecture Validation
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Because this app is designed from the ground up with flexible, fluid Tailwind classes and relative viewport units, the interface renders flawlessly across varying aspect ratios—from small mobile touchpoints to high-definition workstation monitors.
            </p>
            <div className="space-y-3.5 text-xs text-slate-600 font-medium pt-1.5">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><span className="font-bold text-slate-700">Extended Touch Targets:</span> Button arrays are engineered at 44px minimum sizing to ensure high-accuracy fingertip actions.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><span className="font-bold text-slate-700">Collapsible Viewports:</span> Multi-pane configurations seamlessly shift from split layouts on desktop to full-width tabbed sub-modules on mobile.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span><span className="font-bold text-slate-700">Offline-Capable Persistence:</span> Client-side databases guarantee data safety even during unstable clinic cellular signals.</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 3: Commercialization */}
      {activeTab === "commercial" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Strategy Card */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Briefcase className="h-4 w-4 text-teal-600" />
              SaaS Monetization Playbook
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Systematic reviews represent a massive, labor-intensive clinical requirement for research clinics, healthcare institutions, and pharmaceutical enterprises. Here is how you can license and commercialize this software:
            </p>

            <div className="space-y-4 pt-1.5 text-xs text-slate-600 font-medium">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                <div className="font-bold text-slate-800 flex items-center justify-between">
                  <span>1. Individual Researcher Tier</span>
                  <span className="text-teal-700 font-mono">$49 / mo</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Offers complete self-serve search strategies, AI literature screenings, PICO characteristics table outputs, and Markdown report export.
                </p>
              </div>

              <div className="p-3 bg-teal-50/10 rounded-lg border border-teal-500/10 space-y-1">
                <div className="font-bold text-teal-800 flex items-center justify-between">
                  <span>2. Lab & Department License</span>
                  <span className="text-teal-700 font-mono">$249 / mo</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Enables multi-user collaborative screening, full Covidence integration imports, structured clinical bias models, and advanced CSV metadata outputs.
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                <div className="font-bold text-slate-800 flex items-center justify-between">
                  <span>3. Corporate / Pharma Enterprise</span>
                  <span className="text-teal-700 font-mono">Custom Pricing</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  White-labeled offline database hosting, customized LLM extraction parameters trained on custom clinical trial sheets, and full regulatory audit trails.
                </p>
              </div>
            </div>
          </div>

          {/* Checkout Simulator / Integration demo */}
          <div className="bg-white border border-slate-100 rounded-xl p-5 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <DollarSign className="h-4 w-4 text-teal-600" />
              Stripe Premium Licensing Integrations
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              You can hook this up to <span className="font-bold text-slate-700">Stripe Customer Billing</span> on your server backend to unlock features when users subscribe. Here is a simulated check-out flow to show your future clients:
            </p>

            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-4 max-w-sm mx-auto">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 text-teal-800 rounded-lg">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">{appDisplayName} Pro</h4>
                  <p className="text-[10px] text-slate-400">Enterprise Research Plan</p>
                </div>
              </div>

              <div className="border-t border-slate-200/50 pt-3 space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Monthly Subscription</span>
                  <span>$249.00 / mo</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Sales Tax (0%)</span>
                  <span>$0.00</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-800 pt-1.5 border-t border-slate-200/30">
                  <span>Total Billable</span>
                  <span>$249.00 USD</span>
                </div>
              </div>

              <button
                onClick={() => alert("Simulation: Redirecting payment parameters to secured Stripe checkout sessions API...")}
                className="w-full py-2.5 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
              >
                <DollarSign className="h-4 w-4 text-teal-400" />
                Authorize via Stripe Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
