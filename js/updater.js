/* ==========================================================================
   Notes Ale — Sistema de Actualizaciones dentro de la App (OTA APK + PWA)
   ========================================================================== */

const AleUpdater = (() => {
  const APP_VERSION = '1.3.0';
  const REMOTE_VERSION_URL = 'https://josuebrice0204.github.io/Notes-Ale---Diario-M-gico-Y-Biblia/version.json';
  const DEFAULT_BUNDLE_URL = 'https://josuebrice0204.github.io/Notes-Ale---Diario-M-gico-Y-Biblia/bundle.zip';

  let notifiedThisSession = false;

  function hasCapacitorUpdater() {
    return Boolean(
      window.Capacitor &&
      window.Capacitor.isNativePlatform &&
      window.Capacitor.isNativePlatform() &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.CapacitorUpdater
    );
  }

  function compareVersions(a, b) {
    const pa = String(a || '0').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va > vb) return 1;
      if (va < vb) return -1;
    }
    return 0;
  }

  async function init(app) {
    // Avisar al plugin nativo que el paquete actual arrancó bien (evita rollback)
    if (hasCapacitorUpdater()) {
      try {
        await window.Capacitor.Plugins.CapacitorUpdater.notifyAppReady();
      } catch (e) {
        console.warn('CapacitorUpdater.notifyAppReady:', e);
      }
    }

    // Revisar en segundo plano 4 segundos después de abrir (sin molestar al tutorial inicial)
    setTimeout(() => {
      if (app.state && app.state.profile && app.state.profile.tutorialDone) {
        checkForUpdates(app, false);
      }
    }, 4000);
  }

  async function checkForUpdates(app, manual = false) {
    if (manual) {
      app.toast('🔄 Buscando actualizaciones...');
    }

    try {
      const url = `${REMOTE_VERSION_URL}?t=${Date.now()}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) {
        if (manual) app.toast('No se pudo conectar para revisar actualizaciones.');
        return;
      }

      const remote = await res.json();
      if (remote && remote.version && compareVersions(remote.version, APP_VERSION) > 0) {
        if (!notifiedThisSession || manual) {
          notifiedThisSession = true;
          showUpdateModal(app, remote);
        }
      } else if (manual) {
        app.toast(`✨ Ya tienes la última versión (v${APP_VERSION})`);
      }
    } catch (_) {
      if (manual) {
        app.toast('Sin conexión para comprobar actualizaciones.');
      }
    }
  }

  function showUpdateModal(app, remote) {
    const isNative = hasCapacitorUpdater();
    app.openModal(`
      <div style="text-align:center;">
        <div style="font-size:2.4rem; margin-bottom:6px;">✨📲✨</div>
        <h3 class="card-title" style="justify-content:center; margin-bottom:8px;">¡Actualización Disponible!</h3>
        <p class="muted" style="margin-bottom:10px;">
          Tu versión: <strong>v${APP_VERSION}</strong> → Nueva versión: <strong style="color:var(--accent-gold);">v${app.escapeHtml(remote.version)}</strong>
        </p>
        ${remote.notes ? `
          <div style="background:rgba(244,143,177,0.12); border:1px solid rgba(244,143,177,0.35); border-radius:12px; padding:12px; text-align:left; font-size:0.9rem; margin-bottom:14px;">
            <strong>Novedades:</strong>
            <p style="margin-top:4px; line-height:1.45;">${app.escapeHtml(remote.notes)}</p>
          </div>
        ` : ''}
        <p id="upd-status-text" class="muted" style="font-size:0.84rem; margin-bottom:12px;">
          ${isNative
            ? 'Se actualizará directamente dentro de la app sin tener que descargar otro APK.'
            : 'Se recargará la aplicación con las mejoras más recientes conservando tus datos.'}
        </p>
        <div class="modal-actions" style="justify-content:center;">
          <button type="button" class="btn-secondary" id="upd-later">Más tarde</button>
          <button type="button" class="btn-primary" id="upd-now">🔄 Actualizar ahora</button>
        </div>
      </div>
    `);

    document.getElementById('upd-later').onclick = app.closeModal;
    document.getElementById('upd-now').onclick = async () => {
      const btn = document.getElementById('upd-now');
      const statusEl = document.getElementById('upd-status-text');
      btn.disabled = true;
      btn.textContent = '⏳ Actualizando...';

      if (isNative) {
        try {
          if (statusEl) statusEl.textContent = 'Descargando paquete de actualización dentro de la app...';
          const CU = window.Capacitor.Plugins.CapacitorUpdater;
          const bundleUrl = remote.bundleUrl || DEFAULT_BUNDLE_URL;
          const downloaded = await CU.download({
            url: `${bundleUrl}?v=${encodeURIComponent(remote.version)}`,
            version: String(remote.version)
          });
          if (statusEl) statusEl.textContent = 'Aplicando nueva versión...';
          await CU.set(downloaded);
        } catch (err) {
          btn.disabled = false;
          btn.textContent = '🔄 Reintentar';
          if (statusEl) statusEl.textContent = 'No se pudo completar la descarga automática. Intenta de nuevo con mejor conexión.';
        }
        return;
      }

      // Modo Web / PWA
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(r => r.update()));
        }
      } catch (_) {}
      location.reload();
    };
  }

  return {
    APP_VERSION,
    init,
    checkForUpdates
  };
})();
