import {
  RawGitHubData,
  EngineerAggregatedStats,
  EngineerImpact,
  DimensionScore,
  DashboardData,
} from "./types";

const METHODOLOGY_VERSION = "1.0";

// Dimension weights (must sum to 1.0)
const WEIGHTS = {
  unblocking: 0.3,
  shipping: 0.25,
  quality: 0.2,
  ownership: 0.15,
  collaboration: 0.1,
} as const;

// --- Aggregation ---

/**
 * Extracts the top-level directory from a file path.
 * e.g., "src/components/Button.tsx" → "src/components"
 * Returns first two path segments, or just the first if only one exists.
 */
function extractDirectory(filepath: string): string {
  const parts = filepath.split("/");
  if (parts.length >= 2) return parts.slice(0, 2).join("/");
  return parts[0];
}

/** Returns true if the file path looks like a test file */
function isTestFile(filename: string): boolean {
  return (
    /\.(test|spec)\.[^/]+$/.test(filename) ||
    filename.includes("__tests__/") ||
    filename.includes("/tests/")
  );
}

/** Returns true if the file path looks like a documentation file */
function isDocsFile(filename: string): boolean {
  return filename.endsWith(".md") || filename.startsWith("docs/");
}

function createEmptyStats(username: string, avatarUrl: string): EngineerAggregatedStats {
  return {
    username,
    avatarUrl,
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
  };
}

function getOrCreate(
  map: Map<string, EngineerAggregatedStats>,
  username: string,
  avatarUrl: string
): EngineerAggregatedStats {
  let stats = map.get(username);
  if (!stats) {
    stats = createEmptyStats(username, avatarUrl);
    map.set(username, stats);
  }
  return stats;
}

/**
 * Aggregates raw GitHub data into per-engineer stats.
 *
 * For each PR:
 *   - The PR author gets shipping stats (PRs merged, cycle time, additions/deletions)
 *   - Each reviewer gets unblocking stats (reviews given, turnaround time, comments)
 *   - File-level stats (test/docs/directories) are attributed to the PR author
 *   - Collaboration: both author and reviewers track unique collaborators
 */
export function aggregateByEngineer(
  data: RawGitHubData
): Map<string, EngineerAggregatedStats> {
  const engineers = new Map<string, EngineerAggregatedStats>();

  for (const entry of data.pullRequests) {
    const { pr, files, reviews, reviewComments } = entry;

    // Skip PRs that weren't merged
    if (!pr.merged_at) continue;

    const authorLogin = pr.user.login;
    const authorStats = getOrCreate(engineers, authorLogin, pr.user.avatar_url);

    // --- Shipping stats for PR author ---
    authorStats.prsMerged++;
    authorStats.totalAdditions += pr.additions;
    authorStats.totalDeletions += pr.deletions;

    // PR cycle time: created_at → merged_at (in hours)
    const createdAt = new Date(pr.created_at).getTime();
    const mergedAt = new Date(pr.merged_at).getTime();
    const cycleHours = (mergedAt - createdAt) / (1000 * 60 * 60);
    if (cycleHours >= 0) {
      authorStats.prCycleTimesHours.push(cycleHours);
    }

    // --- File-level stats for PR author ---
    for (const file of files) {
      // Track directories touched
      const dir = extractDirectory(file.filename);
      authorStats.directoriesTouched.set(
        dir,
        (authorStats.directoriesTouched.get(dir) || 0) + 1
      );

      // Count test and docs file contributions
      if (isTestFile(file.filename)) {
        authorStats.testFileChanges += file.additions + file.deletions;
      }
      if (isDocsFile(file.filename)) {
        authorStats.docsFileChanges += file.additions + file.deletions;
      }
    }

    // --- Check if PR was approved on first review (no CHANGES_REQUESTED before APPROVED) ---
    const reviewStates = reviews
      .filter((r) => r.user.login !== authorLogin)
      .map((r) => r.state);
    const hasChangesRequested = reviewStates.includes("CHANGES_REQUESTED");
    const hasApproval = reviewStates.includes("APPROVED");
    if (hasApproval && !hasChangesRequested) {
      authorStats.prsApprovedFirstTry++;
    }

    // --- Review stats for each reviewer ---
    // Group review comments by reviewer for comment count per review
    const commentsByReviewer = new Map<string, number>();
    for (const comment of reviewComments) {
      const reviewer = comment.user.login;
      commentsByReviewer.set(reviewer, (commentsByReviewer.get(reviewer) || 0) + 1);
    }

    const seenReviewers = new Set<string>();
    for (const review of reviews) {
      const reviewerLogin = review.user.login;

      // Skip self-reviews
      if (reviewerLogin === authorLogin) continue;

      const reviewerStats = getOrCreate(engineers, reviewerLogin, "");

      // Count each reviewer once per PR for review count
      if (!seenReviewers.has(reviewerLogin)) {
        seenReviewers.add(reviewerLogin);
        reviewerStats.reviewsGiven++;

        // Track the number of inline comments this reviewer left on this PR
        const commentCount = commentsByReviewer.get(reviewerLogin) || 0;
        reviewerStats.commentsPerReview.push(commentCount);
      }

      // Track unique authors reviewed
      reviewerStats.uniqueAuthorsReviewed.add(authorLogin);

      // Review turnaround: PR created_at → review submitted_at (in hours)
      if (review.submitted_at) {
        const submittedAt = new Date(review.submitted_at).getTime();
        const turnaroundHours = (submittedAt - createdAt) / (1000 * 60 * 60);
        if (turnaroundHours >= 0) {
          reviewerStats.reviewTurnaroundTimesHours.push(turnaroundHours);
        }
      }

      // Track review action types
      if (review.state === "CHANGES_REQUESTED") {
        reviewerStats.changesRequestedCount++;
      } else if (review.state === "APPROVED") {
        reviewerStats.approvalsGivenCount++;
      }

      // Collaboration: reviewer collaborates with author
      reviewerStats.uniqueCollaborators.add(authorLogin);
      // Author collaborates with reviewer
      authorStats.uniqueCollaborators.add(reviewerLogin);
    }
  }

  return engineers;
}

// --- Normalization ---

/**
 * Calculates the percentile rank of a value within a dataset.
 * Uses the "percentage of values below" method.
 * Returns 0-100. Empty array returns 0. Single value returns 100.
 */
export function percentileRank(values: number[], value: number): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return 100;

  const below = values.filter((v) => v < value).length;
  const equal = values.filter((v) => v === value).length;

  // Percentile = (below + 0.5 * equal) / total * 100
  return ((below + 0.5 * equal) / values.length) * 100;
}

/**
 * Normalizes a value to a 0-100 score using percentile-based normalization.
 * The score equals the percentile rank: 90th percentile → score of 90.
 */
export function normalizeToScore(values: number[], value: number): number {
  return Math.round(percentileRank(values, value));
}

// --- Dimension Scorers ---

/** Helper: average of an array, or 0 if empty */
function avg(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((sum, v) => sum + v, 0) / arr.length;
}

/**
 * Unblocking (30% weight):
 * Composite of reviews given, unique authors reviewed, review speed (inverse turnaround),
 * and review depth (avg comments per review).
 * Each sub-metric is percentile-ranked, then averaged.
 */
export function scoreUnblocking(
  stats: EngineerAggregatedStats,
  allStats: EngineerAggregatedStats[]
): DimensionScore {
  const allReviewCounts = allStats.map((s) => s.reviewsGiven);
  const allUniqueAuthors = allStats.map((s) => s.uniqueAuthorsReviewed.size);
  // For turnaround, lower is better → invert by using negative
  const allAvgTurnaround = allStats.map((s) => -avg(s.reviewTurnaroundTimesHours));
  const allAvgComments = allStats.map((s) => avg(s.commentsPerReview));

  const reviewScore = percentileRank(allReviewCounts, stats.reviewsGiven);
  const uniqueAuthorScore = percentileRank(allUniqueAuthors, stats.uniqueAuthorsReviewed.size);
  const turnaroundScore = percentileRank(allAvgTurnaround, -avg(stats.reviewTurnaroundTimesHours));
  const depthScore = percentileRank(allAvgComments, avg(stats.commentsPerReview));

  // Weighted sub-composite: reviews (35%), unique authors (25%), speed (25%), depth (15%)
  const raw = reviewScore * 0.35 + uniqueAuthorScore * 0.25 + turnaroundScore * 0.25 + depthScore * 0.15;
  const score = Math.round(raw);

  return { score, percentile: score };
}

/**
 * Shipping (25% weight):
 * Composite of PRs merged, cycle time (inverse), and first-try approval rate.
 */
export function scoreShipping(
  stats: EngineerAggregatedStats,
  allStats: EngineerAggregatedStats[]
): DimensionScore {
  const allPrsMerged = allStats.map((s) => s.prsMerged);
  // Lower cycle time is better → invert
  const allCycleTime = allStats.map((s) => -avg(s.prCycleTimesHours));
  const allApprovalRate = allStats.map((s) =>
    s.prsMerged > 0 ? s.prsApprovedFirstTry / s.prsMerged : 0
  );

  const mergedScore = percentileRank(allPrsMerged, stats.prsMerged);
  const cycleScore = percentileRank(allCycleTime, -avg(stats.prCycleTimesHours));
  const approvalRate = stats.prsMerged > 0 ? stats.prsApprovedFirstTry / stats.prsMerged : 0;
  const approvalScore = percentileRank(allApprovalRate, approvalRate);

  // Sub-weights: PRs merged (50%), cycle time (30%), approval rate (20%)
  const raw = mergedScore * 0.5 + cycleScore * 0.3 + approvalScore * 0.2;
  const score = Math.round(raw);

  return { score, percentile: score };
}

/**
 * Quality (20% weight):
 * Composite of test file contributions, review rigor (CHANGES_REQUESTED ratio),
 * and documentation contributions.
 */
export function scoreQuality(
  stats: EngineerAggregatedStats,
  allStats: EngineerAggregatedStats[]
): DimensionScore {
  const allTestChanges = allStats.map((s) => s.testFileChanges);
  const allDocsChanges = allStats.map((s) => s.docsFileChanges);
  // Review rigor: ratio of CHANGES_REQUESTED to total reviews given
  const allRigor = allStats.map((s) =>
    s.reviewsGiven > 0 ? s.changesRequestedCount / s.reviewsGiven : 0
  );

  const testScore = percentileRank(allTestChanges, stats.testFileChanges);
  const docsScore = percentileRank(allDocsChanges, stats.docsFileChanges);
  const rigor = stats.reviewsGiven > 0 ? stats.changesRequestedCount / stats.reviewsGiven : 0;
  const rigorScore = percentileRank(allRigor, rigor);

  // Sub-weights: tests (45%), rigor (35%), docs (20%)
  const raw = testScore * 0.45 + rigorScore * 0.35 + docsScore * 0.2;
  const score = Math.round(raw);

  return { score, percentile: score };
}

/**
 * Ownership (15% weight):
 * Composite of unique directories touched, concentration in top directories,
 * and total file scope (additions + deletions).
 */
export function scoreOwnership(
  stats: EngineerAggregatedStats,
  allStats: EngineerAggregatedStats[]
): DimensionScore {
  const allDirCounts = allStats.map((s) => s.directoriesTouched.size);
  // Concentration: what fraction of changes are in the top 3 directories
  const allConcentration = allStats.map((s) => {
    const counts = Array.from(s.directoriesTouched.values()).sort((a, b) => b - a);
    const total = counts.reduce((sum, c) => sum + c, 0);
    const topN = counts.slice(0, 3).reduce((sum, c) => sum + c, 0);
    return total > 0 ? topN / total : 0;
  });
  const allScope = allStats.map((s) => s.totalAdditions + s.totalDeletions);

  const dirScore = percentileRank(allDirCounts, stats.directoriesTouched.size);

  const counts = Array.from(stats.directoriesTouched.values()).sort((a, b) => b - a);
  const total = counts.reduce((sum, c) => sum + c, 0);
  const topN = counts.slice(0, 3).reduce((sum, c) => sum + c, 0);
  const concentration = total > 0 ? topN / total : 0;
  const concentrationScore = percentileRank(allConcentration, concentration);

  const scopeScore = percentileRank(allScope, stats.totalAdditions + stats.totalDeletions);

  // Sub-weights: directories (40%), concentration (30%), scope (30%)
  const raw = dirScore * 0.4 + concentrationScore * 0.3 + scopeScore * 0.3;
  const score = Math.round(raw);

  return { score, percentile: score };
}

/**
 * Collaboration (10% weight):
 * Composite of unique collaborators and cross-directory review participation.
 */
export function scoreCollaboration(
  stats: EngineerAggregatedStats,
  allStats: EngineerAggregatedStats[]
): DimensionScore {
  const allCollaborators = allStats.map((s) => s.uniqueCollaborators.size);
  // Cross-directory: number of unique directories reviewed in (approximated by unique authors × avg dirs)
  const allCrossDir = allStats.map((s) => s.uniqueAuthorsReviewed.size + s.directoriesTouched.size);

  const collabScore = percentileRank(allCollaborators, stats.uniqueCollaborators.size);
  const crossDirScore = percentileRank(
    allCrossDir,
    stats.uniqueAuthorsReviewed.size + stats.directoriesTouched.size
  );

  // Sub-weights: collaborators (60%), cross-directory (40%)
  const raw = collabScore * 0.6 + crossDirScore * 0.4;
  const score = Math.round(raw);

  return { score, percentile: score };
}

// --- Highlights ---

const DIMENSION_LABELS: Record<string, string> = {
  unblocking: "Prolific Reviewer",
  shipping: "Shipping Machine",
  quality: "Quality Guardian",
  ownership: "Codebase Steward",
  collaboration: "Team Connector",
};

/**
 * Generates human-readable highlights for an engineer.
 * primaryStrength: the dimension where they rank highest.
 * notableStats: 2-3 specific stat callouts.
 */
export function generateHighlights(
  stats: EngineerAggregatedStats,
  dimensions: EngineerImpact["dimensions"]
): EngineerImpact["highlights"] {
  // Find the dimension with the highest percentile
  const dimEntries = Object.entries(dimensions) as [string, DimensionScore][];
  dimEntries.sort((a, b) => b[1].percentile - a[1].percentile);
  const topDim = dimEntries[0][0];
  const primaryStrength = DIMENSION_LABELS[topDim] || topDim;

  // Generate notable stats
  const notableStats: string[] = [];

  if (stats.prsMerged > 0) {
    notableStats.push(`Merged ${stats.prsMerged} PRs`);
  }
  if (stats.reviewsGiven > 0) {
    notableStats.push(`Reviewed ${stats.reviewsGiven} PRs from ${stats.uniqueAuthorsReviewed.size} unique authors`);
  }
  if (stats.reviewTurnaroundTimesHours.length > 0) {
    const avgTurnaround = avg(stats.reviewTurnaroundTimesHours);
    notableStats.push(`Avg review turnaround: ${avgTurnaround.toFixed(1)} hours`);
  }
  if (stats.testFileChanges > 0) {
    notableStats.push(`${stats.testFileChanges} test-related line changes`);
  }
  if (stats.uniqueCollaborators.size > 0) {
    notableStats.push(`Collaborated with ${stats.uniqueCollaborators.size} unique engineers`);
  }

  // Keep top 3
  return {
    primaryStrength,
    notableStats: notableStats.slice(0, 3),
  };
}

// --- Main scoring function ---

/**
 * Processes raw GitHub data into per-engineer impact scores.
 *
 * Pipeline:
 * 1. Aggregate raw data per engineer
 * 2. Score each of the 5 dimensions using percentile normalization
 * 3. Compute weighted total impact score
 * 4. Generate human-readable highlights
 * 5. Sort by impact score and assign ranks
 */
export function calculateImpact(data: RawGitHubData): DashboardData {
  // Step 1: Aggregate
  const aggregated = aggregateByEngineer(data);
  const allStats = Array.from(aggregated.values());

  // Step 2-4: Score each engineer
  const engineers: EngineerImpact[] = allStats.map((stats) => {
    const dimensions = {
      unblocking: scoreUnblocking(stats, allStats),
      shipping: scoreShipping(stats, allStats),
      quality: scoreQuality(stats, allStats),
      ownership: scoreOwnership(stats, allStats),
      collaboration: scoreCollaboration(stats, allStats),
    };

    // Weighted total impact score
    const impactScore = Math.round(
      dimensions.unblocking.score * WEIGHTS.unblocking +
        dimensions.shipping.score * WEIGHTS.shipping +
        dimensions.quality.score * WEIGHTS.quality +
        dimensions.ownership.score * WEIGHTS.ownership +
        dimensions.collaboration.score * WEIGHTS.collaboration
    );

    const highlights = generateHighlights(stats, dimensions);

    // Top directories by change count
    const dirEntries = Array.from(stats.directoriesTouched.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const avgReviewTime = stats.reviewTurnaroundTimesHours.length > 0
      ? Math.round(avg(stats.reviewTurnaroundTimesHours) * 10) / 10
      : null;

    return {
      username: stats.username,
      avatarUrl: stats.avatarUrl,
      impactScore,
      rank: 0, // assigned after sorting
      dimensions,
      highlights,
      rawStats: {
        prsMerged: stats.prsMerged,
        reviewsGiven: stats.reviewsGiven,
        uniqueAuthorsReviewed: stats.uniqueAuthorsReviewed.size,
        avgReviewTimeHours: avgReviewTime,
        directoriesOwned: dirEntries.map(([dir]) => dir),
        testContributions: stats.testFileChanges,
        avgCommentsPerReview: Math.round(avg(stats.commentsPerReview) * 10) / 10,
        prsApprovedFirstTry: stats.prsApprovedFirstTry,
      },
    };
  });

  // Step 5: Sort and rank
  engineers.sort((a, b) => b.impactScore - a.impactScore);
  engineers.forEach((eng, i) => {
    eng.rank = i + 1;
  });

  return {
    metadata: {
      generatedAt: new Date().toISOString(),
      periodDays: data.metadata.periodDays,
      repository: data.metadata.repository,
      totalPRsAnalyzed: data.metadata.totalPRs,
      totalEngineers: engineers.length,
      methodologyVersion: METHODOLOGY_VERSION,
    },
    engineers,
  };
}
