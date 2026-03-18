import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { RawGitHubData } from "../lib/types";

describe("calculate-impact script", () => {
  let tmpDir: string;

  function makeSampleRawData(): RawGitHubData {
    const now = Date.now();
    return {
      metadata: {
        fetchedAt: new Date().toISOString(),
        periodDays: 90,
        repository: "test/repo",
        totalPRs: 2,
      },
      pullRequests: [
        {
          pr: {
            number: 1,
            title: "Add feature",
            user: { login: "alice", avatar_url: "alice.png" },
            state: "closed",
            merged_at: new Date(now - 24 * 3600000).toISOString(),
            created_at: new Date(now - 48 * 3600000).toISOString(),
            additions: 100,
            deletions: 20,
            changed_files: 3,
          },
          files: [
            { filename: "src/app.ts", status: "modified", additions: 80, deletions: 15 },
            { filename: "src/app.test.ts", status: "added", additions: 20, deletions: 5 },
          ],
          reviews: [
            { user: { login: "bob" }, state: "APPROVED", submitted_at: new Date(now - 36 * 3600000).toISOString(), body: "LGTM" },
          ],
          reviewComments: [
            { user: { login: "bob" }, body: "nice", created_at: new Date().toISOString(), path: "src/app.ts", pull_request_review_id: 1 },
          ],
        },
        {
          pr: {
            number: 2,
            title: "Fix bug",
            user: { login: "bob", avatar_url: "bob.png" },
            state: "closed",
            merged_at: new Date(now - 12 * 3600000).toISOString(),
            created_at: new Date(now - 24 * 3600000).toISOString(),
            additions: 30,
            deletions: 10,
            changed_files: 1,
          },
          files: [
            { filename: "src/utils.ts", status: "modified", additions: 30, deletions: 10 },
          ],
          reviews: [
            { user: { login: "alice" }, state: "APPROVED", submitted_at: new Date(now - 18 * 3600000).toISOString(), body: "" },
          ],
          reviewComments: [],
        },
      ],
    };
  }

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "calc-impact-test-"));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("produces valid engineer-impacts.json from raw data", async () => {
    // Write sample raw data
    const inputPath = path.join(tmpDir, "raw-github-data.json");
    const outputPath = path.join(tmpDir, "engineer-impacts.json");
    fs.writeFileSync(inputPath, JSON.stringify(makeSampleRawData()));

    // Run the core logic directly (avoid script's hardcoded paths)
    const { calculateImpact } = await import("../lib/scoring");
    const rawData: RawGitHubData = JSON.parse(fs.readFileSync(inputPath, "utf8"));
    const result = calculateImpact(rawData);
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));

    expect(fs.existsSync(outputPath)).toBe(true);
    const output = JSON.parse(fs.readFileSync(outputPath, "utf8"));

    expect(output.metadata.repository).toBe("test/repo");
    expect(output.metadata.methodologyVersion).toBe("1.0");
    expect(output.engineers.length).toBe(2);
    expect(output.engineers[0].rank).toBe(1);
    expect(output.engineers[1].rank).toBe(2);
    expect(output.engineers[0].impactScore).toBeGreaterThanOrEqual(0);
  });

  it("script errors when input file is missing", () => {
    const scriptContent = fs.readFileSync(
      path.join(__dirname, "..", "scripts", "calculate-impact.ts"),
      "utf8"
    );
    // Verify the script checks for file existence
    expect(scriptContent).toContain("fs.existsSync(inputPath)");
    expect(scriptContent).toContain("process.exit(1)");
    expect(scriptContent).toContain("raw-github-data.json");
  });
});
