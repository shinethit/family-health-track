import { useEffect, useState } from 'react';
import { tierForWidth, TABLET_MIN_WIDTH, DESKTOP_MIN_WIDTH, type LayoutTier } from '../lib/layoutTier';

// v2.4.26: which big-screen layout tier the viewport is in. The shell
// renders the Sidebar ONCE — as the phone drawer below 768px or as the
// persistent left rail at 768px and up — so the tier has to be known
// in JS, not only in CSS. (Rendering both and hiding one with CSS
// would double-mount the sidebar's listeners and state.)
//
// The initial value is read synchronously from window.innerWidth so
// the first paint already has the right variant (no drawer flash on a
// desktop load, no rail flash on a phone load).
export const useLayoutTier = (): LayoutTier => {
  const [tier, setTier] = useState<LayoutTier>(() =>
    typeof window === 'undefined' ? 'phone' : tierForWidth(window.innerWidth),
  );

  useEffect(() => {
    const tabletQuery = window.matchMedia(`(min-width: ${TABLET_MIN_WIDTH}px)`);
    const desktopQuery = window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`);
    const update = () => setTier(tierForWidth(window.innerWidth));
    update();
    tabletQuery.addEventListener('change', update);
    desktopQuery.addEventListener('change', update);
    return () => {
      tabletQuery.removeEventListener('change', update);
      desktopQuery.removeEventListener('change', update);
    };
  }, []);

  return tier;
};
