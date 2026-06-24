export interface PubMedPaper {
  pmid: string;
  title: string;
  authors: string;
  journal: string;
  pubDate: string;
  abstract: string;
  url: string;
  relevanceScore?: number;
  screenDecision?: {
    included: boolean;
    reason: string;
  };
  pico?: PICOData;
}

export interface PICOData {
  population: string;
  intervention: string;
  comparison: string;
  outcome: string;
  studyDesign: string;
  sampleSize: string;
  biasAssessment: 'High' | 'Medium' | 'Low';
  biasJustification: string;
  keyFindings: string;
}

export interface SearchQuery {
  id: string;
  query: string;
  description: string;
  estimatedResults?: number;
}

export interface SystematicReviewProject {
  id: string;
  title: string;
  objective: string;
  inclusionCriteria: string;
  exclusionCriteria: string;
  targetJournal?: string;
  targetWordCount?: string;
  queries: SearchQuery[];
  papers: PubMedPaper[];
  report?: string;
  prismaData?: {
    identified: number;
    screened: number;
    excluded: number;
    fullTextAssessed: number;
    fullTextExcluded: number;
    included: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CovidenceConfig {
  apiKey: string;
  clientId: string;
  reviewId: string;
  isConnected: boolean;
}
