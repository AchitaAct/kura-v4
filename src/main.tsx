import '@/v4-apple-glass.css';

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

// 2. Budding clear (×) droplet on search inputs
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

// 3. Sync Apple Floating WebGL2 Glass with built-in Settings glass toggle (html[data-glass])
async function syncAppleFloatingGlass() {
  const glassOff = document.documentElement.getAttribute('data-glass') === 'off';
  try {
    const mod = await import('@/v4-apple-floating-glass');
    if (glassOff) {
      mod.unmountAppleFloatingGlass();
    } else {
      mod.mountAppleFloatingGlass();
    }
  } catch (err) {
    console.warn('[Kura v4.5.1] Floating WebGL2 fallback to GPU CSS:', err);
  }
}

function observeGlassAttribute() {
  const obs = new MutationObserver(() => {
    void syncAppleFloatingGlass();
  });
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-glass'],
  });
  // Slight delay after splash settles so first paint stays instant
  setTimeout(() => void syncAppleFloatingGlass(), 600);
}

function bootV451() {
  initHeaderGooeyGroup();
  initSearchDroplets();
  observeGlassAttribute();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootV451, { once: true });
} else {
  bootV451();
}
