import { createElement } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';

interface FloatingSpec {
  selector: string;
  material: 'clear' | 'tinted';
  pull: boolean;
  tint?: number;
}

// Apple WWDC25 rule: ONLY mount real WebGL2 Liquid Glass on the floating navigation/action chrome — NEVER on content cards!
const APPLE_FLOATING_TARGETS: FloatingSpec[] = [
  { selector: '#brandHomeBtn', material: 'clear', pull: true, tint: 0.18 },
  { selector: '#btnQuickLog', material: 'tinted', pull: true },
  { selector: 'nav#mainNavMobile', material: 'clear', pull: false, tint: 0.24 },
  { selector: 'nav#mainNavDesktop', material: 'clear', pull: false, tint: 0.24 },
];

let floatingRoot: Root | null = null;
let mountHost: HTMLDivElement | null = null;

function FloatingGlassPortals({
  targets,
}: {
  targets: Array<{ el: HTMLElement; spec: FloatingSpec }>;
}) {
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

export function mountAppleFloatingGlass() {
  if (floatingRoot) return;
  const targets: Array<{ el: HTMLElement; spec: FloatingSpec }> = [];
  for (const spec of APPLE_FLOATING_TARGETS) {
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
  mountHost.id = 'kuraAppleGlassPortalRoot';
  mountHost.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;';
  document.body.appendChild(mountHost);

  floatingRoot = createRoot(mountHost);
  floatingRoot.render(createElement(FloatingGlassPortals, { targets }));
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
