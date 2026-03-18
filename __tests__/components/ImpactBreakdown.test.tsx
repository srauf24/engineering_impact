import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ImpactBreakdown } from "@/components/dashboard/ImpactBreakdown";
import { EngineerImpact } from "@/lib/types";

const dimensions: EngineerImpact["dimensions"] = {
  unblocking: { score: 85, percentile: 85 },
  shipping: { score: 72, percentile: 72 },
  quality: { score: 60, percentile: 60 },
  ownership: { score: 45, percentile: 45 },
  collaboration: { score: 90, percentile: 90 },
};

describe("ImpactBreakdown", () => {
  it("renders 5 dimension bars", () => {
    render(<ImpactBreakdown dimensions={dimensions} />);
    const meters = screen.getAllByRole("meter");
    expect(meters).toHaveLength(5);
  });

  it("displays correct labels", () => {
    render(<ImpactBreakdown dimensions={dimensions} />);
    expect(screen.getByText("Unblocking")).toBeInTheDocument();
    expect(screen.getByText("Shipping")).toBeInTheDocument();
    expect(screen.getByText("Quality")).toBeInTheDocument();
    expect(screen.getByText("Ownership")).toBeInTheDocument();
    expect(screen.getByText("Collaboration")).toBeInTheDocument();
  });

  it("displays correct scores", () => {
    render(<ImpactBreakdown dimensions={dimensions} />);
    expect(screen.getByText("85")).toBeInTheDocument();
    expect(screen.getByText("72")).toBeInTheDocument();
    expect(screen.getByText("60")).toBeInTheDocument();
    expect(screen.getByText("45")).toBeInTheDocument();
    expect(screen.getByText("90")).toBeInTheDocument();
  });

  it("sets bar widths based on score", () => {
    render(<ImpactBreakdown dimensions={dimensions} />);
    const meters = screen.getAllByRole("meter");
    expect(meters[0]).toHaveStyle({ width: "85%" });
    expect(meters[1]).toHaveStyle({ width: "72%" });
  });

  it("displays dimension weights", () => {
    render(<ImpactBreakdown dimensions={dimensions} />);
    expect(screen.getByText("30%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(screen.getByText("20%")).toBeInTheDocument();
    expect(screen.getByText("15%")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
  });
});
