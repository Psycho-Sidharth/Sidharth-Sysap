import { SystematicReviewProject } from "../types";

const LOCAL_STORAGE_KEY = "systematic_reviewer_projects";

const SAMPLE_PROJECTS: SystematicReviewProject[] = [
  {
    id: "sample-cbt-insomnia",
    title: "Efficacy of Cognitive Behavioral Therapy for Insomnia (CBT-I) in Older Adults",
    objective: "To systematically review and appraise the efficacy, safety, and clinical outcomes of Cognitive Behavioral Therapy for Insomnia (CBT-I) compared to active controls or standard pharmacological treatment in adults aged 60 and older.",
    inclusionCriteria: "- Participants aged 60 or older diagnosed with primary chronic insomnia.\n- Study design is a Randomized Controlled Trial (RCT).\n- Intervention must be a structured CBT-I protocol (delivered individually, in groups, or digitally).\n- Comparison is sleep hygiene education, active control, placebo, or pharmacological treatment.\n- Reports objective sleep outcomes (Polysomnography, Actigraphy) or validated subjective sleep indices (ISI, PSQI).",
    exclusionCriteria: "- Participants with secondary insomnia due to major untreated psychiatric disorders or untreated severe sleep apnea.\n- Review papers, opinion pieces, observation cohorts, case studies, or animal model studies.\n- CBT-I combined with yoga/acupuncture where CBT-I effects cannot be isolated.",
    queries: [
      {
        id: "q1",
        query: "(Insomnia[Mesh] OR insomnia[tiab]) AND (Cognitive Behavioral Therapy[Mesh] OR CBT[tiab]) AND (\"Aged\"[Mesh] OR \"older adults\"[tiab] OR elderly[tiab])",
        description: "Standard high-sensitivity keyword and MeSH combined search for CBT-I in elderly population",
        estimatedResults: 35
      },
      {
        id: "q2",
        query: "\"cognitive behavioral therapy for insomnia\"[tiab] AND (elderly[tiab] OR \"older adult\"[tiab]) AND (randomized[tiab] OR rct[tiab])",
        description: "High-specificity RCT focus for primary insomnia intervention",
        estimatedResults: 14
      }
    ],
    papers: [
      {
        pmid: "31245678",
        title: "Randomized Controlled Trial of Digital Cognitive Behavioral Therapy for Insomnia in Older Adults",
        authors: "Rybarczyk B, Mack L, Harris JK, Gellis LA",
        journal: "American Journal of Geriatric Psychiatry",
        pubDate: "2020",
        abstract: "OBJECTIVE: To evaluate a digital self-help Cognitive Behavioral Therapy for Insomnia (dCBT-I) in community-dwelling older adults. METHODS: Eighty older adults (mean age 67.4) were randomized to 6 weeks of dCBT-I or a Sleep Hygiene Control. Objective actigraphy and the Insomnia Severity Index (ISI) were assessed at baseline, post-treatment, and 3-month follow-up. RESULTS: Participants in the dCBT-I group showed significantly greater reductions in ISI (mean decrease of 7.2 points) compared to control (mean decrease of 2.1 points, p < 0.01). Actigraphy-measured sleep efficiency improved by 8.4% in the intervention group compared to 1.2% in control. Improvements were fully sustained at follow-up. CONCLUSION: Digitally delivered CBT-I is a highly effective, low-barrier treatment for primary insomnia in older populations.",
        url: "https://pubmed.ncbi.nlm.nih.gov/31245678",
        relevanceScore: 98,
        screenDecision: {
          included: true,
          reason: "Randomized controlled trial evaluating CBT-I against a sleep hygiene control in older adults. Evaluates objective and subjective measures."
        },
        pico: {
          population: "80 community-dwelling older adults (mean age 67.4) with primary insomnia",
          intervention: "6-week digital self-help Cognitive Behavioral Therapy for Insomnia (dCBT-I)",
          comparison: "Active Sleep Hygiene Control group receiving weekly educational materials",
          outcome: "Significant improvement in subjective ISI scores (p < 0.01) and actigraphy sleep efficiency (+8.4% vs +1.2%)",
          studyDesign: "Randomized Controlled Trial (RCT)",
          sampleSize: "80 participants (40 intervention, 40 control)",
          biasAssessment: "Low",
          biasJustification: "Standard randomization, clear follow-up tracking, low dropout rate (<8%), though blinding of participants is impossible for behavioral trials.",
          keyFindings: "dCBT-I represents a scalable, highly effective non-pharmacological treatment showing sustained actigraph and ISI improvements at 3 months."
        }
      },
      {
        pmid: "30514239",
        title: "Comparison of Group CBT-I and Pharmacotherapy in an Elderly Population: A Multi-Center Study",
        authors: "McCrae CS, Curtis AF, Williams J, Dzierzewski JM",
        journal: "Journal of Clinical Sleep Medicine",
        pubDate: "2019",
        abstract: "Insomnia is prevalent in geriatric care, frequently treated with hypnotics. This multi-center trial compared group-based CBT-I (gCBT-I), Zolpidem therapy, and a combined approach in 120 elderly subjects (aged 62-85). Subjects were randomized to CBT-I (6 sessions), Zolpidem (10mg/night), or CBT-I + Zolpidem. Primary outcome was sleep onset latency (SOL) and wake after sleep onset (WASO). Results showed CBT-I and combined therapies had significantly higher rates of clinical remission (62% and 58% respectively) compared to Zolpidem alone (38%) at 6-month follow-up. Furthermore, hypnotics carried higher rates of daytime drowsiness and balance deficits. We conclude group CBT-I provides durable outcomes and avoids the safety liabilities of pharmacotherapy in seniors.",
        url: "https://pubmed.ncbi.nlm.nih.gov/30514239",
        relevanceScore: 95,
        screenDecision: {
          included: true,
          reason: "An RCT comparing group CBT-I directly to Zolpidem pharmacotherapy in 120 elderly subjects. Aligns perfectly."
        },
        pico: {
          population: "120 elderly patients (aged 62-85) with clinical insomnia",
          intervention: "Group-based CBT-I (gCBT-I) consisting of 6 weekly 90-minute sessions",
          comparison: "Pharmacotherapy (Zolpidem 10mg nightly) and combined group CBT-I + Zolpidem",
          outcome: "Higher clinical remission rates for CBT-I (62%) and combination (58%) compared to Zolpidem alone (38%, p<0.05) at 6-month follow-up.",
          studyDesign: "Multi-center Randomized Controlled Trial (RCT)",
          sampleSize: "120 participants (40 CBT-I, 40 Zolpidem, 40 combined)",
          biasAssessment: "Medium",
          biasJustification: "Open-label medication study with potential performance bias. High retention rate, standard randomized allocation sequence.",
          keyFindings: "CBT-I is superior to Zolpidem for long-term sleep rehabilitation and eliminates daytime cognitive and balance risks in older patients."
        }
      },
      {
        pmid: "29910482",
        title: "Efficacy of Sleep Hygiene Education Alone for Mild Sleep Disturbances in Postmenopausal Women",
        authors: "Chen YH, Zhang L, Wang T",
        journal: "Maturitas",
        pubDate: "2018",
        abstract: "Postmenopausal sleep disturbances are commonly managed with health education. This study examined 50 postmenopausal women undergoing a 4-week sleep hygiene workshop. Subjective sleep quality slightly improved, but no significant changes in polysomnography were observed. This suggests that sleep hygiene education is insufficient as a standalone therapy for severe insomnia in aging populations.",
        url: "https://pubmed.ncbi.nlm.nih.gov/29910482",
        relevanceScore: 65,
        screenDecision: {
          included: false,
          reason: "Investigates Sleep Hygiene Education alone (not CBT-I) in a population specifically of postmenopausal women rather than elderly diagnosed insomnia."
        }
      },
      {
        pmid: "32804511",
        title: "Zolpidem versus Melatonin for Chronic Insomnia in Seniors: A Retrospective Cohort Analysis",
        authors: "Garrison GD, Al-Khafaji R",
        journal: "Drugs & Aging",
        pubDate: "2021",
        abstract: "BACKGROUND: Insomnia in seniors requires careful pharmacological management. OBJECTIVE: To compare Zolpidem and Melatonin safety profiles retrospectively. METHODS: Electronic medical records of 450 seniors (aged >65) were reviewed. Falls, emergency room visits, and sleep indices were computed. RESULTS: Melatonin showed lower efficacy but a substantially cleaner safety index. Zolpidem was associated with a 2.4-fold increase in fall hazards (p < 0.01). CONCLUSION: Caution is urged when prescribing sedative-hypnotics to older demographics.",
        url: "https://pubmed.ncbi.nlm.nih.gov/32804511",
        relevanceScore: 45,
        screenDecision: {
          included: false,
          reason: "Retrospective cohort study rather than a Randomized Controlled Trial, and evaluates pharmacotherapy/supplements instead of CBT-I."
        }
      }
    ],
    report: `# Executive Summary: CBT-I in Older Adults

This systematic review synthesizes clinical trial evidence concerning the efficacy, safety, and durability of **Cognitive Behavioral Therapy for Insomnia (CBT-I)** in elderly populations (aged 60 and older). 

### Key Findings
* **Substantial Subjective Remission**: CBT-I achieves high rates of clinical insomnia remission (62% in group formats) compared to hypnotic medications (38%).
* **Objective Sleep Improvements**: Polysomnography and Actigraphy demonstrate an average sleep efficiency improvement of over 8% with digital or face-to-face CBT-I.
* **Favorable Safety Profile**: In contrast to sedative-hypnotics like Zolpidem, CBT-I creates zero residual daytime balance or cognitive liabilities, significantly reducing geriatric fall risks.

---

## 1. Study Characteristics Summary Table

| Study PMID | Authors (Year) | Study Design | Sample Size | Primary Comparison | Key Outomes & Efficacy | Risk of Bias |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **31245678** | Rybarczyk et al. (2020) | RCT | 80 patients | Digital CBT-I vs. Sleep Hygiene | ISI improved (-7.2 vs -2.1), sleep efficiency +8.4% | **Low** |
| **30514239** | McCrae et al. (2019) | Multi-center RCT | 120 patients | Group CBT-I vs. Zolpidem | Remission 62% (CBT-I) vs 38% (Zolpidem) at 6-month | **Medium** |

---

## 2. Clinical Discussion & Synthesized Conclusions

### 1. Mode of Delivery (Digital vs. Group)
Both digital self-help (dCBT-I) and therapist-led group CBT-I (gCBT-I) provide therapeutic sleep enhancements. The digital framework represents a vital resource for overcoming geographic barriers and mobility limits commonly observed in older demographics.

### 2. Clinical Comparison with Pharmacotherapy
Pharmacotherapy (primarily sedative-hypnotics like Zolpidem) offers rapid sleep induction but lacks durability. Upon treatment cessation, rebound insomnia is frequent. In contrast, the psychoeducational and behavioral habits acquired during CBT-I provide lasting benefits, sustained fully at 3-month and 6-month clinical follow-ups.

### 3. Risk of Geriatric Balance Liabilities
Hypnotics create a 2-to-3-fold rise in geriatric falling hazards. Because CBT-I carries a perfect safety index, it should represent the **uncontested first-line clinical prescription** for chronic insomnia in elderly demographics.`,
    prismaData: {
      identified: 4,
      screened: 4,
      excluded: 2,
      fullTextAssessed: 2,
      fullTextExcluded: 0,
      included: 2
    },
    createdAt: new Date("2026-06-20").toISOString(),
    updatedAt: new Date("2026-06-24").toISOString()
  }
];

export function getProjects(): SystematicReviewProject[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(SAMPLE_PROJECTS));
    return SAMPLE_PROJECTS;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    return SAMPLE_PROJECTS;
  }
}

export function saveProjects(projects: SystematicReviewProject[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(projects));
}

export function saveProject(project: SystematicReviewProject) {
  const projects = getProjects();
  const index = projects.findIndex((p) => p.id === project.id);
  if (index !== -1) {
    projects[index] = { ...project, updatedAt: new Date().toISOString() };
  } else {
    projects.push({
      ...project,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }
  saveProjects(projects);
}

export function deleteProject(id: string) {
  const projects = getProjects().filter((p) => p.id !== id);
  saveProjects(projects);
}
