import { describe, it, expect } from "vitest";
import {
  aggregateByEngineer,
  percentileRank,
  normalizeToScore,
  scoreUnblocking,
  scoreShipping,
  scoreQuality,
  scoreOwnership,
  scoreCollaboration,
  generateHighlights,
  calculateImpact,
} from "../lib/scoring";
import {
  RawGitHubData,
  PRWithDetails,
  GitHubPR,
  GitHubReview,
  GitHubFile,
  GitHubReviewComment,
  EngineerAggregatedStats,
} from "../lib/types";

// --- Test Helpers ---

function makePR(overrides: Partial<GitHubPR> = {}): GitHubPR {
  return {
    number: 1,
    title: "Test PR",
    user: { login: "author", avatar_url: "https://example.com/author.png" },
    state: "closed",
    merged_at: new Date(Date.now() - 24 * 3600000).toISOString(), // 1 day ago
    created_at: new Date(Date.now() - 48 * 3600000).toISOString(), // 2 days ago
    additions: 50,
    deletions: 10,
    changed_files: 3,
    ...overrides,
  };
}

function makeReview(overrides: Partial<GitHubReview> = {}): GitHubReview {
  return {
    user: { login: "reviewer1" },
    state: "APPROVED",
    submitted_at: new Date(Date.now() - 36 * 3600000).toISOString(),
    body: "LGTM",
    ...overrides,
  };
}

function makeFile(overrides: Partial<GitHubFile> = {}): GitHubFile {
  return {
    filename: "src/components/Button.tsx",
    status: "modified",
    additions: 20,
    deletions: 5,
    ...overrides,
  };
}

function makeComment(overrides: Partial<GitHubReviewComment> = {}): GitHubReviewComment {
  return {
    user: { login: "reviewer1" },
    body: "nit: rename this",
    created_at: new Date().toISOString(),
    path: "src/components/Button.tsx",
    pull_request_review_id: 1,
    ...overrides,
  };
}

function makePRWithDetails(overrides: Partial<PRWithDetails> = {}): PRWithDetails {
  return {
    pr: makePR(),
    files: [makeFile()],
    reviews: [makeReview()],
    reviewComments: [makeComment()],
    ...overrides,
  };
}

function makeRawData(pullRequests: PRWithDetails[]): RawGitHubData {
  return {
    metadata: {
      fetchedAt: new Date().toISOString(),
      periodDays: 90,
      repository: "test/repo",
      totalPRs: pullRequests.length,
    },
    pullRequests,
  };
}

function createStats(overrides: Partial<EngineerAggregatedStats> = {}): EngineerAggregatedStats {
  return {
    username: "dev",
    avatarUrl: "",
    prsMerged: 0,
    totalAdditions: 0,
    totalDeletions: 0,
    prCycleTimesHours: [],
    prsApprovedFirstTry: 0,
    reviewsGiven: 0,
    uniqueAuthorsReviewed: new Set(),
    reviewTurnaroundTimesHours: [],
    changesRequestedCount: 0,
    approvalsGivenCount: 0,
    commentsPerReview: [],
    testFileChanges: 0,
    docsFileChanges: 0,
    directoriesTouched: new Map(),
    uniqueCollaborators: new Set(),
    ...overrides,
  };
}

// --- Aggregation Tests ---

describe("aggregateByEngineer", () => {
  it("attributes shipping stats to PR author and review stats to reviewer", () => {
    const data = makeRawData([
      makePRWithDetails({
        pr: makePR({ number: 1, user: { login: "alice", avatar_url: "alice.png" } }),
        reviews: [makeReview({ user: { login: "bob" }, state: "APPROVED" })],
        reviewComments: [makeComment({ user: { login: "bob" } })],
      }),
    ]);

    const result = aggregateByEngineer(data);

    const alice = result.get("alice")!;
    expect(alice.prsMerged).toBe(1);
    expect(alice.totalAdditions).toBe(50);

    const bob = result.get("bob")!;
    expect(bob.reviewsGiven).toBe(1);
    expect(bob.uniqueAuthorsReviewed.has("alice")).toBe(true);
    expect(bob.approvalsGivenCount).toBe(1);
  });

  it("aggregates across multiple PRs by different authors", () => {
    const data = makeRawData([
      makePRWithDetails({
        pr: makePR({ number: 1, user: { login: "alice", avatar_url: "" }, additions: 30, deletions: 10 }),
        reviews: [makeReview({ user: { login: "charlie" } })],
        reviewComments: [],
      }),
      makePRWithDetails({
        pr: makePR({ number: 2, user: { login: "bob", avatar_url: "" }, additions: 20, deletions: 5 }),
        reviews: [makeReview({ user: { login: "charlie" } })],
        reviewComments: [],
      }),
    ]);

    const result = aggregateByEngineer(data);

    expect(result.get("alice")!.prsMerged).toBe(1);
    expect(result.get("bob")!.prsMerged).toBe(1);
    expect(result.get("charlie")!.reviewsGiven).toBe(2);
    expect(result.get("charlie")!.uniqueAuthorsReviewed.size).toBe(2);
  });

  it("skips unmerged PRs", () => {
    const data = makeRawData([
      makePRWithDetails({
        pr: makePR({ merged_at: null, user: { login: "alice", avatar_url: "" } }),
      }),
    ]);

    const result = aggregateByEngineer(data);
    expect(result.size).toBe(0);
  });

  it("correctly identifies test file changes", () => {
    const data = makeRawData([
      makePRWithDetails({
        pr: makePR({ user: { login: "alice", avatar_url: "" } }),
        files: [
          makeFile({ filename: "src/utils.test.ts", additions: 30, deletions: 5 }),
          makeFile({ filename: "src/__tests__/helper.ts", additions: 10, deletions: 2 }),
          makeFile({ filename: "src/main.ts", additions: 50, deletions: 0 }),
        ],
        reviews: [],
        reviewComments: [],
      }),
    ]);

    const result = aggregateByEngineer(data);
    const alice = result.get("alice")!;
    // test files: utils.test.ts (30+5=35) + __tests__/helper.ts (10+2=12) = 47
    expect(alice.testFileChanges).toBe(47);
  });

  it("tracks unique collaborators bidirectionally", () => {
    const data = makeRawData([
      makePRWithDetails({
        pr: makePR({ user: { login: "alice", avatar_url: "" } }),
        reviews: [
          makeReview({ user: { login: "bob" } }),
          makeReview({ user: { login: "charlie" } }),
        ],
        reviewComments: [],
      }),
    ]);

    const result = aggregateByEngineer(data);
    expect(result.get("alice")!.uniqueCollaborators.size).toBe(2);
    expect(result.get("bob")!.uniqueCollaborators.has("alice")).toBe(true);
    expect(result.get("charlie")!.uniqueCollaborators.has("alice")).toBe(true);
  });

  it("counts first-try approvals correctly", () => {
    const data = makeRawData([
      // PR 1: approved without changes_requested
      makePRWithDetails({
        pr: makePR({ number: 1, user: { login: "alice", avatar_url: "" } }),
        reviews: [makeReview({ user: { login: "bob" }, state: "APPROVED" })],
        reviewComments: [],
      }),
      // PR 2: had changes_requested before approval
      makePRWithDetails({
        pr: makePR({ number: 2, user: { login: "alice", avatar_url: "" } }),
        reviews: [
          makeReview({ user: { login: "bob" }, state: "CHANGES_REQUESTED" }),
          makeReview({ user: { login: "bob" }, state: "APPROVED" }),
        ],
        reviewComments: [],
      }),
    ]);

    const result = aggregateByEngineer(data);
    expect(result.get("alice")!.prsApprovedFirstTry).toBe(1);
  });
});

// --- Normalization Tests ---

describe("percentileRank", () => {
  it("returns correct percentile for median value", () => {
    const result = percentileRank([10, 20, 30, 40, 50], 30);
    expect(result).toBe(50); // 2 below, 1 equal → (2 + 0.5) / 5 * 100 = 50
  });

  it("returns high percentile for max value", () => {
    const result = percentileRank([10, 20, 30, 40, 50], 50);
    expect(result).toBe(90); // 4 below, 1 equal → (4 + 0.5) / 5 * 100 = 90
  });

  it("returns low percentile for min value", () => {
    const result = percentileRank([10, 20, 30, 40, 50], 10);
    expect(result).toBe(10); // 0 below, 1 equal → (0 + 0.5) / 5 * 100 = 10
  });

  it("returns 100 for single value", () => {
    expect(percentileRank([42], 42)).toBe(100);
  });

  it("returns 0 for empty array", () => {
    expect(percentileRank([], 42)).toBe(0);
  });
});

describe("normalizeToScore", () => {
  it("returns rounded percentile rank", () => {
    expect(normalizeToScore([10, 20, 30, 40, 50], 30)).toBe(50);
  });
});

// --- Dimension Scorer Tests ---

describe("dimension scorers", () => {
  // Create 5 engineers with increasing stats so we can verify ordering
  function makeStatsArray(): EngineerAggregatedStats[] {
    return [1, 2, 3, 4, 5].map((i) =>
      createStats({
        username: `dev${i}`,
        prsMerged: i * 5,
        totalAdditions: i * 100,
        totalDeletions: i * 20,
        prCycleTimesHours: [100 - i * 15], // lower is better, dev5 has fastest
        prsApprovedFirstTry: i * 3,
        reviewsGiven: i * 10,
        uniqueAuthorsReviewed: new Set(Array.from({ length: i * 2 }, (_, j) => `author${j}`)),
        reviewTurnaroundTimesHours: [50 - i * 8], // lower is better
        changesRequestedCount: i * 2,
        approvalsGivenCount: i * 5,
        commentsPerReview: Array(i * 3).fill(i),
        testFileChanges: i * 20,
        docsFileChanges: i * 5,
        directoriesTouched: new Map(Array.from({ length: i * 3 }, (_, j) => [`dir${j}`, i])),
        uniqueCollaborators: new Set(Array.from({ length: i * 4 }, (_, j) => `collab${j}`)),
      })
    );
  }

  it("scores are all in 0-100 range", () => {
    const allStats = makeStatsArray();
    for (const stats of allStats) {
      expect(scoreUnblocking(stats, allStats).score).toBeGreaterThanOrEqual(0);
      expect(scoreUnblocking(stats, allStats).score).toBeLessThanOrEqual(100);
      expect(scoreShipping(stats, allStats).score).toBeGreaterThanOrEqual(0);
      expect(scoreShipping(stats, allStats).score).toBeLessThanOrEqual(100);
      expect(scoreQuality(stats, allStats).score).toBeGreaterThanOrEqual(0);
      expect(scoreQuality(stats, allStats).score).toBeLessThanOrEqual(100);
      expect(scoreOwnership(stats, allStats).score).toBeGreaterThanOrEqual(0);
      expect(scoreOwnership(stats, allStats).score).toBeLessThanOrEqual(100);
      expect(scoreCollaboration(stats, allStats).score).toBeGreaterThanOrEqual(0);
      expect(scoreCollaboration(stats, allStats).score).toBeLessThanOrEqual(100);
    }
  });

  it("engineer with most reviews gets highest unblocking score", () => {
    const allStats = makeStatsArray();
    const scores = allStats.map((s) => ({
      username: s.username,
      score: scoreUnblocking(s, allStats).score,
    }));
    scores.sort((a, b) => b.score - a.score);
    expect(scores[0].username).toBe("dev5");
  });

  it("engineer with most PRs merged gets highest shipping score", () => {
    const allStats = makeStatsArray();
    const scores = allStats.map((s) => ({
      username: s.username,
      score: scoreShipping(s, allStats).score,
    }));
    scores.sort((a, b) => b.score - a.score);
    expect(scores[0].username).toBe("dev5");
  });

  it("engineer with most test changes gets highest quality score", () => {
    const allStats = makeStatsArray();
    const scores = allStats.map((s) => ({
      username: s.username,
      score: scoreQuality(s, allStats).score,
    }));
    scores.sort((a, b) => b.score - a.score);
    expect(scores[0].username).toBe("dev5");
  });
});

// --- Highlights Tests ---

describe("generateHighlights", () => {
  it("picks the dimension with highest percentile as primaryStrength", () => {
    const stats = createStats({ username: "alice", reviewsGiven: 50 });
    const dimensions = {
      unblocking: { score: 95, percentile: 95 },
      shipping: { score: 40, percentile: 40 },
      quality: { score: 30, percentile: 30 },
      ownership: { score: 20, percentile: 20 },
      collaboration: { score: 10, percentile: 10 },
    };

    const highlights = generateHighlights(stats, dimensions);
    expect(highlights.primaryStrength).toBe("Prolific Reviewer");
  });

  it("returns 2-3 notable stats", () => {
    const stats = createStats({
      username: "alice",
      prsMerged: 15,
      reviewsGiven: 20,
      uniqueAuthorsReviewed: new Set(["bob", "charlie"]),
      reviewTurnaroundTimesHours: [2, 4, 6],
      uniqueCollaborators: new Set(["bob", "charlie", "dave"]),
    });
    const dimensions = {
      unblocking: { score: 50, percentile: 50 },
      shipping: { score: 50, percentile: 50 },
      quality: { score: 50, percentile: 50 },
      ownership: { score: 50, percentile: 50 },
      collaboration: { score: 50, percentile: 50 },
    };

    const highlights = generateHighlights(stats, dimensions);
    expect(highlights.notableStats.length).toBeGreaterThanOrEqual(2);
    expect(highlights.notableStats.length).toBeLessThanOrEqual(3);
    // Each entry should contain a number
    for (const stat of highlights.notableStats) {
      expect(stat).toMatch(/\d/);
    }
  });
});

// --- Main calculateImpact Tests ---

describe("calculateImpact", () => {
  function makeTestData(): RawGitHubData {
    return makeRawData([
      // Alice: 2 PRs, reviewed by Bob and Charlie
      makePRWithDetails({
        pr: makePR({ number: 1, user: { login: "alice", avatar_url: "alice.png" }, additions: 100, deletions: 20 }),
        files: [
          makeFile({ filename: "src/components/App.tsx", additions: 80, deletions: 15 }),
          makeFile({ filename: "src/components/App.test.tsx", additions: 20, deletions: 5 }),
        ],
        reviews: [
          makeReview({ user: { login: "bob" }, state: "APPROVED" }),
          makeReview({ user: { login: "charlie" }, state: "COMMENTED" }),
        ],
        reviewComments: [
          makeComment({ user: { login: "bob" } }),
          makeComment({ user: { login: "charlie" } }),
        ],
      }),
      makePRWithDetails({
        pr: makePR({ number: 2, user: { login: "alice", avatar_url: "alice.png" }, additions: 50, deletions: 10 }),
        files: [makeFile({ filename: "src/utils/helpers.ts" })],
        reviews: [makeReview({ user: { login: "bob" }, state: "APPROVED" })],
        reviewComments: [],
      }),
      // Bob: 1 PR, reviewed by Alice
      makePRWithDetails({
        pr: makePR({ number: 3, user: { login: "bob", avatar_url: "bob.png" }, additions: 200, deletions: 50 }),
        files: [
          makeFile({ filename: "src/api/endpoints.ts", additions: 150, deletions: 30 }),
          makeFile({ filename: "docs/api.md", additions: 50, deletions: 20 }),
        ],
        reviews: [makeReview({ user: { login: "alice" }, state: "CHANGES_REQUESTED" })],
        reviewComments: [makeComment({ user: { login: "alice" } }), makeComment({ user: { login: "alice" } })],
      }),
    ]);
  }

  it("returns DashboardData with correct number of engineers", () => {
    const result = calculateImpact(makeTestData());
    // alice (author of 2 PRs + reviewer of 1), bob (author of 1 + reviewer of 2), charlie (reviewer of 1)
    expect(result.engineers.length).toBe(3);
  });

  it("assigns ranks in descending impact score order", () => {
    const result = calculateImpact(makeTestData());
    expect(result.engineers[0].rank).toBe(1);
    expect(result.engineers[1].rank).toBe(2);
    expect(result.engineers[2].rank).toBe(3);

    // Scores should be non-increasing
    for (let i = 1; i < result.engineers.length; i++) {
      expect(result.engineers[i].impactScore).toBeLessThanOrEqual(
        result.engineers[i - 1].impactScore
      );
    }
  });

  it("weighted total matches dimension weights", () => {
    const result = calculateImpact(makeTestData());
    for (const eng of result.engineers) {
      const expected = Math.round(
        eng.dimensions.unblocking.score * 0.3 +
          eng.dimensions.shipping.score * 0.25 +
          eng.dimensions.quality.score * 0.2 +
          eng.dimensions.ownership.score * 0.15 +
          eng.dimensions.collaboration.score * 0.1
      );
      expect(eng.impactScore).toBe(expected);
    }
  });

  it("populates metadata correctly", () => {
    const result = calculateImpact(makeTestData());
    expect(result.metadata.repository).toBe("test/repo");
    expect(result.metadata.periodDays).toBe(90);
    expect(result.metadata.totalPRsAnalyzed).toBe(3);
    expect(result.metadata.totalEngineers).toBe(3);
    expect(result.metadata.methodologyVersion).toBe("1.0");
    expect(result.metadata.generatedAt).toBeTruthy();
  });

  it("all dimension scores are 0-100", () => {
    const result = calculateImpact(makeTestData());
    for (const eng of result.engineers) {
      for (const dim of Object.values(eng.dimensions)) {
        expect(dim.score).toBeGreaterThanOrEqual(0);
        expect(dim.score).toBeLessThanOrEqual(100);
      }
    }
  });

  it("all engineers have highlights", () => {
    const result = calculateImpact(makeTestData());
    for (const eng of result.engineers) {
      expect(eng.highlights.primaryStrength).toBeTruthy();
      expect(eng.highlights.notableStats.length).toBeGreaterThan(0);
    }
  });
});
