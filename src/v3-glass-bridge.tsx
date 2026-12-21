import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { GlassLayer, GlassStyles, type GlassOptics } from '@/components/liquid-glass';

type SurfaceKind = 'nav' | 'card' | 'modal';

interface TrackedHost {
  id: string;
  el: HTMLElement;
  kind: SurfaceKind;
}

const NAV_SELECTORS = [
  'header.kura-header .header-bar-surface',
  'nav#mainNavDesktop',
  'nav#mainNavMobile',
].join(', ');

const CARD_SELECTORS = [
  '.k-card',
  '[data-grid-pid]',
].join(', ');

const MODAL_SELECTORS = '.modal-card';

let nextHostId = 1;
const hostIdMap = new WeakMap<HTMLElement, string>();

function getHostId(el: HTMLElement): string {
  let id = hostIdMap.get(el);
  if (!id) {
    id = `kg_${nextHostId++}`;
    hostIdMap.set(el, id);
  }
  return id;
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 32 && rect.height >= 24;
}

function readLgTint(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--lg-tint').trim();
  const parsed = parseFloat(raw);
  if (Number.isFinite(parsed)) {
    return Math.max(0, Math.min(1, parsed));
  }
  return 0.42;
}

function buildBezelOptics(dark: boolean, lgTint: number, kind: SurfaceKind): {
  tint: number;
  blur: number;
  optics: GlassOptics;
} {
  // Calibrated to iyinchao/liquid-glass-studio (RI 1.40, Dispersion 7.0, Light 90%, Opposite 80%, Dark Edge)
  // + bilalgursen/liquid-glass real WebGL2 bezel refraction, reactive to v3.90.0's --lg-tint slider.
  const isNav = kind === 'nav';
  const isModal = kind === 'modal';

  const tint = isModal
    ? dark
      ? 0.42 + lgTint * 0.30
      : 0.56 + lgTint * 0.28
    : isNav
      ? dark
        ? 0.20 + lgTint * 0.28
        : 0.30 + lgTint * 0.32
      : dark
        ? 0.18 + lgTint * 0.30
        : 0.28 + lgTint * 0.34;

  const blur = isModal
    ? 4.0 + lgTint * 4.5
    : isNav
      ? 1.0 + lgTint * 2.8
      : 0.8 + lgTint * 3.2;

  const optics: GlassOptics = {
    bendMode: 'bezel',
    bendDepth: isNav ? 0.36 : 0.26,
    refraction: isNav ? 1.75 : 1.55,
    dispersion: isNav ? 0.72 : 0.58,
    zoom: isNav ? 1.04 : 1.02,
    rimShine: dark ? 0.88 : 0.72,
    light: 1.0,
    rim: dark ? 1.25 : 1.05,
    rimWidth: 1.15,
    bevel: 1.1,
    fresnel: dark ? 1.18 : 0.95,
    inner: 0.88,
    reflection: dark ? 0.88 : 0.72,
    caustic: 0.78,
    mirror: 1.0,
    cursorLight: true,
    tintColor: dark ? '#10131c' : '#ffffff',
    borderColor: '#ffffff',
    borderAlpha: dark ? 0.34 : 0.78,
    borderWidth: 1,
    outlineColor: dark ? '#000000' : '#0f172a',
    outlineAlpha: dark ? 0.52 : 0.10,
    outlineWidth: 1,
    saturation: dark ? 1.55 : 1.4,
    clearBlur: 0.18,
    clearBlurEdge: 1.9,
    frostMix: 0.45 + lgTint * 0.42,
    frostEdge: 1.2,
    shadow: isModal ? 1.15 : 0.95,
    shadowSoftness: 1.1,
    shadowOffset: 0.85,
    shadowFlush: true,
  };

  return { tint, blur: Math.round(blur * 10) / 10, optics };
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

  // Watch html class/style/data-glass changes from v3.90.0 Settings
  useEffect(() => {
    const syncRootAttrs = () => {
      setDark(document.documentElement.classList.contains('dark'));
      setGlassOff(document.documentElement.getAttribute('data-glass') === 'off');
      setLgTint(readLgTint());
    };

    syncRootAttrs();
    const rootObserver = new MutationObserver(syncRootAttrs);
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-glass', 'data-backdrop'],
    });

    const onInput = () => {
      const next = readLgTint();
      setLgTint((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
    };
    window.addEventListener('input', onInput, { passive: true });
    window.addEventListener('change', onInput, { passive: true });

    return () => {
      rootObserver.disconnect();
      window.removeEventListener('input', onInput);
      window.removeEventListener('change', onInput);
    };
  }, []);

  // Scan visible v3.90.0 glass surfaces and attach data-glass-host
  useEffect(() => {
    if (glassOff) {
      document.querySelectorAll<HTMLElement>('[data-kura-webgl-host]').forEach((el) => {
        delete el.dataset.glassHost;
        delete el.dataset.glassReady;
        delete el.dataset.kuraWebglHost;
      });
      setHosts([]);
      return;
    }

    let rafId = 0;
    const scan = () => {
      rafId = 0;
      const found: TrackedHost[] = [];
      const seen = new Set<HTMLElement>();

      const addMatches = (selector: string, kind: SurfaceKind, skipNested = false) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
          if (seen.has(el)) return;
          if (!isElementVisible(el)) return;
          if (skipNested) {
            const parentCard = el.parentElement?.closest('.k-card, [data-grid-pid], .modal-card');
            if (parentCard && parentCard !== el) return;
          }
          seen.add(el);
          if (!el.hasAttribute('data-glass-host')) {
            el.setAttribute('data-glass-host', '');
            el.setAttribute('data-kura-webgl-host', '1');
          }
          found.push({ id: getHostId(el), el, kind });
        });
      };

      addMatches(NAV_SELECTORS, 'nav', false);
      addMatches(CARD_SELECTORS, 'card', true);
      addMatches(MODAL_SELECTORS, 'modal', false);

      // Clean up disconnected or hidden hosts
      document.querySelectorAll<HTMLElement>('[data-kura-webgl-host]').forEach((el) => {
        if (!seen.has(el)) {
          delete el.dataset.glassHost;
          delete el.dataset.glassReady;
          delete el.dataset.kuraWebglHost;
        }
      });

      setHosts((prev) => {
        if (
          prev.length === found.length &&
          prev.every((p, idx) => p.el === found[idx].el && p.kind === found[idx].kind)
        ) {
          return prev;
        }
        return found;
      });
    };

    const scheduleScan = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(scan);
      }
    };

    // Initial scan after v3.90.0 finishes its first paint
    const initTimer = window.setTimeout(scheduleScan, 180);
    const secondTimer = window.setTimeout(scheduleScan, 900);

    const domObserver = new MutationObserver(scheduleScan);
    domObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden'],
    });

    window.addEventListener('resize', scheduleScan, { passive: true });
    window.addEventListener('click', scheduleScan, { passive: true });

    return () => {
      window.clearTimeout(initTimer);
      window.clearTimeout(secondTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      domObserver.disconnect();
      window.removeEventListener('resize', scheduleScan);
      window.removeEventListener('click', scheduleScan);
    };
  }, [glassOff]);

  const navConfig = useMemo(() => buildBezelOptics(dark, lgTint, 'nav'), [dark, lgTint]);
  const cardConfig = useMemo(() => buildBezelOptics(dark, lgTint, 'card'), [dark, lgTint]);
  const modalConfig = useMemo(() => buildBezelOptics(dark, lgTint, 'modal'), [dark, lgTint]);

  if (glassOff) return null;

  return (
    <>
      <GlassStyles />
      {hosts.map(({ id, el, kind }) => {
        const cfg = kind === 'nav' ? navConfig : kind === 'modal' ? modalConfig : cardConfig;
        return createPortal(
          <GlassLayer
            key={id}
            material="clear"
            tint={cfg.tint}
            blur={cfg.blur}
            optics={cfg.optics}
            swell={kind === 'nav'}
            pull={false}
          />,
          el
        );
      })}
    </>
  );
};
