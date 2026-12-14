import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

// User rule 2026-12-14: MY-EN paired labels show ONE line in the user's
// language (this app is Burmese-only, no language toggle), and small
// Burmese explanations live behind the ⓘ InfoTip, not inline.
// Paths are normalized to forward slashes before every comparison so the
// checks behave identically on Windows (backslash paths) and Linux.
export const normalizePath = (p: string): string => p.replace(/\\/g, '/');

const EXCLUDED = [
  'VersionHistoryModal.tsx', // historical changelog text, kept verbatim
  'HealthPassportModal.tsx', // printed clinician report, bilingual by design
  'EmergencyIDModule.tsx', // emergency card for responders, bilingual by design
];
export const isScopedFile = (p: string): boolean => {
  const n = normalizePath(p);
  if (!n.endsWith('.tsx')) return false;
  if (n.includes('/admin/') || /\/Admin[A-Z]/.test(n)) return false;
  return !EXCLUDED.some((f) => n.endsWith('/' + f));
};

const srcDir = join(process.cwd(), 'src');
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
const scoped = walk(srcDir).filter(isScopedFile);
const read = (f: string) => readFileSync(f, 'utf8');

describe('paired MY-EN labels (2026-12-14 rule)', () => {
  it('normalizes Windows backslash paths before comparing', () => {
    expect(normalizePath('src\\components\\modules\\BMIModule.tsx')).toBe(
      'src/components/modules/BMIModule.tsx',
    );
    expect(isScopedFile('src\\components\\modules\\BMIModule.tsx')).toBe(true);
    expect(isScopedFile('src\\components\\modules\\admin\\AdminPatientList.tsx')).toBe(false);
    expect(isScopedFile('src\\components\\modules\\VersionHistoryModal.tsx')).toBe(false);
  });

  it('has no English-only view-switcher or banner pill labels left', () => {
    const banned = [
      'Graph & Data',
      'Graph View',
      'Child & Pediatric Care',
      'Medical Investigations Guide',
      'Physiotherapy & Physical Rehabilitation',
      'Chemical Name (',
      'Fertile Window (',
    ];
    for (const f of scoped) {
      const text = read(f).split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
      for (const b of banned) {
        expect(text, `${normalizePath(f)} still contains "${b}"`).not.toContain(b);
      }
    }
  });

  it('has no Burmese label with an English translation in parentheses', () => {
    // Label contexts only: JSX text / label / heading / option / title props.
    // Article/guide body prose, lab-test English names (matched against lab
    // reports), units and abbreviations are intentionally out of scope.
    const keep =
      /\b(BMI|BP|HbA1c|SPF|UV|PDF|CSV|JSON|PIN|OTP|SMS|mmHg|bpm|mg|kg|cm|ml|IU|ALT|AST|SGPT|SGOT|eGFR|TSH|CRP|ESR|HIV|ECG|MRI|CT|X-ray|WHO|CDC|FDA|Google|Facebook|Excel|Android|iOS|PWA|QR|ID|URL|Email|VPN|AHA|ADA|Lab|COVID|DASH)\b/;
    const offenders: string[] = [];
    for (const f of scoped) {
      if (normalizePath(f).endsWith('DataBackupModal.tsx')) continue; // CSV headers
      if (normalizePath(f).endsWith('UserGuideModal.tsx')) continue; // guide body
      if (normalizePath(f).endsWith('PrivacyPolicyModal.tsx')) continue;
      read(f)
        .split('\n')
        .forEach((line, i) => {
          if (line.length > 260 || !/[\u1000-\u109F]/.test(line)) return;
          if (/nameMm/.test(line) && /Lab(Test|Investigation)/.test(f)) return;
          if (/placeholder=/.test(line) && line.includes('ဥပမာ')) return;
          const labelish =
            /<(span|div|p|h1|h2|h3|h4|label|button|option|th|td|li|strong|small)\b/.test(line) ||
            /\b(label|title|nameMm|titleMm|labelMm|placeholder|aria-label|heading)\s*[:=]/.test(line);
          if (!labelish) return;
          for (const m of line.matchAll(/ \(([A-Z][A-Za-z &/'’\-.,:;+]*)\)/g)) {
            if (!keep.test(m[1]) && !(m[1] === m[1].toUpperCase() && m[1].length <= 6)) {
              offenders.push(`${normalizePath(f)}:${i + 1}: (${m[1]})`);
            }
          }
        });
    }
    expect(offenders).toEqual([]);
  });

  it('collects small explanations behind the InfoTip ⓘ button', () => {
    const tip = read(join(srcDir, 'components', 'common', 'InfoTip.tsx'));
    expect(tip).toContain('ရှင်းလင်းချက် ကြည့်ရန်');
    expect(tip).toContain('aria-expanded');
    const uses = scoped.reduce((n, f) => n + (read(f).match(/<InfoTip /g) || []).length, 0);
    expect(uses).toBeGreaterThanOrEqual(50);
  });
});
