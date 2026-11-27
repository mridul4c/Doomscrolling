import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { findCopyViolations } from '@/core/config';
import { inlineToText, type LegalDocument } from '@/core/legal/markdown';

import { brand } from '../config/brand';
import { legalDocuments } from '../config/legal';
import { settingsCopy } from '../config/settingsCopy';

const root = path.join(__dirname, '../../..');
const vars = JSON.parse(fs.readFileSync(path.join(root, 'legal/vars.json'), 'utf8')) as Record<
  string,
  string
>;

const fullText = (doc: LegalDocument): string =>
  doc.sections
    .flatMap((section) => [
      section.heading ?? '',
      ...section.blocks.flatMap((block) =>
        block.type === 'p' ? [inlineToText(block.content)] : block.items.map(inlineToText),
      ),
    ])
    .join('\n');

const privacy = fullText(legalDocuments.privacy);
const terms = fullText(legalDocuments.terms);

describe('generated legal files', () => {
  it('are in step with legal/*.md (run `npm run build:legal` after editing them)', () => {
    expect(() =>
      execFileSync(process.execPath, ['--no-warnings', 'scripts/build-legal.mjs', '--check'], {
        cwd: root,
        stdio: 'pipe',
      }),
    ).not.toThrow();
  });

  it('include hosted pages that need nothing else to display', () => {
    for (const page of ['index.html', 'privacy.html', 'terms.html']) {
      const html = fs.readFileSync(path.join(root, 'site', page), 'utf8');
      expect(html).toMatch(/^<!doctype html>/);
      expect(html).not.toContain('<script');
      expect(html).not.toMatch(/(src|href)="(?!https:|mailto:|privacy\.html|terms\.html|#)/);
    }
  });
});

describe('legal documents: publisher details', () => {
  it('match the brand configuration and the Play listing details', () => {
    expect(vars.app).toBe(brand.name);
    expect(vars.email).toBe(brand.supportEmail);
    expect(vars.package).toBe(brand.androidPackage);
  });

  it.each([
    ['privacy', privacy],
    ['terms', terms],
  ])('%s names the publisher, its address and its contact', (_name, text) => {
    expect(text).toContain('Uppercrust Tradecom LLP');
    expect(text).toContain('MG-108, Siddhatown Madhyamgram, Sodepur Barasat Road');
    expect(text).toContain('700110');
    expect(text).toContain('contact@uppercrustlabs.com');
  });

  it('names the Grievance Officer', () => {
    expect(privacy).toContain('Grievance Officer: Rashmi Chatterjee');
  });

  it('send disputes to the courts at Kolkata, without overriding mandatory consumer law', () => {
    expect(terms).toMatch(/courts at Kolkata/);
    expect(terms).toMatch(/mandatory consumer law/);
    expect(terms).toMatch(/laws of India/);
  });
});

describe('legal documents: required topics', () => {
  it.each([
    'Digital Personal Data Protection Act, 2023',
    'GDPR',
    'CCPA/CPRA',
    'Privacy Act 1988',
    'PIPEDA',
    'Firebase',
    'Crashlytics',
    'RevenueCat',
    'Google Play Billing',
    'Grievance Officer',
  ])('privacy policy covers %s', (topic) => {
    expect(privacy).toContain(topic);
  });

  it('says screen time stays on the phone and is never sent', () => {
    expect(privacy).toMatch(/None of this is sent to us or to anyone else/);
    expect(privacy).toMatch(/Screen-time numbers are never included/);
  });

  it('says that nothing is sold or used for advertising', () => {
    expect(privacy).toMatch(/do not show advertising and we do not sell/i);
  });

  it('is for adults only', () => {
    expect(privacy).toMatch(/18 or over/);
    expect(terms).toMatch(/18 or over/);
  });

  it.each([
    'Google Play Billing',
    'free trial',
    'renew automatically',
    'Cancel subscription',
    'refund',
    'Restore purchases',
  ])('terms cover subscriptions: %s', (topic) => {
    expect(terms.toLowerCase()).toContain(topic.toLowerCase());
  });

  it('describes the controls that really exist in Settings, by their real names', () => {
    expect(privacy).toContain(settingsCopy.data.delete);
    expect(privacy).toContain('Settings → Privacy');
    expect(settingsCopy.privacy.heading).toBe('Privacy');
    expect(terms).toContain(settingsCopy.subscription.manage);
    expect(terms).toContain(settingsCopy.subscription.restore);
  });
});

describe('legal documents: wording and links', () => {
  it('contain no medical or diagnostic language, like all other copy', () => {
    expect(findCopyViolations(legalDocuments)).toEqual([]);
  });

  it('have no unfilled placeholders', () => {
    for (const text of [privacy, terms]) {
      expect(text).not.toMatch(/\{\{|\}\}|TODO|TBD|lorem/i);
    }
  });

  it('only link to https pages and email addresses', () => {
    for (const doc of Object.values(legalDocuments)) {
      for (const section of doc.sections) {
        for (const block of section.blocks) {
          const spans = block.type === 'p' ? block.content : block.items.flat();
          for (const span of spans) {
            if (span.href) expect(span.href).toMatch(/^(https:\/\/|mailto:)/);
          }
        }
      }
    }
  });

  it('have a date and a title each', () => {
    expect(legalDocuments.privacy.title).toBe('Privacy Policy');
    expect(legalDocuments.terms.title).toBe('Terms of Use');
    expect(legalDocuments.privacy.updated).toBe(vars.updated);
    expect(legalDocuments.terms.updated).toBe(vars.updated);
  });
});
