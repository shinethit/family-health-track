// v2.4.26 — big-screen column layout tiers (pure helpers, unit-tested).
//
// Three tiers, using the breakpoints already in the codebase:
//   phone   < 768px   — unchanged single column + drawer (hard gate:
//                       the phone layout must stay exactly as before)
//   tablet  768–1279  — two columns: 232px left rail + fluid centre;
//                       right-rail content folds into a strip above centre
//   desktop >= 1280   — three columns: 248px left rail + centre capped
//                       at 780px + 308px context rail, shell max 1440px
//
// Three columns start at 1280, not 1024: at 1024 the rails, gaps and
// padding (248 + 308 + 40 + 48 = 644) would leave a 380px centre —
// narrower than a phone. At 1280 the centre is 636px (near the charts'
// native 640px viewBox); at 1440 it reaches the 780px cap and extra
// width becomes margin, never stretch.

export type LayoutTier = 'phone' | 'tablet' | 'desktop';

export const TABLET_MIN_WIDTH = 768;
export const DESKTOP_MIN_WIDTH = 1280;
export const SHELL_MAX_WIDTH = 1440;
export const LEFT_RAIL_TABLET = 232;
export const LEFT_RAIL_DESKTOP = 248;
export const RIGHT_RAIL_WIDTH = 308;
export const CENTRE_MAX_WIDTH = 780;
export const READING_MAX_WIDTH = 720;
export const COLUMN_GAP = 20;
export const SHELL_PADDING_X = 24; // px-6 at md and up

export const tierForWidth = (width: number): LayoutTier =>
  width >= DESKTOP_MIN_WIDTH ? 'desktop' : width >= TABLET_MIN_WIDTH ? 'tablet' : 'phone';

// How a tab's centre column is sized on big screens:
//   standard — centre track capped at 780px (records, charts, dashboard)
//   reading  — 720px reading width (articles and guides; long text
//              lines were the worst stretch after the charts)
//   wide     — centre spans centre + right rail (dense tables: labs)
//   portal   — the doctor portal lays out its own three columns
//              (user directory / selected user / Q&A + alerts)
export type CentreVariant = 'standard' | 'reading' | 'wide' | 'portal';

const READING_TABS = new Set([
  'news',
  'otc_meds',
  'home_testing_guide',
  'investigations_guide',
  'diet',
  'physio',
  'specialty',
  'derma',
  'firstaid',
  'special_needs',
  'womens_health',
  'pregnancy',
  'child_care',
  'milestones',
  'elderly_care',
]);

export const centreVariantForTab = (tab: string): CentreVariant => {
  if (tab === 'labs') return 'wide';
  if (tab === 'admin') return 'portal';
  if (READING_TABS.has(tab)) return 'reading';
  return 'standard';
};

// Centre column width the shell grid produces at a viewport width.
// Mirrors the Tailwind grid classes in App.tsx; kept here so the tier
// maths is unit-tested instead of only eyeballed in renders.
export const centreWidthAt = (viewportWidth: number, variant: CentreVariant = 'standard'): number => {
  const tier = tierForWidth(viewportWidth);
  const shell = Math.min(viewportWidth, SHELL_MAX_WIDTH);
  const inner = shell - SHELL_PADDING_X * 2;
  if (tier === 'phone') return viewportWidth;
  if (tier === 'tablet') {
    // 232px rail + gap + fluid centre (portal keeps the same two
    // columns: directory + centre).
    return inner - LEFT_RAIL_TABLET - COLUMN_GAP;
  }
  if (variant === 'wide') {
    // Centre spans the centre + right-rail tracks.
    return Math.min(inner - LEFT_RAIL_DESKTOP - COLUMN_GAP, CENTRE_MAX_WIDTH + COLUMN_GAP + RIGHT_RAIL_WIDTH);
  }
  return Math.min(
    inner - LEFT_RAIL_DESKTOP - RIGHT_RAIL_WIDTH - COLUMN_GAP * 2,
    CENTRE_MAX_WIDTH,
  );
};

// Sticky top offset for the rails and the pinned person banner: below
// the fixed header (64px, or 110px at sm+ while a broadcast banner is
// showing) AND below the sticky tab strip, whose height varies when
// its pills wrap — App.tsx measures it into --tabstrip-h. 12px of
// breathing room under the tab strip.
export const stickyTopCss = (showBroadcast: boolean): string =>
  `calc(${showBroadcast ? 110 : 64}px + var(--tabstrip-h, 49px) + 12px)`;

export const railHeightCss = (): string =>
  'calc(100dvh - var(--shell-sticky-top, 125px) - 12px)';
