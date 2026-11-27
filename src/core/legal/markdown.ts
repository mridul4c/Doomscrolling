/*
 * A tiny, strict Markdown subset for legal documents, so one source file produces both the in-app
 * screen and the hosted web page. No imports on purpose: the build script runs this file directly
 * with Node (type stripping), so it uses only erasable TypeScript.
 *
 * Supported: `---` front matter (title, updated), `## Heading`, paragraphs, `- ` lists,
 * `**bold**`, `[text](https://… or mailto:…)`, and `{{variable}}` substitution. Anything else that
 * looks like Markdown (other heading levels, tables, images, code, numbered lists) is rejected,
 * so a typo cannot silently turn into the wrong thing on screen.
 */

export type LegalInline = { text: string; bold?: boolean; href?: string };
export type LegalBlock =
  { type: 'p'; content: LegalInline[] } | { type: 'ul'; items: LegalInline[][] };
export type LegalSection = { heading?: string; blocks: LegalBlock[] };
export type LegalDocument = { title: string; updated: string; sections: LegalSection[] };

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_HREF = /^(https:\/\/|mailto:)[^\s"<>]+$/;

function fail(message: string, line?: number): never {
  throw new Error(line === undefined ? message : `${message} (line ${line})`);
}

function substitute(text: string, vars: Record<string, string>, line: number): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, name: string) => {
    if (!(name in vars)) fail(`Unknown variable {{${name}}}`, line);
    return vars[name];
  });
}

export function parseInline(text: string, line = 0): LegalInline[] {
  const out: LegalInline[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) out.push({ text: text.slice(last, index) });
    if (match[1] !== undefined) {
      out.push({ text: match[1], bold: true });
    } else {
      const href = match[3];
      if (!SAFE_HREF.test(href)) fail(`Links must be https: or mailto: (got "${href}")`, line);
      out.push({ text: match[2], href });
    }
    last = index + match[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  if (/\*\*|\[[^\]]*\]\(|\]\(/.test(out.map((s) => s.text).join(''))) {
    fail(`Unbalanced bold or link markup in "${text}"`, line);
  }
  return out;
}

export function inlineToText(content: LegalInline[]): string {
  return content.map((span) => span.text).join('');
}

function parseFrontMatter(lines: string[]): { meta: Record<string, string>; rest: number } {
  if (lines[0]?.trim() !== '---') fail('A legal document must start with --- front matter', 1);
  const meta: Record<string, string> = {};
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') return { meta, rest: i + 1 };
    const match = /^([a-z]+):\s*(.+)$/.exec(lines[i]);
    if (!match) fail(`Bad front matter line "${lines[i]}"`, i + 1);
    meta[match[1]] = match[2].trim();
  }
  return fail('Front matter is not closed with ---');
}

export function parseLegalMarkdown(
  source: string,
  vars: Record<string, string> = {},
): LegalDocument {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const { meta, rest } = parseFrontMatter(lines);
  if (!meta.title) fail('Front matter needs a title');
  if (!meta.updated) fail('Front matter needs an updated date');

  const sections: LegalSection[] = [];
  let current: LegalSection = { blocks: [] };
  let paragraph: { text: string; line: number } | null = null;
  let list: { items: { text: string; line: number }[] } | null = null;

  const flushParagraph = () => {
    if (paragraph) {
      current.blocks.push({
        type: 'p',
        content: parseInline(substitute(paragraph.text, vars, paragraph.line), paragraph.line),
      });
      paragraph = null;
    }
  };
  const flushList = () => {
    if (list) {
      current.blocks.push({
        type: 'ul',
        items: list.items.map((item) =>
          parseInline(substitute(item.text, vars, item.line), item.line),
        ),
      });
      list = null;
    }
  };
  const flushSection = () => {
    flushParagraph();
    flushList();
    if (current.heading !== undefined || current.blocks.length > 0) sections.push(current);
  };

  for (let i = rest; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const line = raw.trimEnd();

    if (/^#{1,6}\s/.test(line) && !/^##\s/.test(line)) {
      fail('Only "## Heading" is supported (the title goes in the front matter)', lineNo);
    }
    if (/^\s*(\d+[.)]\s|>|```|\||!\[)/.test(line)) fail(`Unsupported Markdown "${line}"`, lineNo);

    if (line === '') {
      flushParagraph();
      flushList();
    } else if (line.startsWith('## ')) {
      flushSection();
      current = { heading: substitute(line.slice(3).trim(), vars, lineNo), blocks: [] };
    } else if (line.startsWith('- ')) {
      flushParagraph();
      list ??= { items: [] };
      list.items.push({ text: line.slice(2).trim(), line: lineNo });
    } else if (/^\s+\S/.test(raw) && list) {
      const last = list.items[list.items.length - 1];
      last.text += ` ${line.trim()}`; // a wrapped list item
    } else {
      flushList();
      paragraph = paragraph
        ? { text: `${paragraph.text} ${line.trim()}`, line: paragraph.line }
        : { text: line.trim(), line: lineNo };
    }
  }
  flushSection();

  return {
    title: substitute(meta.title, vars, 1),
    updated: substitute(meta.updated, vars, 1),
    sections,
  };
}

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inlineHtml = (content: LegalInline[]): string =>
  content
    .map((span) => {
      const text = escapeHtml(span.text);
      if (span.href) return `<a href="${escapeHtml(span.href)}">${text}</a>`;
      return span.bold ? `<strong>${text}</strong>` : text;
    })
    .join('');

const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export type HtmlOptions = {
  /** Shown above the title and in the footer. */
  publisher: string;
  /** Text for the "Last updated" line, e.g. "Last updated: 27 November 2026". */
  updatedLabel: string;
  /** Links to the other pages, shown in the header and footer. */
  nav: { label: string; href: string }[];
};

/** A self-contained page (inline styles, no scripts, light and dark) for hosting anywhere. */
export function renderLegalHtml(doc: LegalDocument, options: HtmlOptions): string {
  const nav = options.nav
    .map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`)
    .join(' · ');
  const sections = doc.sections
    .map((section) => {
      const heading = section.heading
        ? `<h2 id="${escapeHtml(slug(section.heading))}">${escapeHtml(section.heading)}</h2>`
        : '';
      const blocks = section.blocks
        .map((block) =>
          block.type === 'p'
            ? `<p>${inlineHtml(block.content)}</p>`
            : `<ul>${block.items.map((item) => `<li>${inlineHtml(item)}</li>`).join('')}</ul>`,
        )
        .join('\n');
      return `<section>\n${heading}\n${blocks}\n</section>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(doc.title)} · ${escapeHtml(options.publisher)}</title>
<style>
:root{color-scheme:light dark;--bg:#fff;--fg:#14182b;--muted:#4b5470;--accent:#0a7a5c;--rule:#e2e5ee}
@media (prefers-color-scheme:dark){:root{--bg:#0a0e1a;--fg:#f4f6ff;--muted:#9aa3bf;--accent:#35f0b5;--rule:#27304a}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:46rem;margin:0 auto;padding:1.5rem 1.25rem 3rem}
h1{font-size:2rem;line-height:1.2;margin:.5rem 0}
h2{font-size:1.2rem;margin:2rem 0 .5rem}
p,li{color:var(--fg)}
.meta,nav,footer{color:var(--muted);font-size:.9rem}
a{color:var(--accent)}
ul{padding-left:1.25rem}
footer{margin-top:3rem;border-top:1px solid var(--rule);padding-top:1rem}
</style>
</head>
<body>
<main>
<nav>${nav}</nav>
<h1>${escapeHtml(doc.title)}</h1>
<p class="meta">${escapeHtml(options.updatedLabel)}</p>
${sections}
<footer>${escapeHtml(options.publisher)} · ${nav}</footer>
</main>
</body>
</html>
`;
}
