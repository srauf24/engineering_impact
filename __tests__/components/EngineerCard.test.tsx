import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EngineerCard } from "@/components/dashboard/EngineerCard";
import { EngineerImpact } from "@/lib/types";

const engineer: EngineerImpact = {
  username: "alice",
  avatarUrl: "https://example.com/alice.png",
  impactScore: 87,
  rank: 1,
  dimensions: {
    unblocking: { score: 90, percentile: 90 },
    shipping: { score: 85, percentile: 85 },
    quality: { score: 75, percentile: 75 },
    ownership: { score: 80, percentile: 80 },
    collaboration: { score: 95, percentile: 95 },
  },
  highlights: {
    primaryStrength: "Team Connector",
    notableStats: [
      "Reviewed 42 PRs from 12 unique authors",
      "Avg review turnaround: 2.3 hours",
      "Merged 15 PRs",
    ],
  },
  rawStats: {
    prsMerged: 15,
    reviewsGiven: 42,
    uniqueAuthorsReviewed: 12,
    avgReviewTimeHours: 2.3,
    directoriesOwned: ["src/components", "src/utils"],
    testContributions: 120,
    avgCommentsPerReview: 3.1,
    prsApprovedFirstTry: 12,
  },
};

describe("EngineerCard", () => {
  it("renders username and impact score", () => {
    render(<EngineerCard engineer={engineer} />);
    expect(screen.getByText("@alice")).toBeInTheDocument();
    expect(screen.getByText("87")).toBeInTheDocument();
  });

  it("renders rank badge", () => {
    render(<EngineerCard engineer={engineer} />);
    expect(screen.getByText("#1")).toBeInTheDocument();
  });

  it("renders primary strength highlight", () => {
    render(<EngineerCard engineer={engineer} />);
    expect(screen.getByText("Team Connector")).toBeInTheDocument();
  });

  it("renders notable stats", () => {
    render(<EngineerCard engineer={engineer} />);
    expect(screen.getByText("Merged 15 PRs")).toBeInTheDocument();
  });

  it("contains ImpactBreakdown (5 dimension bars)", () => {
    render(<EngineerCard engineer={engineer} />);
    const meters = screen.getAllByRole("meter");
    expect(meters).toHaveLength(5);
  });

  it("contains StatTooltip (expandable details)", () => {
    render(<EngineerCard engineer={engineer} />);
    expect(screen.getByText("Show details")).toBeInTheDocument();
  });

  it("has proper aria-label on article", () => {
    render(<EngineerCard engineer={engineer} />);
    expect(screen.getByRole("article")).toHaveAttribute(
      "aria-label",
      "Impact profile for alice"
    );
  });

  it("renders avatar image", () => {
    render(<EngineerCard engineer={engineer} />);
    const img = screen.getByAltText("alice's avatar");
    expect(img).toBeInTheDocument();
    // next/image rewrites src, so check it contains the original URL encoded
    expect(img.getAttribute("src")).toContain("example.com");
  });

  it("shows selected styling when isSelected is true", () => {
    render(<EngineerCard engineer={engineer} isSelected={true} />);
    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("aria-selected", "true");
  });

  it("calls onSelect with username when clicked", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<EngineerCard engineer={engineer} onSelect={onSelect} />);

    await user.click(screen.getByRole("article"));
    expect(onSelect).toHaveBeenCalledWith("alice");
  });

  it("is not interactive when onSelect is not provided", () => {
    render(<EngineerCard engineer={engineer} />);
    const card = screen.getByRole("article");
    expect(card).not.toHaveAttribute("tabindex");
  });
});
