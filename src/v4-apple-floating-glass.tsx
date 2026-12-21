import { createElement, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { GlassLayer, type GlassOptics } from '@/components/liquid-glass/glass-layer';

interface FloatingSpec {
  selector: string;
  material: 'clear' | 'tinted';
  pull: boolean;
  swell?: boolean;
}

interface LgOpticsState {
  tint: number; // 0.0 (ultra clear) .. 1.0 (fully tinted)
  reduceTransparency: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
}

// Apple WWDC25 rule: Mount real WebGL2 Liquid Glass on ALL visible floating navigation & control chrome — NEVER on content cards!
const APPLE_FLOATING_TARGETS: FloatingSpec[] = [
  // Header floating controls
  { selector: '#brandHomeBtn', material: 'clear', pull: true },
  { selector: '#btnQuickSyncHeader', material: 'clear', pull: true },
  { selector: '#btnOpenHelp', material: 'clear', pull: true },
  { selector: '#btnGlobalEye', material: 'clear', pull: true },
  { selector: '#btnOpenSplit', material: 'clear', pull: true },
  { selector: '#btnQuickLog', material: 'tinted', pull: true },
  // Primary floating navigation bars
  { selector: 'nav#mainNavMobile', material: 'clear', pull: false, swell: false },
  { selector: 'nav#mainNavDesktop', material: 'clear', pull: false, swell: false },
  // Floating segmented controls (mounted dynamically only when visible)
  { selector: '#pocketViewSeg', material: 'clear', pull: false, swell: false },
  { selector: '#subGoalNav', material: 'clear', pull: false, swell: false },
  { selector: '#subBillNav', material: 'clear', pull: false, swell: false },
  { selector: '#subDebtNav', material: 'clear', pull: false, swell: false },
  { selector: '#quickThemeSeg334', material: 'clear', pull: false, swell: false },
  { selector: '#fontSizeSeg', material: 'clear', pull: false, swell: false },
  { selector: '#themeModeSeg', material: 'clear', pull: false, swell: false },
  // Primary floating action pills
  { selector: '#btnQuickTransfer', material: 'clear', pull: true },
  { selector: '#btnMobileSplit', material: 'clear', pull: true },
  // Floating toast notification pill
  { selector: '#toastBar', material: 'clear', pull: false, swell: false },
];

function readInitialOptics(): LgOpticsState {
  const rawTint = Number(localStorage.getItem('kura_lg_tint') ?? 50);
  const tint = Number.isFinite(rawTint) ? Math.max(0, Math.min(1, rawTint / 100)) : 0.5;
  return {
    tint,
    reduceTransparency: localStorage.getItem('kura_lg_rt') === '1',
    highContrast: localStorage.getItem('kura_lg_hc') === '1',
    reduceMotion: localStorage.getItem('kura_lg_rm') === '1',
  };
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width >= 8 && rect.height >= 8;
}

function collectVisibleTargets(): Array<{ el: HTMLElement; spec: FloatingSpec; key: string }> {
  const found: Array<{ el: HTMLElement; spec: FloatingSpec; key: string }> = [];
  for (const spec of APPLE_FLOATING_TARGETS) {
    const el = document.querySelector<HTMLElement>(spec.selector);
    if (!el || !isElementVisible(el)) continue;
    if (getComputedStyle(el).position === 'static') {
      el.style.position = 'relative';
    }
    el.dataset.glassHost = '';
    found.push({ el, spec, key: spec.selector });
  }
  return found;
}

function FloatingGlassPortals() {
  const [opticsState, setOpticsState] = useState<LgOpticsState>(readInitialOptics);
  const [targets, setTargets] = useState<Array<{ el: HTMLElement; spec: FloatingSpec; key: string }>>(() =>
    collectVisibleTargets(),
  );

  useEffect(() => {
    const onOpticsChange = (e: Event) => {
      const detail = (e as CustomEvent<Partial<LgOpticsState>>).detail;
      if (!detail) return;
      setOpticsState((prev) => ({
        tint: typeof detail.tint === 'number' ? Math.max(0, Math.min(1, detail.tint)) : prev.tint,
        reduceTransparency:
          typeof detail.reduceTransparency === 'boolean' ? detail.reduceTransparency : prev.reduceTransparency,
        highContrast: typeof detail.highContrast === 'boolean' ? detail.highContrast : prev.highContrast,
        reduceMotion: typeof detail.reduceMotion === 'boolean' ? detail.reduceMotion : prev.reduceMotion,
      }));
    };

    window.addEventListener('kura:lg-optics-change', onOpticsChange);

    let refreshTimer: number | null = null;
    const scheduleRefresh = () => {
      if (refreshTimer !== null) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        const next = collectVisibleTargets();
        setTargets((prev) => {
          if (prev.length === next.length && prev.every((item, i) => item.el === next[i].el)) {
            return prev;
          }
          // Clean up data-glass-host on elements no longer visible
          const nextSet = new Set(next.map((t) => t.el));
          for (const old of prev) {
            if (!nextSet.has(old.el)) {
              delete old.el.dataset.glassHost;
              delete old.el.dataset.glassReady;
              delete old.el.dataset.glassTone;
            }
          }
          return next;
        });
      }, 90);
    };

    const obs = new MutationObserver(scheduleRefresh);
    obs.observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden'],
      subtree: true,
      childList: false,
    });
    window.addEventListener('resize', scheduleRefresh, { passive: true });
    // Catch delayed splash reveal / initial layout settle
    const settle1 = window.setTimeout(scheduleRefresh, 400);
    const settle2 = window.setTimeout(scheduleRefresh, 1200);

    return () => {
      window.removeEventListener('kura:lg-optics-change', onOpticsChange);
      window.removeEventListener('resize', scheduleRefresh);
      obs.disconnect();
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      window.clearTimeout(settle1);
      window.clearTimeout(settle2);
    };
  }, []);

  // Map slider 0.0 (Ultra-Clear crystal lens) -> 1.0 (Rich frosted tinted glass)
  const effectiveTint = opticsState.reduceTransparency
    ? 0.84
    : 0.04 + opticsState.tint * 0.72; // 0.04 .. 0.76
  const effectiveBlur = opticsState.reduceTransparency
    ? 22
    : Math.round(opticsState.tint * 18); // 0px .. 18px
  const effectiveOptics: GlassOptics = {
    saturation: opticsState.reduceTransparency ? 1.25 : 1.75 - opticsState.tint * 0.45,
    refraction: opticsState.reduceMotion ? 0.55 : 1.15 - opticsState.tint * 0.25,
    borderAlpha: opticsState.highContrast ? 0.55 : 0.22,
    rim: opticsState.highContrast ? 1.45 : 1.08,
    dark: {
      tint: opticsState.reduceTransparency ? 0.82 : 0.05 + opticsState.tint * 0.68,
      borderAlpha: opticsState.highContrast ? 0.48 : 0.20,
    },
  };

  return createElement(
    'div',
    { style: { display: 'contents' } },
    targets.map(({ el, spec, key }) =>
      createPortal(
        createElement(GlassLayer, {
          key,
          material: spec.material,
          pull: opticsState.reduceMotion ? false : spec.pull,
          swell: opticsState.reduceMotion ? false : (spec.swell ?? true),
          tint: spec.material === 'clear' ? effectiveTint : undefined,
          blur: spec.material === 'clear' ? effectiveBlur : undefined,
          optics: spec.material === 'clear' ? effectiveOptics : undefined,
        }),
        el,
      ),
    ),
  );
}

let floatingRoot: Root | null = null;
let mountHost: HTMLDivElement | null = null;

export function mountAppleFloatingGlass() {
  if (floatingRoot) return;
  mountHost = document.createElement('div');
  mountHost.id = 'kuraAppleGlassPortalRoot';
  mountHost.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;';
  document.body.appendChild(mountHost);

  floatingRoot = createRoot(mountHost);
  floatingRoot.render(createElement(FloatingGlassPortals));
}

export function unmountAppleFloatingGlass() {
  if (floatingRoot) {
    floatingRoot.unmount();
    floatingRoot = null;
  }
  if (mountHost) {
    mountHost.remove();
    mountHost = null;
  }
  document.querySelectorAll<HTMLElement>('[data-glass-host], [data-kura-webgl-host]').forEach((el) => {
    delete el.dataset.glassHost;
    delete el.dataset.glassReady;
    delete el.dataset.glassTone;
    delete el.dataset.kuraWebglHost;
  });
}
