/* ==========================================================================
   Notes Ale — Módulo Calendario (Fechas Importantes & Eventos)
   ========================================================================== */

const AleCalendar = (() => {
  const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const CAT_COLORS = {
    cumpleanos: { label: '🎂 Cumpleaños / Aniversario', color: '#f48fb1' },
    estudios:   { label: '🎓 Escuela / Universidad', color: '#81d4fa' },
    hogar:      { label: '🏡 Hogar', color: '#a5d6a7' },
    iglesia:    { label: '🌸 Fe / Iglesia', color: '#ce93d8' },
    especial:   { label: '✨ Fecha Especial', color: '#e5be67' }
  };

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let selectedDate = AleDB.todayISO();

  function formatISO(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function getEventsForDate(events, isoDate) {
    const [, mm, dd] = isoDate.split('-');
    return (events || []).filter(ev => {
      if (ev.date === isoDate) return true;
      if (ev.repeatYearly && ev.date) {
        const [, em, ed] = ev.date.split('-');
        return em === mm && ed === dd;
      }
      return false;
    });
  }

  function daysUntil(evDate, repeatYearly) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = evDate.split('-').map(Number);
    let target = new Date(y, m - 1, d);
    if (repeatYearly) {
      target = new Date(today.getFullYear(), m - 1, d);
      if (target < today) {
        target = new Date(today.getFullYear() + 1, m - 1, d);
      }
    }
    const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
    return diff;
  }

  function render(container, app) {
    const events = app.state.events || [];
    const today = AleDB.todayISO();

    const firstDay = new Date(viewYear, viewMonth, 1);
    // Lunes = 0 ... Domingo = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ day: d, iso: formatISO(py, pm, d), other: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: formatISO(viewYear, viewMonth, d), other: false });
    }
    while (cells.length % 7 !== 0) {
      const d = cells.length - (startOffset + daysInMonth) + 1;
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ day: d, iso: formatISO(ny, nm, d), other: true });
    }

    const dayEvents = getEventsForDate(events, selectedDate);
    const upcoming = events
      .map(ev => ({ ...ev, diff: daysUntil(ev.date, ev.repeatYearly) }))
      .filter(ev => ev.diff >= 0)
      .sort((a, b) => a.diff - b.diff)
      .slice(0, 8);

    container.innerHTML = `
      <div class="calendar-layout">
        <!-- Rejilla del Mes -->
        <div class="card">
          <div class="card-header">
            <div style="display:flex; align-items:center; gap:10px;">
              <button class="icon-btn" id="cal-prev">◀</button>
              <h3 class="card-title">${MONTHS[viewMonth]} ${viewYear}</h3>
              <button class="icon-btn" id="cal-next">▶</button>
            </div>
            <button class="btn-secondary" id="cal-today">Hoy</button>
          </div>

          <div class="cal-weekdays">
            <div class="cal-weekday">Lun</div>
            <div class="cal-weekday">Mar</div>
            <div class="cal-weekday">Mié</div>
            <div class="cal-weekday">Jue</div>
            <div class="cal-weekday">Vie</div>
            <div class="cal-weekday">Sáb</div>
            <div class="cal-weekday">Dom</div>
          </div>

          <div class="cal-days-grid">
            ${cells.map(c => {
              const evs = getEventsForDate(events, c.iso);
              const cls = [
                'cal-day',
                c.other ? 'other-month' : '',
                c.iso === today ? 'today' : '',
                c.iso === selectedDate ? 'selected' : ''
              ].filter(Boolean).join(' ');
              return `
                <div class="${cls}" data-iso="${c.iso}">
                  <span class="cal-day-num">${c.day}</span>
                  <div class="cal-dots">
                    ${evs.slice(0, 4).map(ev => {
                      const col = (CAT_COLORS[ev.category] || CAT_COLORS.especial).color;
                      return `<span class="cal-dot" style="background:${col};" title="${app.escapeHtml(ev.title)}"></span>`;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Panel del Día y Nuevo Evento -->
        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">🗓️ Día: ${selectedDate}</h3>
            </div>
            ${dayEvents.length === 0 ? '<p class="muted" style="margin-bottom:12px;">No hay eventos guardados para este día.</p>' : `
              <div style="margin-bottom:14px;">
                ${dayEvents.map(ev => {
                  const cat = CAT_COLORS[ev.category] || CAT_COLORS.especial;
                  return `
                    <div style="padding:10px; border-radius:10px; background:rgba(255,255,255,0.05); border-left:4px solid ${cat.color}; margin-bottom:8px; display:flex; justify-content:space-between; gap:8px; ${ev.completed ? 'opacity:0.65;' : ''}">
                      <div>
                        <strong style="${ev.completed ? 'text-decoration:line-through;' : ''}">${app.escapeHtml(ev.title)}</strong>
                        <div class="muted" style="font-size:0.8rem;">
                          ${cat.label}
                          ${ev.time ? ` • ⏰ ${ev.time}` : ''}
                          ${ev.notify ? ' • 🔔 Aviso' : ''}
                          ${ev.repeatYearly ? ' • 🔄 Anual' : ''}
                          ${ev.completed ? ' • ✅ Cumplido' : ''}
                        </div>
                        ${ev.notes ? `<div style="font-size:0.84rem; margin-top:3px;">${app.escapeHtml(ev.notes)}</div>` : ''}
                      </div>
                      <div style="display:flex; gap:5px; align-items:flex-start;">
                        <button class="btn-outline-magic cal-done-ev" data-id="${ev.id}" title="¿Cumpliste este evento?" style="padding:4px 8px; font-size:0.78rem;">${ev.completed ? '↩️' : '✅'}</button>
                        <button class="btn-danger-sm cal-del-ev" data-id="${ev.id}">✕</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}

            <form id="cal-event-form">
              <h4 style="color:var(--accent-gold); margin-bottom:10px; font-size:0.95rem;">+ Guardar fecha importante / evento</h4>
              <div class="form-group">
                <input type="text" id="ev-title" class="input" placeholder="Ej. Cumpleaños de mamá, Parcial de Química..." required />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="ev-date">Fecha</label>
                  <input type="date" id="ev-date" class="input" value="${selectedDate}" required />
                </div>
                <div class="form-group">
                  <label class="form-label" for="ev-time">Hora (para aviso)</label>
                  <input type="time" id="ev-time" class="input" />
                </div>
              </div>
              <div class="form-group">
                <select id="ev-cat" class="select">
                  ${Object.entries(CAT_COLORS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <input type="text" id="ev-notes" class="input" placeholder="Detalles o lugar (opcional)" />
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; margin-bottom:8px; cursor:pointer;">
                <input type="checkbox" id="ev-notify" checked /> 🔔 Enviar notificación y alarma a esta hora
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; margin-bottom:12px; cursor:pointer;">
                <input type="checkbox" id="ev-repeat" /> Repetir cada año (cumpleaños / aniversario)
              </label>
              <button type="submit" class="btn-primary" style="width:100%;">Guardar en Calendario</button>
            </form>
          </div>

          <!-- Próximas fechas importantes -->
          <div class="card">
            <h3 class="card-title" style="margin-bottom:10px;">✨ Próximas Fechas Importantes</h3>
            ${upcoming.length === 0 ? '<p class="muted">Sin eventos próximos.</p>' : upcoming.map(ev => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 0; border-bottom:1px solid rgba(229,190,103,0.12);">
                <div>
                  <div style="font-weight:600;">${app.escapeHtml(ev.title)}</div>
                  <div class="muted" style="font-size:0.78rem;">${ev.date}</div>
                </div>
                <span class="tag-badge">${ev.diff === 0 ? '¡Hoy!' : `En ${ev.diff} día${ev.diff === 1 ? '' : 's'}`}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#cal-prev').addEventListener('click', () => {
      viewMonth--;
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      render(container, app);
    });
    container.querySelector('#cal-next').addEventListener('click', () => {
      viewMonth++;
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      render(container, app);
    });
    container.querySelector('#cal-today').addEventListener('click', () => {
      const t = new Date();
      viewYear = t.getFullYear();
      viewMonth = t.getMonth();
      selectedDate = AleDB.todayISO();
      render(container, app);
    });

    container.querySelectorAll('.cal-day').forEach(cell => {
      cell.addEventListener('click', () => {
        selectedDate = cell.dataset.iso;
        render(container, app);
      });
    });

    container.querySelector('#cal-event-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const dateVal = container.querySelector('#ev-date').value;
      const timeVal = container.querySelector('#ev-time').value;
      app.state.events.push({
        id: 'evt-' + Date.now(),
        title: container.querySelector('#ev-title').value.trim(),
        date: dateVal,
        time: timeVal,
        notify: Boolean(timeVal && container.querySelector('#ev-notify').checked),
        category: container.querySelector('#ev-cat').value,
        notes: container.querySelector('#ev-notes').value.trim(),
        repeatYearly: container.querySelector('#ev-repeat').checked,
        completed: false,
        lastTriggered: ''
      });
      selectedDate = dateVal;
      app.persist();
      app.toast('🗓️ Evento guardado en el calendario');
      render(container, app);
    });

    container.querySelectorAll('.cal-done-ev').forEach(btn => {
      btn.addEventListener('click', () => {
        const ev = app.state.events.find(x => x.id === btn.dataset.id);
        if (ev) {
          ev.completed = !ev.completed;
          app.persist();
          render(container, app);
        }
      });
    });

    container.querySelectorAll('.cal-del-ev').forEach(btn => {
      btn.addEventListener('click', () => {
        app.state.events = app.state.events.filter(ev => ev.id !== btn.dataset.id);
        app.persist();
        app.toast('Evento eliminado');
        render(container, app);
      });
    });
  }

  return { render, getEventsForDate };
})();
