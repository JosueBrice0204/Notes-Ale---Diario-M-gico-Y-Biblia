/* ==========================================================================
   Notes Ale — Módulo Recordatorios, Alarmas, Melodías HP y Canciones Propias
   ========================================================================== */

const AleAlarms = (() => {
  const DAYS_LABELS = [
    { num: 1, lbl: 'Lun' },
    { num: 2, lbl: 'Mar' },
    { num: 3, lbl: 'Mié' },
    { num: 4, lbl: 'Jue' },
    { num: 5, lbl: 'Vie' },
    { num: 6, lbl: 'Sáb' },
    { num: 0, lbl: 'Dom' }
  ];

  let activeTab = 'all';

  async function render(container, app) {
    const alarms = app.state.alarms || [];
    let customSongs = [];
    try {
      customSongs = await AleDB.idbGetAll('customAudio');
    } catch (e) {
      console.warn('No se pudieron cargar canciones locales:', e);
    }

    const filtered = alarms.filter(a => {
      if (activeTab === 'all') return true;
      if (activeTab === 'completed') return Boolean(a.completed);
      return a.type === activeTab;
    });

    container.innerHTML = `
      <div class="grid-2">
        <!-- Crear Alarma / Recordatorio -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🦉 Nueva Alarma o Recordatorio</h3>
          </div>
          <form id="alarm-form">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="alm-type">Tipo</label>
                <select id="alm-type" class="select">
                  <option value="alarm">⏰ Alarma (Fuerte 1+ min)</option>
                  <option value="reminder">📌 Recordatorio / Horario</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="alm-time">Hora</label>
                <input type="time" id="alm-time" class="input" value="08:00" required />
              </div>
            </div>

            <div class="form-group" id="alm-date-group">
              <label class="form-label" for="alm-date">Fecha (si es única)</label>
              <input type="date" id="alm-date" class="input" value="${AleDB.todayISO()}" />
            </div>

            <div class="form-group">
              <label class="form-label">Repetir días (opcional)</label>
              <div class="mood-grid" id="alm-days">
                ${DAYS_LABELS.map(d => `
                  <button type="button" class="pill-tab alm-day-btn" data-day="${d.num}">${d.lbl}</button>
                `).join('')}
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="alm-title">Actividad / Título</label>
              <input type="text" id="alm-title" class="input" placeholder="Ej. Despertar, Estudiar Biología, Tomar agua..." required />
            </div>

            <div class="form-group">
              <label class="form-label" for="alm-note">Mensaje que enviará la notificación (opcional)</label>
              <input type="text" id="alm-note" class="input" placeholder="Ej. Recuerda llevar tu cuaderno y repasar tema 3" />
            </div>

            <div class="form-row" style="align-items:flex-end;">
              <div class="form-group">
                <label class="form-label" for="alm-sound">Melodía de Harry Potter o Propia</label>
                <select id="alm-sound" class="select">
                  ${AleAudio.MELODY_CATALOG.map(m => `<option value="${m.id}">${m.label}</option>`).join('')}
                </select>
              </div>
              <div class="form-group" style="flex:0 0 auto; display:flex; gap:6px;">
                <button type="button" id="alm-test-sound" class="btn-secondary">🔊 Probar</button>
                <button type="button" id="alm-stop-test" class="btn-outline-magic">⏹️</button>
              </div>
            </div>

            <!-- Sección "Otros": Subir canción o melodía propia -->
            <div id="alm-custom-audio-wrap" class="hidden" style="background:rgba(244,143,177,0.12); border:1.5px dashed rgba(244,143,177,0.45); border-radius:14px; padding:12px; margin-bottom:12px;">
              <label class="form-label">🎵 Elige o sube tu propia canción / melodía (.mp3, .wav, .ogg, .m4a)</label>
              ${customSongs.length > 0 ? `
                <div class="form-group">
                  <select id="alm-custom-select" class="select">
                    ${customSongs.map(s => `<option value="${s.id}">🎶 ${app.escapeHtml(s.name)}</option>`).join('')}
                  </select>
                </div>
              ` : '<p class="muted" style="font-size:0.82rem; margin-bottom:8px;">Aún no has subido canciones. Elige un archivo de tu teléfono o computadora:</p>'}
              <input type="file" id="alm-audio-upload" accept="audio/*" class="hidden" />
              <button type="button" id="alm-audio-upload-btn" class="btn-secondary" style="width:100%;">📥 Subir canción / audio desde mi dispositivo</button>
              <div id="alm-upload-status" class="muted" style="font-size:0.8rem; margin-top:6px;"></div>
            </div>

            <button type="submit" class="btn-primary" style="width:100%; margin-top:6px;">+ Guardar Alarma / Recordatorio</button>
          </form>
        </div>

        <!-- Lista de Alarmas y Recordatorios -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">🔔 Mis Alarmas y Horarios</h3>
          </div>
          <p class="muted" style="font-size:0.82rem; margin-bottom:12px;">
            Sonido fuerte con duración de 1+ minuto y notificación preguntando si cumpliste tu actividad.
          </p>
          <div class="pill-tabs">
            <button class="pill-tab ${activeTab === 'all' ? 'active' : ''}" data-tab="all">Todos (${alarms.length})</button>
            <button class="pill-tab ${activeTab === 'alarm' ? 'active' : ''}" data-tab="alarm">Alarmas</button>
            <button class="pill-tab ${activeTab === 'reminder' ? 'active' : ''}" data-tab="reminder">Recordatorios</button>
            <button class="pill-tab ${activeTab === 'completed' ? 'active' : ''}" data-tab="completed">✅ Cumplidas</button>
          </div>

          <div id="alarms-list">
            ${filtered.length === 0 ? '<p class="muted">No hay alarmas ni recordatorios en esta vista.</p>' : filtered.map(a => {
              const daysText = a.days && a.days.length > 0
                ? a.days.map(n => (DAYS_LABELS.find(d => d.num === n) || {}).lbl).join(', ')
                : (a.date || 'Hoy');
              const melObj = AleAudio.MELODY_CATALOG.find(m => m.id === a.sound);
              const soundLabel = a.sound === 'other' && a.customAudioName
                ? `🎵 ${a.customAudioName}`
                : (melObj ? melObj.label : '🦉 Hedwig');
              return `
                <div class="alarm-item">
                  <div style="flex:1; min-width:0;">
                    <div style="display:flex; align-items:baseline; gap:8px; flex-wrap:wrap;">
                      <span class="alarm-time-big">${a.time}</span>
                      <span class="tag-badge">${a.type === 'alarm' ? 'Alarma' : 'Recordatorio'}</span>
                      ${a.completed ? '<span class="tag-badge" style="background:rgba(76,175,80,0.25); color:#a5d6a7;">✅ Cumplida</span>' : ''}
                    </div>
                    <div style="font-weight:700; margin-top:3px;">${app.escapeHtml(a.title)}</div>
                    ${a.note ? `<div class="muted" style="font-size:0.83rem;">${app.escapeHtml(a.note)}</div>` : ''}
                    <div class="muted" style="font-size:0.78rem; margin-top:4px;">📅 ${daysText} • ${app.escapeHtml(soundLabel)}</div>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                    <button class="btn-outline-magic alm-done-toggle" data-id="${a.id}" title="Marcar si cumpliste">${a.completed ? '↩️' : '✅'}</button>
                    <label class="switch" title="Activar / desactivar">
                      <input type="checkbox" class="alm-toggle" data-id="${a.id}" ${a.enabled ? 'checked' : ''} />
                      <span class="slider"></span>
                    </label>
                    <button class="btn-danger-sm alm-del" data-id="${a.id}" title="Eliminar">✕</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const selectedDays = new Set();
    let uploadedAudioId = customSongs[0] ? customSongs[0].id : '';
    let uploadedAudioName = customSongs[0] ? customSongs[0].name : '';

    const soundSel = container.querySelector('#alm-sound');
    const customWrap = container.querySelector('#alm-custom-audio-wrap');
    const toggleCustomBox = () => {
      customWrap.classList.toggle('hidden', soundSel.value !== 'other');
    };
    soundSel.addEventListener('change', toggleCustomBox);
    toggleCustomBox();

    const customSelect = container.querySelector('#alm-custom-select');
    if (customSelect) {
      customSelect.addEventListener('change', () => {
        uploadedAudioId = customSelect.value;
        const found = customSongs.find(s => s.id === uploadedAudioId);
        uploadedAudioName = found ? found.name : '';
      });
    }

    const uploadBtn = container.querySelector('#alm-audio-upload-btn');
    const uploadInp = container.querySelector('#alm-audio-upload');
    const uploadStatus = container.querySelector('#alm-upload-status');
    uploadBtn.addEventListener('click', () => uploadInp.click());
    uploadInp.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const id = 'aud-' + Date.now();
      await AleDB.idbPut('customAudio', {
        id,
        name: file.name,
        type: file.type || 'audio/mpeg',
        blob: file,
        createdAt: new Date().toISOString()
      });
      uploadedAudioId = id;
      uploadedAudioName = file.name;
      if (uploadStatus) uploadStatus.textContent = `✅ Guardada en la app: ${file.name}`;
      app.toast(`🎵 Canción "${file.name}" guardada`);
      render(container, app);
      setTimeout(() => {
        const sel = container.querySelector('#alm-sound');
        if (sel) {
          sel.value = 'other';
          container.querySelector('#alm-custom-audio-wrap').classList.remove('hidden');
        }
        const cSel = container.querySelector('#alm-custom-select');
        if (cSel) cSel.value = id;
      }, 30);
    });

    container.querySelectorAll('.alm-day-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.day);
        if (selectedDays.has(d)) {
          selectedDays.delete(d);
          btn.classList.remove('active');
        } else {
          selectedDays.add(d);
          btn.classList.add('active');
        }
      });
    });

    container.querySelector('#alm-test-sound').addEventListener('click', () => {
      const snd = soundSel.value;
      const cId = customSelect ? customSelect.value : uploadedAudioId;
      AleAudio.previewSound(snd, cId);
    });
    container.querySelector('#alm-stop-test').addEventListener('click', () => {
      AleAudio.stopAlarmLoop();
    });

    container.querySelector('#alarm-form').addEventListener('submit', (e) => {
      e.preventDefault();
      AleAudio.stopAlarmLoop();
      const snd = soundSel.value;
      const cId = snd === 'other' ? (customSelect ? customSelect.value : uploadedAudioId) : '';
      const cName = snd === 'other' ? uploadedAudioName : '';
      if (snd === 'other' && !cId) {
        app.toast('Sube primero una canción o audio en la sección "Otros".');
        return;
      }

      const newAlarm = {
        id: 'alm-' + Date.now(),
        type: container.querySelector('#alm-type').value,
        time: container.querySelector('#alm-time').value,
        date: container.querySelector('#alm-date').value || AleDB.todayISO(),
        days: Array.from(selectedDays),
        title: container.querySelector('#alm-title').value.trim(),
        note: container.querySelector('#alm-note').value.trim(),
        sound: snd,
        customAudioId: cId,
        customAudioName: cName,
        enabled: true,
        completed: false,
        lastTriggered: ''
      };
      app.state.alarms.unshift(newAlarm);
      app.persist();
      app.toast('🦉 ¡Alarma programada con notificación y sonido fuerte!');
      render(container, app);
    });

    container.querySelectorAll('[data-tab]').forEach(tab => {
      tab.addEventListener('click', () => {
        activeTab = tab.dataset.tab;
        render(container, app);
      });
    });

    container.querySelectorAll('.alm-done-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = app.state.alarms.find(a => a.id === btn.dataset.id);
        if (item) {
          item.completed = !item.completed;
          app.persist();
          render(container, app);
        }
      });
    });

    container.querySelectorAll('.alm-toggle').forEach(chk => {
      chk.addEventListener('change', () => {
        const item = app.state.alarms.find(a => a.id === chk.dataset.id);
        if (item) {
          item.enabled = chk.checked;
          app.persist();
          app.updateBadges();
        }
      });
    });

    container.querySelectorAll('.alm-del').forEach(btn => {
      btn.addEventListener('click', () => {
        app.state.alarms = app.state.alarms.filter(a => a.id !== btn.dataset.id);
        app.persist();
        app.toast('Eliminado');
        render(container, app);
      });
    });
  }

  function checkDueAlarms(app, triggerCallback) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const currentHHMM = `${hh}:${mm}`;
    const today = AleDB.todayISO();
    const weekday = now.getDay();
    const triggerKey = `${today}_${currentHHMM}`;

    let changed = false;

    // 1. Revisar Alarmas y Recordatorios
    for (const alm of (app.state.alarms || [])) {
      if (!alm.enabled) continue;
      if (alm.lastTriggered === triggerKey) continue;
      if (alm.time !== currentHHMM) continue;

      const matchesDay = alm.days && alm.days.length > 0
        ? alm.days.includes(weekday)
        : (alm.date === today || !alm.date);

      if (matchesDay) {
        alm.lastTriggered = triggerKey;
        if (!alm.days || alm.days.length === 0) {
          alm.enabled = false;
        }
        changed = true;
        triggerCallback({ ...alm, kind: 'alarm' });
        break;
      }
    }

    // 2. Revisar Eventos del Calendario con aviso horario
    if (!changed) {
      for (const ev of (app.state.events || [])) {
        if (!ev.notify || !ev.time || ev.completed) continue;
        if (ev.lastTriggered === triggerKey) continue;
        if (ev.time !== currentHHMM) continue;

        const matchesDate = ev.date === today || (ev.repeatYearly && ev.date && ev.date.slice(5) === today.slice(5));
        if (matchesDate) {
          ev.lastTriggered = triggerKey;
          changed = true;
          triggerCallback({
            id: ev.id,
            kind: 'event',
            title: `🗓️ Evento: ${ev.title}`,
            time: ev.time,
            note: ev.notes || 'Tienes este evento programado ahora.',
            sound: ev.sound || 'hogwarts'
          });
          break;
        }
      }
    }

    // 3. Revisar Tareas con horario programado
    if (!changed) {
      for (const t of (app.state.tasks || [])) {
        if (t.done || !t.notify || !t.dueTime) continue;
        if (t.lastTriggered === triggerKey) continue;
        if (t.dueTime !== currentHHMM) continue;
        if (!t.dueDate || t.dueDate === today) {
          t.lastTriggered = triggerKey;
          changed = true;
          triggerCallback({
            id: t.id,
            kind: 'task',
            title: `📜 Tarea: ${t.title}`,
            time: t.dueTime,
            note: `Área: ${t.level || t.category}. Hora programada para cumplir esta actividad.`,
            sound: 'patronus'
          });
          break;
        }
      }
    }

    if (changed) {
      app.persist();
    }
  }

  return { render, checkDueAlarms };
})();
