import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { mockEngineers } from "../fixtures/mock-dashboard-data";

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

describe("DashboardShell", () => {
  it("renders all 5 engineer cards", () => {
    render(<DashboardShell engineers={mockEngineers} />);
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(5);
  });

  it("shows placeholder text when no card is selected", () => {
    render(<DashboardShell engineers={mockEngineers} />);
    expect(screen.getByText("Click a card to see full breakdown")).toBeInTheDocument();
  });

  it("selects an engineer when their card is clicked", async () => {
    const user = userEvent.setup();
    render(<DashboardShell engineers={mockEngineers} />);

    const aliceCard = screen.getByRole("article", { name: /alice/i });
    await user.click(aliceCard);

    expect(screen.getByLabelText("Detailed breakdown for alice")).toBeInTheDocument();
    expect(aliceCard).toHaveAttribute("aria-selected", "true");
  });

  it("deselects when the same card is clicked again", async () => {
    const user = userEvent.setup();
    render(<DashboardShell engineers={mockEngineers} />);

    const aliceCard = screen.getByRole("article", { name: /alice/i });
    await user.click(aliceCard);
    expect(screen.getByLabelText("Detailed breakdown for alice")).toBeInTheDocument();

    await user.click(aliceCard);
    expect(screen.getByText("Click a card to see full breakdown")).toBeInTheDocument();
    expect(aliceCard).toHaveAttribute("aria-selected", "false");
  });

  it("switches selection when a different card is clicked", async () => {
    const user = userEvent.setup();
    render(<DashboardShell engineers={mockEngineers} />);

    const aliceCard = screen.getByRole("article", { name: /alice/i });
    const bobCard = screen.getByRole("article", { name: /bob/i });

    await user.click(aliceCard);
    expect(screen.getByLabelText("Detailed breakdown for alice")).toBeInTheDocument();

    await user.click(bobCard);
    expect(screen.getByLabelText("Detailed breakdown for bob")).toBeInTheDocument();
    expect(aliceCard).toHaveAttribute("aria-selected", "false");
    expect(bobCard).toHaveAttribute("aria-selected", "true");
  });

  it("only one card is selected at a time", async () => {
    const user = userEvent.setup();
    render(<DashboardShell engineers={mockEngineers} />);

    const cards = screen.getAllByRole("article");
    await user.click(cards[2]); // carol

    const selectedCards = cards.filter(
      (card) => card.getAttribute("aria-selected") === "true"
    );
    expect(selectedCards).toHaveLength(1);
  });

  it("supports keyboard selection with Enter", async () => {
    const user = userEvent.setup();
    render(<DashboardShell engineers={mockEngineers} />);

    const aliceCard = screen.getByRole("article", { name: /alice/i });
    aliceCard.focus();
    await user.keyboard("{Enter}");

    expect(screen.getByLabelText("Detailed breakdown for alice")).toBeInTheDocument();
  });

  it("renders the top 5 heading", () => {
    render(<DashboardShell engineers={mockEngineers} />);
    expect(
      screen.getByRole("heading", { level: 2, name: /top 5/i })
    ).toBeInTheDocument();
  });
});
