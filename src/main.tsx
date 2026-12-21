import '@/v4-native-glass.css';

const ULTRA_KEY = 'kura_ultra_glass_v4';

function cleanLegacyGlassHosts() {
  if (localStorage.getItem(ULTRA_KEY) === 'on') return;
  document.querySelectorAll<HTMLElement>('[data-kura-webgl-host], [data-glass-host]').forEach((el) => {
    delete el.dataset.glassHost;
    delete el.dataset.glassReady;
    delete el.dataset.glassTone;
    delete el.dataset.kuraWebglHost;
  });
}

// 1. Top 3-Button Gooey Metaball Cluster (🔄 ? 👁️)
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

// 2. Dynamic pointer-tracking specular highlight on glass pills (lightweight event delegation)
function initDynamicSpecular() {
  let activeEl: HTMLElement | null = null;
  const clear = () => {
    if (activeEl) {
      activeEl.classList.remove('kura-spec-lit');
      activeEl = null;
    }
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('button.lg-pill, button.btn-accent');
      if (!btn || btn.closest('#kuraHeaderGooGroup')) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--lg-px', `${Math.round(e.clientX - r.left)}px`);
      btn.style.setProperty('--lg-py', `${Math.round(e.clientY - r.top)}px`);
      btn.classList.add('kura-spec-lit');
      activeEl = btn;
    },
    { passive: true },
  );
  window.addEventListener('pointerup', clear, { passive: true });
  window.addEventListener('pointercancel', clear, { passive: true });
}

// 3. Search / Input budding clear (×) droplet
function initSearchDroplets() {
  const inputs = document.querySelectorAll<HTMLInputElement>('#txSearch, input[type="search"]');
  inputs.forEach((inp) => {
    if (inp.dataset.dropBound === '1') return;
    inp.dataset.dropBound = '1';
    const parent = inp.parentElement;
    if (!parent) return;
    if (getComputedStyle(parent).position === 'static') {
      parent.style.position = 'relative';
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'kura-search-clear-drop';
    btn.setAttribute('aria-label', 'Clear search');
    btn.textContent = '×';
    const sync = () => btn.classList.toggle('is-budded', inp.value.trim().length > 0);
    inp.addEventListener('input', sync, { passive: true });
    btn.addEventListener('click', () => {
      inp.value = '';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.focus();
      sync();
    });
    parent.appendChild(btn);
    sync();
  });
}

// 4. Optional Ultra Glass (WebGL2) live toggle in Settings -> ตกแต่งและกระจกใส
async function applyUltraGlassState(on: boolean) {
  const btn = document.getElementById('btnToggleUltraGlass');
  if (btn) {
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  try {
    if (on) {
      const mod = await import('@/v4-ultra-webgl');
      mod.enableUltraWebGL();
    } else {
      const mod = await import('@/v4-ultra-webgl');
      mod.disableUltraWebGL();
    }
  } catch (err) {
    console.warn('[Kura v4] Ultra Glass WebGL2 toggle fallback:', err);
  }
}

function initUltraGlassToggle() {
  const savedOn = localStorage.getItem(ULTRA_KEY) === 'on';
  const btn = document.getElementById('btnToggleUltraGlass');
  if (btn && btn.dataset.ultraBound !== '1') {
    btn.dataset.ultraBound = '1';
    btn.classList.toggle('is-on', savedOn);
    btn.setAttribute('aria-checked', savedOn ? 'true' : 'false');
    btn.addEventListener('click', () => {
      const next = localStorage.getItem(ULTRA_KEY) !== 'on';
      localStorage.setItem(ULTRA_KEY, next ? 'on' : 'off');
      void applyUltraGlassState(next);
    });
  }
  if (savedOn) {
    void applyUltraGlassState(true);
  }
}

function bootV4() {
  cleanLegacyGlassHosts();
  initHeaderGooeyGroup();
  initDynamicSpecular();
  initSearchDroplets();
  initUltraGlassToggle();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootV4, { once: true });
} else {
  bootV4();
}
