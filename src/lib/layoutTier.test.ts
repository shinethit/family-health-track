import { describe, it, expect } from 'vitest';
import {
  tierForWidth,
  centreVariantForTab,
  centreWidthAt,
  stickyTopCss,
} from './layoutTier';

// v2.4.26 big-screen column layout: tier boundaries and column maths.
// The phone tier must end exactly where the tablet tier begins (768)
// and the desktop tier at 1280 — an off-by-one here would change the
// phone layout, which is a hard gate.

describe('tierForWidth', () => {
  it('phone below 768', () => {
    expect(tierForWidth(360)).toBe('phone');
    expect(tierForWidth(390)).toBe('phone');
    expect(tierForWidth(767)).toBe('phone');
  });

  it('tablet from 768 to 1279', () => {
    expect(tierForWidth(768)).toBe('tablet');
    expect(tierForWidth(820)).toBe('tablet'); // iPad portrait
    expect(tierForWidth(1024)).toBe('tablet');
    expect(tierForWidth(1180)).toBe('tablet'); // iPad landscape stays 2-column
    expect(tierForWidth(1279)).toBe('tablet');
  });

  it('desktop from 1280', () => {
    expect(tierForWidth(1280)).toBe('desktop');
    expect(tierForWidth(1440)).toBe('desktop');
    expect(tierForWidth(2560)).toBe('desktop');
  });
});

describe('centreVariantForTab', () => {
  it('labs spans centre + right rail (dense table)', () => {
    expect(centreVariantForTab('labs')).toBe('wide');
  });

  it('doctor portal lays out its own columns', () => {
    expect(centreVariantForTab('admin')).toBe('portal');
  });

  it('articles and guides get the reading width', () => {
    for (const tab of ['news', 'otc_meds', 'home_testing_guide', 'investigations_guide', 'diet', 'firstaid']) {
      expect(centreVariantForTab(tab)).toBe('reading');
    }
  });

  it('records and dashboard keep the standard centre cap', () => {
    for (const tab of ['trends', 'bp', 'sugar', 'bmi', 'medications', 'reminders', 'vaccine', 'emergency', 'doctor_qa', 'family']) {
      expect(centreVariantForTab(tab)).toBe('standard');
    }
  });
});

describe('centreWidthAt', () => {
  it('tablet centre is fluid beside the 232px rail', () => {
    expect(centreWidthAt(768)).toBe(768 - 48 - 232 - 20); // 468
    expect(centreWidthAt(1024)).toBe(1024 - 48 - 232 - 20); // 724
  });

  it('desktop centre is 636 at 1280 and capped at 780 from 1440', () => {
    expect(centreWidthAt(1280)).toBe(636);
    expect(centreWidthAt(1440)).toBe(780);
    // Wider monitors add margin, never stretch.
    expect(centreWidthAt(1920)).toBe(780);
    expect(centreWidthAt(2560)).toBe(780);
  });

  it('wide variant spans centre + gap + right rail at desktop', () => {
    expect(centreWidthAt(1440, 'wide')).toBe(780 + 20 + 308); // 1108
    expect(centreWidthAt(1280, 'wide')).toBe(1280 - 48 - 248 - 20); // 964
  });

  it('charts never scale beyond ~1.22x their 640px native width', () => {
    for (const w of [1280, 1440, 1920]) {
      expect(centreWidthAt(w) / 640).toBeLessThanOrEqual(1.22);
    }
  });
});

describe('stickyTopCss', () => {
  it('tracks the broadcast banner height', () => {
    expect(stickyTopCss(false)).toContain('64px');
    expect(stickyTopCss(true)).toContain('110px');
    expect(stickyTopCss(false)).toContain('var(--tabstrip-h');
  });
});
