import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { GlassLayer, GlassStyles, type GlassOptics } from '@/components/liquid-glass';

interface TrackedHost {
  id: string;
  el: HTMLElement;
}

/**
 * Only attach real WebGL2 DOM-refraction GlassLayer to the 2-3 floating chrome bars
 * (Header bar + Desktop/Mobile floating nav dock).
 * Scrolling content cards (.k-card, goals, pockets) keep v3.90.0's native GPU CSS glass
 * so mobile stays 60fps with zero shifted-canvas or ghost-header artifacts.
 */
const CHROME_SELECTORS = [
  'header.kura-header .header-bar-surface',
  'nav#mainNavDesktop',
  'nav#mainNavMobile',
].join(', ');

const hostIdMap = new WeakMap<HTMLElement, string>();
let nextId = 1;

function getHostId(el: HTMLElement): string {
  let id = hostIdMap.get(el);
  if (!id) {
    id = `kc_${nextId++}`;
    hostIdMap.set(el, id);
  }
  return id;
}

function isVisibleBar(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const r = el.getBoundingClientRect();
  return r.width >= 60 && r.height >= 28;
}

function readLgTint(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--lg-tint').trim();
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0.42;
}

function buildChromeOptics(dark: boolean, lgTint: number, isTouch: boolean): {
  tint: number;
  blur: number;
  optics: GlassOptics;
} {
  const tint = dark ? 0.24 + lgTint * 0.28 : 0.34 + lgTint * 0.30;
  const blur = Math.round((1.5 + lgTint * 2.5) * 10) / 10;

  const optics: GlassOptics = {
    bendMode: 'bezel',
    bendDepth: 0.32,
    refraction: isTouch ? 1.45 : 1.65,
    dispersion: isTouch ? 0.45 : 0.62,
    zoom: 1.02,
    rimShine: dark ? 0.82 : 0.68,
    light: 1.0,
    rim: dark ? 1.15 : 1.0,
    rimWidth: 1.1,
    bevel: 1.05,
    fresnel: dark ? 1.08 : 0.9,
    inner: 0.85,
    reflection: dark ? 0.82 : 0.68,
    caustic: 0.65,
    mirror: isTouch ? 0.6 : 0.95,
    cursorLight: !isTouch,
    tintColor: dark ? '#121010' : '#ffffff',
    borderColor: '#ffffff',
    borderAlpha: dark ? 0.30 : 0.76,
    borderWidth: 1,
    outlineColor: dark ? '#000000' : '#0f172a',
    outlineAlpha: dark ? 0.48 : 0.10,
    outlineWidth: 1,
    saturation: dark ? 1.45 : 1.35,
    clearBlur: 0.2,
    clearBlurEdge: 1.7,
    frostMix: 0.5 + lgTint * 0.38,
    frostEdge: 1.15,
    shadow: 0.85,
    shadowSoftness: 1.05,
    shadowOffset: 0.75,
    shadowFlush: true,
  };

  return { tint, blur, optics };
}

export const V3GlassBridge: React.FC = () => {
  const [dark, setDark] = useState<boolean>(() =>
    document.documentElement.classList.contains('dark')
  );
  const [glassOff, setGlassOff] = useState<boolean>(
    () => document.documentElement.getAttribute('data-glass') === 'off'
  );
  const [lgTint, setLgTint] = useState<number>(() => readLgTint());
  const [hosts, setHosts] = useState<TrackedHost[]>([]);
  const isTouch = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
    []
  );

  // Watch ONLY root html attributes (zero body subtree mutation loop!)
  useEffect(() => {
    const syncRoot = () => {
      setDark(document.documentElement.classList.contains('dark'));
      setGlassOff(document.documentElement.getAttribute('data-glass') === 'off');
      setLgTint(readLgTint());
    };

    syncRoot();
    const rootObs = new MutationObserver(syncRoot);
    rootObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-glass'],
    });

    let sliderTimer = 0;
    const onSlider = (e: Event) => {
      const target = e.target as HTMLInputElement | null;
      if (!target || target.type !== 'range') return;
      if (sliderTimer) window.clearTimeout(sliderTimer);
      sliderTimer = window.setTimeout(() => {
        const next = readLgTint();
        setLgTint((prev) => (Math.abs(prev - next) > 0.01 ? next : prev));
      }, 60);
    };

    window.addEventListener('input', onSlider, { passive: true });
    window.addEventListener('change', onSlider, { passive: true });

    return () => {
      rootObs.disconnect();
      if (sliderTimer) window.clearTimeout(sliderTimer);
      window.removeEventListener('input', onSlider);
      window.removeEventListener('change', onSlider);
    };
  }, []);

  // Scan ONLY the 2-3 floating chrome bars on load and viewport resize (no MutationObserver spam)
  useEffect(() => {
    const clearAll = () => {
      document.querySelectorAll<HTMLElement>('[data-kura-webgl-host]').forEach((el) => {
        delete el.dataset.glassHost;
        delete el.dataset.glassReady;
        delete el.dataset.kuraWebglHost;
      });
    };

    if (glassOff) {
      clearAll();
      setHosts([]);
      return;
    }

    const scanChrome = () => {
      const found: TrackedHost[] = [];
      const seen = new Set<HTMLElement>();

      document.querySelectorAll<HTMLElement>(CHROME_SELECTORS).forEach((el) => {
        if (seen.has(el) || !isVisibleBar(el)) return;
        seen.add(el);
        if (!el.hasAttribute('data-glass-host')) {
          el.setAttribute('data-glass-host', '');
          el.setAttribute('data-kura-webgl-host', '1');
        }
        found.push({ id: getHostId(el), el });
      });

      document.querySelectorAll<HTMLElement>('[data-kura-webgl-host]').forEach((el) => {
        if (!seen.has(el)) {
          delete el.dataset.glassHost;
          delete el.dataset.glassReady;
          delete el.dataset.kuraWebglHost;
        }
      });

      setHosts((prev) => {
        if (prev.length === found.length && prev.every((p, i) => p.el === found[i].el)) {
          return prev;
        }
        return found;
      });
    };

    const t1 = window.setTimeout(scanChrome, 250);
    const t2 = window.setTimeout(scanChrome, 1200);
    let resizeTimer = 0;
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(scanChrome, 200);
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [glassOff]);

  const cfg = useMemo(
    () => buildChromeOptics(dark, lgTint, isTouch),
    [dark, lgTint, isTouch]
  );

  if (glassOff) return null;

  return (
    <>
      <GlassStyles />
      {hosts.map(({ id, el }) =>
        createPortal(
          <GlassLayer
            key={id}
            material="clear"
            tint={cfg.tint}
            blur={cfg.blur}
            optics={cfg.optics}
            swell={!isTouch}
            pull={false}
          />,
          el
        )
      )}
    </>
  );
};
