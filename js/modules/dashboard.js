/* ==========================================================================
   Notes Ale — Módulo Inicio (Dashboard Diario)
   ========================================================================== */

const AleDashboard = (() => {
  async function render(container, app) {
    const state = app.state;
    const today = AleDB.todayISO();
    const pendingTasks = state.tasks.filter(t => !t.done);
    const activeAlarms = state.alarms.filter(a => a.enabled);
    const todayEvents = app.getEventsForDate(today);
    const diaryToday = state.diary[today];
    const dailyVerse = AleBibleData.getDailyVerse(today);

    // Obtener recuerdo aleatorio del día de la galería (teléfono + guardadas)
    let photos = [];
    try {
      photos = await AleGallery.getAllPhotos(app, false);
    } catch (e) {
      console.warn('No se pudieron leer fotos de caché:', e);
    }
    const dailyMemory = AleGallery.pickDailyMemory(photos, today);
    const dashCameo = AleCharacters.pickRandomCompanion('dashboard');

    container.innerHTML = `
      <div class="stat-strip">
        <div class="stat-box" data-goto="tasks">
          <div class="stat-num">${pendingTasks.length}</div>
          <div class="stat-lbl">Tareas pendientes</div>
        </div>
        <div class="stat-box" data-goto="alarms">
          <div class="stat-num">${activeAlarms.length}</div>
          <div class="stat-lbl">Alarmas activas</div>
        </div>
        <div class="stat-box" data-goto="calendar">
          <div class="stat-num">${todayEvents.length}</div>
          <div class="stat-lbl">Eventos para hoy</div>
        </div>
        <div class="stat-box" data-goto="gallery">
          <div class="stat-num">${photos.length}</div>
          <div class="stat-lbl">Fotos en galería</div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Versículo del Día RVR1960 -->
        <div class="card daily-verse-preview">
          <div class="card-header">
            <h3 class="card-title">🌸 Versículo del Día (RVR 1960)</h3>
            <button class="btn-secondary" id="dash-open-bible">Abrir Biblia</button>
          </div>
          <p style="font-family:var(--font-serif); font-size:1.25rem; font-style:italic; line-height:1.5; margin-bottom:8px;">
            “${dailyVerse.text}”
          </p>
          <p style="font-weight:700; color:#ad1457;">— ${dailyVerse.ref}</p>
        </div>

        <!-- Recuerdo Aleatorio del Día -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📸 Recuerdo Mágico de Hoy</h3>
            <button class="btn-secondary" id="dash-open-gallery">Ir a Galería</button>
          </div>
          ${dailyMemory ? `
            <img src="${dailyMemory.src || dailyMemory.dataUrl}" alt="${app.escapeHtml(dailyMemory.title)}" class="memory-preview-img" />
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
              <div>
                <strong>${app.escapeHtml(dailyMemory.title || 'Momento especial')}</strong>
                <div class="muted">${app.escapeHtml(dailyMemory.bucket || dailyMemory.album || 'Momentos')} • ${dailyMemory.dateTaken || 'Sin fecha'}</div>
              </div>
              ${dailyMemory.important ? '<span class="tag-badge">⭐ Importante</span>' : ''}
            </div>
          ` : `
            <p class="muted" style="line-height:1.55; margin-bottom:14px;">
              Conecta las fotos de tu teléfono o computadora en Galería para que cada día Notes Ale te sorprenda con un recuerdo especial.
            </p>
            <button class="btn-primary" id="dash-add-photos">Abrir mi Galería</button>
          `}
        </div>

        <!-- Nota de Diario de Hoy -->
        <div class="card parchment-card">
          <div class="card-header">
            <h3 class="card-title">✒️ Tu Diario de Hoy</h3>
            <button class="btn-primary" id="dash-open-diary">${diaryToday ? 'Seguir escribiendo' : 'Escribir hoy'}</button>
          </div>
          ${diaryToday ? `
            <div style="font-weight:700; margin-bottom:6px;">${app.escapeHtml(diaryToday.mood || '')} — ${app.escapeHtml(diaryToday.title || 'Sin título')}</div>
            <p style="line-height:1.55; font-size:0.95rem;">
              ${app.escapeHtml((diaryToday.content || '').slice(0, 220))}${diaryToday.content && diaryToday.content.length > 220 ? '...' : ''}
            </p>
          ` : `
            <p style="line-height:1.55;">Todavía no has escrito tu página de hoy (${today}). Tómate un momento para anotar cómo te sientes.</p>
          `}
        </div>

        <!-- Tareas y Próximos Eventos -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📜 Agenda Rápida</h3>
            <button class="btn-secondary" id="dash-open-tasks">Ver tareas</button>
          </div>
          ${pendingTasks.length === 0 ? '<p class="muted">¡No tienes tareas pendientes hoy! 🎉</p>' : `
            <div style="margin-bottom:14px;">
              ${pendingTasks.slice(0, 4).map(t => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid rgba(229,190,103,0.12);">
                  <span>• ${app.escapeHtml(t.title)}</span>
                  <span class="tag-badge">${app.escapeHtml(t.level || t.category)}</span>
                </div>
              `).join('')}
            </div>
          `}
          <div style="margin-top:10px;">
            <strong style="color:var(--accent-rose); font-size:0.88rem;">Próximas fechas en calendario:</strong>
            ${todayEvents.length === 0
              ? '<p class="muted" style="margin-top:4px;">Sin eventos programados para hoy.</p>'
              : todayEvents.map(ev => `<div style="margin-top:4px;">🗓️ ${app.escapeHtml(ev.title)}</div>`).join('')}
          </div>
          <div class="dash-mini-cameo">
            <img src="${dashCameo.char.img}" alt="${app.escapeHtml(dashCameo.char.name)}" />
            <div>
              <strong>${app.escapeHtml(dashCameo.char.name)}:</strong>
              <span>${app.escapeHtml(AleCharacters.formatName(dashCameo.tip, (state.profile && state.profile.name) || 'Ale'))}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-goto]').forEach(el => {
      el.addEventListener('click', () => app.navigate(el.dataset.goto));
    });
    const bBtn = container.querySelector('#dash-open-bible');
    if (bBtn) bBtn.addEventListener('click', () => app.navigate('bible'));
    const gBtn = container.querySelector('#dash-open-gallery');
    if (gBtn) gBtn.addEventListener('click', () => app.navigate('gallery'));
    const addBtn = container.querySelector('#dash-add-photos');
    if (addBtn) addBtn.addEventListener('click', () => app.navigate('gallery'));
    const dBtn = container.querySelector('#dash-open-diary');
    if (dBtn) dBtn.addEventListener('click', () => app.navigate('diary'));
    const tBtn = container.querySelector('#dash-open-tasks');
    if (tBtn) tBtn.addEventListener('click', () => app.navigate('tasks'));
  }

  return { render };
})();
