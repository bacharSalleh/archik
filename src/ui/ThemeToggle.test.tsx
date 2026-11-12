import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeToggle } from "./ThemeToggle.tsx";

beforeEach(() => {
  document.documentElement.removeAttribute("data-theme");
  localStorage.clear();
});

afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
  localStorage.clear();
});

describe("ThemeToggle", () => {
  it("lists Dark, Light and Soft Mint", () => {
    render(<ThemeToggle />);
    const labels = screen
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(labels).toEqual(["Dark", "Light", "Soft Mint"]);
  });

  it("shows the current theme as selected", () => {
    document.documentElement.setAttribute("data-theme", "soft-mint");
    render(<ThemeToggle />);
    expect(screen.getByRole("combobox")).toHaveValue("soft-mint");
  });

  it("defaults to dark when no theme is set", () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("combobox")).toHaveValue("dark");
  });

  it("applies and saves the theme the user picks", () => {
    render(<ThemeToggle />);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "soft-mint" },
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe(
      "soft-mint",
    );
    expect(localStorage.getItem("archik-theme")).toBe("soft-mint");
  });
});
