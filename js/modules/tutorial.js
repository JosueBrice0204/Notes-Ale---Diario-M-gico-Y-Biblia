/* ==========================================================================
   Notes Ale — Ceremonia del Sombrero Seleccionador & Tutorial de Primera Vez
   ========================================================================== */

const AleTutorial = (() => {
  let stepIdx = -1; // -1 = Sombrero Seleccionador, 0..7 = Personajes por sección
  let sortingTimer = null;

  function clearSortingTimer() {
    if (sortingTimer) {
      clearInterval(sortingTimer);
      sortingTimer = null;
    }
  }

  function renderSortingStep(app) {
    const overlay = document.getElementById('tutorial-modal');
    const card = document.getElementById('tutorial-modal-content');
    if (!overlay || !card) return;

    const prof = app.state.profile || {};
    const firstVal = prof.firstName || (prof.name && prof.name.split(' ')[0]) || '';
    const lastVal = prof.lastName || '';
    const currentMode = prof.themeMode || 'dark';

    card.innerHTML = `
      <div class="tut-hero">
        <div class="tut-portrait-wrap">
          <img src="${AleCharacters.SORTING_HAT_IMG}" alt="El Sombrero Seleccionador" class="tut-portrait-img" />
        </div>
        <div class="tut-header-text">
          <span class="character-tag">🎩 Ceremonia de Selección • Gran Comedor</span>
          <h3 class="tut-title">¡Ah! ¡Una nueva estudiante en mis alas!</h3>
          <p class="tut-desc">
            No tengas miedo, no muerdo... aunque llevo siglos leyendo mentes. Dime tu nombre, tu apellido y qué luz prefieres para tu diario antes de decidir adónde perteneces.
          </p>
        </div>
      </div>

      <form id="sorting-form">
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="sort-first">Tu Nombre</label>
            <input type="text" id="sort-first" class="input" placeholder="Ej. Ale" value="${app.escapeHtml(firstVal)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="sort-last">Tu Apellido</label>
            <input type="text" id="sort-last" class="input" placeholder="Ej. Rodríguez" value="${app.escapeHtml(lastVal)}" required />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">¿Qué estilo prefieres para la app?</label>
          <div class="sort-theme-choices">
            <button type="button" class="sort-theme-btn ${currentMode === 'dark' ? 'active' : ''}" data-tmode="dark">
              🌙 Modo Oscuro <span style="display:block; font-size:0.78rem; font-weight:500; opacity:0.85;">Ciruela mágico y rosado</span>
            </button>
            <button type="button" class="sort-theme-btn ${currentMode === 'light' ? 'active' : ''}" data-tmode="light">
              ☀️ Modo Claro <span style="display:block; font-size:0.78rem; font-weight:500; opacity:0.85;">Rosa pastel luminoso</span>
            </button>
          </div>
        </div>

        <div id="sorting-speech" class="sorting-speech hidden"></div>

        <div class="tut-footer" style="margin-top:16px;">
          <button type="button" class="btn-ghost-magic" id="sort-skip">Saltar introducción</button>
          <button type="submit" class="btn-primary" id="sort-submit">🎩 Consultar al Sombrero Seleccionador</button>
        </div>
      </form>
    `;

    overlay.classList.remove('hidden');

    card.querySelectorAll('.sort-theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.tmode;
        card.querySelectorAll('.sort-theme-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        app.state.profile.themeMode = chosen;
        app.persist();
        app.applyThemeMode();
      });
    });

    card.querySelector('#sort-skip').addEventListener('click', () => {
      clearSortingTimer();
      if (!app.state.profile.house) {
        app.state.profile.house = 'Ravenclaw';
      }
      finish(app);
    });

    card.querySelector('#sorting-form').addEventListener('submit', (e) => {
      e.preventDefault();
      clearSortingTimer();
      const firstName = card.querySelector('#sort-first').value.trim() || 'Ale';
      const lastName = card.querySelector('#sort-last').value.trim();
      const fullName = lastName ? `${firstName} ${lastName}` : firstName;

      app.state.profile.firstName = firstName;
      app.state.profile.lastName = lastName;
      app.state.profile.name = fullName;
      app.state.profile.house = 'Ravenclaw';
      app.persist();

      try { AleAudio.playPattern('chime'); } catch (_) {}

      const speech = card.querySelector('#sorting-speech');
      const submitBtn = card.querySelector('#sort-submit');
      submitBtn.disabled = true;

      let remaining = 30;
      const totalSecs = 30;
      submitBtn.textContent = `✨ El Sombrero está pensando... (${remaining}s)`;

      speech.classList.remove('hidden');

      const renderDeliberation = () => {
        let line = `“Hmm… difícil, muy difícil, <strong>${app.escapeHtml(fullName)}</strong>… Veo valentía, sí, y un corazón muy noble. Pero ¡ah!, mira esa mente inquieta, esa sed de aprender, creatividad y amor por los libros… ¿Dónde te pondré?”`;
        if (remaining <= 20 && remaining > 10) {
          line = `“Podría ir bien en Gryffindor… tienes mucho coraje cuando te lo propones, <strong>${app.escapeHtml(firstName)}</strong>. Aunque… espera un segundo… siento algo aún más fuerte en tus pensamientos…”`;
        } else if (remaining <= 10) {
          line = `“Sí, aquí hay una curiosidad profunda, ingenio brillante y una forma única de atesorar tus recuerdos, tus notas y tu fe… ¡Ya casi lo tengo decidido!”`;
        }
        const pct = Math.round(((totalSecs - remaining) / totalSecs) * 100);
        speech.innerHTML = `
          <p style="font-family:var(--font-serif); font-style:italic; font-size:1.12rem; line-height:1.5; margin-bottom:10px;">
            ${line}
          </p>
          <div class="progress-track" style="height:8px; margin:8px 0;">
            <div class="progress-fill" style="width:${pct}%;"></div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.8rem;" class="muted">
            <span>🎩 El Sombrero delibera... faltan <strong>${remaining}s</strong></span>
            <button type="button" class="btn-ghost-magic" id="sort-reveal-early" style="padding:3px 8px; font-size:0.78rem;">Revelar ahora ⏩</button>
          </div>
        `;
        const earlyBtn = speech.querySelector('#sort-reveal-early');
        if (earlyBtn) {
          earlyBtn.addEventListener('click', revealHouse);
        }
      };

      const revealHouse = () => {
        clearSortingTimer();
        try { AleAudio.playPattern('hedwig'); } catch (_) {}
        app.updateBadges();
        app.updateHouseCrests();
        speech.innerHTML = `
          <div class="ravenclaw-reveal">
            <div class="ravenclaw-reveal-crest">${AleCharacters.RAVENCLAW_CREST_SVG}</div>
            <div>
              <div style="font-size:0.82rem; text-transform:uppercase; letter-spacing:1px; color:#8fb8ff; font-weight:700;">¡El Sombrero ha hablado!</div>
              <h4 style="font-family:var(--font-display); font-size:1.45rem; color:#f7dba7; margin:2px 0;">🦅 ¡¡RAVENCLAW!! 💙</h4>
              <p style="font-size:0.9rem; line-height:1.4;">
                “¡Una mente sin límites es el mayor tesoro!” — Tu escudo de <strong>Ravenclaw</strong> ya luce arriba junto a tus secciones. Ahora nuestros compañeros te guiarán por toda la app.
              </p>
            </div>
          </div>
        `;
        const footer = card.querySelector('.tut-footer');
        footer.innerHTML = `
          <button type="button" class="btn-ghost-magic" id="sort-finish-now">Ir directo a la app</button>
          <button type="button" class="btn-primary" id="sort-go-tour">Conocer cada sección ➡</button>
        `;
        card.querySelector('#sort-finish-now').addEventListener('click', () => finish(app));
        card.querySelector('#sort-go-tour').addEventListener('click', () => {
          stepIdx = 0;
          renderStep(app);
        });
      };

      renderDeliberation();
      sortingTimer = setInterval(() => {
        remaining--;
        if (remaining <= 0) {
          revealHouse();
        } else {
          submitBtn.textContent = `✨ El Sombrero está pensando... (${remaining}s)`;
          renderDeliberation();
        }
      }, 1000);
    });
  }

  function renderStep(app) {
    if (stepIdx < 0) {
      return renderSortingStep(app);
    }

    const keys = AleCharacters.TUTORIAL_KEYS;
    const sectionKey = keys[stepIdx] || 'dashboard';
    const ch = AleCharacters.DATA[sectionKey];
    const userName = (app.state.profile && (app.state.profile.firstName || app.state.profile.name)) || 'Ale';
    const isLast = stepIdx === keys.length - 1;

    app.navigate(ch.gotoSection || sectionKey);

    const overlay = document.getElementById('tutorial-modal');
    const card = document.getElementById('tutorial-modal-content');
    if (!overlay || !card) return;

    card.innerHTML = `
      <div class="tut-dots-row" aria-label="Pasos del tutorial">
        <button type="button" class="tut-dot-avatar" data-step="-1" title="Sombrero Seleccionador">
          <img src="${AleCharacters.SORTING_HAT_IMG}" alt="Sombrero Seleccionador" />
        </button>
        ${keys.map((k, idx) => {
          const item = AleCharacters.DATA[k];
          return `
            <button type="button" class="tut-dot-avatar ${idx === stepIdx ? 'active' : ''}" data-step="${idx}" title="${app.escapeHtml(item.name)}">
              <img src="${item.img}" alt="${app.escapeHtml(item.name)}" />
            </button>
          `;
        }).join('')}
      </div>

      <div class="tut-hero">
        <div class="tut-portrait-wrap">
          <img src="${ch.img}" alt="${app.escapeHtml(ch.name)}" class="tut-portrait-img" />
        </div>
        <div class="tut-header-text">
          <span class="character-tag">Paso ${stepIdx + 1} de ${keys.length} • ${app.escapeHtml(ch.name)}</span>
          <h3 class="tut-title">${app.escapeHtml(AleCharacters.formatName(ch.tutorialTitle, userName))}</h3>
          <p class="tut-desc">${app.escapeHtml(AleCharacters.formatName(ch.tutorialDesc, userName))}</p>
        </div>
      </div>

      <ul class="tut-bullets">
        ${(ch.tutorialBullets || []).map(b => `<li>${app.escapeHtml(b)}</li>`).join('')}
      </ul>

      <div class="tut-footer">
        <button type="button" class="btn-ghost-magic" id="tut-skip">Saltar tutorial</button>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn-secondary" id="tut-prev">⬅ Anterior</button>
          <button type="button" class="btn-primary" id="tut-next">
            ${isLast ? '✨ ¡Empezar a usar Notes Ale!' : 'Siguiente personaje ➡'}
          </button>
        </div>
      </div>
    `;

    overlay.classList.remove('hidden');

    card.querySelectorAll('.tut-dot-avatar').forEach(btn => {
      btn.addEventListener('click', () => {
        stepIdx = Number(btn.dataset.step);
        renderStep(app);
      });
    });

    card.querySelector('#tut-prev').addEventListener('click', () => {
      stepIdx--;
      renderStep(app);
    });

    card.querySelector('#tut-next').addEventListener('click', () => {
      if (!isLast) {
        stepIdx++;
        renderStep(app);
      } else {
        finish(app);
      }
    });

    card.querySelector('#tut-skip').addEventListener('click', () => finish(app));
  }

  function finish(app) {
    const overlay = document.getElementById('tutorial-modal');
    if (overlay) overlay.classList.add('hidden');
    if (!app.state.profile.house) {
      app.state.profile.house = 'Ravenclaw';
    }
    app.state.profile.tutorialDone = true;
    app.persist();
    app.updateHouseCrests();
    app.navigate('dashboard');
    const name = app.state.profile.firstName || app.state.profile.name || 'Ale';
    app.toast(`🦅 ¡Bienvenida a Ravenclaw, ${name}!`);
  }

  function start(app, startIdx = -1) {
    stepIdx = startIdx;
    renderStep(app);
  }

  return { start };
})();
