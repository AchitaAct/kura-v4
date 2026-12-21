import React from 'react';
import ReactDOM from 'react-dom/client';
import { V3GlassBridge } from '@/v3-glass-bridge';

function mountGlassBridge() {
  let rootEl = document.getElementById('kura-webgl-bridge-root');
  if (!rootEl) {
    rootEl = document.createElement('div');
    rootEl.id = 'kura-webgl-bridge-root';
    document.body.appendChild(rootEl);
  }
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <V3GlassBridge />
    </React.StrictMode>
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountGlassBridge, { once: true });
} else {
  mountGlassBridge();
}
