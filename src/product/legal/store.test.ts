import fs from 'node:fs';
import path from 'node:path';

import { findCopyViolations } from '@/core/config';

const root = path.join(__dirname, '../../..');
const listing = fs.readFileSync(path.join(root, 'store/listing.md'), 'utf8');

/** The text under a `## Heading`, up to the next one. */
function section(heading: string): string {
  const match = new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(listing);
  if (!match) throw new Error(`No "## ${heading}" section in store/listing.md`);
  return match[1].trim();
}

const title = section('Title');
const shortDescription = section('Short description');
const fullDescription = section('Full description');
const screenshots = section('Screenshots \\(8, in this order\\)');

describe('Play listing draft', () => {
  it('fits Google Play limits', () => {
    expect(title.length).toBeLessThanOrEqual(30);
    expect(shortDescription.length).toBeLessThanOrEqual(80);
    expect(fullDescription.length).toBeLessThanOrEqual(4000);
  });

  it('uses the short description well: one line, no full stop, not repeated below', () => {
    expect(shortDescription).not.toMatch(/\n|\.$/);
    expect(fullDescription).not.toContain(shortDescription);
  });

  it('has no calls to action, no all-caps lines and no other app names', () => {
    const text = [title, shortDescription, fullDescription, screenshots].join('\n');
    expect(text).not.toMatch(/\b(download|install|try|play) now\b/i);
    expect(text).not.toMatch(/instagram|tiktok|youtube|reddit|facebook|opal|stayfree/i);
    for (const line of fullDescription.split('\n').filter((l) => /[a-z]/i.test(l))) {
      expect(line).not.toBe(line.toUpperCase());
    }
  });

  it('has no emoji, all-caps titles or price claims', () => {
    for (const text of [title, shortDescription, fullDescription]) {
      expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(text).not.toMatch(/[$€£₹]\s?\d|\b\d+\s?(USD|INR|EUR)\b/);
      expect(text).not.toMatch(/\b(free forever|best|#1|number one)\b/i);
    }
    expect(title).not.toBe(title.toUpperCase());
  });

  it('contains no medical or diagnostic language', () => {
    expect(findCopyViolations({ title, shortDescription, fullDescription, screenshots })).toEqual(
      [],
    );
  });

  it('discloses the subscription, the trial and how to cancel', () => {
    expect(fullDescription).toMatch(/needs a subscription/i);
    expect(fullDescription).toMatch(/free trial/i);
    expect(fullDescription).toMatch(/renew automatically/i);
    expect(fullDescription).toMatch(/cancel any time in Google Play/i);
  });

  it('says the privacy facts that are true of the app', () => {
    expect(fullDescription).toMatch(/Screen time that QuitScroll reads never leaves your phone/);
    expect(fullDescription).toMatch(/doesn't lock your phone or block your apps/);
    // Quiz answers do reach analytics (in coarse form), so the listing must not say they stay put.
    expect(fullDescription).toMatch(/including your quiz answers in broad form/);
    expect(fullDescription).not.toMatch(/answers[^.\n]*(stay|stored) on your phone/i);
    expect(fullDescription).toMatch(/no account, no ads/i);
    expect(fullDescription).toMatch(/\(18\+\)/);
  });

  it('plans exactly 8 screenshots and leads with the shock result', () => {
    const items = screenshots.split('\n').filter((line) => /^\d+\. /.test(line));
    expect(items).toHaveLength(8);
    expect(items[0]).toMatch(/shock result/i);
  });

  it('has alt text of at most 140 characters for every screenshot and the feature graphic', () => {
    const alts = [...listing.matchAll(/Alt: "([^"]+)"/g)].map((m) => m[1]);
    expect(alts).toHaveLength(9);
    for (const alt of alts) {
      expect(alt.length).toBeLessThanOrEqual(140);
      expect(alt).not.toMatch(/^(photo|image|picture) of/i);
    }
  });

  /** Width, height and colour type (2 = no transparency, 6 = with) from the PNG header. */
  const pngInfo = (file: string) => {
    const png = fs.readFileSync(path.join(root, 'store/graphics', file));
    expect(png.length).toBeLessThan(8 * 1024 * 1024);
    return [png.readUInt32BE(16), png.readUInt32BE(20), png[25]];
  };

  it('ships graphics in the sizes and formats Google Play accepts', () => {
    expect(pngInfo('icon-512.png')).toEqual([512, 512, 6]);
    expect(pngInfo('icon-512-variant-b.png')).toEqual([512, 512, 6]);
    expect(pngInfo('feature-graphic.png')).toEqual([1024, 500, 2]);
  });

  it('ships every screenshot the listing names, and no others', () => {
    const named = [...screenshots.matchAll(/`(\d-[\w-]+\.png)`/g)].map((m) => m[1]);
    expect(named).toHaveLength(8);
    expect(fs.readdirSync(path.join(root, 'store/graphics/screenshots')).sort()).toEqual(named);
    for (const file of named) expect(pngInfo(`screenshots/${file}`)).toEqual([1080, 1920, 2]);
  });
});

describe('store documents', () => {
  it.each(['aso.md', 'data-safety.md', 'play-console-checklist.md'])(
    '%s exists and is not a stub',
    (file) => {
      expect(fs.readFileSync(path.join(root, 'store', file), 'utf8').length).toBeGreaterThan(2000);
    },
  );

  it('Data safety draft says screen time is not collected and no advertising ID is used', () => {
    const doc = fs.readFileSync(path.join(root, 'store/data-safety.md'), 'utf8');
    expect(doc).toMatch(/Never in analytics/);
    expect(doc).toMatch(/Advertising ID, Android ID \| Not collected/);
  });
});
