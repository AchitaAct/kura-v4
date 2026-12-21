import { createElement } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';

interface TargetSpec {
  selector: string;
  material: 'clear' | 'tinted';
  pull: boolean;
  tint?: number;
}

const ULTRA_TARGETS: TargetSpec[] = [
  { selector: '#brandHomeBtn', material: 'clear', pull: true, tint: 0.16 },
  { selector: '#btnQuickLog', material: 'tinted', pull: true },
  { selector: 'nav#mainNavMobile', material: 'clear', pull: false, tint: 0.22 },
  { selector: 'nav#mainNavDesktop', material: 'clear', pull: false, tint: 0.22 },
];

let ultraRoot: Root | null = null;
let mountHost: HTMLDivElement | null = null;

function UltraGlassPortals({ targets }: { targets: Array<{ el: HTMLElement; spec: TargetSpec }> }) {
  return createElement(
    'div',
    { style: { display: 'contents' } },
    targets.map(({ el, spec }, idx) =>
      createPortal(
        createElement(GlassLayer, {
          key: `${spec.selector}-${idx}`,
          material: spec.material,
          pull: spec.pull,
          tint: spec.tint,
        }),
        el,
      ),
    ),
  );
}

export function enableUltraWebGL() {
  if (ultraRoot) return;
  const targets: Array<{ el: HTMLElement; spec: TargetSpec }> = [];
  for (const spec of ULTRA_TARGETS) {
    const el = document.querySelector<HTMLElement>(spec.selector);
    if (el) {
      if (getComputedStyle(el).position === 'static') {
        el.style.position = 'relative';
      }
      targets.push({ el, spec });
    }
  }
  if (!targets.length) return;

  mountHost = document.createElement('div');
  mountHost.id = 'kuraUltraGlassPortalRoot';
  mountHost.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;';
  document.body.appendChild(mountHost);

  document.documentElement.setAttribute('data-ultra-glass', 'on');
  ultraRoot = createRoot(mountHost);
  ultraRoot.render(createElement(UltraGlassPortals, { targets }));
}

export function disableUltraWebGL() {
  document.documentElement.removeAttribute('data-ultra-glass');
  if (ultraRoot) {
    ultraRoot.unmount();
    ultraRoot = null;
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
