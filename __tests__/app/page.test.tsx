import { render, screen, within } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { mockDashboardData } from "../fixtures/mock-dashboard-data";

vi.mock("@/data/engineer-impacts.json", () => ({
  default: mockDashboardData,
}));

// Must import after mock is registered
import Dashboard from "@/app/page";

// Stub next/image to a plain img
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

describe("Dashboard page", () => {
  it("renders the dashboard header with metadata", () => {
    render(<Dashboard />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Engineering Impact Dashboard"
    );
    expect(screen.getByText("posthog/posthog")).toBeInTheDocument();
    expect(screen.getByText("342 PRs analyzed")).toBeInTheDocument();
    expect(screen.getByText("28 engineers")).toBeInTheDocument();
    expect(screen.getByText("Last 90 days")).toBeInTheDocument();
  });

  it("renders the top 5 section heading", () => {
    render(<Dashboard />);

    expect(
      screen.getByRole("heading", { level: 2, name: /top 5 most impactful/i })
    ).toBeInTheDocument();
  });

  it("renders exactly 5 engineer cards in ranked order", () => {
    render(<Dashboard />);

    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(5);

    // Verify rank ordering by checking usernames appear in correct order
    expect(within(cards[0]).getByText("@alice")).toBeInTheDocument();
    expect(within(cards[1]).getByText("@bob")).toBeInTheDocument();
    expect(within(cards[2]).getByText("@carol")).toBeInTheDocument();
    expect(within(cards[3]).getByText("@dave")).toBeInTheDocument();
    expect(within(cards[4]).getByText("@eve")).toBeInTheDocument();
  });

  it("displays impact scores for each engineer", () => {
    render(<Dashboard />);

    expect(screen.getByText("92")).toBeInTheDocument();
    expect(screen.getByText("84")).toBeInTheDocument();
    expect(screen.getByText("76")).toBeInTheDocument();
    expect(screen.getByText("68")).toBeInTheDocument();
    expect(screen.getByText("55")).toBeInTheDocument();
  });

  it("renders the detail placeholder section", () => {
    render(<Dashboard />);

    expect(
      screen.getByText("Click a card to see full breakdown")
    ).toBeInTheDocument();
  });

  it("renders the methodology footer", () => {
    render(<Dashboard />);

    expect(
      screen.getByText("How is impact calculated?")
    ).toBeInTheDocument();
  });

  it("has correct section landmarks", () => {
    render(<Dashboard />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument(); // header
    expect(screen.getByRole("contentinfo")).toBeInTheDocument(); // footer
    expect(screen.getByRole("region", { name: /top engineers/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /engineer details/i })).toBeInTheDocument();
  });
});
