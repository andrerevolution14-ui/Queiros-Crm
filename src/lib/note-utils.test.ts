import { describe, it, expect } from "vitest";
import { stripHtml, markdownOrTextToHtml, HIGHLIGHT_COLORS } from "./note-utils";

describe("note-utils", () => {
  it("stripHtml should remove all HTML tags and decode spaces", () => {
    expect(stripHtml("<p>Olá <strong>Mundo</strong>!</p>")).toBe("Olá Mundo!");
    expect(stripHtml("<mark style=\"background-color: #fef08a;\">Importante</mark>")).toBe("Importante");
    expect(stripHtml("Linha 1<br/>Linha 2")).toBe("Linha 1 Linha 2");
    expect(stripHtml("")).toBe("");
  });

  it("markdownOrTextToHtml should leave HTML intact", () => {
    const html = "<p>Olá <b>Mundo</b></p>";
    expect(markdownOrTextToHtml(html)).toBe(html);
  });

  it("markdownOrTextToHtml should convert markdown to html", () => {
    const raw = "**Negrito** e __sublinhado__ e ==destaque==\nSegunda linha";
    const res = markdownOrTextToHtml(raw);
    expect(res).toContain("<strong>Negrito</strong>");
    expect(res).toContain("<u>sublinhado</u>");
    expect(res).toContain("<mark style=\"background-color: #fef08a;\">destaque</mark>");
    expect(res).toContain("<p>Segunda linha</p>");
  });

  it("should have valid highlight colors", () => {
    expect(HIGHLIGHT_COLORS.length).toBeGreaterThan(5);
    expect(HIGHLIGHT_COLORS[0].color).toMatch(/^#[0-9a-fA-F]{6}$/);
  });
});
