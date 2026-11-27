import {
  inlineToText,
  parseInline,
  parseLegalMarkdown,
  renderLegalHtml,
  type LegalBlock,
} from './markdown';

const front = '---\ntitle: Test Policy\nupdated: 1 January 2027\n---\n';

describe('parseLegalMarkdown', () => {
  it('reads the title and date from the front matter', () => {
    const doc = parseLegalMarkdown(`${front}\nHello.`);
    expect(doc.title).toBe('Test Policy');
    expect(doc.updated).toBe('1 January 2027');
  });

  it('keeps text before the first heading as a heading-less section', () => {
    const doc = parseLegalMarkdown(`${front}\nIntro.\n\n## First\n\nBody.`);
    expect(doc.sections.map((s) => s.heading)).toEqual([undefined, 'First']);
  });

  it('joins wrapped lines into one paragraph and splits on blank lines', () => {
    const doc = parseLegalMarkdown(`${front}\n## A\n\nline one\nline two\n\nsecond`);
    expect(doc.sections[0].blocks).toEqual([
      { type: 'p', content: [{ text: 'line one line two' }] },
      { type: 'p', content: [{ text: 'second' }] },
    ]);
  });

  it('parses lists, including wrapped items, and a list right after a paragraph', () => {
    const doc = parseLegalMarkdown(`${front}\n## A\n\nIntro:\n- one\n- two\n  continues\n\nAfter.`);
    expect(doc.sections[0].blocks).toEqual([
      { type: 'p', content: [{ text: 'Intro:' }] },
      { type: 'ul', items: [[{ text: 'one' }], [{ text: 'two continues' }]] },
      { type: 'p', content: [{ text: 'After.' }] },
    ]);
  });

  it('fills {{variables}} everywhere and rejects unknown ones', () => {
    const vars = { name: 'Acme', email: 'a@b.co' };
    const doc = parseLegalMarkdown(
      `---\ntitle: {{name}} Terms\nupdated: today\n---\n## About {{name}}\n\n- mail {{email}}`,
      vars,
    );
    expect(doc.title).toBe('Acme Terms');
    expect(doc.sections[0].heading).toBe('About Acme');
    expect(
      inlineToText((doc.sections[0].blocks[0] as Extract<LegalBlock, { type: 'ul' }>).items[0]),
    ).toBe('mail a@b.co');
    expect(() => parseLegalMarkdown(`${front}\n## A\n\n{{nope}}`, vars)).toThrow(
      /Unknown variable \{\{nope\}\}/,
    );
  });

  it.each([
    ['no front matter', '## A\n\ntext'],
    ['unclosed front matter', '---\ntitle: x\nupdated: y\n'],
    ['missing title', '---\nupdated: y\n---\ntext'],
    ['missing date', '---\ntitle: x\n---\ntext'],
    ['a level-1 heading', `${front}# Title`],
    ['a level-3 heading', `${front}### Sub`],
    ['a numbered list', `${front}1. one`],
    ['a table', `${front}| a | b |`],
    ['an image', `${front}![x](https://a.b/c.png)`],
    ['a quote', `${front}> quoted`],
  ])('rejects %s', (_name, source) => {
    expect(() => parseLegalMarkdown(source)).toThrow();
  });
});

describe('parseInline', () => {
  it('splits bold, links and plain text', () => {
    expect(parseInline('a **b** c [d](https://e.com) f')).toEqual([
      { text: 'a ' },
      { text: 'b', bold: true },
      { text: ' c ' },
      { text: 'd', href: 'https://e.com' },
      { text: ' f' },
    ]);
  });

  it('allows mailto links and rejects any other scheme', () => {
    expect(parseInline('[mail](mailto:a@b.co)')[0].href).toBe('mailto:a@b.co');
    for (const bad of [
      'http://x.com',
      'javascript:alert(1)',
      'intent://x',
      'file:///x',
      '/relative',
    ]) {
      expect(() => parseInline(`[x](${bad})`)).toThrow(/https: or mailto:/);
    }
  });

  it('rejects broken markup instead of showing it raw', () => {
    expect(() => parseInline('**oops')).toThrow(/Unbalanced/);
    expect(() => parseInline('[a](https://x.com')).toThrow(/Unbalanced/);
  });
});

describe('renderLegalHtml', () => {
  const doc = parseLegalMarkdown(
    `${front}\nIntro with **bold** and [a link](https://example.com/?a=1&b=2).\n\n## Section <One>\n\n- item "x"`,
  );
  const html = renderLegalHtml(doc, {
    publisher: 'Acme & Co',
    updatedLabel: 'Last updated: 1 January 2027',
    nav: [{ label: 'Terms', href: 'terms.html' }],
  });

  it('is a complete, self-contained page', () => {
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<meta name="viewport"');
    expect(html).toContain('<title>Test Policy · Acme &amp; Co</title>');
    expect(html).toContain('Last updated: 1 January 2027');
    expect(html).not.toContain('<script');
    expect(html).not.toMatch(/<link[^>]+stylesheet/);
  });

  it('renders structure and formatting', () => {
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<a href="https://example.com/?a=1&amp;b=2">a link</a>');
    expect(html).toContain('<h2 id="section-one">Section &lt;One&gt;</h2>');
    expect(html).toContain('<li>item &quot;x&quot;</li>');
    expect(html).toContain('<a href="terms.html">Terms</a>');
  });

  it('escapes text, so a document can never inject markup', () => {
    const evil = parseLegalMarkdown(
      `${front}\n## <script>alert(1)</script>\n\n<img src=x onerror=alert(1)>`,
    );
    const page = renderLegalHtml(evil, { publisher: 'x', updatedLabel: 'x', nav: [] });
    expect(page).not.toContain('<script>');
    expect(page).not.toContain('<img');
  });
});
