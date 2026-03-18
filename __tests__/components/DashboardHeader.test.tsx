import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardData } from "@/lib/types";

const metadata: DashboardData["metadata"] = {
  generatedAt: "2024-03-15T12:00:00Z",
  periodDays: 90,
  repository: "posthog/posthog",
  totalPRsAnalyzed: 150,
  totalEngineers: 25,
  methodologyVersion: "1.0",
};

describe("DashboardHeader", () => {
  it("renders without crashing", () => {
    render(<DashboardHeader metadata={metadata} />);
    expect(screen.getByText("Engineering Impact Dashboard")).toBeInTheDocument();
  });

  it("displays repository name", () => {
    render(<DashboardHeader metadata={metadata} />);
    expect(screen.getByText("posthog/posthog")).toBeInTheDocument();
  });

  it("displays total PRs analyzed", () => {
    render(<DashboardHeader metadata={metadata} />);
    expect(screen.getByText("150 PRs analyzed")).toBeInTheDocument();
  });

  it("displays total engineers", () => {
    render(<DashboardHeader metadata={metadata} />);
    expect(screen.getByText("25 engineers")).toBeInTheDocument();
  });

  it("displays period days", () => {
    render(<DashboardHeader metadata={metadata} />);
    expect(screen.getByText("Last 90 days")).toBeInTheDocument();
  });

  it("uses semantic heading", () => {
    render(<DashboardHeader metadata={metadata} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Engineering Impact Dashboard");
  });
});
