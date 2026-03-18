import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MethodologyFooter } from "@/components/dashboard/MethodologyFooter";

describe("MethodologyFooter", () => {
  it("renders collapsed by default", () => {
    render(<MethodologyFooter methodologyVersion="1.0" />);
    expect(screen.getByText("How is impact calculated?")).toBeInTheDocument();
    expect(screen.queryByText("Dimensions & Weights")).not.toBeInTheDocument();
  });

  it("has aria-expanded set to false initially", () => {
    render(<MethodologyFooter methodologyVersion="1.0" />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false");
  });

  it("expands on click to show methodology", async () => {
    const user = userEvent.setup();
    render(<MethodologyFooter methodologyVersion="1.0" />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Dimensions & Weights")).toBeInTheDocument();
  });

  it("displays all 5 dimensions with weights", async () => {
    const user = userEvent.setup();
    render(<MethodologyFooter methodologyVersion="1.0" />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByText("Unblocking Others")).toBeInTheDocument();
    expect(screen.getByText("Shipping Reliably")).toBeInTheDocument();
    expect(screen.getByText("Quality Contribution")).toBeInTheDocument();
    expect(screen.getByText("Ownership & Reach")).toBeInTheDocument();
    expect(screen.getByText("Collaboration")).toBeInTheDocument();

    expect(screen.getByText("30%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(screen.getByText("20%")).toBeInTheDocument();
    expect(screen.getByText("15%")).toBeInTheDocument();
    expect(screen.getByText("10%")).toBeInTheDocument();
  });

  it("displays methodology version", async () => {
    const user = userEvent.setup();
    render(<MethodologyFooter methodologyVersion="1.0" />);

    await user.click(screen.getByRole("button"));

    expect(screen.getByText(/Methodology version: 1\.0/)).toBeInTheDocument();
  });
});
