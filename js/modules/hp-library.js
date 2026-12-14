/* ==========================================================================
   Notes Ale — Biblioteca Interna de Harry Potter (Libros Completos en la App)
   ========================================================================== */

const AleHPLibrary = (() => {
  let activeBookId = null;
  let readerMode = 'read'; // 'cover' | 'read'
  let darkReader = false;
  let fontSize = 1.15;
  const loadingPromises = {};

  function getBookProgress(app, bookId) {
    if (!app.state.hpBooks) app.state.hpBooks = { progress: {} };
    if (!app.state.hpBooks.progress[bookId]) {
      app.state.hpBooks.progress[bookId] = { notes: '', currentPage: 0 };
    }
    if (typeof app.state.hpBooks.progress[bookId].currentPage !== 'number') {
      app.state.hpBooks.progress[bookId].currentPage = 0;
    }
    return app.state.hpBooks.progress[bookId];
  }

  function loadBookScript(bookId) {
    window.AleHPBookTexts = window.AleHPBookTexts || {};
    if (window.AleHPBookTexts[bookId]) {
      return Promise.resolve(window.AleHPBookTexts[bookId]);
    }
    if (loadingPromises[bookId]) return loadingPromises[bookId];

    loadingPromises[bookId] = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `js/data/books/${bookId}.js`;
      script.onload = () => {
        if (window.AleHPBookTexts[bookId]) {
          resolve(window.AleHPBookTexts[bookId]);
        } else {
          reject(new Error(`No se encontró el contenido de ${bookId}`));
        }
      };
      script.onerror = () => reject(new Error(`Error cargando js/data/books/${bookId}.js`));
      document.head.appendChild(script);
    });
    return loadingPromises[bookId];
  }

  async function render(container, app) {
    if (!activeBookId) {
      renderShelf(container, app);
    } else {
      await renderBookReader(container, app);
    }
  }

  function renderShelf(container, app) {
    container.innerHTML = `
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <h3 class="card-title">📚 Saga Completa de Harry Potter (Escrita dentro de Notes Ale)</h3>
        </div>
        <p class="muted" style="line-height:1.55;">
          Los 7 libros están integrados directamente en la aplicación para leerlos completos desde la portada, índice, introducción y desarrollo página por página (sin abrir PDFs externos ni salir a Google).
        </p>
      </div>

      <div class="hp-books-grid">
        ${AleHPBooksData.map(book => {
          const prog = getBookProgress(app, book.id);
          const savedPage = (prog.currentPage || 0) + 1;
          return `
            <div class="hp-book-card" data-book="${book.id}">
              <div class="hp-book-cover" style="background:${book.color};">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="hp-book-num">${book.number}</span>
                  <span style="font-size:1.5rem;">${book.emblem}</span>
                </div>
                <div>
                  <div class="hp-book-cover-title">${app.escapeHtml(book.title)}</div>
                  <div style="font-size:0.78rem; opacity:0.85; margin-top:4px;">${book.year}</div>
                </div>
              </div>
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; margin-bottom:6px;">
                  <span class="muted">Marcador: Pág. ${savedPage}</span>
                  <span class="tag-badge">📖 Libro completo</span>
                </div>
                <button class="btn-primary" style="width:100%;">Leer Libro</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('.hp-book-card').forEach(card => {
      card.addEventListener('click', () => {
        activeBookId = card.dataset.book;
        const prog = getBookProgress(app, activeBookId);
        readerMode = (prog.currentPage || 0) > 0 ? 'read' : 'cover';
        render(container, app);
      });
    });
  }

  async function renderBookReader(container, app) {
    const book = AleHPBooksData.find(b => b.id === activeBookId);
    if (!book) {
      activeBookId = null;
      return renderShelf(container, app);
    }

    container.innerHTML = `
      <div class="card">
        <p class="muted">Abriendo <strong>${app.escapeHtml(book.title)}</strong> dentro de la app...</p>
      </div>
    `;

    let bookData;
    try {
      bookData = await loadBookScript(book.id);
    } catch (err) {
      container.innerHTML = `
        <div class="card">
          <h3 class="card-title">⚠️ No se pudo cargar el libro</h3>
          <p class="muted" style="margin:10px 0;">${app.escapeHtml(err.message)}</p>
          <button class="btn-secondary" id="hp-back-err">◀ Volver a los libros</button>
        </div>
      `;
      container.querySelector('#hp-back-err').onclick = () => {
        activeBookId = null;
        render(container, app);
      };
      return;
    }

    const prog = getBookProgress(app, book.id);
    const totalPages = bookData.totalPages || bookData.pages.length;
    if (prog.currentPage >= totalPages) prog.currentPage = Math.max(0, totalPages - 1);
    const currentPage = prog.currentPage || 0;
    const toc = bookData.toc || [{ title: 'Portada / Inicio', page: 0 }];

    // Determinar capítulo actual según el índice
    let currentTocIdx = 0;
    for (let i = 0; i < toc.length; i++) {
      if (toc[i].page <= currentPage) currentTocIdx = i;
    }

    const pageText = bookData.pages[currentPage] || '';

    container.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header" style="flex-wrap:wrap; margin-bottom:6px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <button class="btn-secondary" id="hp-back">◀ Todos los libros</button>
            <h3 class="card-title">${book.emblem} ${app.escapeHtml(book.title)}</h3>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <button class="btn-outline-magic" id="hp-view-cover">${readerMode === 'cover' ? '📖 Ir a Páginas' : '📕 Portada e Índice'}</button>
            <button class="btn-outline-magic" id="hp-font-dec">A-</button>
            <button class="btn-outline-magic" id="hp-font-inc">A+</button>
            <button class="btn-outline-magic" id="hp-theme-toggle">${darkReader ? '☀️ Pergamino' : '🌙 Nocturno'}</button>
          </div>
        </div>
        <div class="muted" style="font-size:0.84rem;">
          Página <strong>${currentPage + 1}</strong> de <strong>${totalPages}</strong> • ${app.escapeHtml((toc[currentTocIdx] || {}).title || 'Lectura')}
        </div>
      </div>

      <div class="grid-2" style="grid-template-columns: 310px 1fr; align-items:start;">
        <!-- Panel izquierdo: Índice y Notas -->
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="card">
            <h4 class="card-title" style="margin-bottom:10px;">📑 Índice del Libro</h4>
            <div style="display:flex; gap:6px; margin-bottom:10px;">
              <input type="number" id="hp-jump-num" class="input" min="1" max="${totalPages}" value="${currentPage + 1}" style="width:90px;" />
              <button class="btn-secondary" id="hp-jump-btn" style="flex:1;">Ir a Pág.</button>
            </div>
            <div style="max-height:360px; overflow-y:auto; display:flex; flex-direction:column; gap:5px; padding-right:4px;">
              ${toc.map((entry, idx) => `
                <button class="pill-tab hp-toc-btn ${idx === currentTocIdx ? 'active' : ''}" data-page="${entry.page}" style="text-align:left; border-radius:10px; font-size:0.82rem; padding:7px 10px;">
                  <div style="font-weight:700;">${app.escapeHtml(entry.title)}</div>
                  <div style="font-size:0.74rem; opacity:0.8;">Pág. ${entry.page + 1}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <h4 class="card-title" style="margin-bottom:8px;">✒️ Mis Notas de este Libro</h4>
            <textarea id="hp-book-notes" class="textarea" rows="5" placeholder="Anota tus frases o partes favoritas de ${app.escapeHtml(book.title)}...">${app.escapeHtml(prog.notes || '')}</textarea>
            <button class="btn-primary" id="hp-save-notes" style="width:100%; margin-top:8px;">Guardar Nota</button>
          </div>
        </div>

        <!-- Área de lectura / portada -->
        <div class="hp-reader-page ${darkReader ? 'dark-reader' : ''}" style="font-size:${fontSize}rem;">
          ${readerMode === 'cover' ? `
            <div style="text-align:center; max-width:520px; margin:10px auto;">
              <div class="hp-book-cover" style="background:${book.color}; color:#fff; width:220px; height:300px; margin:0 auto 20px; text-align:left;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="hp-book-num">${book.number}</span>
                  <span style="font-size:1.7rem;">${book.emblem}</span>
                </div>
                <div>
                  <div class="hp-book-cover-title" style="font-size:1.25rem;">${app.escapeHtml(book.title)}</div>
                  <div style="font-size:0.85rem; opacity:0.9; margin-top:6px;">J. K. Rowling • ${book.year}</div>
                </div>
              </div>
              <p style="font-style:italic; opacity:0.88; margin-bottom:16px;">${app.escapeHtml(book.quote)}</p>
              <p style="font-size:0.95rem; opacity:0.8; margin-bottom:18px;">Libro completo integrado en la app • ${totalPages} páginas totales</p>
              <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                <button class="btn-primary" id="hp-start-p1">📖 Comenzar desde la Portada / Pág. 1</button>
                ${currentPage > 0 ? `<button class="btn-secondary" id="hp-continue">Continuar en Pág. ${currentPage + 1}</button>` : ''}
              </div>
            </div>
          ` : `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:12px; margin-bottom:16px; border-bottom:1px solid rgba(139,94,52,0.3);">
              <div style="font-size:0.9rem; font-weight:700;">
                ${app.escapeHtml((toc[currentTocIdx] || {}).title || book.title)} — Pág. ${currentPage + 1} / ${totalPages}
              </div>
              <div style="display:flex; gap:8px;">
                <button class="btn-secondary" id="hp-pg-prev-top" ${currentPage <= 0 ? 'disabled' : ''}>◀ Anterior</button>
                <button class="btn-secondary" id="hp-pg-next-top" ${currentPage >= totalPages - 1 ? 'disabled' : ''}>Siguiente ▶</button>
              </div>
            </div>

            <div style="white-space:pre-wrap; text-align:justify;">${app.escapeHtml(pageText)}</div>

            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-top:16px; margin-top:22px; border-top:1px solid rgba(139,94,52,0.3);">
              <button class="btn-secondary" id="hp-pg-prev" ${currentPage <= 0 ? 'disabled' : ''}>◀ Página anterior</button>
              <span style="font-size:0.9rem;">Página ${currentPage + 1} de ${totalPages}</span>
              <button class="btn-primary" id="hp-pg-next" ${currentPage >= totalPages - 1 ? 'disabled' : ''}>Página siguiente ▶</button>
            </div>
          `}
        </div>
      </div>
    `;

    const goPage = (p) => {
      const clamped = Math.max(0, Math.min(totalPages - 1, p));
      prog.currentPage = clamped;
      readerMode = 'read';
      app.persist();
      renderBookReader(container, app);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    container.querySelector('#hp-back').onclick = () => {
      activeBookId = null;
      render(container, app);
    };
    container.querySelector('#hp-view-cover').onclick = () => {
      readerMode = readerMode === 'cover' ? 'read' : 'cover';
      renderBookReader(container, app);
    };
    container.querySelector('#hp-font-dec').onclick = () => {
      fontSize = Math.max(0.9, Number((fontSize - 0.1).toFixed(2)));
      renderBookReader(container, app);
    };
    container.querySelector('#hp-font-inc').onclick = () => {
      fontSize = Math.min(1.75, Number((fontSize + 0.1).toFixed(2)));
      renderBookReader(container, app);
    };
    container.querySelector('#hp-theme-toggle').onclick = () => {
      darkReader = !darkReader;
      renderBookReader(container, app);
    };

    container.querySelector('#hp-jump-btn').onclick = () => {
      const val = parseInt(container.querySelector('#hp-jump-num').value, 10);
      if (!isNaN(val)) goPage(val - 1);
    };

    container.querySelectorAll('.hp-toc-btn').forEach(btn => {
      btn.addEventListener('click', () => goPage(Number(btn.dataset.page)));
    });

    container.querySelector('#hp-save-notes').onclick = () => {
      prog.notes = container.querySelector('#hp-book-notes').value;
      app.persist();
      app.toast('✒️ Notas del libro guardadas');
    };

    const startP1 = container.querySelector('#hp-start-p1');
    if (startP1) startP1.onclick = () => goPage(0);
    const contBtn = container.querySelector('#hp-continue');
    if (contBtn) contBtn.onclick = () => {
      readerMode = 'read';
      renderBookReader(container, app);
    };

    ['#hp-pg-prev-top', '#hp-pg-prev'].forEach(sel => {
      const el = container.querySelector(sel);
      if (el) el.onclick = () => goPage(currentPage - 1);
    });
    ['#hp-pg-next-top', '#hp-pg-next'].forEach(sel => {
      const el = container.querySelector(sel);
      if (el) el.onclick = () => goPage(currentPage + 1);
    });
  }

  return { render };
})();
