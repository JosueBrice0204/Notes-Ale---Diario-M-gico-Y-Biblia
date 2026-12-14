/* ==========================================================================
   Notes Ale — Módulo Diario Personal (Notas por Días)
   ========================================================================== */

const AleDiary = (() => {
  const MOODS = [
    '✨ Inspirada',
    '😊 Feliz',
    '🌸 En paz',
    '🙏 Agradecida',
    '📚 Concentrada',
    '💭 Pensativa',
    '😴 Cansada',
    '🥺 Sensible'
  ];

  let selectedDate = AleDB.todayISO();
  let searchQuery = '';

  function shiftDate(iso, delta) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

  function render(container, app) {
    const entries = app.state.diary || {};
    const current = entries[selectedDate] || {
      date: selectedDate,
      mood: '✨ Inspirada',
      title: '',
      content: '',
      gratitude: ''
    };

    const sortedKeys = Object.keys(entries)
      .sort((a, b) => b.localeCompare(a))
      .filter(k => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        const e = entries[k];
        return (
          k.includes(q) ||
          (e.title || '').toLowerCase().includes(q) ||
          (e.content || '').toLowerCase().includes(q) ||
          (e.mood || '').toLowerCase().includes(q)
        );
      });

    container.innerHTML = `
      <div class="diary-layout">
        <!-- Historial de Días -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📖 Mis Días Guardados</h3>
            <button class="btn-secondary" id="diary-go-today">Hoy</button>
          </div>
          <div class="form-group">
            <input type="search" id="diary-search" class="input" placeholder="Buscar por palabra, fecha o ánimo..." value="${app.escapeHtml(searchQuery)}" />
          </div>
          <div class="diary-history-list">
            ${sortedKeys.length === 0 ? '<p class="muted">No hay entradas que coincidan.</p>' : sortedKeys.map(k => {
              const e = entries[k];
              return `
                <div class="diary-entry-item ${k === selectedDate ? 'active' : ''}" data-date="${k}">
                  <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:var(--accent-gold); margin-bottom:3px;">
                    <strong>${k}</strong>
                    <span>${app.escapeHtml(e.mood || '')}</span>
                  </div>
                  <div style="font-weight:700; margin-bottom:2px;">${app.escapeHtml(e.title || 'Nota sin título')}</div>
                  <div class="muted" style="font-size:0.82rem;">${app.escapeHtml((e.content || '').slice(0, 65))}${(e.content || '').length > 65 ? '...' : ''}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Pergamino del Día Seleccionado -->
        <div class="card parchment-card">
          <div class="card-header" style="flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn-secondary" id="diary-prev-day" title="Día anterior">◀</button>
              <input type="date" id="diary-date-picker" class="input" style="width:auto;" value="${selectedDate}" />
              <button class="btn-secondary" id="diary-next-day" title="Día siguiente">▶</button>
            </div>
            <div style="display:flex; gap:8px;">
              ${entries[selectedDate] ? '<button class="btn-danger-sm" id="diary-delete-btn">Eliminar día</button>' : ''}
              <button class="btn-primary" id="diary-save-btn">💾 Guardar Nota</button>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">¿Cómo te sientes este día?</label>
            <div class="mood-grid" id="diary-moods">
              ${MOODS.map(m => `
                <button type="button" class="mood-btn ${current.mood === m ? 'active' : ''}" data-mood="${m}">${m}</button>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="diary-title">Título del día</label>
            <input type="text" id="diary-title" class="input" placeholder="Ej. Un día mágico en clase..." value="${app.escapeHtml(current.title || '')}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="diary-content">Tu historia / pensamientos de hoy</label>
            <textarea id="diary-content" class="textarea" rows="9" placeholder="Escribe libremente cómo fue tu día, qué aprendiste, qué sentiste...">${app.escapeHtml(current.content || '')}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label" for="diary-gratitude">✨ Algo por lo que agradeces hoy</label>
            <input type="text" id="diary-gratitude" class="input" placeholder="Ej. Una buena charla, un atardecer bonito, salud..." value="${app.escapeHtml(current.gratitude || '')}" />
          </div>
        </div>
      </div>
    `;

    let activeMood = current.mood || MOODS[0];

    container.querySelector('#diary-go-today').addEventListener('click', () => {
      selectedDate = AleDB.todayISO();
      render(container, app);
    });
    container.querySelector('#diary-prev-day').addEventListener('click', () => {
      selectedDate = shiftDate(selectedDate, -1);
      render(container, app);
    });
    container.querySelector('#diary-next-day').addEventListener('click', () => {
      selectedDate = shiftDate(selectedDate, 1);
      render(container, app);
    });
    container.querySelector('#diary-date-picker').addEventListener('change', (e) => {
      if (e.target.value) {
        selectedDate = e.target.value;
        render(container, app);
      }
    });
    container.querySelector('#diary-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render(container, app);
      const input = container.querySelector('#diary-search');
      input.focus();
      input.setSelectionRange(searchQuery.length, searchQuery.length);
    });

    container.querySelectorAll('.diary-entry-item').forEach(el => {
      el.addEventListener('click', () => {
        selectedDate = el.dataset.date;
        render(container, app);
      });
    });

    container.querySelectorAll('.mood-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMood = btn.dataset.mood;
        container.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    container.querySelector('#diary-save-btn').addEventListener('click', () => {
      const title = container.querySelector('#diary-title').value.trim();
      const content = container.querySelector('#diary-content').value.trim();
      const gratitude = container.querySelector('#diary-gratitude').value.trim();

      if (!title && !content && !gratitude) {
        app.toast('Escribe un título o nota antes de guardar.');
        return;
      }

      app.state.diary[selectedDate] = {
        date: selectedDate,
        mood: activeMood,
        title: title || `Nota del ${selectedDate}`,
        content,
        gratitude,
        updatedAt: new Date().toISOString()
      };
      app.persist();
      app.toast('✨ Página del diario guardada');
      render(container, app);
    });

    const delBtn = container.querySelector('#diary-delete-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        delete app.state.diary[selectedDate];
        app.persist();
        app.toast('Nota del día eliminada');
        render(container, app);
      });
    }
  }

  return { render };
})();
