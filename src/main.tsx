import '@/v4-apple-glass.css';

// Budding clear (×) droplet on search inputs — lightweight pure CSS, zero WebGL2 overhead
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

function bootV453() {
  initSearchDroplets();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootV453, { once: true });
} else {
  bootV453();
}
