export const HIGHLIGHT_COLORS = [
  { name: "Amarelo", color: "#fef08a", textColor: "#713f12" },
  { name: "Verde", color: "#bbf7d0", textColor: "#14532d" },
  { name: "Azul", color: "#bae6fd", textColor: "#0c4a6e" },
  { name: "Rosa", color: "#fbcfe8", textColor: "#831843" },
  { name: "Laranja", color: "#fed7aa", textColor: "#7c2d12" },
  { name: "Roxo", color: "#e9d5ff", textColor: "#581c87" },
  { name: "Coral", color: "#fecdd3", textColor: "#881337" },
  { name: "Lima", color: "#d9f99d", textColor: "#365314" },
] as const;

export function stripHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*[\/]?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function markdownOrTextToHtml(raw: string): string {
  if (!raw) return "";

  // If already contains HTML markup
  if (/<(p|b|strong|i|em|u|mark|span|h[1-6]|ul|ol|li|br|div)[\s>]/i.test(raw)) {
    return raw;
  }

  // Convert legacy markdown / plain text
  const formatted = raw
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/__(.*?)__/g, "<u>$1</u>")
    .replace(/==(.*?)==/g, '<mark style="background-color: #fef08a;">$1</mark>')
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>");

  const lines = formatted.split("\n");
  const paragraphs: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      paragraphs.push("<p><br></p>");
    } else if (/^<h[1-6]>/.test(trimmed)) {
      paragraphs.push(trimmed);
    } else {
      paragraphs.push(`<p>${line}</p>`);
    }
  }

  return paragraphs.join("");
}
