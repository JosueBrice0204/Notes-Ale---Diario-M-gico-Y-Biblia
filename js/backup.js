/* ==========================================================================
   Notes Ale — Exportar e Importar Copia de Seguridad Local (.json)
   ========================================================================== */

const AleBackup = (() => {
  const PIN_STORAGE_KEY = 'notes_ale_device_pin_v1';

  async function buildBackupPayload(app) {
    let photos = [];
    let hpImportedBooks = [];
    let customAudio = [];
    try { photos = await AleDB.idbGetAll('photos'); } catch (_) {}
    try { hpImportedBooks = await AleDB.idbGetAll('hpImportedBooks'); } catch (_) {}
    try { customAudio = await AleDB.idbGetAll('customAudio'); } catch (_) {}

    let devicePin = '';
    try { devicePin = localStorage.getItem(PIN_STORAGE_KEY) || ''; } catch (_) {}

    return {
      app: 'NotesAle',
      backupVersion: 1,
      exportedAt: new Date().toISOString(),
      state: app.state,
      devicePin,
      idb: {
        photos,
        hpImportedBooks,
        customAudio
      }
    };
  }

  async function exportBackup(app) {
    const payload = await buildBackupPayload(app);
    const jsonStr = JSON.stringify(payload, null, 2);
    const filename = `NotesAle-Respaldo-${AleDB.todayISO()}.json`;

    if (AleDeviceMedia.hasNativePlugin() && typeof AleDeviceMedia.saveNativeBackup === 'function') {
      const nativeRes = await AleDeviceMedia.saveNativeBackup(filename, jsonStr);
      if (nativeRes && nativeRes.saved) {
        return { ok: true, method: 'native', location: nativeRes.location || filename, jsonStr };
      }
    }

    // Descarga en navegador Web / PWA
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { ok: true, method: 'web', location: filename, jsonStr };
  }

  async function restoreFromParsed(parsed, app) {
    if (!parsed || typeof parsed !== 'object' || parsed.app !== 'NotesAle' || !parsed.state) {
      throw new Error('El archivo no es un respaldo válido de Notes Ale.');
    }

    // Guardar estado principal en localStorage y recargar con merge seguro
    AleDB.saveState(parsed.state);
    app.state = AleDB.loadState();

    if (parsed.devicePin && /^\d{4,8}$/.test(String(parsed.devicePin))) {
      try { localStorage.setItem(PIN_STORAGE_KEY, String(parsed.devicePin)); } catch (_) {}
    }

    const idb = parsed.idb || {};
    if (Array.isArray(idb.photos)) {
      for (const p of idb.photos) {
        if (p && p.id) await AleDB.idbPut('photos', p).catch(() => {});
      }
    }
    if (Array.isArray(idb.hpImportedBooks)) {
      for (const b of idb.hpImportedBooks) {
        if (b && b.bookId) await AleDB.idbPut('hpImportedBooks', b).catch(() => {});
      }
    }
    if (Array.isArray(idb.customAudio)) {
      for (const a of idb.customAudio) {
        if (a && a.id) await AleDB.idbPut('customAudio', a).catch(() => {});
      }
    }

    app.applyThemeMode();
    app.updateBadges();
    app.updateHouseCrests();
    await AleNotifications.syncAllSchedules(app.state);
    return true;
  }

  function openModal(app) {
    const st = app.state || {};
    const diaryCount = Object.keys(st.diary || {}).length;
    const tasksCount = (st.tasks || []).length;
    const alarmsCount = (st.alarms || []).length;
    const eventsCount = (st.events || []).length;
    const bibNotesCount = Object.keys((st.bible && st.bible.notes) || {}).length;
    const bibHlCount = Object.keys((st.bible && st.bible.highlights) || {}).length;

    app.openModal(`
      <h3 class="card-title" style="margin-bottom:8px;">💾 Respaldo de Datos Locales</h3>
      <p class="muted" style="font-size:0.86rem; margin-bottom:12px; line-height:1.45;">
        Guarda una copia de tus actividades antes de desinstalar o cambiar de teléfono, y restáurala cuando quieras sin conexión.
      </p>

      <div style="background:rgba(244,143,177,0.1); border:1px solid rgba(244,143,177,0.3); border-radius:12px; padding:10px 12px; font-size:0.84rem; margin-bottom:14px; line-height:1.5;">
        <strong>Tu respaldo incluye:</strong><br/>
        ✒️ ${diaryCount} día(s) de diario • 📜 ${tasksCount} tarea(s) • 🦉 ${alarmsCount} alarma(s) • 🗓️ ${eventsCount} evento(s) • 🌸 ${bibHlCount} subrayado(s) y ${bibNotesCount} nota(s) bíblicas • 🔐 tu PIN y perfil.
      </div>

      <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
        <button type="button" class="btn-primary" id="bk-export-btn">📤 Exportar respaldo (.json)</button>
        <button type="button" class="btn-secondary" id="bk-copy-btn">📋 Copiar respaldo al portapapeles</button>
        <button type="button" class="btn-outline-magic" id="bk-import-btn">📥 Importar respaldo (.json)</button>
        <input type="file" id="bk-file-input" accept=".json,application/json" class="hidden" />
      </div>

      <details style="margin-bottom:12px; font-size:0.84rem;">
        <summary style="cursor:pointer; font-weight:600; color:var(--accent-gold);">¿Pegar texto de respaldo manualmente?</summary>
        <textarea id="bk-paste-area" class="input" rows="3" style="margin-top:8px; font-size:0.78rem;" placeholder="Pega aquí el texto JSON copiado..."></textarea>
        <button type="button" class="btn-secondary" id="bk-paste-restore" style="margin-top:6px; width:100%;">Restaurar desde texto</button>
      </details>

      <p id="bk-status-msg" class="muted" style="font-size:0.82rem; min-height:18px;"></p>

      <div class="modal-actions" style="margin-top:8px;">
        <button type="button" class="btn-secondary" id="bk-close">Cerrar</button>
      </div>
    `);

    const statusEl = document.getElementById('bk-status-msg');
    document.getElementById('bk-close').onclick = app.closeModal;

    document.getElementById('bk-export-btn').onclick = async () => {
      try {
        const res = await exportBackup(app);
        const msg = res.method === 'native'
          ? `✅ Respaldo guardado en ${res.location}`
          : `✅ Respaldo descargado: ${res.location}`;
        if (statusEl) statusEl.textContent = msg;
        app.toast(msg);
      } catch (e) {
        if (statusEl) statusEl.textContent = 'No se pudo exportar: ' + (e.message || e);
      }
    };

    document.getElementById('bk-copy-btn').onclick = async () => {
      try {
        const payload = await buildBackupPayload(app);
        await navigator.clipboard.writeText(JSON.stringify(payload));
        if (statusEl) statusEl.textContent = '✅ Respaldo copiado al portapapeles (puedes pegarlo en WhatsApp o Notas).';
        app.toast('📋 Respaldo copiado');
      } catch (_) {
        if (statusEl) statusEl.textContent = 'No se pudo copiar automáticamente; usa Exportar (.json).';
      }
    };

    const fileInput = document.getElementById('bk-file-input');
    document.getElementById('bk-import-btn').onclick = () => fileInput.click();
    fileInput.onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const txt = await f.text();
        const parsed = JSON.parse(txt);
        await restoreFromParsed(parsed, app);
        app.closeModal();
        app.navigate('dashboard');
        app.toast('✅ ¡Datos restaurados correctamente!');
      } catch (err) {
        if (statusEl) statusEl.textContent = '❌ Error al importar: ' + (err.message || 'archivo inválido');
      }
    };

    document.getElementById('bk-paste-restore').onclick = async () => {
      const raw = (document.getElementById('bk-paste-area').value || '').trim();
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        await restoreFromParsed(parsed, app);
        app.closeModal();
        app.navigate('dashboard');
        app.toast('✅ ¡Datos restaurados correctamente!');
      } catch (err) {
        if (statusEl) statusEl.textContent = '❌ Texto inválido: ' + (err.message || 'JSON incorrecto');
      }
    };
  }

  return {
    openModal,
    buildBackupPayload,
    exportBackup,
    restoreFromParsed
  };
})();
