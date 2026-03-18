import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScoreTooltip } from "@/components/dashboard/ScoreTooltip";

const details = ["42 reviews given", "12 unique authors", "2.3h avg turnaround"];

describe("ScoreTooltip", () => {
  it("renders the info button with correct aria-label", () => {
    render(<ScoreTooltip label="Unblocking" details={details} />);
    expect(screen.getByRole("button", { name: "Details for Unblocking" })).toBeInTheDocument();
  });

  it("does not show tooltip content by default", () => {
    render(<ScoreTooltip label="Unblocking" details={details} />);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.queryByText("42 reviews given")).not.toBeInTheDocument();
  });

  it("shows tooltip on hover", async () => {
    const user = userEvent.setup();
    render(<ScoreTooltip label="Unblocking" details={details} />);

    const button = screen.getByRole("button", { name: "Details for Unblocking" });
    await user.hover(button);

    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(screen.getByText("Unblocking")).toBeInTheDocument();
    expect(screen.getByText("42 reviews given")).toBeInTheDocument();
    expect(screen.getByText("12 unique authors")).toBeInTheDocument();
    expect(screen.getByText("2.3h avg turnaround")).toBeInTheDocument();
  });

  it("hides tooltip when mouse leaves", async () => {
    const user = userEvent.setup();
    render(<ScoreTooltip label="Unblocking" details={details} />);

    const button = screen.getByRole("button", { name: "Details for Unblocking" });
    await user.hover(button);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    await user.unhover(button);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("shows tooltip on focus", async () => {
    const user = userEvent.setup();
    render(<ScoreTooltip label="Unblocking" details={details} />);

    await user.tab();
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(screen.getByText("42 reviews given")).toBeInTheDocument();
  });

  it("hides tooltip on blur", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <ScoreTooltip label="Unblocking" details={details} />
        <button>other</button>
      </div>
    );

    await user.tab(); // focus tooltip button
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    await user.tab(); // move to "other" button
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("renders all detail items in the list", async () => {
    const user = userEvent.setup();
    render(<ScoreTooltip label="Shipping" details={["10 PRs merged", "8 first-try"]} />);

    await user.hover(screen.getByRole("button", { name: "Details for Shipping" }));

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("10 PRs merged");
    expect(items[1]).toHaveTextContent("8 first-try");
  });
});
