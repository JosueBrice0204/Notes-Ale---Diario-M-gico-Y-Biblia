/* ==========================================================================
   Notes Ale — Controlador Principal de la Aplicación
   ========================================================================== */

(() => {
  const SECTION_TITLES = {
    dashboard: 'Inicio Mágico',
    diary: 'Diario Personal',
    alarms: 'Recordatorios y Alarmas',
    calendar: 'Calendario y Fechas Importantes',
    tasks: 'Tareas Diarias',
    gallery: 'Galería de Recuerdos',
    music: 'Reproductor de Música',
    bible: 'Biblia Reina Valera 1960',
    'hp-books': 'Biblioteca de Harry Potter',
    josue: 'Nota Especial de Josué'
  };

  let currentSection = 'dashboard';
  let activeRingingAlarm = null;

  const app = {
    state: AleDB.loadState(),

    persist() {
      AleDB.saveState(this.state);
      this.updateBadges();
      AleNotifications.syncAllSchedules(this.state);
    },

    escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },

    toast(msg) {
      const box = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3200);
    },

    openModal(html) {
      const overlay = document.getElementById('app-modal');
      const content = document.getElementById('app-modal-content');
      content.innerHTML = html;
      overlay.classList.remove('hidden');
    },

    closeModal() {
      document.getElementById('app-modal').classList.add('hidden');
    },

    getEventsForDate(isoDate) {
      return AleCalendar.getEventsForDate(this.state.events, isoDate);
    },

    applyThemeMode() {
      const mode = (this.state.profile && this.state.profile.themeMode) || 'dark';
      const isLight = mode === 'light';
      document.body.classList.toggle('mode-light', isLight);
      const iconEl = document.getElementById('theme-mode-icon');
      const txtEl = document.getElementById('theme-mode-text');
      if (iconEl) iconEl.textContent = isLight ? '🌙' : '☀️';
      if (txtEl) txtEl.textContent = isLight ? 'Modo Oscuro' : 'Modo Claro';
    },

    toggleThemeMode() {
      const curr = (this.state.profile && this.state.profile.themeMode) || 'dark';
      this.state.profile.themeMode = curr === 'light' ? 'dark' : 'light';
      this.persist();
      this.applyThemeMode();
      if (currentSection === 'bible') {
        this.navigate('bible');
      }
      this.toast(this.state.profile.themeMode === 'light' ? '☀️ Modo Claro activado' : '🌙 Modo Oscuro activado');
    },

    updateBadges() {
      const activeAlarms = (this.state.alarms || []).filter(a => a.enabled).length;
      const almBadge = document.getElementById('nav-alarm-badge');
      almBadge.textContent = activeAlarms;
      almBadge.classList.toggle('hidden', activeAlarms === 0);

      const pendingTasks = (this.state.tasks || []).filter(t => !t.done).length;
      const tskBadge = document.getElementById('nav-task-badge');
      tskBadge.textContent = pendingTasks;
      tskBadge.classList.toggle('hidden', pendingTasks === 0);

      const pName = (this.state.profile && this.state.profile.name) || 'Ale';
      document.getElementById('profile-name-badge').textContent = pName;
    },

    updateHouseCrests() {
      const house = this.state.profile && this.state.profile.house;
      const sideCrest = document.getElementById('sidebar-house-crest');
      const brandSub = document.getElementById('brand-subtitle');
      const topCrest = document.getElementById('topbar-house-crest');

      if (house === 'Ravenclaw') {
        if (sideCrest) {
          sideCrest.innerHTML = AleCharacters.RAVENCLAW_CREST_SVG;
          sideCrest.classList.add('is-house-crest');
        }
        if (brandSub) brandSub.textContent = 'Casa Ravenclaw 🦅';
        if (topCrest) {
          topCrest.innerHTML = `${AleCharacters.RAVENCLAW_CREST_SVG}<span>Ravenclaw</span>`;
          topCrest.classList.remove('hidden');
        }
      } else {
        if (brandSub) brandSub.textContent = 'Edición Hogwarts';
        if (topCrest) topCrest.classList.add('hidden');
      }
    },

    async navigate(sectionId) {
      currentSection = sectionId;

      // Cerrar menú móvil si estaba abierto
      document.getElementById('sidebar').classList.remove('open');

      // Cambiar botones activos
      document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.section === sectionId);
      });

      // Cambiar tema: Hogwarts vs Biblia Floral (Blanco y Rosa)
      if (sectionId === 'bible') {
        document.body.classList.remove('theme-hogwarts');
        document.body.classList.add('theme-bible-floral');
      } else {
        document.body.classList.remove('theme-bible-floral');
        document.body.classList.add('theme-hogwarts');
      }

      // Actualizar encabezado y personaje icónico de la sección
      document.getElementById('topbar-title').textContent = SECTION_TITLES[sectionId] || 'Notes Ale';
      const userName = (this.state.profile && this.state.profile.name) || 'Ale';
      document.getElementById('character-banner').innerHTML = AleCharacters.renderBanner(sectionId, userName);

      // Renderizar vista del módulo
      const mainView = document.getElementById('main-view');
      if (sectionId === 'dashboard') {
        await AleDashboard.render(mainView, this);
      } else if (sectionId === 'diary') {
        AleDiary.render(mainView, this);
      } else if (sectionId === 'alarms') {
        await AleAlarms.render(mainView, this);
      } else if (sectionId === 'calendar') {
        AleCalendar.render(mainView, this);
      } else if (sectionId === 'tasks') {
        AleTasks.render(mainView, this);
      } else if (sectionId === 'gallery') {
        await AleGallery.render(mainView, this);
      } else if (sectionId === 'music') {
        await AleMusic.render(mainView, this);
      } else if (sectionId === 'bible') {
        await AleBible.render(mainView, this);
      } else if (sectionId === 'hp-books') {
        await AleHPLibrary.render(mainView, this);
      } else if (sectionId === 'josue') {
        AleJosue.render(mainView, this);
      }

      if (typeof AleMusic !== 'undefined') AleMusic.updateMiniPlayerUI();

      // Renderizar aparición aleatoria de otro personaje realista en la sección
      this.renderCameo(sectionId);
    },

    renderCameo(sectionId) {
      const slot = document.getElementById('random-cameo-slot');
      if (!slot) return;
      const userName = (this.state.profile && this.state.profile.name) || 'Ale';
      slot.innerHTML = AleCharacters.renderRandomCameo(sectionId, userName);
      const gotoBtn = slot.querySelector('.cameo-goto');
      if (gotoBtn) {
        gotoBtn.addEventListener('click', () => this.navigate(gotoBtn.dataset.goto));
      }
      const shufBtn = slot.querySelector('.cameo-shuffle');
      if (shufBtn) {
        shufBtn.addEventListener('click', () => this.renderCameo(sectionId));
      }
    }
  };

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('live-clock').textContent = `${hh}:${mm}`;

    const dateFmt = now.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    document.getElementById('topbar-subtitle').textContent = dateFmt;
  }

  function markActivityCompleted(item) {
    if (!item) return;
    if (item.kind === 'task') {
      const t = (app.state.tasks || []).find(x => x.id === item.id);
      if (t) {
        t.done = true;
        t.lastDoneDate = AleDB.todayISO();
      }
    } else if (item.kind === 'event') {
      const ev = (app.state.events || []).find(x => x.id === item.id);
      if (ev) ev.completed = true;
    } else {
      const alm = (app.state.alarms || []).find(x => x.id === item.id);
      if (alm) alm.completed = true;
    }
    app.persist();
    app.toast('✅ ¡Excelente! Actividad marcada como cumplida');
    if (['dashboard', 'alarms', 'calendar', 'tasks'].includes(currentSection)) {
      app.navigate(currentSection);
    }
  }

  function snoozeActivity(item) {
    if (!item) return;
    const d = new Date(Date.now() + 5 * 60000);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    app.state.alarms.push({
      id: 'snooze-' + Date.now(),
      type: 'reminder',
      time: `${hh}:${mm}`,
      date: AleDB.todayISO(),
      days: [],
      title: `⏰ Posponer: ${item.title}`,
      note: item.note || '',
      sound: item.sound || 'hedwig',
      customAudioId: item.customAudioId || '',
      customAudioName: item.customAudioName || '',
      enabled: true,
      completed: false,
      lastTriggered: ''
    });
    app.persist();
    app.toast(`🦉 Pospuesto para las ${hh}:${mm}`);
  }

  function formatElapsed(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function triggerAlarmModal(alarm) {
    if (typeof AleMusic !== 'undefined') AleMusic.pauseForAlarm();
    activeRingingAlarm = alarm;
    document.getElementById('ring-title').textContent = alarm.title || '¡Alarma de Notes Ale!';
    document.getElementById('ring-time').textContent = alarm.time;
    document.getElementById('ring-desc').textContent = alarm.note || 'Es hora de tu actividad programada.';
    const elapsedEl = document.getElementById('ring-elapsed');
    if (elapsedEl) elapsedEl.textContent = '🔊 Sonando fuerte... (00:00 / 01:05)';
    document.getElementById('alarm-ring-modal').classList.remove('hidden');

    AleAudio.startAlarmLoop(alarm.sound || 'hedwig', alarm.customAudioId || '', (sec, minSec) => {
      if (elapsedEl) {
        elapsedEl.textContent = `🔊 Sonando fuerte... (${formatElapsed(sec)} / ${formatElapsed(minSec)})`;
      }
    });

    AleNotifications.showNow(
      `🦉 Notes Ale — ${alarm.title}`,
      `${alarm.note || `Hora: ${alarm.time}`}\n¿Cumpliste con esta actividad?`,
      { kind: alarm.kind || 'alarm', id: alarm.id, title: alarm.title, time: alarm.time }
    );
  }

  function setupEvents() {
    // Navegación
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => app.navigate(btn.dataset.section));
    });

    // Menú móvil
    document.getElementById('btn-mobile-menu').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });

    // Toggle Vista Teléfono en PC
    const phoneBtn = document.getElementById('btn-toggle-phone');
    const togglePhoneMode = () => {
      const active = document.body.classList.toggle('phone-preview-active');
      document.getElementById('phone-mode-label').textContent = active ? 'Vista Escritorio' : 'Vista Teléfono';
      let fab = document.getElementById('phone-exit-fab');
      if (active && !fab) {
        fab = document.createElement('button');
        fab.id = 'phone-exit-fab';
        fab.className = 'phone-exit-fab';
        fab.textContent = '🖥️ Volver a Escritorio';
        fab.onclick = togglePhoneMode;
        document.body.appendChild(fab);
      }
    };
    phoneBtn.addEventListener('click', togglePhoneMode);

    // Editar perfil
    document.getElementById('btn-edit-profile').addEventListener('click', () => {
      const p = app.state.profile || {};
      const fInit = p.firstName || (p.name && p.name.split(' ')[0]) || 'Ale';
      const lInit = p.lastName || '';
      app.openModal(`
        <h3 class="card-title" style="margin-bottom:12px;">✨ Personalizar Perfil</h3>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Nombre</label>
            <input type="text" id="prof-first-inp" class="input" value="${app.escapeHtml(fInit)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Apellido</label>
            <input type="text" id="prof-last-inp" class="input" value="${app.escapeHtml(lInit)}" />
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn-secondary" id="prof-cancel">Cancelar</button>
          <button class="btn-primary" id="prof-save">Guardar</button>
        </div>
      `);
      document.getElementById('prof-cancel').onclick = app.closeModal;
      document.getElementById('prof-save').onclick = () => {
        const fn = document.getElementById('prof-first-inp').value.trim() || 'Ale';
        const ln = document.getElementById('prof-last-inp').value.trim();
        app.state.profile.firstName = fn;
        app.state.profile.lastName = ln;
        app.state.profile.name = ln ? `${fn} ${ln}` : fn;
        app.persist();
        app.closeModal();
        app.navigate(currentSection);
        app.toast(`¡Bienvenida, ${app.state.profile.name}! ✨`);
      };
    });

    // Toggle Modo Oscuro / Claro
    const themeBtn = document.getElementById('btn-theme-mode');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => app.toggleThemeMode());
    }

    const closeMobileDrawer = () => {
      const sb = document.getElementById('sidebar');
      if (sb) sb.classList.remove('open');
    };

    // Botón Ver Tutorial (incluye Sombrero Seleccionador)
    const tutBtn = document.getElementById('btn-open-tutorial');
    if (tutBtn) {
      tutBtn.addEventListener('click', () => {
        closeMobileDrawer();
        AleTutorial.start(app, -1);
      });
    }

    // Botón Buscar Actualizaciones
    const updBtn = document.getElementById('btn-check-updates');
    if (updBtn) {
      updBtn.addEventListener('click', () => {
        closeMobileDrawer();
        AleUpdater.checkForUpdates(app, true);
      });
    }

    // Botón Cambiar PIN / Bloquear
    const pinBtn = document.getElementById('btn-change-pin');
    if (pinBtn) {
      pinBtn.addEventListener('click', () => {
        closeMobileDrawer();
        AlePin.openChangePinModal(app);
      });
    }

    // Botón Respaldo (Exportar / Importar)
    const bkBtn = document.getElementById('btn-backup-data');
    if (bkBtn) {
      bkBtn.addEventListener('click', () => {
        closeMobileDrawer();
        AleBackup.openModal(app);
      });
    }

    // Permiso de notificaciones
    const notifBtn = document.getElementById('btn-notif-perm');
    const updateNotifBtn = () => {
      const span = document.getElementById('notif-status-text');
      if (!('Notification' in window)) {
        span.textContent = 'Avisos en app';
      } else if (Notification.permission === 'granted') {
        span.textContent = 'Avisos ON';
      } else {
        span.textContent = 'Activar avisos';
      }
    };
    updateNotifBtn();
    notifBtn.addEventListener('click', async () => {
      const granted = await AleNotifications.requestPermission();
      updateNotifBtn();
      if (granted) {
        AleNotifications.syncAllSchedules(app.state);
        app.toast('🔔 Notificaciones activadas para tus actividades');
      } else {
        app.toast('🔔 Avisos activos dentro de la app');
      }
    });

    // Botones del modal de alarma sonando
    document.getElementById('btn-complete-alarm').addEventListener('click', () => {
      AleAudio.stopAlarmLoop();
      document.getElementById('alarm-ring-modal').classList.add('hidden');
      markActivityCompleted(activeRingingAlarm);
      activeRingingAlarm = null;
    });

    document.getElementById('btn-stop-alarm').addEventListener('click', () => {
      AleAudio.stopAlarmLoop();
      document.getElementById('alarm-ring-modal').classList.add('hidden');
      activeRingingAlarm = null;
      app.toast('Alarma detenida (quedó pendiente)');
      if (currentSection === 'alarms') app.navigate('alarms');
    });

    document.getElementById('btn-snooze-alarm').addEventListener('click', () => {
      AleAudio.stopAlarmLoop();
      document.getElementById('alarm-ring-modal').classList.add('hidden');
      snoozeActivity(activeRingingAlarm);
      activeRingingAlarm = null;
      if (currentSection === 'alarms') app.navigate('alarms');
    });

    // Cerrar modal genérico al hacer clic fuera
    document.getElementById('app-modal').addEventListener('click', (e) => {
      if (e.target.id === 'app-modal') app.closeModal();
    });
  }

  // Inicialización
  AleTasks.resetDailyTasksIfNewDay(app.state);
  if (typeof AleMusic !== 'undefined') AleMusic.init(app);
  app.applyThemeMode();
  setupEvents();
  updateClock();
  app.updateBadges();
  app.updateHouseCrests();
  // Revisar si se abrió desde la notificación del versículo diario
  try {
    const params = new URLSearchParams(location.search);
    if (params.get('openSection') === 'bible') {
      const bId = Number(params.get('bookId'));
      const ch = Number(params.get('ch'));
      if (bId) app.state.bible.lastBook = bId;
      if (ch) app.state.bible.lastChapter = ch;
      app.persist();
      app.navigate('bible');
    } else {
      app.navigate('dashboard');
    }
  } catch (_) {
    app.navigate('dashboard');
  }

  AleNotifications.init((action, extra) => {
    if (action === 'done') {
      markActivityCompleted(extra);
    } else if (action === 'snooze') {
      snoozeActivity(extra);
    } else if ((action === 'read-verse' || action === 'tap') && extra && extra.kind === 'daily-verse') {
      if (extra.bookId) app.state.bible.lastBook = Number(extra.bookId);
      if (extra.ch) app.state.bible.lastChapter = Number(extra.ch);
      app.persist();
      app.navigate('bible');
    }
  }).then(() => {
    AleNotifications.syncAllSchedules(app.state);
  });

  AlePin.init(() => {
    AleUpdater.init(app);
    AleNotifications.checkDueDailyVerse(app);
    if (!app.state.profile.tutorialDone) {
      setTimeout(() => AleTutorial.start(app, -1), 250);
    }
  });

  setInterval(updateClock, 1000);
  setInterval(() => {
    AleAlarms.checkDueAlarms(app, triggerAlarmModal);
    AleNotifications.checkDueDailyVerse(app);
  }, 5000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      AleNotifications.checkDueDailyVerse(app);
    }
  });

  // Registrar Service Worker para PWA offline en GitHub Pages / navegador móvil
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      if (reg && 'periodicSync' in reg) {
        reg.periodicSync.register('notes-ale-daily-verse', { minInterval: 12 * 60 * 60 * 1000 }).catch(() => {});
      }
    }).catch(() => {});
  }
})();
