import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DocStatusBadge, StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("renders icon and text for all 3 query states", () => {
    const cases = [
      { status: "verified" as const, text: "Verified" },
      { status: "amended" as const, text: "Amended" },
      { status: "insufficient_evidence" as const, text: "No Evidence" },
    ];

    for (const c of cases) {
      const { container, unmount } = render(<StatusBadge status={c.status} />);
      expect(screen.getByText(c.text)).toBeTruthy();
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("renders icon and text for active and superseded document badges", () => {
    const { container, unmount } = render(<DocStatusBadge status="active" />);
    expect(screen.getByText("Active")).toBeTruthy();
    expect(container.querySelector("svg")).toBeTruthy();
    unmount();

    const sup = render(<DocStatusBadge status="superseded" />);
    expect(screen.getByText("Superseded")).toBeTruthy();
    expect(sup.container.querySelector("svg")).toBeTruthy();
  });
});
