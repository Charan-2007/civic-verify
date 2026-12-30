import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

describe("Theme persistence and default", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("cv-guide-seen", "1");
    document.documentElement.classList.add("dark");
    window.history.pushState({}, "", "/");
  });

  it("defaults to dark mode", () => {
    render(<App />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("button", { name: /switch to light mode/i })).toBeTruthy();
  });

  it("toggles between dark and light mode and persists in localStorage", () => {
    render(<App />);
    const toggle = screen.getByRole("button", { name: /switch to light mode/i });
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("cv-theme")).toBe("light");

    const darkToggle = screen.getByRole("button", { name: /switch to dark mode/i });
    fireEvent.click(darkToggle);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("cv-theme")).toBe("dark");
  });
});
