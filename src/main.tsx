import '@/v4-native-glass.css';

// Clean up any leftover WebGL2 data-glass-host attributes from earlier cached sessions
function cleanLegacyGlassHosts() {
  document.querySelectorAll<HTMLElement>('[data-kura-webgl-host], [data-glass-host]').forEach((el) => {
    delete el.dataset.glassHost;
    delete el.dataset.glassReady;
    delete el.dataset.glassTone;
    delete el.dataset.kuraWebglHost;
  });
}

// Mount SVG metaball filter + lightweight pointer/touch handler for the top 3-button cluster
function initHeaderGooeyGroup() {
  if (!document.getElementById('kuraLiquidGooSvg')) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.id = 'kuraLiquidGooSvg';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;overflow:hidden;';
    svg.innerHTML = `
      <defs>
        <filter id="kuraLiquidGoo" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="
            1 0 0 0 0
            0 1 0 0 0
            0 0 1 0 0
            0 0 0 22 -9" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
  }

  const group = document.getElementById('kuraHeaderGooGroup');
  if (!group || group.dataset.gooBound === '1') return;
  group.dataset.gooBound = '1';

  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>(':scope > button'));
  if (buttons.length !== 3) return;

  const setActive = (idx: number | null) => {
    if (idx === null) {
      delete group.dataset.gooActive;
      buttons.forEach((b) => b.classList.remove('is-goo-pressed'));
      return;
    }
    group.dataset.gooActive = String(idx);
    buttons.forEach((b, i) => b.classList.toggle('is-goo-pressed', i === idx));
  };

  let isDown = false;

  const indexFromClientX = (clientX: number): number | null => {
    for (let i = 0; i < buttons.length; i++) {
      const rect = buttons[i].getBoundingClientRect();
      if (clientX >= rect.left - 6 && clientX <= rect.right + 6) return i;
    }
    return null;
  };

  group.addEventListener('pointerdown', (e) => {
    const targetBtn = (e.target as HTMLElement | null)?.closest('button');
    const idx = targetBtn ? buttons.indexOf(targetBtn) : indexFromClientX(e.clientX);
    if (idx !== null && idx >= 0) {
      isDown = true;
      setActive(idx);
    }
  });

  group.addEventListener('pointermove', (e) => {
    if (!isDown) return;
    const idx = indexFromClientX(e.clientX);
    if (idx !== null) setActive(idx);
  });

  const release = () => {
    if (!isDown) return;
    isDown = false;
    setActive(null);
  };

  window.addEventListener('pointerup', release, { passive: true });
  window.addEventListener('pointercancel', release, { passive: true });
  group.addEventListener('pointerleave', release, { passive: true });
}

function bootV4() {
  cleanLegacyGlassHosts();
  initHeaderGooeyGroup();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootV4, { once: true });
} else {
  bootV4();
}
