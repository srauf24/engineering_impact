import type { DashboardData, EngineerImpact } from "@/lib/types";

function makeEngineer(overrides: Partial<EngineerImpact> & { username: string; rank: number }): EngineerImpact {
  return {
    avatarUrl: `https://avatars.githubusercontent.com/u/${overrides.rank}`,
    impactScore: 90 - (overrides.rank - 1) * 10,
    dimensions: {
      unblocking: { score: 80, percentile: 80 },
      shipping: { score: 75, percentile: 75 },
      quality: { score: 70, percentile: 70 },
      ownership: { score: 65, percentile: 65 },
      collaboration: { score: 60, percentile: 60 },
    },
    highlights: {
      primaryStrength: "Prolific Reviewer",
      notableStats: ["42 reviews given", "12 PRs merged", "8 directories owned"],
    },
    rawStats: {
      prsMerged: 12,
      reviewsGiven: 42,
      uniqueAuthorsReviewed: 8,
      avgReviewTimeHours: 4.5,
      directoriesOwned: ["src/api", "src/utils", "src/models"],
      testContributions: 15,
      avgCommentsPerReview: 2.3,
      prsApprovedFirstTry: 9,
    },
    ...overrides,
  };
}

export const mockEngineers: EngineerImpact[] = [
  makeEngineer({
    username: "alice",
    rank: 1,
    impactScore: 92,
    highlights: {
      primaryStrength: "Prolific Reviewer",
      notableStats: ["67 reviews given", "18 PRs merged", "Avg review time: 2.1h"],
    },
    rawStats: {
      prsMerged: 18,
      reviewsGiven: 67,
      uniqueAuthorsReviewed: 14,
      avgReviewTimeHours: 2.1,
      directoriesOwned: ["src/api", "src/auth", "src/middleware"],
      testContributions: 22,
      avgCommentsPerReview: 3.1,
      prsApprovedFirstTry: 15,
    },
  }),
  makeEngineer({
    username: "bob",
    rank: 2,
    impactScore: 84,
    highlights: {
      primaryStrength: "Shipping Machine",
      notableStats: ["24 PRs merged", "92% first-try approval", "Fast cycle time"],
    },
  }),
  makeEngineer({
    username: "carol",
    rank: 3,
    impactScore: 76,
    highlights: {
      primaryStrength: "Quality Guardian",
      notableStats: ["31 test contributions", "High review rigor", "12 PRs merged"],
    },
  }),
  makeEngineer({
    username: "dave",
    rank: 4,
    impactScore: 68,
    highlights: {
      primaryStrength: "Codebase Steward",
      notableStats: ["14 directories owned", "Large code scope", "10 PRs merged"],
    },
  }),
  makeEngineer({
    username: "eve",
    rank: 5,
    impactScore: 55,
    highlights: {
      primaryStrength: "Team Connector",
      notableStats: ["18 unique collaborators", "Cross-team reach", "8 PRs merged"],
    },
  }),
];

export const mockMetadata: DashboardData["metadata"] = {
  generatedAt: "2026-01-15T10:30:00Z",
  periodDays: 90,
  repository: "posthog/posthog",
  totalPRsAnalyzed: 342,
  totalEngineers: 28,
  methodologyVersion: "1.0",
};

export const mockDashboardData: DashboardData = {
  metadata: mockMetadata,
  engineers: mockEngineers,
};
