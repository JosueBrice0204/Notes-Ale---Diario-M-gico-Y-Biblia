/* ==========================================================================
   Notes Ale — Módulo Galería Estilo Google Fotos (Fotos del Teléfono + Recuerdos)
   ========================================================================== */

const AleGallery = (() => {
  let activeFilter = 'Todas';
  let searchPeople = '';
  let onlyImportant = false;
  let manualMemoryOffset = 0;
  let permState = null;
  let autoAskedImages = false;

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

  function applyPhotoMeta(raw, metaMap) {
    const meta = (metaMap && metaMap[raw.id]) || {};
    const dateStr = meta.dateTaken || raw.dateTaken || AleDB.todayISO();
    let monthKey = raw.monthKey;
    let monthLabel = raw.monthLabel;
    if (!monthKey || !monthLabel) {
      const parsedMs = dateStr ? Date.parse(dateStr + 'T12:00:00') : (raw.dateMs || Date.now());
      const info = AleDeviceMedia.formatDateInfo(parsedMs);
      monthKey = info.monthKey;
      monthLabel = info.monthLabel;
    }
    return {
      ...raw,
      src: raw.src || raw.dataUrl || '',
      dataUrl: raw.dataUrl || raw.src || '',
      title: meta.title || raw.title || raw.name || 'Recuerdo',
      album: meta.album || raw.album || raw.bucket || 'Momentos',
      bucket: raw.bucket || raw.album || 'Teléfono',
      people: meta.people !== undefined ? meta.people : (raw.people || ''),
      important: meta.important !== undefined ? Boolean(meta.important) : Boolean(raw.important),
      dateTaken: dateStr,
      monthKey,
      monthLabel
    };
  }

  async function getAllPhotos(app, askNativePerm = false) {
    const metaMap = (app && app.state && app.state.galleryMeta) || {};
    let idbPhotos = [];
    try {
      idbPhotos = await AleDB.idbGetAll('photos');
    } catch (e) {
      console.warn('No se pudieron cargar fotos de IndexedDB:', e);
    }

    let devicePhotos = [];
    if (AleDeviceMedia.hasNativePlugin()) {
      try {
        permState = await AleDeviceMedia.checkPermissions('images');
        if (!permState.images && askNativePerm) {
          permState = await AleDeviceMedia.ensurePermission('images');
        }
        if (permState.images || permState.granted) {
          if (AleDeviceMedia.getCachedPhotos().length === 0 || askNativePerm) {
            const res = await AleDeviceMedia.fetchDevicePhotos(0, 180);
            devicePhotos = res.items || [];
          } else {
            devicePhotos = AleDeviceMedia.getCachedPhotos();
          }
        }
      } catch (e) {
        console.warn('Error leyendo fotos del teléfono:', e);
      }
    } else {
      devicePhotos = AleDeviceMedia.getWebPhotos();
    }

    const merged = [
      ...devicePhotos.map(p => applyPhotoMeta(p, metaMap)),
      ...idbPhotos.map(p => applyPhotoMeta({ ...p, source: 'idb' }, metaMap))
    ];

    merged.sort((a, b) => {
      const ta = a.dateMs || (a.dateTaken ? Date.parse(a.dateTaken + 'T12:00:00') : 0) || 0;
      const tb = b.dateMs || (b.dateTaken ? Date.parse(b.dateTaken + 'T12:00:00') : 0) || 0;
      return tb - ta;
    });

    return merged;
  }

  // Fallback opcional para agregar una foto manual en navegador web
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

  async function importManualFiles(files, album, people, important, app) {
    const imgFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (imgFiles.length === 0) {
      app.toast('Selecciona archivos de imagen válidos.');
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
        dateMs: file.lastModified || Date.now(),
        important: Boolean(important),
        dataUrl,
        createdAt: new Date().toISOString()
      };
      await AleDB.idbPut('photos', item);
    }
    app.toast(`📸 ${imgFiles.length} foto${imgFiles.length > 1 ? 's' : ''} guardada${imgFiles.length > 1 ? 's' : ''}`);
  }

  function groupPhotosByMonth(list) {
    const groups = [];
    const byKey = new Map();
    list.forEach(p => {
      const key = p.monthKey || '0000-00';
      const label = p.monthLabel || 'Recientes';
      if (!byKey.has(key)) {
        const g = { key, label, items: [] };
        byKey.set(key, g);
        groups.push(g);
      }
      byKey.get(key).items.push(p);
    });
    return groups;
  }

  async function render(container, app) {
    const askNow = AleDeviceMedia.hasNativePlugin() && !autoAskedImages;
    if (askNow) autoAskedImages = true;
    const photos = await getAllPhotos(app, askNow);
    const customAlbums = app.state.galleryAlbums || ['Momentos', 'Personas', 'Familia', 'Amigas', 'Otros'];
    const phoneBuckets = Array.from(new Set(photos.map(p => p.bucket).filter(Boolean))).sort();
    const filterOptions = Array.from(new Set([...phoneBuckets, ...customAlbums]));

    const dailyMemory = pickDailyMemory(photos, AleDB.todayISO(), manualMemoryOffset);

    const filtered = photos.filter(p => {
      if (onlyImportant && !p.important) return false;
      if (activeFilter !== 'Todas' && p.album !== activeFilter && p.bucket !== activeFilter) return false;
      if (searchPeople.trim()) {
        const q = searchPeople.toLowerCase();
        const hay = `${p.title || ''} ${p.people || ''} ${p.album || ''} ${p.bucket || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grouped = groupPhotosByMonth(filtered);
    const hasNative = AleDeviceMedia.hasNativePlugin();
    const needsNativePerm = hasNative && !(permState && (permState.images || permState.granted));
    const isNativeWithoutApk = AleDeviceMedia.isNativeCap() && !hasNative;
    const stats = AleDeviceMedia.getPhotosStats();

    container.innerHTML = `
      <div class="grid-2" style="margin-bottom:20px;">
        <!-- Recuerdo Aleatorio del Día -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">✨ Recuerdo Aleatorio de Hoy</h3>
            ${photos.length > 1 ? '<button type="button" class="btn-secondary" id="gal-shuffle">Otro recuerdo</button>' : ''}
          </div>
          ${dailyMemory ? `
            <img src="${dailyMemory.src}" alt="${app.escapeHtml(dailyMemory.title)}" class="memory-preview-img" id="gal-daily-img" style="cursor:pointer;" />
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <strong>${app.escapeHtml(dailyMemory.title)}</strong>
                <div class="muted" style="font-size:0.84rem;">
                  📁 ${app.escapeHtml(dailyMemory.bucket || dailyMemory.album)} ${dailyMemory.people ? '• 👥 ' + app.escapeHtml(dailyMemory.people) : ''} • 📅 ${dailyMemory.dateTaken}
                </div>
              </div>
              ${dailyMemory.important ? '<span class="tag-badge">⭐ Importante</span>' : ''}
            </div>
          ` : `
            <p class="muted" style="line-height:1.55;">
              Conecta tus fotos del teléfono para que Notes Ale te muestre un recuerdo aleatorio cada día sin ocupar espacio extra.
            </p>
          `}
        </div>

        <!-- Conector Estilo Google Fotos -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">📱 Fotos del Teléfono (Estilo Google Fotos)</h3>
          </div>
          ${isNativeWithoutApk ? `
            <p class="muted" style="line-height:1.55; margin-bottom:12px;">
              Para ver automáticamente todas las fotos guardadas en tu teléfono sin subirlas una por una, instala el nuevo <strong>notes-ale.apk (v2.0.0)</strong>.
            </p>
            <a href="descargar.html" class="btn-primary" style="display:inline-block; text-decoration:none;">📲 Descargar nuevo APK</a>
          ` : needsNativePerm ? `
            <p class="muted" style="line-height:1.55; margin-bottom:14px;">
              Muestra automáticamente todas las fotos guardadas en tu celular (Cámara, WhatsApp, Descargas) ordenadas por fecha sin tener que subirlas una por una.
            </p>
            <button type="button" class="btn-primary" id="gal-grant-native">🔓 Mostrar Fotos de mi Teléfono</button>
          ` : hasNative ? `
            <p class="muted" style="line-height:1.55; margin-bottom:12px;">
              ✅ Conectada a las fotos reales de tu teléfono (${stats.total || photos.length} fotos encontradas). Toca cualquier foto para etiquetar personas o marcarla ⭐ Importante sin duplicarla.
            </p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn-secondary" id="gal-rescan-native">🔄 Actualizar galería</button>
              <button type="button" class="btn-secondary" id="gal-add-manual">+ Agregar foto aparte</button>
            </div>
          ` : `
            <p class="muted" style="line-height:1.55; margin-bottom:12px;">
              En navegador web, conecta una carpeta de fotos de tu dispositivo para verlas todas al instante sin subirlas una por una.
            </p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn-primary" id="gal-pick-folder">📂 Conectar Carpeta de Fotos</button>
              <button type="button" class="btn-secondary" id="gal-add-manual">+ Elegir fotos</button>
              <input type="file" id="gal-dir-input" webkitdirectory multiple accept="image/*" class="hidden" />
              <input type="file" id="gal-file-input" accept="image/*" multiple class="hidden" />
            </div>
          `}
        </div>
      </div>

      <!-- Explorador Cronológico Estilo Google Fotos -->
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;">
          <h3 class="card-title">🖼️ Tus Fotos (${filtered.length}${stats.total > photos.length ? ` de ${stats.total}` : ''})</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input type="search" id="gal-search" class="input" style="width:100%; max-width:220px;" placeholder="Buscar persona, carpeta o fecha..." value="${app.escapeHtml(searchPeople)}" />
            <button type="button" class="btn-secondary" id="gal-new-album">+ Nuevo Álbum</button>
          </div>
        </div>

        <div class="pill-tabs">
          <button type="button" class="pill-tab ${activeFilter === 'Todas' ? 'active' : ''}" data-gfilter="Todas">Todas</button>
          <button type="button" class="pill-tab ${onlyImportant ? 'active' : ''}" id="gal-only-imp">⭐ Importantes</button>
          ${filterOptions.map(opt => `
            <button type="button" class="pill-tab ${activeFilter === opt ? 'active' : ''}" data-gfilter="${app.escapeHtml(opt)}">${app.escapeHtml(opt)}</button>
          `).join('')}
        </div>

        ${grouped.length === 0 ? `
          <p class="muted" style="line-height:1.55;">
            ${photos.length === 0
              ? 'Todavía no hay fotos mostradas aquí. Usa el botón de arriba para ver las fotos almacenadas en tu dispositivo.'
              : 'No se encontraron fotos con ese filtro.'}
          </p>
        ` : `
          <div class="gp-timeline">
            ${grouped.map(g => `
              <section class="gp-month-group">
                <div class="gp-month-header">
                  <h4>📅 ${app.escapeHtml(g.label)}</h4>
                  <span class="muted" style="font-size:0.8rem;">${g.items.length} foto${g.items.length === 1 ? '' : 's'}</span>
                </div>
                <div class="gp-month-grid">
                  ${g.items.map(p => `
                    <div class="gp-photo-tile" data-pid="${app.escapeHtml(p.id)}">
                      <img
                        src="${p.src}"
                        ${p.fallbackSrc ? `data-fallback="${app.escapeHtml(p.fallbackSrc)}"` : ''}
                        alt="${app.escapeHtml(p.title)}"
                        loading="lazy"
                        decoding="async"
                      />
                      ${p.important ? '<span class="gp-star-badge" title="Momento Importante">⭐</span>' : ''}
                      <span class="gp-folder-chip">${app.escapeHtml(p.bucket || p.album || '')}</span>
                    </div>
                  `).join('')}
                </div>
              </section>
            `).join('')}
          </div>
          ${hasNative && stats.hasMore ? `
            <div style="text-align:center; margin-top:18px;">
              <button type="button" class="btn-primary" id="gal-load-more">📸 Cargar más fotos del teléfono</button>
            </div>
          ` : ''}
        `}
      </div>
    `;

    // Fallback de imagen en caso de content:// vs file:// en Android
    container.querySelectorAll('.gp-photo-tile img, #gal-daily-img').forEach(img => {
      img.addEventListener('error', function onErr() {
        const fb = this.dataset.fallback;
        if (fb && this.src !== fb) {
          this.dataset.fallback = '';
          this.src = fb;
        }
      });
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
      dailyImg.addEventListener('click', () => openPhotoModal(dailyMemory, filtered, container, app));
    }

    const grantBtn = container.querySelector('#gal-grant-native');
    if (grantBtn) {
      grantBtn.addEventListener('click', async () => {
        const loaded = await getAllPhotos(app, true);
        if (permState && (permState.images || permState.granted)) {
          app.toast(`📸 ${loaded.length} fotos cargadas de tu teléfono`);
        } else {
          app.toast('Permite el acceso a fotos para mostrar tu galería');
        }
        render(container, app);
      });
    }

    const rescanBtn = container.querySelector('#gal-rescan-native');
    if (rescanBtn) {
      rescanBtn.addEventListener('click', async () => {
        await AleDeviceMedia.fetchDevicePhotos(0, 180);
        app.toast('🔄 Galería del teléfono actualizada');
        render(container, app);
      });
    }

    const loadMoreBtn = container.querySelector('#gal-load-more');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', async () => {
        const currentDeviceCount = AleDeviceMedia.getCachedPhotos().length;
        await AleDeviceMedia.fetchDevicePhotos(currentDeviceCount, 180);
        render(container, app);
      });
    }

    const pickFolderBtn = container.querySelector('#gal-pick-folder');
    const dirInput = container.querySelector('#gal-dir-input');
    const fileInput = container.querySelector('#gal-file-input');
    const manualBtn = container.querySelector('#gal-add-manual');

    if (pickFolderBtn) {
      pickFolderBtn.addEventListener('click', async () => {
        try {
          const res = await AleDeviceMedia.pickWebDirectory('photos');
          if (res !== null) {
            app.toast(`📸 ${res.length} fotos conectadas sin subir archivos`);
            render(container, app);
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
        if (dirInput) dirInput.click();
      });
    }

    if (dirInput) {
      dirInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          const res = AleDeviceMedia.loadWebFileList(e.target.files, 'photos');
          app.toast(`📸 ${res.length} fotos conectadas`);
          render(container, app);
        }
      });
    }

    if (manualBtn) {
      manualBtn.addEventListener('click', () => {
        if (fileInput) {
          fileInput.click();
        } else {
          const tmp = document.createElement('input');
          tmp.type = 'file';
          tmp.accept = 'image/*';
          tmp.multiple = true;
          tmp.onchange = async (ev) => {
            if (ev.target.files.length > 0) {
              await importManualFiles(ev.target.files, 'Momentos', '', true, app);
              render(container, app);
            }
          };
          tmp.click();
        }
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        if (e.target.files.length > 0) {
          await importManualFiles(e.target.files, 'Momentos', '', true, app);
          render(container, app);
        }
      });
    }

    container.querySelectorAll('[data-gfilter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.gfilter;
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
      if (inp) {
        inp.focus();
        inp.setSelectionRange(searchPeople.length, searchPeople.length);
      }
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
        if (name && !customAlbums.includes(name)) {
          app.state.galleryAlbums.push(name);
          app.persist();
          app.toast(`Álbum "${name}" creado`);
        }
        app.closeModal();
        render(container, app);
      };
    });

    container.querySelectorAll('.gp-photo-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        const pho = filtered.find(p => p.id === tile.dataset.pid) || photos.find(p => p.id === tile.dataset.pid);
        if (pho) openPhotoModal(pho, filtered, container, app);
      });
    });
  }

  function openPhotoModal(photo, list, container, app) {
    const albums = app.state.galleryAlbums || ['Momentos', 'Personas', 'Familia', 'Amigas', 'Otros'];
    const pool = Array.isArray(list) && list.length > 0 ? list : [photo];
    let idx = Math.max(0, pool.findIndex(x => x.id === photo.id));

    const drawModal = () => {
      const curr = pool[idx] || photo;
      const isIdb = curr.source === 'idb';
      app.openModal(`
        <img src="${curr.src}" alt="${app.escapeHtml(curr.title)}" style="width:100%; max-height:330px; object-fit:contain; border-radius:12px; background:#0b0612; margin-bottom:10px;" />
        <div class="muted" style="font-size:0.8rem; margin-bottom:10px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <span>📁 ${app.escapeHtml(curr.bucket || 'Teléfono')} • 📅 ${app.escapeHtml(curr.dateTaken || '')}</span>
          <span>Foto ${idx + 1} de ${pool.length}</span>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Título del recuerdo</label>
            <input type="text" id="edit-pho-title" class="input" value="${app.escapeHtml(curr.title || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Álbum</label>
            <select id="edit-pho-album" class="select">
              ${Array.from(new Set([...albums, curr.album])).filter(Boolean).map(a => `
                <option value="${app.escapeHtml(a)}" ${a === curr.album ? 'selected' : ''}>${app.escapeHtml(a)}</option>
              `).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Personas o etiquetas</label>
          <input type="text" id="edit-pho-people" class="input" value="${app.escapeHtml(curr.people || '')}" placeholder="Ej. Mamá, Hermanas..." />
        </div>
        <label style="display:flex; align-items:center; gap:8px; margin-bottom:14px; cursor:pointer;">
          <input type="checkbox" id="edit-pho-imp" ${curr.important ? 'checked' : ''} /> Momento Importante ⭐
        </label>
        <div class="modal-actions" style="justify-content:space-between; flex-wrap:wrap;">
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn-secondary" id="pho-prev" ${idx === 0 ? 'disabled' : ''}>◀</button>
            <button type="button" class="btn-secondary" id="pho-next" ${idx >= pool.length - 1 ? 'disabled' : ''}>▶</button>
            ${isIdb ? '<button type="button" class="btn-danger-sm" id="pho-delete">Eliminar</button>' : ''}
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn-secondary" id="pho-close">Cerrar</button>
            <button type="button" class="btn-primary" id="pho-save">Guardar etiqueta</button>
          </div>
        </div>
      `);

      const prevBtn = document.getElementById('pho-prev');
      const nextBtn = document.getElementById('pho-next');
      if (prevBtn) prevBtn.onclick = () => { if (idx > 0) { idx--; drawModal(); } };
      if (nextBtn) nextBtn.onclick = () => { if (idx < pool.length - 1) { idx++; drawModal(); } };

      document.getElementById('pho-close').onclick = app.closeModal;
      document.getElementById('pho-save').onclick = async () => {
        const newTitle = document.getElementById('edit-pho-title').value.trim() || curr.title;
        const newAlbum = document.getElementById('edit-pho-album').value;
        const newPeople = document.getElementById('edit-pho-people').value.trim();
        const newImp = document.getElementById('edit-pho-imp').checked;

        curr.title = newTitle;
        curr.album = newAlbum;
        curr.people = newPeople;
        curr.important = newImp;

        if (isIdb) {
          await AleDB.idbPut('photos', curr);
        } else {
          if (!app.state.galleryMeta) app.state.galleryMeta = {};
          app.state.galleryMeta[curr.id] = {
            title: newTitle,
            album: newAlbum,
            people: newPeople,
            important: newImp
          };
          app.persist();
        }
        app.closeModal();
        app.toast('📸 Etiqueta guardada');
        render(container, app);
      };

      const delBtn = document.getElementById('pho-delete');
      if (delBtn && isIdb) {
        delBtn.onclick = async () => {
          await AleDB.idbDelete('photos', curr.id);
          app.closeModal();
          app.toast('Foto eliminada');
          render(container, app);
        };
      }
    };

    drawModal();
  }

  return { render, pickDailyMemory, getAllPhotos };
})();
