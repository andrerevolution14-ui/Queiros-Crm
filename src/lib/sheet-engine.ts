/**
 * Motor das "Folhas" (folhas de cálculo dentro do CRM).
 *
 * - Células guardadas como texto cru: "123", "Olá", "=SOMA(B2:B5)".
 * - Fórmulas ao estilo Excel/Sheets, com nomes em português e inglês.
 * - Números aceitam formato PT ("1.234,56", "12 €", "15%").
 */

export type ColumnType = "text" | "number" | "currency" | "percent" | "date" | "checkbox";

export interface SheetColumn {
  type: ColumnType;
  width?: number;
}

export interface SheetData {
  cols: SheetColumn[];
  rows: number;
  /** chave "linha,coluna" (base 0) → texto cru */
  cells: Record<string, string>;
  /** primeira linha funciona como cabeçalho (negrito, sem totais) */
  header?: boolean;
}

export type CellValue = number | string | boolean | { error: string };

export const key = (r: number, c: number) => `${r},${c}`;

export function colName(c: number): string {
  let s = "";
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function parseRef(ref: string): { r: number; c: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d{1,5})$/.exec(ref.trim());
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
  const r = Number(m[2]) - 1;
  if (r < 0) return null;
  return { r, c: c - 1 };
}

export const isError = (v: CellValue): v is { error: string } => typeof v === "object" && v !== null && "error" in v;

/** Converte texto escrito pelo utilizador em número (aceita formato PT). */
export function toNumber(raw: string): number | null {
  let s = raw.trim().replace(/\s/g, "").replace(/€/g, "");
  if (!s) return null;
  let pct = false;
  if (s.endsWith("%")) {
    pct = true;
    s = s.slice(0, -1);
  }
  if (/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else if (/^[-+]?\d*,\d+$/.test(s)) s = s.replace(",", ".");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  if (!isFinite(n)) return null;
  return pct ? n / 100 : n;
}

// ─────────────────────────────────────────────────────────────
// Tokenizer + parser (descida recursiva)
// ─────────────────────────────────────────────────────────────
type Tok =
  | { t: "num"; v: number }
  | { t: "str"; v: string }
  | { t: "ref"; v: string }
  | { t: "range"; a: string; b: string }
  | { t: "fn"; v: string }
  | { t: "op"; v: string }
  | { t: "("; }
  | { t: ")"; }
  | { t: "," };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '"') {
      let j = i + 1;
      let s = "";
      while (j < src.length && src[j] !== '"') s += src[j++];
      if (j >= src.length) throw new Error("#ERRO");
      out.push({ t: "str", v: s });
      i = j + 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      // aceita vírgula decimal (formato PT: =D2*0,23); os argumentos separam-se com ";" ou ","
      const m = /^(\d+(?:[.,]\d+)?|\.\d+)(e[-+]?\d+)?/i.exec(src.slice(i));
      if (!m) throw new Error("#ERRO");
      out.push({ t: "num", v: Number(m[0].replace(",", ".")) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-zÀ-ÿ_$]/.test(ch)) {
      const m = /^[A-Za-zÀ-ÿ_$][A-Za-zÀ-ÿ0-9_.$]*/.exec(src.slice(i))!;
      const word = m[0];
      const rest = src.slice(i + word.length);
      const range = /^:\s*(\$?[A-Za-z]{1,3}\$?\d{1,5})/.exec(rest);
      if (parseRef(word) && range) {
        out.push({ t: "range", a: word, b: range[1] });
        i += word.length + range[0].length;
      } else if (/^\s*\(/.test(rest)) {
        out.push({ t: "fn", v: word.toUpperCase() });
        i += word.length;
      } else if (parseRef(word)) {
        out.push({ t: "ref", v: word });
        i += word.length;
      } else if (/^(TRUE|VERDADEIRO)$/i.test(word)) {
        out.push({ t: "num", v: 1 });
        i += word.length;
      } else if (/^(FALSE|FALSO)$/i.test(word)) {
        out.push({ t: "num", v: 0 });
        i += word.length;
      } else throw new Error("#NOME?");
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === "<=" || two === ">=" || two === "<>") { out.push({ t: "op", v: two }); i += 2; continue; }
    if ("+-*/^&=<>%".includes(ch)) { out.push({ t: "op", v: ch }); i++; continue; }
    if (ch === "(") { out.push({ t: "(" }); i++; continue; }
    if (ch === ")") { out.push({ t: ")" }); i++; continue; }
    if (ch === "," || ch === ";") { out.push({ t: "," }); i++; continue; }
    throw new Error("#ERRO");
  }
  return out;
}

type Getter = (r: number, c: number) => CellValue;
type Arg = CellValue | CellValue[];

function num(v: CellValue): number {
  if (isError(v)) throw new Error(v.error);
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v === "") return 0;
  const n = toNumber(v);
  if (n === null) throw new Error("#VALOR!");
  return n;
}

function flatNums(args: Arg[], strict = false): number[] {
  const out: number[] = [];
  for (const a of args) {
    const list = Array.isArray(a) ? a : [a];
    for (const v of list) {
      if (isError(v)) throw new Error(v.error);
      if (typeof v === "number") out.push(v);
      else if (typeof v === "boolean") out.push(v ? 1 : 0);
      else if (typeof v === "string" && v !== "") {
        const n = toNumber(v);
        if (n !== null) out.push(n);
        else if (strict && !Array.isArray(a)) throw new Error("#VALOR!");
      }
    }
  }
  return out;
}

const FUNCS: Record<string, (args: Arg[]) => CellValue> = {
  SUM: (a) => flatNums(a).reduce((s, n) => s + n, 0),
  AVERAGE: (a) => {
    const n = flatNums(a);
    if (!n.length) throw new Error("#DIV/0!");
    return n.reduce((s, x) => s + x, 0) / n.length;
  },
  MIN: (a) => { const n = flatNums(a); return n.length ? Math.min(...n) : 0; },
  MAX: (a) => { const n = flatNums(a); return n.length ? Math.max(...n) : 0; },
  COUNT: (a) => flatNums(a).length,
  COUNTA: (a) => a.flatMap((x) => (Array.isArray(x) ? x : [x])).filter((v) => v !== "" && v !== false).length,
  ABS: (a) => Math.abs(num(a[0] as CellValue)),
  ROUND: (a) => {
    const d = a.length > 1 ? num(a[1] as CellValue) : 0;
    const f = Math.pow(10, d);
    return Math.round(num(a[0] as CellValue) * f) / f;
  },
  IF: (a) => {
    const cond = a[0] as CellValue;
    const truthy = typeof cond === "string" ? cond !== "" : Boolean(num(cond));
    return (truthy ? a[1] : a[2] ?? false) as CellValue;
  },
};
const ALIASES: Record<string, string> = {
  SOMA: "SUM", "MÉDIA": "AVERAGE", MEDIA: "AVERAGE", "MÍNIMO": "MIN", MINIMO: "MIN", "MÁXIMO": "MAX", MAXIMO: "MAX",
  CONTAR: "COUNT", "CONTAR.VAL": "COUNTA", SE: "IF", ARRED: "ROUND",
};

class Parser {
  private i = 0;
  constructor(private toks: Tok[], private get: Getter) {}

  parse(): CellValue {
    const v = this.comparison();
    if (this.i < this.toks.length) throw new Error("#ERRO");
    return this.scalar(v);
  }
  private peek() { return this.toks[this.i]; }
  private isOp(...ops: string[]) {
    const t = this.peek();
    return t && t.t === "op" && ops.includes(t.v);
  }
  private scalar(v: Arg): CellValue {
    if (Array.isArray(v)) throw new Error("#VALOR!");
    return v;
  }
  private comparison(): Arg {
    let left = this.concat();
    while (this.isOp("=", "<>", "<", ">", "<=", ">=")) {
      const op = (this.toks[this.i++] as { v: string }).v;
      const right = this.concat();
      const a = this.scalar(left), b = this.scalar(right);
      const an = typeof a === "string" ? toNumber(a) : null;
      const bn = typeof b === "string" ? toNumber(b) : null;
      const x = typeof a === "number" ? a : an ?? String(a).toLowerCase();
      const y = typeof b === "number" ? b : bn ?? String(b).toLowerCase();
      const r =
        op === "=" ? x === y : op === "<>" ? x !== y : op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y;
      left = r;
    }
    return left;
  }
  private concat(): Arg {
    let left = this.additive();
    while (this.isOp("&")) {
      this.i++;
      const right = this.additive();
      const a = this.scalar(left), b = this.scalar(right);
      if (isError(a)) throw new Error(a.error);
      if (isError(b)) throw new Error(b.error);
      left = `${a}${b}`;
    }
    return left;
  }
  private additive(): Arg {
    let left = this.term();
    while (this.isOp("+", "-")) {
      const op = (this.toks[this.i++] as { v: string }).v;
      const right = this.term();
      left = op === "+" ? num(this.scalar(left)) + num(this.scalar(right)) : num(this.scalar(left)) - num(this.scalar(right));
    }
    return left;
  }
  private term(): Arg {
    let left = this.power();
    while (this.isOp("*", "/")) {
      const op = (this.toks[this.i++] as { v: string }).v;
      const right = this.power();
      const a = num(this.scalar(left)), b = num(this.scalar(right));
      if (op === "/" && b === 0) throw new Error("#DIV/0!");
      left = op === "*" ? a * b : a / b;
    }
    return left;
  }
  private power(): Arg {
    const base = this.unary();
    if (this.isOp("^")) {
      this.i++;
      const exp = this.power();
      return Math.pow(num(this.scalar(base)), num(this.scalar(exp)));
    }
    return base;
  }
  private unary(): Arg {
    if (this.isOp("-")) { this.i++; return -num(this.scalar(this.unary())); }
    if (this.isOp("+")) { this.i++; return num(this.scalar(this.unary())); }
    const v = this.primary();
    if (this.isOp("%")) { this.i++; return num(this.scalar(v)) / 100; }
    return v;
  }
  private primary(): Arg {
    const t = this.toks[this.i++];
    if (!t) throw new Error("#ERRO");
    switch (t.t) {
      case "num": return t.v;
      case "str": return t.v;
      case "ref": {
        const p = parseRef(t.v)!;
        return this.get(p.r, p.c);
      }
      case "range": {
        const a = parseRef(t.a)!, b = parseRef(t.b)!;
        const vals: CellValue[] = [];
        for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++)
          for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) vals.push(this.get(r, c));
        return vals;
      }
      case "fn": {
        const name = ALIASES[t.v] ?? t.v;
        const fn = FUNCS[name];
        if (!fn) throw new Error("#NOME?");
        if (this.toks[this.i++]?.t !== "(") throw new Error("#ERRO");
        const args: Arg[] = [];
        if (this.peek()?.t !== ")") {
          for (;;) {
            args.push(this.comparison());
            if (this.peek()?.t === ",") { this.i++; continue; }
            break;
          }
        }
        if (this.toks[this.i++]?.t !== ")") throw new Error("#ERRO");
        return fn(args);
      }
      case "(": {
        const v = this.comparison();
        if (this.toks[this.i++]?.t !== ")") throw new Error("#ERRO");
        return v;
      }
      default:
        throw new Error("#ERRO");
    }
  }
}

/** Calcula o valor de todas as células (com deteção de referências circulares). */
export function computeSheet(data: SheetData): Map<string, CellValue> {
  const memo = new Map<string, CellValue>();
  const visiting = new Set<string>();

  const get = (r: number, c: number): CellValue => {
    const k = key(r, c);
    if (memo.has(k)) return memo.get(k)!;
    const raw = data.cells[k] ?? "";
    if (!raw.startsWith("=")) {
      const col = data.cols[c];
      if (col?.type === "checkbox") {
        const b = raw === "TRUE";
        memo.set(k, b);
        return b;
      }
      const n = toNumber(raw);
      const v: CellValue = n !== null && raw.trim() !== "" ? n : raw;
      memo.set(k, v);
      return v;
    }
    if (visiting.has(k)) return { error: "#CIRC!" };
    visiting.add(k);
    let v: CellValue;
    try {
      v = new Parser(tokenize(raw.slice(1)), get).parse();
      if (typeof v === "number" && !isFinite(v)) v = { error: "#NUM!" };
    } catch (e) {
      const msg = e instanceof Error && e.message.startsWith("#") ? e.message : "#ERRO";
      v = { error: msg };
    }
    visiting.delete(k);
    memo.set(k, v);
    return v;
  };

  for (const k of Object.keys(data.cells)) {
    const [r, c] = k.split(",").map(Number);
    get(r, c);
  }
  return memo;
}

const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const plain = new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 4 });
const pct = new Intl.NumberFormat("pt-PT", { style: "percent", maximumFractionDigits: 2 });

/** Texto a mostrar na célula segundo o tipo da coluna. */
export function formatValue(v: CellValue | undefined, type: ColumnType): string {
  if (v === undefined || v === "") return "";
  if (isError(v)) return v.error;
  if (typeof v === "boolean") return v ? "✓" : "";
  if (typeof v === "number") {
    if (type === "currency") return eur.format(v);
    if (type === "percent") return pct.format(v);
    return plain.format(v);
  }
  if (type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split("-");
    return `${d}/${m}/${y}`;
  }
  return v;
}

export function emptySheet(cols = 6, rows = 20): SheetData {
  return { cols: Array.from({ length: cols }, () => ({ type: "text" as ColumnType })), rows, cells: {}, header: true };
}

/** Modelos prontos. */
export const SHEET_TEMPLATES: { id: string; name: string; description: string; build: () => SheetData }[] = [
  { id: "blank", name: "Folha em branco", description: "Grelha livre para qualquer coisa", build: () => emptySheet() },
  {
    id: "valores",
    name: "Tabela de valores / orçamento",
    description: "Descrição, quantidade, preço e total com fórmulas",
    build: () => {
      const s: SheetData = {
        cols: [{ type: "text", width: 240 }, { type: "number" }, { type: "currency" }, { type: "currency" }, { type: "text", width: 200 }],
        rows: 15,
        header: true,
        cells: { "0,0": "Descrição", "0,1": "Qtd.", "0,2": "Preço unit.", "0,3": "Total", "0,4": "Notas" },
      };
      for (let r = 1; r < 14; r++) s.cells[key(r, 3)] = `=B${r + 1}*C${r + 1}`;
      return s;
    },
  },
  {
    id: "lista",
    name: "Lista do que falta",
    description: "O que preciso, responsável, prazo e feito ✓",
    build: () => ({
      cols: [{ type: "checkbox", width: 70 }, { type: "text", width: 280 }, { type: "text", width: 160 }, { type: "date" }, { type: "currency" }],
      rows: 20,
      header: true,
      cells: { "0,0": "Feito", "0,1": "O que falta", "0,2": "Responsável", "0,3": "Prazo", "0,4": "Valor" },
    }),
  },
];

/** Exporta para CSV (separador ";" — abre direto no Excel em PT). */
export function toCSV(data: SheetData, values: Map<string, CellValue>): string {
  const lines: string[] = [];
  for (let r = 0; r < data.rows; r++) {
    const row: string[] = [];
    for (let c = 0; c < data.cols.length; c++) {
      const v = values.get(key(r, c)) ?? (data.cells[key(r, c)] || "");
      let s = typeof v === "number" ? String(v).replace(".", ",") : isError(v) ? v.error : typeof v === "boolean" ? (v ? "Sim" : "") : String(v);
      if (/[";\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
      row.push(s);
    }
    lines.push(row.join(";"));
  }
  while (lines.length && /^;*$/.test(lines[lines.length - 1])) lines.pop();
  return lines.join("\n");
}

// ─────────────────────────────────────────────────────────────
// Inserir / remover linhas e colunas (ajusta as fórmulas como o Excel)
// ─────────────────────────────────────────────────────────────
type Axis = "row" | "col";

function refToString(r: number, c: number, absC: string, absR: string) {
  return `${absC}${colName(c)}${absR}${r + 1}`;
}

/** Reescreve referências numa fórmula (ignora texto entre aspas). */
function rewriteFormula(raw: string, axis: Axis, at: number, delta: 1 | -1): string {
  if (!raw.startsWith("=")) return raw;
  const parts = raw.split('"');
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i].replace(
      /(\$?)([A-Za-z]{1,3})(\$?)(\d{1,5})(?::(\$?)([A-Za-z]{1,3})(\$?)(\d{1,5}))?(?![A-Za-z0-9(])/g,
      (m, ac1: string, c1: string, ar1: string, r1: string, ac2?: string, c2?: string, ar2?: string, r2?: string) => {
        const a = parseRef(`${c1}${r1}`);
        if (!a) return m;
        const b = c2 && r2 ? parseRef(`${c2}${r2}`) : null;
        const pos = (p: { r: number; c: number }) => (axis === "row" ? p.r : p.c);
        const setPos = (p: { r: number; c: number }, v: number) => (axis === "row" ? { ...p, r: v } : { ...p, c: v });
        if (!b) {
          const v = pos(a);
          if (delta === 1) return v >= at ? refToString(setPos(a, v + 1).r, setPos(a, v + 1).c, ac1, ar1) : m;
          if (v === at) return "#REF!";
          return v > at ? refToString(setPos(a, v - 1).r, setPos(a, v - 1).c, ac1, ar1) : m;
        }
        let s = pos(a), e = pos(b);
        if (delta === 1) {
          if (s >= at) s++;
          if (e >= at) e++;
        } else {
          if (s > at) s--;
          if (e >= at) e--;
          if (e < s) return "#REF!";
        }
        const na = setPos(a, s), nb = setPos(b, e);
        return `${refToString(na.r, na.c, ac1, ar1)}:${refToString(nb.r, nb.c, ac2 ?? "", ar2 ?? "")}`;
      }
    );
  }
  return parts.join('"');
}

function shift(data: SheetData, axis: Axis, at: number, delta: 1 | -1): SheetData {
  const cells: Record<string, string> = {};
  for (const [k, raw] of Object.entries(data.cells)) {
    let [r, c] = k.split(",").map(Number);
    const v = axis === "row" ? r : c;
    if (delta === -1 && v === at) continue;
    if ((delta === 1 && v >= at) || (delta === -1 && v > at)) {
      if (axis === "row") r += delta;
      else c += delta;
    }
    cells[key(r, c)] = rewriteFormula(raw, axis, at, delta);
  }
  const cols = [...data.cols];
  if (axis === "col") {
    if (delta === 1) cols.splice(at, 0, { type: "text" });
    else cols.splice(at, 1);
  }
  return {
    ...data,
    cells,
    cols: cols.length ? cols : [{ type: "text" }],
    rows: axis === "row" ? Math.max(1, data.rows + delta) : data.rows,
  };
}

export const insertRow = (d: SheetData, at: number) => shift(d, "row", at, 1);
export const deleteRow = (d: SheetData, at: number) => shift(d, "row", at, -1);
export const insertCol = (d: SheetData, at: number) => shift(d, "col", at, 1);
export const deleteCol = (d: SheetData, at: number) => shift(d, "col", at, -1);
