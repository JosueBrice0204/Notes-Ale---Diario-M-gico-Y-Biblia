/* ==========================================================================
   Notes Ale — Puente de Fotos y Música del Dispositivo (Android MediaStore + Web)
   ========================================================================== */

const AleDeviceMedia = (() => {
  let cachedPhotos = [];
  let photosTotal = 0;
  let photosHasMore = false;
  let photosGranted = false;

  let cachedTracks = [];
  let tracksTotal = 0;
  let tracksHasMore = false;
  let tracksGranted = false;

  let webPhotos = [];
  let webTracks = [];

  const MONTHS_ES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  function isNativeCap() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  function hasNativePlugin() {
    return Boolean(isNativeCap() && window.Capacitor.Plugins && window.Capacitor.Plugins.DeviceMedia);
  }

  function convertSrc(uriOrPath) {
    if (!uriOrPath) return '';
    if (window.Capacitor && typeof window.Capacitor.convertFileSrc === 'function') {
      return window.Capacitor.convertFileSrc(uriOrPath);
    }
    return uriOrPath;
  }

  function formatDateInfo(ms) {
    const d = ms ? new Date(ms) : new Date();
    if (isNaN(d.getTime())) {
      const iso = AleDB.todayISO();
      return { dateTaken: iso, monthKey: iso.slice(0, 7), monthLabel: 'Recientes' };
    }
    const y = d.getFullYear();
    const m = d.getMonth();
    const day = String(d.getDate()).padStart(2, '0');
    const mm = String(m + 1).padStart(2, '0');
    return {
      dateTaken: `${y}-${mm}-${day}`,
      monthKey: `${y}-${mm}`,
      monthLabel: `${MONTHS_ES[m]} ${y}`
    };
  }

  function normalizeDevicePhoto(raw) {
    const dt = formatDateInfo(raw.dateMs);
    const primary = convertSrc(raw.contentUri || (raw.path ? 'file://' + raw.path : ''));
    const fallback = raw.path ? convertSrc('file://' + raw.path) : '';
    const baseTitle = (raw.name || 'Foto').replace(/\.[^.]+$/, '');
    return {
      id: raw.id,
      mediaId: raw.mediaId,
      title: baseTitle,
      name: raw.name || baseTitle,
      bucket: raw.bucket || 'Teléfono',
      dateMs: raw.dateMs || 0,
      dateTaken: dt.dateTaken,
      monthKey: dt.monthKey,
      monthLabel: dt.monthLabel,
      src: primary,
      dataUrl: primary,
      fallbackSrc: fallback && fallback !== primary ? fallback : '',
      source: 'device'
    };
  }

  function normalizeDeviceTrack(raw) {
    const primary = convertSrc(raw.contentUri || (raw.path ? 'file://' + raw.path : ''));
    const fallback = raw.path ? convertSrc('file://' + raw.path) : '';
    return {
      id: raw.id,
      mediaId: raw.mediaId,
      title: raw.title || (raw.name || 'Canción').replace(/\.[^.]+$/, ''),
      artist: raw.artist || 'Artista desconocido',
      album: raw.album || raw.folder || 'Música',
      folder: raw.folder || 'Música',
      durationMs: Number(raw.durationMs || 0),
      name: raw.name || '',
      contentUri: raw.contentUri || '',
      path: raw.path || '',
      src: primary,
      fallbackSrc: fallback && fallback !== primary ? fallback : '',
      dateMs: raw.dateMs || 0,
      source: 'device'
    };
  }

  async function checkPermissions(type = 'all') {
    if (!hasNativePlugin()) {
      return { granted: false, images: false, audio: false, webMode: true, nativeNeedsApk: isNativeCap() };
    }
    try {
      return await window.Capacitor.Plugins.DeviceMedia.checkMediaPermissions({ type });
    } catch (_) {
      return { granted: false, images: false, audio: false };
    }
  }

  async function ensurePermission(type = 'all') {
    if (!hasNativePlugin()) {
      return { granted: false, images: false, audio: false, webMode: true, nativeNeedsApk: isNativeCap() };
    }
    try {
      return await window.Capacitor.Plugins.DeviceMedia.ensurePermission({ type });
    } catch (e) {
      console.warn('Error solicitando permisos multimedia:', e);
      return { granted: false, images: false, audio: false };
    }
  }

  async function fetchDevicePhotos(offset = 0, limit = 180) {
    if (!hasNativePlugin()) {
      return { granted: false, items: [], total: 0, hasMore: false };
    }
    const res = await window.Capacitor.Plugins.DeviceMedia.getPhotos({ offset, limit });
    photosGranted = Boolean(res && res.granted);
    photosTotal = Number((res && res.total) || 0);
    photosHasMore = Boolean(res && res.hasMore);
    const normalized = ((res && res.items) || []).map(normalizeDevicePhoto);
    if (offset === 0) {
      cachedPhotos = normalized;
    } else {
      const seen = new Set(cachedPhotos.map(x => x.id));
      normalized.forEach(item => {
        if (!seen.has(item.id)) cachedPhotos.push(item);
      });
    }
    return {
      granted: photosGranted,
      items: cachedPhotos,
      total: photosTotal,
      hasMore: photosHasMore
    };
  }

  async function fetchDeviceTracks(offset = 0, limit = 600) {
    if (!hasNativePlugin()) {
      return { granted: false, items: [], total: 0, hasMore: false };
    }
    const res = await window.Capacitor.Plugins.DeviceMedia.getAudioTracks({ offset, limit });
    tracksGranted = Boolean(res && res.granted);
    tracksTotal = Number((res && res.total) || 0);
    tracksHasMore = Boolean(res && res.hasMore);
    const normalized = ((res && res.items) || []).map(normalizeDeviceTrack);
    if (offset === 0) {
      cachedTracks = normalized;
    } else {
      const seen = new Set(cachedTracks.map(x => x.id));
      normalized.forEach(item => {
        if (!seen.has(item.id)) cachedTracks.push(item);
      });
    }
    return {
      granted: tracksGranted,
      items: cachedTracks,
      total: tracksTotal,
      hasMore: tracksHasMore
    };
  }

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    return /\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(file.name || '');
  }

  function isAudioFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('audio/')) return true;
    return /\.(mp3|m4a|aac|wav|ogg|flac|opus|wma)$/i.test(file.name || '');
  }

  async function walkDirectory(dirHandle, folderLabel, kind, out, maxItems = 1500) {
    for await (const entry of dirHandle.values()) {
      if (out.length >= maxItems) break;
      if (entry.name.startsWith('.')) continue;
      if (entry.kind === 'directory') {
        await walkDirectory(entry, entry.name, kind, out, maxItems);
      } else if (entry.kind === 'file') {
        const file = await entry.getFile();
        if (kind === 'photos' && isImageFile(file)) {
          out.push({ file, folder: folderLabel || dirHandle.name || 'Carpeta' });
        } else if (kind === 'audio' && isAudioFile(file)) {
          out.push({ file, folder: folderLabel || dirHandle.name || 'Música' });
        }
      }
    }
  }

  function setWebPhotosFromEntries(entries) {
    webPhotos.forEach(p => { if (p._objUrl) URL.revokeObjectURL(p._objUrl); });
    webPhotos = entries.map((entry, idx) => {
      const f = entry.file || entry;
      const folder = entry.folder || (f.webkitRelativePath ? f.webkitRelativePath.split('/').slice(-2, -1)[0] : 'Dispositivo') || 'Dispositivo';
      const url = URL.createObjectURL(f);
      const dt = formatDateInfo(f.lastModified || Date.now());
      const baseTitle = (f.name || `Foto ${idx + 1}`).replace(/\.[^.]+$/, '');
      return {
        id: `webimg-${f.name}-${f.size}-${f.lastModified || idx}`,
        title: baseTitle,
        name: f.name,
        bucket: folder,
        dateMs: f.lastModified || Date.now(),
        dateTaken: dt.dateTaken,
        monthKey: dt.monthKey,
        monthLabel: dt.monthLabel,
        src: url,
        dataUrl: url,
        _objUrl: url,
        source: 'web-local'
      };
    });
    webPhotos.sort((a, b) => (b.dateMs || 0) - (a.dateMs || 0));
    return webPhotos;
  }

  function setWebTracksFromEntries(entries) {
    webTracks.forEach(t => { if (t._objUrl) URL.revokeObjectURL(t._objUrl); });
    webTracks = entries.map((entry, idx) => {
      const f = entry.file || entry;
      const folder = entry.folder || (f.webkitRelativePath ? f.webkitRelativePath.split('/').slice(-2, -1)[0] : 'Carpeta local') || 'Carpeta local';
      const url = URL.createObjectURL(f);
      const rawName = (f.name || `Canción ${idx + 1}`).replace(/\.[^.]+$/, '');
      let artist = 'Música local';
      let title = rawName;
      if (rawName.includes(' - ')) {
        const parts = rawName.split(' - ');
        artist = parts[0].trim() || artist;
        title = parts.slice(1).join(' - ').trim() || rawName;
      }
      return {
        id: `webaud-${f.name}-${f.size}-${f.lastModified || idx}`,
        title,
        artist,
        album: folder,
        folder,
        durationMs: 0,
        name: f.name,
        src: url,
        _objUrl: url,
        dateMs: f.lastModified || Date.now(),
        source: 'web-local'
      };
    });
    webTracks.sort((a, b) => a.title.localeCompare(b.title));
    return webTracks;
  }

  async function pickWebDirectory(kind) {
    if (typeof window.showDirectoryPicker === 'function') {
      const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
      const collected = [];
      await walkDirectory(dirHandle, dirHandle.name, kind, collected);
      return kind === 'photos'
        ? setWebPhotosFromEntries(collected)
        : setWebTracksFromEntries(collected);
    }
    return null;
  }

  function loadWebFileList(fileList, kind) {
    const arr = Array.from(fileList || []);
    if (kind === 'photos') {
      const valid = arr.filter(isImageFile).map(f => ({ file: f }));
      return setWebPhotosFromEntries(valid);
    }
    const valid = arr.filter(isAudioFile).map(f => ({ file: f }));
    return setWebTracksFromEntries(valid);
  }

  function hasNativeAudioService() {
    return Boolean(hasNativePlugin() && typeof window.Capacitor.Plugins.DeviceMedia.playTrack === 'function');
  }

  async function nativePlayQueue(tracks, index, shuffle, repeat) {
    if (!hasNativeAudioService()) return null;
    try {
      return await window.Capacitor.Plugins.DeviceMedia.playTrack({ tracks, index, shuffle, repeat });
    } catch (_) { return null; }
  }

  async function nativeTogglePlay() {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.togglePlayPause(); } catch (_) { return null; }
  }

  async function nativePause() {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.pausePlayback(); } catch (_) { return null; }
  }

  async function nativeNext() {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.nextTrack(); } catch (_) { return null; }
  }

  async function nativePrev() {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.prevTrack(); } catch (_) { return null; }
  }

  async function nativeSeek(positionMs) {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.seekTo({ positionMs: Math.round(positionMs) }); } catch (_) { return null; }
  }

  async function nativeSetOptions(shuffle, repeat) {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.setPlaybackOptions({ shuffle, repeat }); } catch (_) { return null; }
  }

  async function nativeGetState() {
    if (!hasNativeAudioService()) return null;
    try { return await window.Capacitor.Plugins.DeviceMedia.getPlaybackState(); } catch (_) { return null; }
  }

  function onNativeMusicState(cb) {
    if (!hasNativePlugin() || typeof window.Capacitor.Plugins.DeviceMedia.addListener !== 'function') return;
    try {
      window.Capacitor.Plugins.DeviceMedia.addListener('musicState', cb);
    } catch (_) {}
  }

  async function saveNativeBackup(filename, content) {
    if (!hasNativePlugin() || typeof window.Capacitor.Plugins.DeviceMedia.saveBackupFile !== 'function') {
      return null;
    }
    try {
      return await window.Capacitor.Plugins.DeviceMedia.saveBackupFile({ filename, content });
    } catch (_) {
      return null;
    }
  }

  return {
    isNativeCap,
    hasNativePlugin,
    hasNativeAudioService,
    saveNativeBackup,
    formatDateInfo,
    checkPermissions,
    ensurePermission,
    fetchDevicePhotos,
    fetchDeviceTracks,
    pickWebDirectory,
    loadWebFileList,
    nativePlayQueue,
    nativeTogglePlay,
    nativePause,
    nativeNext,
    nativePrev,
    nativeSeek,
    nativeSetOptions,
    nativeGetState,
    onNativeMusicState,
    getCachedPhotos: () => cachedPhotos,
    getPhotosStats: () => ({ granted: photosGranted, total: photosTotal, hasMore: photosHasMore }),
    getCachedTracks: () => cachedTracks,
    getTracksStats: () => ({ granted: tracksGranted, total: tracksTotal, hasMore: tracksHasMore }),
    getWebPhotos: () => webPhotos,
    getWebTracks: () => webTracks
  };
})();
