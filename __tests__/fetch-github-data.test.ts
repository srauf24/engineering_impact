import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

vi.mock("../lib/github", () => ({
  fetchPullRequests: vi.fn(),
  fetchReviews: vi.fn(),
  fetchFiles: vi.fn(),
  fetchReviewComments: vi.fn(),
}));

import {
  fetchPullRequests,
  fetchReviews,
  fetchFiles,
  fetchReviewComments,
} from "../lib/github";
import { fetchGitHubData } from "../lib/fetch-data";

describe("fetchGitHubData", () => {
  let tmpDir: string;
  let outPath: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fetch-test-"));
    outPath = path.join(tmpDir, "raw-github-data.json");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.mocked(fetchPullRequests).mockReset();
    vi.mocked(fetchFiles).mockReset();
    vi.mocked(fetchReviews).mockReset();
    vi.mocked(fetchReviewComments).mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("assembles RawGitHubData and writes JSON file", async () => {
    const mockPR = {
      number: 42,
      title: "Test PR",
      user: { login: "dev", avatar_url: "https://example.com" },
      state: "closed" as const,
      merged_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      additions: 10,
      deletions: 5,
      changed_files: 2,
    };
    const mockFiles = [
      { filename: "src/app.ts", status: "modified", additions: 10, deletions: 5 },
    ];
    const mockReviews = [
      { user: { login: "reviewer" }, state: "APPROVED" as const, submitted_at: new Date().toISOString(), body: "LGTM" },
    ];
    const mockComments = [
      { user: { login: "reviewer" }, body: "nit", created_at: new Date().toISOString(), path: "src/app.ts", pull_request_review_id: 1 },
    ];

    vi.mocked(fetchPullRequests).mockResolvedValue([mockPR]);
    vi.mocked(fetchFiles).mockResolvedValue(mockFiles);
    vi.mocked(fetchReviews).mockResolvedValue(mockReviews);
    vi.mocked(fetchReviewComments).mockResolvedValue(mockComments);

    const result = await fetchGitHubData({
      token: "test-token",
      repo: "test/repo",
      outPath,
    });

    expect(result.metadata.repository).toBe("test/repo");
    expect(result.metadata.periodDays).toBe(90);
    expect(result.metadata.totalPRs).toBe(1);
    expect(result.pullRequests).toHaveLength(1);
    expect(result.pullRequests[0].pr.number).toBe(42);
    expect(result.pullRequests[0].files).toHaveLength(1);
    expect(result.pullRequests[0].reviews).toHaveLength(1);
    expect(result.pullRequests[0].reviewComments).toHaveLength(1);

    expect(fs.existsSync(outPath)).toBe(true);
    const written = JSON.parse(fs.readFileSync(outPath, "utf8"));
    expect(written.metadata.totalPRs).toBe(1);
  });

  it("creates output directory if it does not exist", async () => {
    const nestedPath = path.join(tmpDir, "nested", "dir", "output.json");
    vi.mocked(fetchPullRequests).mockResolvedValue([]);

    await fetchGitHubData({
      token: "test-token",
      repo: "test/repo",
      outPath: nestedPath,
    });

    expect(fs.existsSync(nestedPath)).toBe(true);
    const written = JSON.parse(fs.readFileSync(nestedPath, "utf8"));
    expect(written.pullRequests).toHaveLength(0);
  });

  it("fetches files, reviews, and comments for each PR", async () => {
    const prs = [1, 2, 3].map((n) => ({
      number: n,
      title: `PR #${n}`,
      user: { login: "dev", avatar_url: "" },
      state: "closed" as const,
      merged_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      additions: 1,
      deletions: 0,
      changed_files: 1,
    }));

    vi.mocked(fetchPullRequests).mockResolvedValue(prs);
    vi.mocked(fetchFiles).mockResolvedValue([]);
    vi.mocked(fetchReviews).mockResolvedValue([]);
    vi.mocked(fetchReviewComments).mockResolvedValue([]);

    await fetchGitHubData({ token: "t", repo: "r", outPath });

    expect(fetchFiles).toHaveBeenCalledTimes(3);
    expect(fetchReviews).toHaveBeenCalledTimes(3);
    expect(fetchReviewComments).toHaveBeenCalledTimes(3);
    expect(fetchFiles).toHaveBeenCalledWith("r", 1, "t");
    expect(fetchFiles).toHaveBeenCalledWith("r", 2, "t");
    expect(fetchFiles).toHaveBeenCalledWith("r", 3, "t");
  });

  it("script errors when GITHUB_TOKEN is not set", () => {
    // Read the script source and verify it checks for GITHUB_TOKEN
    const scriptPath = path.join(__dirname, "..", "scripts", "fetch-github-data.ts");
    const scriptContent = fs.readFileSync(scriptPath, "utf8");
    expect(scriptContent).toContain("process.env.GITHUB_TOKEN");
    expect(scriptContent).toContain("process.exit(1)");
    expect(scriptContent).toContain("GITHUB_TOKEN");
  });
});
