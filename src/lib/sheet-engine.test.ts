import { describe, it, expect } from "vitest";
import { computeSheet, colName, parseRef, toNumber, formatValue, toCSV, key, type SheetData } from "./sheet-engine";

const sheet = (cells: Record<string, string>, types: SheetData["cols"][number]["type"][] = []): SheetData => ({
  cols: Array.from({ length: 6 }, (_, i) => ({ type: types[i] ?? "text" })),
  rows: 20,
  cells,
});
const val = (cells: Record<string, string>, k: string, types?: SheetData["cols"][number]["type"][]) =>
  computeSheet(sheet(cells, types)).get(k);

describe("referências", () => {
  it("colName / parseRef", () => {
    expect(colName(0)).toBe("A");
    expect(colName(25)).toBe("Z");
    expect(colName(26)).toBe("AA");
    expect(parseRef("B3")).toEqual({ r: 2, c: 1 });
    expect(parseRef("$AA$10")).toEqual({ r: 9, c: 26 });
    expect(parseRef("hello")).toBeNull();
  });
});

describe("números em formato PT", () => {
  it("aceita vírgula decimal, milhares, euro e percentagem", () => {
    expect(toNumber("1.234,56")).toBe(1234.56);
    expect(toNumber("12,5")).toBe(12.5);
    expect(toNumber("1,234.5")).toBe(1234.5);
    expect(toNumber("250 €")).toBe(250);
    expect(toNumber("15%")).toBe(0.15);
    expect(toNumber("abc")).toBeNull();
    expect(toNumber("")).toBeNull();
  });
});

describe("fórmulas", () => {
  it("aritmética e precedência", () => {
    expect(val({ "0,0": "=1+2*3" }, "0,0")).toBe(7);
    expect(val({ "0,0": "=(1+2)*3" }, "0,0")).toBe(9);
    expect(val({ "0,0": "=2^3" }, "0,0")).toBe(8);
    expect(val({ "0,0": "=-4+10" }, "0,0")).toBe(6);
    expect(val({ "0,0": "=200*15%" }, "0,0")).toBe(30);
  });
  it("vírgula decimal nas fórmulas (formato PT)", () => {
    expect(val({ "0,0": "100", "0,1": "=A1*0,23" }, "0,1")).toBeCloseTo(23);
    expect(val({ "0,0": "=ARRED(2,345;2)" }, "0,0")).toBe(2.35);
    expect(val({ "0,0": "1", "1,0": "2", "2,0": "=SOMA(A1;A2)", "3,0": "=SOMA(A1,A2)" }, "3,0")).toBe(3);
  });
    it("referências a outras células (incluindo formato PT)", () => {
    expect(val({ "0,0": "1.000,50", "0,1": "2", "0,2": "=A1*B1" }, "0,2")).toBe(2001);
  });
  it("SOMA / SUM, MÉDIA, MIN, MAX, CONTAR em intervalos", () => {
    const c = { "0,0": "10", "1,0": "20", "2,0": "texto", "3,0": "30", "4,0": "=SOMA(A1:A4)", "4,1": "=SUM(A1:A4)",
      "5,0": "=MÉDIA(A1:A4)", "5,1": "=MIN(A1:A4)", "5,2": "=MAX(A1:A4)", "5,3": "=CONTAR(A1:A4)" };
    const v = computeSheet(sheet(c));
    expect(v.get("4,0")).toBe(60);
    expect(v.get("4,1")).toBe(60);
    expect(v.get("5,0")).toBe(20);
    expect(v.get("5,1")).toBe(10);
    expect(v.get("5,2")).toBe(30);
    expect(v.get("5,3")).toBe(3);
  });
  it("SE / IF com comparações e ponto e vírgula", () => {
    expect(val({ "0,0": "5", "0,1": '=SE(A1>3;"alto";"baixo")' }, "0,1")).toBe("alto");
    expect(val({ "0,0": "1", "0,1": '=IF(A1>3,"alto","baixo")' }, "0,1")).toBe("baixo");
  });
  it("ARRED e concatenação", () => {
    expect(val({ "0,0": "=ARRED(2/3;2)" }, "0,0")).toBe(0.67);
    expect(val({ "0,0": "Lote", "0,1": '=A1&" 12"' }, "0,1")).toBe("Lote 12");
  });
  it("caixas de verificação contam como 1/0", () => {
    const v = computeSheet(sheet({ "0,0": "TRUE", "1,0": "", "2,0": "TRUE", "3,0": "=SOMA(A1:A3)" }, ["checkbox"]));
    expect(v.get("0,0")).toBe(true);
    expect(v.get("1,0")).toBe(false);
    expect(v.get("3,0")).toBe(2);
  });
  it("erros: divisão por zero, nome desconhecido, circular, texto em conta", () => {
    expect(val({ "0,0": "=1/0" }, "0,0")).toEqual({ error: "#DIV/0!" });
    expect(val({ "0,0": "=XPTO(1)" }, "0,0")).toEqual({ error: "#NOME?" });
    expect(val({ "0,0": "=B1", "0,1": "=A1" }, "0,0")).toEqual({ error: "#CIRC!" });
    expect(val({ "0,0": "abc", "0,1": "=A1*2" }, "0,1")).toEqual({ error: "#VALOR!" });
    expect(val({ "0,0": "=1+" }, "0,0")).toEqual({ error: "#ERRO" });
  });
});

describe("formatação e CSV", () => {
  it("formata por tipo de coluna", () => {
    expect(formatValue(1234.5, "currency").replace(/\s/g, " ")).toMatch(/1\s?234,50\s?€/);
    expect(formatValue(0.15, "percent")).toMatch(/15\s?%/);
    expect(formatValue("2026-12-08", "date")).toBe("08/12/2026");
    expect(formatValue(true, "checkbox")).toBe("✓");
  });
  it("exporta CSV com ponto e vírgula e vírgula decimal", () => {
    const d = sheet({ [key(0, 0)]: "Item", [key(0, 1)]: "Valor", [key(1, 0)]: "Janela; grande", [key(1, 1)]: "12,5" });
    const csv = toCSV(d, computeSheet(d));
    expect(csv.split("\n")[0]).toBe("Item;Valor;;;;");
    expect(csv.split("\n")[1]).toBe('"Janela; grande";12,5;;;;');
  });
});

import { insertRow, deleteRow, insertCol, deleteCol } from "./sheet-engine";

describe("inserir / remover linhas e colunas", () => {
  const base = (): SheetData => ({
    cols: [{ type: "text" }, { type: "number" }, { type: "number" }],
    rows: 6,
    cells: { "1,1": "10", "2,1": "20", "3,1": "30", "4,1": "=SOMA(B2:B4)", "4,2": '=B3*2&" (B3)"' },
  });
  it("remover linha encolhe o intervalo e mantém o total certo", () => {
    const d = deleteRow(base(), 2); // apaga a linha 3 (valor 20)
    expect(d.cells["3,1"]).toBe("=SOMA(B2:B3)");
    expect(d.cells["3,2"]).toBe('=#REF!*2&" (B3)"');
    expect(computeSheet(d).get("3,1")).toBe(40);
    expect(d.rows).toBe(5);
  });
  it("inserir linha alarga o intervalo", () => {
    const d = insertRow(base(), 2);
    expect(d.cells["5,1"]).toBe("=SOMA(B2:B5)");
    expect(d.cells["3,1"]).toBe("20");
    expect(computeSheet(d).get("5,1")).toBe(60);
  });
  it("colunas: inserir e remover ajustam letras", () => {
    const ins = insertCol(base(), 1);
    expect(ins.cells["4,2"]).toBe("=SOMA(C2:C4)");
    expect(ins.cols.length).toBe(4);
    const del = deleteCol(base(), 0);
    expect(del.cells["4,0"]).toBe("=SOMA(A2:A4)");
    expect(computeSheet(del).get("4,0")).toBe(60);
  });
});
