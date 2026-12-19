/* ==========================================================================
   Notes Ale — Reproductor de Música Local del Teléfono (Sin Subir Archivos)
   ========================================================================== */

const AleMusic = (() => {
  const audioEl = new Audio();
  audioEl.preload = 'metadata';

  let appRef = null;
  let containerRef = null;
  let tracks = [];
  let activeTab = 'all'; // 'all' | 'favs'
  let activeFolder = 'Todas';
  let searchQ = '';
  let currentTrackId = null;
  let isPlaying = false;
  let isLoading = false;
  let permState = null;
  let autoAskedAudio = false;
  let nativePosSec = 0;
  let nativeDurSec = 0;

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function getFavoritesSet() {
    const favs = (appRef && appRef.state && appRef.state.music && appRef.state.music.favorites) || [];
    return new Set(favs);
  }

  function getMusicCfg() {
    if (!appRef || !appRef.state) return { favorites: [], shuffle: false, repeat: 'all' };
    if (!appRef.state.music) appRef.state.music = { favorites: [], shuffle: false, repeat: 'all' };
    return appRef.state.music;
  }

  function getFilteredTracks() {
    const favs = getFavoritesSet();
    return tracks.filter(t => {
      if (activeTab === 'favs' && !favs.has(t.id)) return false;
      if (activeFolder !== 'Todas' && t.folder !== activeFolder) return false;
      if (searchQ.trim()) {
        const q = searchQ.toLowerCase();
        const hay = `${t.title || ''} ${t.artist || ''} ${t.album || ''} ${t.folder || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getCurrentTrack() {
    return tracks.find(t => t.id === currentTrackId) || null;
  }

  function updateMediaSession(track) {
    if (!('mediaSession' in navigator) || !track) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title || 'Canción',
        artist: track.artist || 'Notes Ale',
        album: track.album || track.folder || 'Mi Teléfono',
        artwork: [
          { src: './assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: './assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => togglePlay());
      navigator.mediaSession.setActionHandler('pause', () => togglePlay());
      navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => playNext(false));
    } catch (_) {}
  }

  function updateMiniPlayerUI() {
    const mini = document.getElementById('global-mini-player');
    if (!mini) return;
    const track = getCurrentTrack();
    const inMusicSection = Boolean(containerRef && document.getElementById('music-player-root'));

    if (!track || inMusicSection) {
      mini.classList.add('hidden');
      return;
    }

    mini.classList.remove('hidden');
    const titleEl = document.getElementById('mini-mp-title');
    const subEl = document.getElementById('mini-mp-sub');
    const playBtn = document.getElementById('mini-mp-play');
    if (titleEl) titleEl.textContent = track.title;
    if (subEl) subEl.textContent = `${track.artist} • ${track.folder || 'Música'}`;
    if (playBtn) playBtn.textContent = isPlaying ? '⏸️' : '▶️';
  }

  function updateProgressDOM() {
    const useNative = AleDeviceMedia.hasNativeAudioService();
    const cur = useNative ? nativePosSec : (audioEl.currentTime || 0);
    const dur = useNative
      ? (nativeDurSec > 0 ? nativeDurSec : ((getCurrentTrack()?.durationMs || 0) / 1000))
      : (isFinite(audioEl.duration) && audioEl.duration > 0
        ? audioEl.duration
        : ((getCurrentTrack()?.durationMs || 0) / 1000));

    const curEl = document.getElementById('mp-time-cur');
    const durEl = document.getElementById('mp-time-dur');
    const rangeEl = document.getElementById('mp-seek');
    if (curEl) curEl.textContent = formatTime(cur);
    if (durEl) durEl.textContent = formatTime(dur);
    if (rangeEl && dur > 0) {
      rangeEl.max = Math.floor(dur);
      rangeEl.value = Math.min(Math.floor(cur), Math.floor(dur));
    }
  }

  function syncPlayStateDOM() {
    const playBtn = document.getElementById('mp-btn-play');
    const discEl = document.getElementById('mp-disc');
    if (playBtn) playBtn.textContent = isPlaying ? '⏸️' : '▶️';
    if (discEl) discEl.classList.toggle('is-spinning', isPlaying);

    document.querySelectorAll('.music-track-row').forEach(row => {
      const active = row.dataset.tid === currentTrackId;
      row.classList.toggle('is-active', active);
      row.classList.toggle('is-playing', active && isPlaying);
    });

    updateMiniPlayerUI();
    updateMediaSession(getCurrentTrack());
  }

  function applyNativeState(st) {
    if (!st) return;
    const prevTrack = currentTrackId;
    if (st.trackId) currentTrackId = st.trackId;
    isPlaying = Boolean(st.isPlaying);
    nativePosSec = Math.floor(Number(st.positionMs || 0) / 1000);
    nativeDurSec = Math.floor(Number(st.durationMs || 0) / 1000);
    if (prevTrack !== currentTrackId && containerRef && document.getElementById('music-player-root')) {
      render(containerRef, appRef);
    } else {
      syncPlayStateDOM();
      updateProgressDOM();
    }
  }

  async function playTrack(track) {
    if (!track) return;
    currentTrackId = track.id;

    if (AleDeviceMedia.hasNativeAudioService()) {
      const cfg = getMusicCfg();
      const list = getFilteredTracks().length > 0 ? getFilteredTracks() : tracks;
      const idx = Math.max(0, list.findIndex(t => t.id === track.id));
      const payload = list.map(t => ({
        id: t.id,
        title: t.title,
        artist: t.artist,
        album: t.album,
        folder: t.folder,
        contentUri: t.contentUri || '',
        path: t.path || '',
        durationMs: t.durationMs || 0
      }));
      const st = await AleDeviceMedia.nativePlayQueue(payload, idx, Boolean(cfg.shuffle), cfg.repeat || 'all');
      isPlaying = true;
      if (st) applyNativeState(st);
      if (containerRef && document.getElementById('music-player-root')) {
        render(containerRef, appRef);
      } else {
        syncPlayStateDOM();
      }
      return;
    }

    if (!track.src) return;
    try {
      audioEl.pause();
      audioEl.src = track.src;
      audioEl.dataset.fallbackTried = '0';
      await audioEl.play();
      isPlaying = true;
    } catch (err) {
      if (track.fallbackSrc && audioEl.dataset.fallbackTried !== '1') {
        audioEl.dataset.fallbackTried = '1';
        audioEl.src = track.fallbackSrc;
        try {
          await audioEl.play();
          isPlaying = true;
        } catch (err2) {
          isPlaying = false;
          if (appRef) appRef.toast('No se pudo reproducir esta pista.');
        }
      } else {
        isPlaying = false;
        if (appRef) appRef.toast('No se pudo abrir esta pista de audio.');
      }
    }

    if (containerRef && document.getElementById('music-player-root')) {
      render(containerRef, appRef);
    } else {
      syncPlayStateDOM();
    }
  }

  async function togglePlay() {
    if (!currentTrackId) {
      const list = getFilteredTracks();
      if (list.length > 0) {
        await playTrack(list[0]);
      } else if (appRef) {
        appRef.toast('Primero carga las canciones de tu teléfono o carpeta.');
      }
      return;
    }
    if (AleDeviceMedia.hasNativeAudioService()) {
      const st = await AleDeviceMedia.nativeTogglePlay();
      if (st) applyNativeState(st);
      return;
    }
    if (audioEl.paused) {
      try {
        await audioEl.play();
        isPlaying = true;
      } catch (_) {
        isPlaying = false;
      }
    } else {
      audioEl.pause();
      isPlaying = false;
    }
    syncPlayStateDOM();
  }

  function playNext(autoEnded = false) {
    if (AleDeviceMedia.hasNativeAudioService() && !autoEnded) {
      AleDeviceMedia.nativeNext().then(st => { if (st) applyNativeState(st); });
      return;
    }
    const cfg = getMusicCfg();
    const list = getFilteredTracks().length > 0 ? getFilteredTracks() : tracks;
    if (list.length === 0) return;

    if (autoEnded && cfg.repeat === 'one' && currentTrackId) {
      audioEl.currentTime = 0;
      audioEl.play().then(() => { isPlaying = true; syncPlayStateDOM(); }).catch(() => {});
      return;
    }

    if (cfg.shuffle && list.length > 1) {
      const pool = list.filter(t => t.id !== currentTrackId);
      const next = pool[Math.floor(Math.random() * pool.length)] || list[0];
      playTrack(next);
      return;
    }

    const idx = list.findIndex(t => t.id === currentTrackId);
    if (idx === -1) {
      playTrack(list[0]);
      return;
    }
    if (idx + 1 < list.length) {
      playTrack(list[idx + 1]);
    } else if (cfg.repeat === 'all' || !autoEnded) {
      playTrack(list[0]);
    } else {
      isPlaying = false;
      syncPlayStateDOM();
    }
  }

  function playPrev() {
    if (AleDeviceMedia.hasNativeAudioService()) {
      AleDeviceMedia.nativePrev().then(st => { if (st) applyNativeState(st); });
      return;
    }
    if (audioEl.currentTime > 4) {
      audioEl.currentTime = 0;
      updateProgressDOM();
      return;
    }
    const list = getFilteredTracks().length > 0 ? getFilteredTracks() : tracks;
    if (list.length === 0) return;
    const idx = list.findIndex(t => t.id === currentTrackId);
    const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
    playTrack(list[prevIdx]);
  }

  function pauseForAlarm() {
    if (AleDeviceMedia.hasNativeAudioService()) {
      AleDeviceMedia.nativePause().then(st => { if (st) applyNativeState(st); });
    }
    if (!audioEl.paused) {
      audioEl.pause();
      isPlaying = false;
      syncPlayStateDOM();
    }
  }

  function init(app) {
    appRef = app;
    AleDeviceMedia.onNativeMusicState(applyNativeState);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && AleDeviceMedia.hasNativeAudioService()) {
        AleDeviceMedia.nativeGetState().then(st => { if (st && st.hasTrack) applyNativeState(st); });
      }
    });
    audioEl.addEventListener('timeupdate', updateProgressDOM);
    audioEl.addEventListener('loadedmetadata', updateProgressDOM);
    audioEl.addEventListener('ended', () => playNext(true));
    audioEl.addEventListener('play', () => { isPlaying = true; syncPlayStateDOM(); });
    audioEl.addEventListener('pause', () => { isPlaying = false; syncPlayStateDOM(); });
    audioEl.addEventListener('error', () => {
      const tr = getCurrentTrack();
      if (tr && tr.fallbackSrc && audioEl.dataset.fallbackTried !== '1') {
        audioEl.dataset.fallbackTried = '1';
        audioEl.src = tr.fallbackSrc;
        audioEl.play().catch(() => {});
      }
    });

    const miniPlay = document.getElementById('mini-mp-play');
    const miniNext = document.getElementById('mini-mp-next');
    const miniOpen = document.getElementById('mini-mp-open');
    if (miniPlay) miniPlay.addEventListener('click', togglePlay);
    if (miniNext) miniNext.addEventListener('click', () => playNext(false));
    if (miniOpen) miniOpen.addEventListener('click', () => appRef && appRef.navigate('music'));
  }

  async function refreshTracksList(askPermIfNeeded = false) {
    isLoading = true;
    try {
      if (AleDeviceMedia.hasNativePlugin()) {
        permState = await AleDeviceMedia.checkPermissions('audio');
        if (!permState.audio && askPermIfNeeded) {
          permState = await AleDeviceMedia.ensurePermission('audio');
        }
        if (permState.audio || permState.granted) {
          const res = await AleDeviceMedia.fetchDeviceTracks(0, 800);
          tracks = res.items || [];
        }
      } else {
        tracks = AleDeviceMedia.getWebTracks();
      }
    } catch (e) {
      console.warn('Error cargando música local:', e);
    }
    isLoading = false;
  }

  async function render(container, app) {
    appRef = app;
    containerRef = container;

    if (tracks.length === 0) {
      const askNow = AleDeviceMedia.hasNativePlugin() && !autoAskedAudio;
      if (askNow) autoAskedAudio = true;
      await refreshTracksList(askNow);
    }

    const cfg = getMusicCfg();
    const favs = getFavoritesSet();
    const current = getCurrentTrack();
    const filtered = getFilteredTracks();
    const folders = ['Todas', ...Array.from(new Set(tracks.map(t => t.folder).filter(Boolean))).sort()];
    const hasNative = AleDeviceMedia.hasNativePlugin();
    const needsNativePerm = hasNative && !(permState && (permState.audio || permState.granted));
    const isNativeWithoutApk = AleDeviceMedia.isNativeCap() && !hasNative;

    const repeatIcon = cfg.repeat === 'one' ? '🔂 Repetir 1' : (cfg.repeat === 'all' ? '🔁 Repetir todo' : '➡️ Sin repetir');

    container.innerHTML = `
      <div id="music-player-root">
        <!-- Reproductor Principal -->
        <div class="card music-hero-card" style="margin-bottom:20px;">
          <div class="music-player-layout">
            <div class="music-disc-wrap">
              <div id="mp-disc" class="music-disc ${isPlaying ? 'is-spinning' : ''}">
                <div class="music-disc-center">🎵</div>
              </div>
            </div>

            <div class="music-controls-col">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                <div style="min-width:0;">
                  <span class="character-tag" style="margin-bottom:6px;">🎧 Reproduciendo desde tu dispositivo</span>
                  <h3 class="music-now-title">${app.escapeHtml(current ? current.title : 'Elige una canción de tu teléfono')}</h3>
                  <p class="muted" style="font-size:0.9rem;">
                    ${current ? `${app.escapeHtml(current.artist)} • 📁 ${app.escapeHtml(current.folder || 'Música')}` : 'Sin subir archivos: se reproduce directo de tu almacenamiento'}
                  </p>
                </div>
                ${current ? `
                  <button type="button" class="btn-secondary" id="mp-fav-current" title="Favorita">
                    ${favs.has(current.id) ? '⭐' : '☆'}
                  </button>
                ` : ''}
              </div>

              <div class="music-progress-wrap">
                <span id="mp-time-cur" class="music-time">00:00</span>
                <input type="range" id="mp-seek" class="music-seek" min="0" max="100" value="0" />
                <span id="mp-time-dur" class="music-time">${current && current.durationMs ? formatTime(current.durationMs / 1000) : '00:00'}</span>
              </div>

              <div class="music-btn-row">
                <button type="button" class="btn-chip ${cfg.shuffle ? 'active-chip' : ''}" id="mp-btn-shuffle" title="Aleatorio">🔀 Aleatorio</button>
                <button type="button" class="music-ctrl-btn" id="mp-btn-prev" aria-label="Anterior">⏮️</button>
                <button type="button" class="music-play-btn" id="mp-btn-play" aria-label="Reproducir o pausar">${isPlaying ? '⏸️' : '▶️'}</button>
                <button type="button" class="music-ctrl-btn" id="mp-btn-next" aria-label="Siguiente">⏭️</button>
                <button type="button" class="btn-chip ${cfg.repeat !== 'off' ? 'active-chip' : ''}" id="mp-btn-repeat">${repeatIcon}</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Conector de Música Local (Android Permiso / Web Carpeta) -->
        ${isNativeWithoutApk ? `
          <div class="card" style="margin-bottom:20px; border-color:rgba(244,143,177,0.5);">
            <h3 class="card-title">📲 Actualización de APK necesaria para leer música del teléfono</h3>
            <p class="muted" style="margin:8px 0 12px; line-height:1.5;">
              Para leer todas tus canciones del teléfono automáticamente sin subirlas, instala la nueva versión <strong>notes-ale.apk (v2.0.0)</strong>.
            </p>
            <a href="descargar.html" class="btn-primary" style="display:inline-block; text-decoration:none;">📲 Descargar nuevo APK</a>
          </div>
        ` : needsNativePerm ? `
          <div class="card" style="margin-bottom:20px; text-align:center;">
            <h3 class="card-title" style="margin-bottom:8px;">🎵 Escucha la música guardada en tu teléfono</h3>
            <p class="muted" style="margin-bottom:14px; line-height:1.5;">
              Notes Ale leerá tus canciones MP3, M4A, WAV u otros audios directo de tu celular, sin subir ni duplicar archivos.
            </p>
            <button type="button" class="btn-primary" id="mp-grant-native">🔓 Permitir acceso a mi música</button>
          </div>
        ` : !hasNative ? `
          <div class="card" style="margin-bottom:20px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
              <div>
                <h3 class="card-title">📂 Música de tu Dispositivo (sin subir archivos)</h3>
                <p class="muted" style="font-size:0.86rem; margin-top:4px;">
                  En navegador web, selecciona tu carpeta de Música o archivos y se reproducen al instante directo desde tu dispositivo.
                </p>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn-primary" id="mp-pick-folder">📂 Elegir Carpeta de Música</button>
                <button type="button" class="btn-secondary" id="mp-pick-files">🎵 Elegir Canciones</button>
                <input type="file" id="mp-input-dir" webkitdirectory multiple accept="audio/*" class="hidden" />
                <input type="file" id="mp-input-files" multiple accept="audio/*" class="hidden" />
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Lista de Canciones -->
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap;">
            <h3 class="card-title">🎶 Canciones del Teléfono (${filtered.length})</h3>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <input type="search" id="mp-search" class="input" style="max-width:210px;" placeholder="Buscar canción o artista..." value="${app.escapeHtml(searchQ)}" />
              <select id="mp-folder-filter" class="select" style="width:auto; max-width:170px;">
                ${folders.map(f => `<option value="${app.escapeHtml(f)}" ${f === activeFolder ? 'selected' : ''}>📁 ${app.escapeHtml(f)}</option>`).join('')}
              </select>
              ${hasNative && !needsNativePerm ? '<button type="button" class="btn-secondary" id="mp-rescan">🔄 Actualizar</button>' : ''}
            </div>
          </div>

          <div class="pill-tabs">
            <button type="button" class="pill-tab ${activeTab === 'all' ? 'active' : ''}" data-mtab="all">🎵 Todas (${tracks.length})</button>
            <button type="button" class="pill-tab ${activeTab === 'favs' ? 'active' : ''}" data-mtab="favs">⭐ Favoritas (${tracks.filter(t => favs.has(t.id)).length})</button>
          </div>

          ${isLoading ? '<p class="muted">Buscando música en el dispositivo...</p>' : filtered.length === 0 ? `
            <p class="muted" style="line-height:1.5;">
              ${tracks.length === 0
                ? 'Aún no hay canciones cargadas. Toca el botón de arriba para mostrar tu música almacenada.'
                : 'Ninguna canción coincide con tu filtro actual.'}
            </p>
          ` : `
            <div class="music-track-list">
              ${filtered.map((t, i) => {
                const isAct = t.id === currentTrackId;
                return `
                  <div class="music-track-row ${isAct ? 'is-active' : ''} ${isAct && isPlaying ? 'is-playing' : ''}" data-tid="${app.escapeHtml(t.id)}">
                    <div class="music-track-num">${isAct && isPlaying ? '🔊' : (i + 1)}</div>
                    <div class="music-track-info">
                      <div class="music-track-title">${app.escapeHtml(t.title)}</div>
                      <div class="music-track-meta">${app.escapeHtml(t.artist)} • 📁 ${app.escapeHtml(t.folder || 'Música')}</div>
                    </div>
                    <div class="music-track-right">
                      <span class="muted" style="font-size:0.78rem;">${t.durationMs ? formatTime(t.durationMs / 1000) : ''}</span>
                      <button type="button" class="btn-secondary mp-row-fav" data-favid="${app.escapeHtml(t.id)}" title="Favorita" style="padding:4px 9px;">
                        ${favs.has(t.id) ? '⭐' : '☆'}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    `;

    updateMiniPlayerUI();
    updateProgressDOM();

    // Eventos del reproductor
    container.querySelector('#mp-btn-play').addEventListener('click', togglePlay);
    container.querySelector('#mp-btn-next').addEventListener('click', () => playNext(false));
    container.querySelector('#mp-btn-prev').addEventListener('click', playPrev);

    container.querySelector('#mp-btn-shuffle').addEventListener('click', () => {
      cfg.shuffle = !cfg.shuffle;
      app.persist();
      AleDeviceMedia.nativeSetOptions(Boolean(cfg.shuffle), cfg.repeat || 'all');
      render(container, app);
    });

    container.querySelector('#mp-btn-repeat').addEventListener('click', () => {
      const order = ['all', 'one', 'off'];
      cfg.repeat = order[(order.indexOf(cfg.repeat) + 1) % order.length];
      app.persist();
      AleDeviceMedia.nativeSetOptions(Boolean(cfg.shuffle), cfg.repeat || 'all');
      render(container, app);
    });

    const seekEl = container.querySelector('#mp-seek');
    if (seekEl) {
      seekEl.addEventListener('input', (e) => {
        const sec = Number(e.target.value || 0);
        if (AleDeviceMedia.hasNativeAudioService()) {
          nativePosSec = sec;
          AleDeviceMedia.nativeSeek(sec * 1000);
          updateProgressDOM();
        } else if (audioEl.src) {
          audioEl.currentTime = sec;
          updateProgressDOM();
        }
      });
    }

    const favCurrentBtn = container.querySelector('#mp-fav-current');
    if (favCurrentBtn && current) {
      favCurrentBtn.addEventListener('click', () => {
        toggleFavorite(current.id, app);
        render(container, app);
      });
    }

    // Permiso Android nativo
    const grantBtn = container.querySelector('#mp-grant-native');
    if (grantBtn) {
      grantBtn.addEventListener('click', async () => {
        await refreshTracksList(true);
        if (permState && (permState.audio || permState.granted)) {
          app.toast(`🎵 ${tracks.length} canciones cargadas del teléfono`);
        } else {
          app.toast('Activa el permiso de música/audio para ver tus canciones');
        }
        render(container, app);
      });
    }

    const rescanBtn = container.querySelector('#mp-rescan');
    if (rescanBtn) {
      rescanBtn.addEventListener('click', async () => {
        await refreshTracksList(true);
        app.toast(`🔄 ${tracks.length} canciones encontradas`);
        render(container, app);
      });
    }

    // Selector Web / PC
    const pickFolderBtn = container.querySelector('#mp-pick-folder');
    const pickFilesBtn = container.querySelector('#mp-pick-files');
    const dirInput = container.querySelector('#mp-input-dir');
    const filesInput = container.querySelector('#mp-input-files');

    if (pickFolderBtn) {
      pickFolderBtn.addEventListener('click', async () => {
        try {
          const picked = await AleDeviceMedia.pickWebDirectory('audio');
          if (picked !== null) {
            tracks = picked;
            app.toast(`🎵 ${tracks.length} canciones listas para reproducir`);
            render(container, app);
            return;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
        if (dirInput) dirInput.click();
      });
    }
    if (pickFilesBtn && filesInput) {
      pickFilesBtn.addEventListener('click', () => filesInput.click());
    }
    if (dirInput) {
      dirInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          tracks = AleDeviceMedia.loadWebFileList(e.target.files, 'audio');
          app.toast(`🎵 ${tracks.length} canciones listas`);
          render(container, app);
        }
      });
    }
    if (filesInput) {
      filesInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          tracks = AleDeviceMedia.loadWebFileList(e.target.files, 'audio');
          app.toast(`🎵 ${tracks.length} canciones listas`);
          render(container, app);
        }
      });
    }

    // Filtros y lista
    container.querySelectorAll('[data-mtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.mtab;
        render(container, app);
      });
    });

    container.querySelector('#mp-folder-filter').addEventListener('change', (e) => {
      activeFolder = e.target.value;
      render(container, app);
    });

    container.querySelector('#mp-search').addEventListener('input', (e) => {
      searchQ = e.target.value;
      render(container, app);
      const inp = container.querySelector('#mp-search');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(searchQ.length, searchQ.length);
      }
    });

    container.querySelectorAll('.mp-row-fav').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(btn.dataset.favid, app);
        render(container, app);
      });
    });

    container.querySelectorAll('.music-track-row').forEach(row => {
      row.addEventListener('click', () => {
        const t = tracks.find(x => x.id === row.dataset.tid);
        if (t) playTrack(t);
      });
    });
  }

  function toggleFavorite(trackId, app) {
    const cfg = getMusicCfg();
    const idx = cfg.favorites.indexOf(trackId);
    if (idx === -1) cfg.favorites.push(trackId);
    else cfg.favorites.splice(idx, 1);
    app.persist();
  }

  return {
    init,
    render,
    pauseForAlarm,
    updateMiniPlayerUI
  };
})();
