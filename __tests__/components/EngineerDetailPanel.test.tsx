import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EngineerDetailPanel } from "@/components/dashboard/EngineerDetailPanel";
import { mockEngineers } from "../fixtures/mock-dashboard-data";

const alice = mockEngineers[0];

describe("EngineerDetailPanel", () => {
  describe("when no engineer is selected", () => {
    it("shows placeholder prompt", () => {
      render(<EngineerDetailPanel engineer={null} />);
      expect(
        screen.getByText("Click a card to see full breakdown")
      ).toBeInTheDocument();
    });

    it("does not render any stats", () => {
      render(<EngineerDetailPanel engineer={null} />);
      expect(screen.queryByText("Dimension Scores")).not.toBeInTheDocument();
      expect(screen.queryByText("Raw Statistics")).not.toBeInTheDocument();
    });
  });

  describe("when an engineer is selected", () => {
    it("displays the engineer username and score", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("@alice")).toBeInTheDocument();
      expect(screen.getByText("92")).toBeInTheDocument();
    });

    it("displays the primary strength badge", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Prolific Reviewer")).toBeInTheDocument();
    });

    it("renders the dimension scores breakdown", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Dimension Scores")).toBeInTheDocument();
      const meters = screen.getAllByRole("meter");
      expect(meters).toHaveLength(5);
    });

    it("renders the raw statistics section", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Raw Statistics")).toBeInTheDocument();
    });

    it("displays unblocking stats", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Reviews given")).toBeInTheDocument();
      expect(screen.getByText("67")).toBeInTheDocument();
      expect(screen.getByText("Unique authors reviewed")).toBeInTheDocument();
      expect(screen.getByText("14")).toBeInTheDocument();
      expect(screen.getByText("2.1 hrs")).toBeInTheDocument();
      expect(screen.getByText("3.1")).toBeInTheDocument();
    });

    it("displays shipping stats", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("PRs merged")).toBeInTheDocument();
      expect(screen.getByText("18")).toBeInTheDocument();
      expect(screen.getByText("First-try approvals")).toBeInTheDocument();
      expect(screen.getByText("15")).toBeInTheDocument();
    });

    it("displays quality stats", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Test contributions")).toBeInTheDocument();
      expect(screen.getByText("22")).toBeInTheDocument();
    });

    it("displays ownership stats", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Directories owned")).toBeInTheDocument();
      expect(
        screen.getByText("src/api, src/auth, src/middleware")
      ).toBeInTheDocument();
    });

    it("displays highlight stats as pills", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(screen.getByText("Highlights")).toBeInTheDocument();
      expect(screen.getByText("67 reviews given")).toBeInTheDocument();
      expect(screen.getByText("18 PRs merged")).toBeInTheDocument();
      expect(screen.getByText("Avg review time: 2.1h")).toBeInTheDocument();
    });

    it("has an aria-label for the detail section", () => {
      render(<EngineerDetailPanel engineer={alice} />);
      expect(
        screen.getByLabelText("Detailed breakdown for alice")
      ).toBeInTheDocument();
    });

    it("shows N/A when avg review time is null", () => {
      const engineerWithNullTime = {
        ...alice,
        rawStats: { ...alice.rawStats, avgReviewTimeHours: null },
      };
      render(<EngineerDetailPanel engineer={engineerWithNullTime} />);
      expect(screen.getByText("N/A")).toBeInTheDocument();
    });
  });
});
