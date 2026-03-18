import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StatTooltip } from "@/components/dashboard/StatTooltip";
import { EngineerImpact } from "@/lib/types";

const rawStats: EngineerImpact["rawStats"] = {
  prsMerged: 15,
  reviewsGiven: 42,
  uniqueAuthorsReviewed: 8,
  avgReviewTimeHours: 3.5,
  directoriesOwned: ["src/components", "src/utils"],
  testContributions: 120,
  avgCommentsPerReview: 2.4,
  prsApprovedFirstTry: 12,
};

const dimensions: EngineerImpact["dimensions"] = {
  unblocking: { score: 85, percentile: 85 },
  shipping: { score: 72, percentile: 72 },
  quality: { score: 60, percentile: 60 },
  ownership: { score: 45, percentile: 45 },
  collaboration: { score: 90, percentile: 90 },
};

describe("StatTooltip", () => {
  it("renders collapsed by default", () => {
    render(<StatTooltip rawStats={rawStats} dimensions={dimensions} />);
    expect(screen.getByText("Show details")).toBeInTheDocument();
    expect(screen.queryByText("Reviews given")).not.toBeInTheDocument();
  });

  it("has aria-expanded attribute set to false initially", () => {
    render(<StatTooltip rawStats={rawStats} dimensions={dimensions} />);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("expands on click and shows raw stats", async () => {
    const user = userEvent.setup();
    render(<StatTooltip rawStats={rawStats} dimensions={dimensions} />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Reviews given")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("PRs merged")).toBeInTheDocument();
    expect(screen.getByText("15")).toBeInTheDocument();
  });

  it("displays correct numeric values", async () => {
    const user = userEvent.setup();
    render(<StatTooltip rawStats={rawStats} dimensions={dimensions} />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByText("8")).toBeInTheDocument(); // unique authors
    expect(screen.getByText("3.5 hrs")).toBeInTheDocument(); // avg turnaround
    expect(screen.getByText("2.4")).toBeInTheDocument(); // avg comments
    expect(screen.getByText("120")).toBeInTheDocument(); // test contributions
  });

  it("collapses on second click", async () => {
    const user = userEvent.setup();
    render(<StatTooltip rawStats={rawStats} dimensions={dimensions} />);

    await user.click(screen.getByRole("button"));
    expect(screen.getByText("Hide details")).toBeInTheDocument();

    await user.click(screen.getByRole("button"));
    expect(screen.getByText("Show details")).toBeInTheDocument();
    expect(screen.queryByText("Reviews given")).not.toBeInTheDocument();
  });
});
