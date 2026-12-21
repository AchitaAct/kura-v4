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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', cleanLegacyGlassHosts, { once: true });
} else {
  cleanLegacyGlassHosts();
}
