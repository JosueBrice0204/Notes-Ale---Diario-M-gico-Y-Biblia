/* ==========================================================================
   Notes Ale — Módulo Tareas Diarias (Hogar, Escuela, Secundaria y Universidad)
   ========================================================================== */

const AleTasks = (() => {
  const CATEGORIES = [
    { id: 'all', label: '✨ Todas' },
    { id: 'hogar', label: '🏡 Hogar' },
    { id: 'escuela', label: '🎒 Escuela / Secundaria' },
    { id: 'universidad', label: '🎓 Universidad' },
    { id: 'personal', label: '💖 Personal' }
  ];

  const PRIORITY_COLORS = {
    alta: '#ff8a80',
    media: '#ffd54f',
    baja: '#a5d6a7'
  };

  let activeCat = 'all';

  function resetDailyTasksIfNewDay(state) {
    const today = AleDB.todayISO();
    let changed = false;
    (state.tasks || []).forEach(t => {
      if (t.dailyRepeat && t.done && t.lastDoneDate && t.lastDoneDate !== today) {
        t.done = false;
        changed = true;
      }
    });
    if (changed) AleDB.saveState(state);
  }

  function render(container, app) {
    resetDailyTasksIfNewDay(app.state);
    const tasks = app.state.tasks || [];
    const filtered = activeCat === 'all' ? tasks : tasks.filter(t => t.category === activeCat);
    const total = filtered.length;
    const doneCount = filtered.filter(t => t.done).length;
    const pct = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    container.innerHTML = `
      <div class="grid-2">
        <!-- Nueva Tarea -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📜 Añadir Tarea</h3>
          </div>
          <form id="task-form">
            <div class="form-group">
              <label class="form-label" for="tsk-title">¿Qué necesitas hacer?</label>
              <input type="text" id="tsk-title" class="input" placeholder="Ej. Lavar platos, Ensayo de Literatura, Proyecto de Biología..." required />
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="tsk-cat">Área</label>
                <select id="tsk-cat" class="select">
                  <option value="hogar">🏡 Hogar</option>
                  <option value="escuela">🎒 Escuela / Secundaria</option>
                  <option value="universidad">🎓 Universidad</option>
                  <option value="personal">💖 Personal</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="tsk-level">Materia o detalle</label>
                <input type="text" id="tsk-level" class="input" placeholder="Ej. Matemáticas, Cocina, Cátedra..." />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="tsk-due">Fecha límite</label>
                <input type="date" id="tsk-due" class="input" value="${AleDB.todayISO()}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="tsk-time">Hora de aviso (opcional)</label>
                <input type="time" id="tsk-time" class="input" />
              </div>
              <div class="form-group">
                <label class="form-label" for="tsk-prio">Prioridad</label>
                <select id="tsk-prio" class="select">
                  <option value="alta">🔴 Alta</option>
                  <option value="media" selected>🟡 Media</option>
                  <option value="baja">🟢 Baja</option>
                </select>
              </div>
            </div>

            <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; margin-bottom:8px; cursor:pointer;">
              <input type="checkbox" id="tsk-notify" checked /> 🔔 Notificarme y sonar alarma en el horario elegido
            </label>
            <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; margin-bottom:14px; cursor:pointer;">
              <input type="checkbox" id="tsk-daily" /> Repetir todos los días (rutina diaria)
            </label>

            <button type="submit" class="btn-primary" style="width:100%;">+ Agregar Tarea</button>
          </form>
        </div>

        <!-- Lista y Progreso -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">✅ Mis Tareas (${doneCount}/${total})</h3>
            ${doneCount > 0 ? '<button class="btn-secondary" id="tsk-clear-done">Limpiar completadas</button>' : ''}
          </div>

          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
          <div class="muted" style="font-size:0.82rem; margin-bottom:14px;">Progreso actual: <strong>${pct}%</strong></div>

          <div class="pill-tabs">
            ${CATEGORIES.map(c => `
              <button class="pill-tab ${activeCat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.label}</button>
            `).join('')}
          </div>

          <div>
            ${filtered.length === 0 ? '<p class="muted">No hay tareas en esta categoría. ¡Excelente trabajo!</p>' : filtered.map(t => {
              const catObj = CATEGORIES.find(c => c.id === t.category) || CATEGORIES[1];
              const pColor = PRIORITY_COLORS[t.priority] || PRIORITY_COLORS.media;
              return `
                <div class="task-item ${t.done ? 'done' : ''}">
                  <input type="checkbox" class="task-check" data-id="${t.id}" ${t.done ? 'checked' : ''} />
                  <div style="flex:1;">
                    <div class="task-title-text" style="font-weight:700;">${app.escapeHtml(t.title)}</div>
                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px; align-items:center;">
                      <span class="tag-badge">${catObj.label}</span>
                      ${t.level ? `<span class="muted" style="font-size:0.8rem;">• ${app.escapeHtml(t.level)}</span>` : ''}
                      ${t.dueDate ? `<span class="muted" style="font-size:0.8rem;">• 📅 ${t.dueDate}</span>` : ''}
                      ${t.dueTime ? `<span class="muted" style="font-size:0.8rem;">• ⏰ ${t.dueTime}${t.notify ? ' 🔔' : ''}</span>` : ''}
                      ${t.dailyRepeat ? '<span class="muted" style="font-size:0.8rem;">• 🔄 Diaria</span>' : ''}
                      <span style="display:inline-block; width:9px; height:9px; border-radius:50%; background:${pColor};" title="Prioridad ${t.priority}"></span>
                    </div>
                  </div>
                  <button class="btn-danger-sm tsk-del" data-id="${t.id}">✕</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const cat = container.querySelector('#tsk-cat').value;
      const lvl = container.querySelector('#tsk-level').value.trim();
      const defaultLbl = (CATEGORIES.find(c => c.id === cat) || {}).label || cat;
      const dueTimeVal = container.querySelector('#tsk-time').value;
      app.state.tasks.unshift({
        id: 'tsk-' + Date.now(),
        title: container.querySelector('#tsk-title').value.trim(),
        category: cat,
        level: lvl || defaultLbl.replace(/^[^\s]+\s/, ''),
        dueDate: container.querySelector('#tsk-due').value,
        dueTime: dueTimeVal,
        notify: Boolean(dueTimeVal && container.querySelector('#tsk-notify').checked),
        priority: container.querySelector('#tsk-prio').value,
        dailyRepeat: container.querySelector('#tsk-daily').checked,
        done: false,
        lastDoneDate: '',
        lastTriggered: ''
      });
      app.persist();
      app.toast('📜 Tarea añadida');
      render(container, app);
    });

    container.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        render(container, app);
      });
    });

    container.querySelectorAll('.task-check').forEach(chk => {
      chk.addEventListener('change', () => {
        const t = app.state.tasks.find(x => x.id === chk.dataset.id);
        if (t) {
          t.done = chk.checked;
          t.lastDoneDate = chk.checked ? AleDB.todayISO() : '';
          app.persist();
          render(container, app);
        }
      });
    });

    container.querySelectorAll('.tsk-del').forEach(btn => {
      btn.addEventListener('click', () => {
        app.state.tasks = app.state.tasks.filter(x => x.id !== btn.dataset.id);
        app.persist();
        render(container, app);
      });
    });

    const clearBtn = container.querySelector('#tsk-clear-done');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        app.state.tasks = app.state.tasks.filter(x => !x.done || x.dailyRepeat);
        app.persist();
        app.toast('Tareas completadas limpiadas');
        render(container, app);
      });
    }
  }

  return { render, resetDailyTasksIfNewDay };
})();
