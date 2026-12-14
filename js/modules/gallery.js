/* ==========================================================================
   Notes Ale — Módulo Galería de Fotos (Momentos, Personas, Otros + Recuerdo Diario)
   ========================================================================== */

const AleGallery = (() => {
  let activeAlbum = 'Todos';
  let searchPeople = '';
  let onlyImportant = false;
  let manualMemoryOffset = 0;

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pickDailyMemory(photos, dateISO, offset = 0) {
    if (!photos || photos.length === 0) return null;
    const importants = photos.filter(p => p.important);
    const pool = importants.length > 0 ? importants : photos;
    const seed = hashString(dateISO) + offset;
    return pool[seed % pool.length];
  }

  // Optimiza imagen al vincularla para guardarla fluido en IndexedDB
  function fileToCompressedDataUrl(file, maxSide = 1280) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) {
              h = Math.round((h * maxSide) / w);
              w = maxSide;
            } else {
              w = Math.round((w * maxSide) / h);
              h = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function importFiles(files, album, people, important, app) {
    const imgFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (imgFiles.length === 0) {
      app.toast('Selecciona archivos de imagen válidos (JPG, PNG, WEBP...).');
      return;
    }
    for (const file of imgFiles) {
      const dataUrl = await fileToCompressedDataUrl(file);
      const baseTitle = file.name.replace(/\.[^.]+$/, '');
      const item = {
        id: 'pho-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        title: baseTitle,
        album: album || 'Momentos',
        people: people || '',
        dateTaken: AleDB.todayISO(),
        important: Boolean(important),
        dataUrl,
        createdAt: new Date().toISOString()
      };
      await AleDB.idbPut('photos', item);
    }
    app.toast(`📸 ${imgFiles.length} foto${imgFiles.length > 1 ? 's' : ''} vinculada${imgFiles.length > 1 ? 's' : ''} con éxito`);
  }

  async function render(container, app) {
    let photos = [];
    try {
      photos = await AleDB.idbGetAll('photos');
    } catch (e) {
      console.warn('No se pudieron cargar fotos de IndexedDB:', e);
    }
    photos.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const albums = app.state.galleryAlbums || ['Momentos', 'Personas', 'Otros'];
    const dailyMemory = pickDailyMemory(photos, AleDB.todayISO(), manualMemoryOffset);

    const filtered = photos.filter(p => {
      if (onlyImportant && !p.important) return false;
      if (activeAlbum !== 'Todos' && p.album !== activeAlbum) return false;
      if (searchPeople.trim()) {
        const q = searchPeople.toLowerCase();
        const hay = `${p.title || ''} ${p.people || ''} ${p.album || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="grid-2" style="margin-bottom:20px;">
        <!-- Recuerdo Aleatorio del Día -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">✨ Recuerdo Aleatorio de Hoy</h3>
            ${photos.length > 1 ? '<button class="btn-secondary" id="gal-shuffle">Otro recuerdo</button>' : ''}
          </div>
          ${dailyMemory ? `
            <img src="${dailyMemory.dataUrl}" alt="${app.escapeHtml(dailyMemory.title)}" class="memory-preview-img" id="gal-daily-img" style="cursor:pointer;" />
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <strong>${app.escapeHtml(dailyMemory.title)}</strong>
                <div class="muted" style="font-size:0.84rem;">
                  📁 ${app.escapeHtml(dailyMemory.album)} ${dailyMemory.people ? '• 👥 ' + app.escapeHtml(dailyMemory.people) : ''} • 📅 ${dailyMemory.dateTaken}
                </div>
              </div>
              ${dailyMemory.important ? '<span class="tag-badge">⭐ Importante</span>' : ''}
            </div>
          ` : `
            <p class="muted" style="line-height:1.55;">
              Cuando agregues tus fotos aquí, cada día Notes Ale elegirá aleatoriamente un momento importante para recordártelo.
            </p>
          `}
        </div>

        <!-- Vincular fotos desde teléfono/computadora -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📲 Vincular Fotos del Dispositivo</h3>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="gal-upload-album">Guardar en categoría / álbum</label>
              <select id="gal-upload-album" class="select">
                ${albums.map(a => `<option value="${app.escapeHtml(a)}">${app.escapeHtml(a)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="gal-upload-people">Personas o etiqueta (opcional)</label>
              <input type="text" id="gal-upload-people" class="input" placeholder="Ej. Sofía, Mamá, Viaje..." />
            </div>
          </div>
          <label style="display:flex; align-items:center; gap:8px; font-size:0.88rem; margin-bottom:12px; cursor:pointer;">
            <input type="checkbox" id="gal-upload-imp" checked /> Marcar como Momento Importante ⭐
          </label>

          <div class="drop-zone" id="gal-drop-zone">
            <p style="font-weight:700; color:var(--accent-gold); margin-bottom:4px;">📷 Toca para elegir fotos o arrástralas aquí</p>
            <p class="muted" style="font-size:0.82rem;">Se guardan localmente en tu app (sin subir a internet)</p>
            <input type="file" id="gal-file-input" accept="image/*" multiple class="hidden" />
          </div>
        </div>
      </div>

      <!-- Filtros y Álbumes -->
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h3 class="card-title">🖼️ Mi Galería (${filtered.length} fotos)</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input type="search" id="gal-search" class="input" style="width:100%; max-width:220px;" placeholder="Buscar persona o título..." value="${app.escapeHtml(searchPeople)}" />
            <button class="btn-secondary" id="gal-new-album">+ Nuevo Álbum</button>
          </div>
        </div>

        <div class="pill-tabs">
          <button class="pill-tab ${activeAlbum === 'Todos' ? 'active' : ''}" data-album="Todos">Todos</button>
          ${albums.map(a => `
            <button class="pill-tab ${activeAlbum === a ? 'active' : ''}" data-album="${app.escapeHtml(a)}">${app.escapeHtml(a)}</button>
          `).join('')}
          <button class="pill-tab ${onlyImportant ? 'active' : ''}" id="gal-only-imp">⭐ Solo Importantes</button>
        </div>

        ${filtered.length === 0 ? '<p class="muted">No hay fotos en este álbum todavía.</p>' : `
          <div class="photo-grid">
            ${filtered.map(p => `
              <div class="photo-card" data-id="${p.id}">
                <img src="${p.dataUrl}" alt="${app.escapeHtml(p.title)}" loading="lazy" />
                <div class="photo-card-body">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong style="font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${app.escapeHtml(p.title)}</strong>
                    ${p.important ? '<span>⭐</span>' : ''}
                  </div>
                  <div class="muted" style="font-size:0.78rem; margin-top:2px;">
                    ${app.escapeHtml(p.album)} ${p.people ? '• ' + app.escapeHtml(p.people) : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    const fileInput = container.querySelector('#gal-file-input');
    const dropZone = container.querySelector('#gal-drop-zone');

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', async (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      await importFiles(
        e.dataTransfer.files,
        container.querySelector('#gal-upload-album').value,
        container.querySelector('#gal-upload-people').value.trim(),
        container.querySelector('#gal-upload-imp').checked,
        app
      );
      render(container, app);
    });

    fileInput.addEventListener('change', async (e) => {
      if (e.target.files.length > 0) {
        await importFiles(
          e.target.files,
          container.querySelector('#gal-upload-album').value,
          container.querySelector('#gal-upload-people').value.trim(),
          container.querySelector('#gal-upload-imp').checked,
          app
        );
        render(container, app);
      }
    });

    const shuf = container.querySelector('#gal-shuffle');
    if (shuf) {
      shuf.addEventListener('click', () => {
        manualMemoryOffset++;
        render(container, app);
      });
    }

    const dailyImg = container.querySelector('#gal-daily-img');
    if (dailyImg && dailyMemory) {
      dailyImg.addEventListener('click', () => openPhotoModal(dailyMemory, container, app));
    }

    container.querySelectorAll('[data-album]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeAlbum = btn.dataset.album;
        render(container, app);
      });
    });

    container.querySelector('#gal-only-imp').addEventListener('click', () => {
      onlyImportant = !onlyImportant;
      render(container, app);
    });

    container.querySelector('#gal-search').addEventListener('input', (e) => {
      searchPeople = e.target.value;
      render(container, app);
      const inp = container.querySelector('#gal-search');
      inp.focus();
      inp.setSelectionRange(searchPeople.length, searchPeople.length);
    });

    container.querySelector('#gal-new-album').addEventListener('click', () => {
      app.openModal(`
        <h3 class="card-title" style="margin-bottom:12px;">📁 Crear Nuevo Álbum</h3>
        <div class="form-group">
          <label class="form-label">Nombre del álbum (ej. Graduación, Mascotas, Viajes)</label>
          <input type="text" id="new-album-name" class="input" placeholder="Nombre del álbum..." />
        </div>
        <div class="modal-actions">
          <button class="btn-secondary" id="modal-cancel">Cancelar</button>
          <button class="btn-primary" id="modal-save-album">Crear</button>
        </div>
      `);
      document.getElementById('modal-cancel').onclick = app.closeModal;
      document.getElementById('modal-save-album').onclick = () => {
        const name = document.getElementById('new-album-name').value.trim();
        if (name && !albums.includes(name)) {
          app.state.galleryAlbums.push(name);
          app.persist();
          app.toast(`Álbum "${name}" creado`);
        }
        app.closeModal();
        render(container, app);
      };
    });

    container.querySelectorAll('.photo-card').forEach(card => {
      card.addEventListener('click', () => {
        const pho = photos.find(p => p.id === card.dataset.id);
        if (pho) openPhotoModal(pho, container, app);
      });
    });
  }

  function openPhotoModal(photo, container, app) {
    const albums = app.state.galleryAlbums || ['Momentos', 'Personas', 'Otros'];
    app.openModal(`
      <img src="${photo.dataUrl}" alt="${app.escapeHtml(photo.title)}" style="width:100%; max-height:330px; object-fit:contain; border-radius:12px; background:#0b0612; margin-bottom:14px;" />
      <div class="form-group">
        <label class="form-label">Título del recuerdo</label>
        <input type="text" id="edit-pho-title" class="input" value="${app.escapeHtml(photo.title || '')}" />
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Álbum / Categoría</label>
          <select id="edit-pho-album" class="select">
            ${albums.map(a => `<option value="${app.escapeHtml(a)}" ${a === photo.album ? 'selected' : ''}>${app.escapeHtml(a)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Fecha</label>
          <input type="date" id="edit-pho-date" class="input" value="${photo.dateTaken || AleDB.todayISO()}" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Personas o etiquetas</label>
        <input type="text" id="edit-pho-people" class="input" value="${app.escapeHtml(photo.people || '')}" placeholder="Ej. Mamá, Hermanas..." />
      </div>
      <label style="display:flex; align-items:center; gap:8px; margin-bottom:14px; cursor:pointer;">
        <input type="checkbox" id="edit-pho-imp" ${photo.important ? 'checked' : ''} /> Momento Importante ⭐
      </label>
      <div class="modal-actions" style="justify-content:space-between;">
        <button class="btn-danger-sm" id="pho-delete">Eliminar foto</button>
        <div style="display:flex; gap:8px;">
          <button class="btn-secondary" id="pho-close">Cerrar</button>
          <button class="btn-primary" id="pho-save">Guardar cambios</button>
        </div>
      </div>
    `);

    document.getElementById('pho-close').onclick = app.closeModal;
    document.getElementById('pho-save').onclick = async () => {
      photo.title = document.getElementById('edit-pho-title').value.trim() || 'Recuerdo';
      photo.album = document.getElementById('edit-pho-album').value;
      photo.dateTaken = document.getElementById('edit-pho-date').value;
      photo.people = document.getElementById('edit-pho-people').value.trim();
      photo.important = document.getElementById('edit-pho-imp').checked;
      await AleDB.idbPut('photos', photo);
      app.closeModal();
      app.toast('📸 Recuerdo actualizado');
      render(container, app);
    };
    document.getElementById('pho-delete').onclick = async () => {
      await AleDB.idbDelete('photos', photo.id);
      app.closeModal();
      app.toast('Foto eliminada de la galería');
      render(container, app);
    };
  }

  return { render, pickDailyMemory };
})();
