// Raw GitHub Data Types

export interface GitHubPR {
  number: number;
  title: string;
  user: { login: string; avatar_url: string };
  state: "open" | "closed";
  merged_at: string | null;
  created_at: string;
  additions: number;
  deletions: number;
  changed_files: number;
}

export interface GitHubReview {
  user: { login: string };
  state: "APPROVED" | "CHANGES_REQUESTED" | "COMMENTED" | "PENDING";
  submitted_at: string;
  body: string;
}

export interface GitHubFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
}

export interface GitHubReviewComment {
  user: { login: string };
  body: string;
  created_at: string;
  path: string;
  pull_request_review_id: number;
}

export interface PRWithDetails {
  pr: GitHubPR;
  files: GitHubFile[];
  reviews: GitHubReview[];
  reviewComments: GitHubReviewComment[];
}

export interface RawGitHubData {
  metadata: {
    fetchedAt: string;
    periodDays: number;
    repository: string;
    totalPRs: number;
  };
  pullRequests: PRWithDetails[];
}

// Intermediate aggregation type (before normalization)

export interface EngineerAggregatedStats {
  username: string;
  avatarUrl: string;

  // Shipping
  prsMerged: number;
  totalAdditions: number;
  totalDeletions: number;
  prCycleTimesHours: number[];
  prsApprovedFirstTry: number;

  // Reviewing / Unblocking
  reviewsGiven: number;
  uniqueAuthorsReviewed: Set<string>;
  reviewTurnaroundTimesHours: number[];
  changesRequestedCount: number;
  approvalsGivenCount: number;
  commentsPerReview: number[];

  // Quality
  testFileChanges: number;
  docsFileChanges: number;

  // Ownership
  directoriesTouched: Map<string, number>;

  // Collaboration
  uniqueCollaborators: Set<string>;
}

// Processed Data Types

export interface DimensionScore {
  score: number;
  percentile: number;
}

export interface EngineerImpact {
  username: string;
  avatarUrl: string;
  impactScore: number;
  rank: number;

  dimensions: {
    unblocking: DimensionScore;
    shipping: DimensionScore;
    quality: DimensionScore;
    ownership: DimensionScore;
    collaboration: DimensionScore;
  };

  highlights: {
    primaryStrength: string;
    notableStats: string[];
  };

  rawStats: {
    prsMerged: number;
    reviewsGiven: number;
    uniqueAuthorsReviewed: number;
    avgReviewTimeHours: number | null;
    directoriesOwned: string[];
    testContributions: number;
    avgCommentsPerReview: number;
    prsApprovedFirstTry: number;
  };
}

export interface DashboardData {
  metadata: {
    generatedAt: string;
    periodDays: number;
    repository: string;
    totalPRsAnalyzed: number;
    totalEngineers: number;
    methodologyVersion: string;
  };
  engineers: EngineerImpact[];
}
