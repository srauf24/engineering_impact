import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  fetchPullRequests,
  fetchReviews,
  fetchFiles,
  fetchReviewComments,
} from "../lib/github";

const TOKEN = "test-token";
const REPO = "test/repo";

function mockResponse(
  body: unknown,
  options: {
    status?: number;
    headers?: Record<string, string>;
  } = {}
) {
  const { status = 200, headers = {} } = options;
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: () => Promise.resolve(body),
    headers: new Headers(headers),
  } as Response;
}

function makePR(
  number: number,
  mergedDaysAgo: number | null
): Record<string, unknown> {
  const mergedAt = mergedDaysAgo !== null
    ? new Date(Date.now() - mergedDaysAgo * 86400000).toISOString()
    : null;
  return {
    number,
    title: `PR #${number}`,
    user: { login: "dev", avatar_url: "https://example.com/avatar" },
    state: "closed",
    merged_at: mergedAt,
    created_at: new Date().toISOString(),
    additions: 10,
    deletions: 5,
    changed_files: 2,
  };
}

describe("fetchPullRequests", () => {
  beforeEach(() => {
    vi.spyOn(global, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns merged PRs within the date cutoff", async () => {
    const prs = [makePR(1, 10), makePR(2, 30), makePR(3, 60)];
    vi.mocked(global.fetch).mockResolvedValueOnce(mockResponse(prs));
    // Second page returns empty to stop pagination
    vi.mocked(global.fetch).mockResolvedValueOnce(mockResponse([]));

    const result = await fetchPullRequests(REPO, TOKEN, 90);
    expect(result).toHaveLength(3);
    expect(result[0].number).toBe(1);
  });

  it("stops collecting when PRs are older than cutoff", async () => {
    const prs = [makePR(1, 10), makePR(2, 100)]; // PR 2 is outside 90-day window
    vi.mocked(global.fetch).mockResolvedValueOnce(mockResponse(prs));

    const result = await fetchPullRequests(REPO, TOKEN, 90);
    expect(result).toHaveLength(1);
    expect(result[0].number).toBe(1);
  });

  it("skips unmerged PRs", async () => {
    const prs = [makePR(1, null), makePR(2, 10)];
    vi.mocked(global.fetch).mockResolvedValueOnce(mockResponse(prs));
    vi.mocked(global.fetch).mockResolvedValueOnce(mockResponse([]));

    const result = await fetchPullRequests(REPO, TOKEN, 90);
    expect(result).toHaveLength(1);
    expect(result[0].number).toBe(2);
  });

  it("handles rate limiting by waiting and retrying", async () => {
    const resetTime = Math.floor(Date.now() / 1000) + 1; // 1 second from now
    vi.mocked(global.fetch)
      .mockResolvedValueOnce(
        mockResponse({}, {
          status: 403,
          headers: {
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(resetTime),
          },
        })
      )
      .mockResolvedValueOnce(mockResponse([makePR(1, 10)]))
      .mockResolvedValueOnce(mockResponse([]));

    const result = await fetchPullRequests(REPO, TOKEN, 90);
    expect(result).toHaveLength(1);
    expect(global.fetch).toHaveBeenCalledTimes(3);
  }, 10000);
});

describe("fetchReviews", () => {
  beforeEach(() => {
    vi.spyOn(global, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns reviews for a PR", async () => {
    const reviews = [
      { user: { login: "reviewer" }, state: "APPROVED", submitted_at: new Date().toISOString(), body: "LGTM" },
    ];
    vi.mocked(global.fetch).mockResolvedValueOnce(
      mockResponse(reviews, { headers: {} })
    );

    const result = await fetchReviews(REPO, 1, TOKEN);
    expect(result).toHaveLength(1);
    expect(result[0].state).toBe("APPROVED");
  });
});

describe("fetchFiles", () => {
  beforeEach(() => {
    vi.spyOn(global, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns files for a PR", async () => {
    const files = [
      { filename: "src/index.ts", status: "modified", additions: 5, deletions: 2 },
    ];
    vi.mocked(global.fetch).mockResolvedValueOnce(
      mockResponse(files, { headers: {} })
    );

    const result = await fetchFiles(REPO, 1, TOKEN);
    expect(result).toHaveLength(1);
    expect(result[0].filename).toBe("src/index.ts");
  });
});

describe("fetchReviewComments", () => {
  beforeEach(() => {
    vi.spyOn(global, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns review comments for a PR", async () => {
    const comments = [
      {
        user: { login: "reviewer" },
        body: "nit: rename this",
        created_at: new Date().toISOString(),
        path: "src/index.ts",
        pull_request_review_id: 1,
      },
    ];
    vi.mocked(global.fetch).mockResolvedValueOnce(
      mockResponse(comments, { headers: {} })
    );

    const result = await fetchReviewComments(REPO, 1, TOKEN);
    expect(result).toHaveLength(1);
    expect(result[0].path).toBe("src/index.ts");
  });
});

describe("fetchAllPages (via fetchReviews)", () => {
  beforeEach(() => {
    vi.spyOn(global, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("follows pagination Link headers", async () => {
    const page1 = [{ user: { login: "a" }, state: "APPROVED", submitted_at: "", body: "" }];
    const page2 = [{ user: { login: "b" }, state: "COMMENTED", submitted_at: "", body: "" }];

    vi.mocked(global.fetch)
      .mockResolvedValueOnce(
        mockResponse(page1, {
          headers: { Link: '<https://api.github.com/next?page=2>; rel="next"' },
        })
      )
      .mockResolvedValueOnce(
        mockResponse(page2, { headers: {} })
      );

    const result = await fetchReviews(REPO, 1, TOKEN);
    expect(result).toHaveLength(2);
    expect(result[0].user.login).toBe("a");
    expect(result[1].user.login).toBe("b");
  });
});
