import { describe, it, expect } from "vitest";
import { cn, formatCurrency, formatDate, formatPercent } from "@/lib/utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("handles conditional classes", () => {
    expect(cn("base", false && "hidden", "visible")).toBe("base visible");
  });

  it("resolves tailwind conflicts (last wins)", () => {
    const result = cn("p-4", "p-2");
    expect(result).toBe("p-2");
  });

  it("handles empty inputs", () => {
    expect(cn()).toBe("");
  });

  it("handles undefined and null", () => {
    expect(cn("a", undefined, null, "b")).toBe("a b");
  });

  it("handles arrays", () => {
    expect(cn(["a", "b"])).toBe("a b");
  });
});

describe("formatCurrency", () => {
  it("formats a positive number as BRL by default", () => {
    const result = formatCurrency(1234.56);
    // pt-BR BRL formatting uses "R$" and dot/comma separators
    expect(result).toContain("R$");
    expect(result).toContain("1.234,56");
  });

  it("formats zero", () => {
    const result = formatCurrency(0);
    expect(result).toContain("R$");
    expect(result).toContain("0,00");
  });

  it("formats negative values", () => {
    const result = formatCurrency(-500);
    expect(result).toContain("500,00");
  });

  it("formats with a different currency", () => {
    const result = formatCurrency(1000, "USD");
    expect(result).toContain("US$");
    expect(result).toContain("1.000,00");
  });

  it("formats large numbers", () => {
    const result = formatCurrency(1000000);
    expect(result).toContain("1.000.000,00");
  });

  it("formats small decimals", () => {
    const result = formatCurrency(0.01);
    expect(result).toContain("0,01");
  });
});

describe("formatDate", () => {
  it("formats a string date", () => {
    // Use a full ISO string to avoid timezone ambiguity with date-only strings
    const result = formatDate("2024-01-15T12:00:00");
    expect(result).toBe("15/01/2024");
  });

  it("formats a Date object", () => {
    // Use UTC-based date to avoid timezone issues
    const d = new Date(2024, 5, 20); // June 20, 2024 local time
    const result = formatDate(d);
    expect(result).toBe("20/06/2024");
  });

  it("formats ISO date string with time", () => {
    const result = formatDate("2024-12-31T23:59:59Z");
    // This may vary by timezone but should still be a valid pt-BR date
    expect(result).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });
});

describe("formatPercent", () => {
  it("formats a positive percentage", () => {
    const result = formatPercent(25);
    expect(result).toBe("25,0%");
  });

  it("formats zero", () => {
    const result = formatPercent(0);
    expect(result).toBe("0,0%");
  });

  it("formats negative percentage", () => {
    const result = formatPercent(-15.7);
    expect(result).toBe("-15,7%");
  });

  it("formats a small decimal percentage", () => {
    const result = formatPercent(0.5);
    expect(result).toBe("0,5%");
  });

  it("rounds to one decimal place", () => {
    const result = formatPercent(33.33);
    expect(result).toBe("33,3%");
  });

  it("formats 100%", () => {
    const result = formatPercent(100);
    expect(result).toBe("100,0%");
  });

  it("formats values over 100%", () => {
    const result = formatPercent(250);
    expect(result).toBe("250,0%");
  });
});
