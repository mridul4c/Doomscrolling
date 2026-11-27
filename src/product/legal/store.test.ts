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
    expect(fullDescription).toMatch(/Screen-time numbers never leave your device/);
    expect(fullDescription).toMatch(/no account, no ads/i);
    expect(fullDescription).toMatch(/\(18\+\)/);
  });

  it('plans exactly 8 screenshots and leads with the shock result', () => {
    const items = screenshots.split('\n').filter((line) => /^\d+\. /.test(line));
    expect(items).toHaveLength(8);
    expect(items[0]).toMatch(/shock result/i);
  });

  it('ships a 512 px icon', () => {
    const png = fs.readFileSync(path.join(root, 'store/graphics/icon-512.png'));
    expect(png.readUInt32BE(16)).toBe(512); // PNG header: width
    expect(png.readUInt32BE(20)).toBe(512); // height
  });
});

describe('store documents', () => {
  it.each(['data-safety.md', 'play-console-checklist.md'])(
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
