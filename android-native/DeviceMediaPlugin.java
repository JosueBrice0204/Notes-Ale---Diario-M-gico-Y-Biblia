package com.notesale.app;

import android.Manifest;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.IBinder;
import android.provider.MediaStore;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "DeviceMedia",
    permissions = {
        @Permission(alias = "images33", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
        @Permission(alias = "audio33", strings = { Manifest.permission.READ_MEDIA_AUDIO }),
        @Permission(alias = "legacyStorage", strings = { Manifest.permission.READ_EXTERNAL_STORAGE })
    }
)
public class DeviceMediaPlugin extends Plugin {

    private MusicPlayerService musicService = null;
    private boolean serviceBound = false;
    private final List<Runnable> pendingOps = new ArrayList<>();

    private final ServiceConnection serviceConn = new ServiceConnection() {
        @Override
        public void onServiceConnected(ComponentName name, IBinder binder) {
            MusicPlayerService.LocalBinder b = (MusicPlayerService.LocalBinder) binder;
            musicService = b.getService();
            serviceBound = true;
            musicService.setListener(() -> notifyListeners("musicState", buildMusicStateObj()));
            List<Runnable> copy;
            synchronized (pendingOps) {
                copy = new ArrayList<>(pendingOps);
                pendingOps.clear();
            }
            for (Runnable r : copy) {
                r.run();
            }
        }

        @Override
        public void onServiceDisconnected(ComponentName name) {
            serviceBound = false;
            musicService = null;
        }
    };

    private void ensureMusicService(Runnable action) {
        if (serviceBound && musicService != null) {
            action.run();
            return;
        }
        synchronized (pendingOps) {
            pendingOps.add(action);
        }
        Context ctx = getContext();
        if (ctx != null) {
            Intent intent = new Intent(ctx, MusicPlayerService.class);
            try {
                ctx.startService(intent);
            } catch (Exception ignored) {}
            ctx.bindService(intent, serviceConn, Context.BIND_AUTO_CREATE);
        }
    }

    private JSObject buildMusicStateObj() {
        JSObject obj = new JSObject();
        if (musicService == null) {
            obj.put("hasTrack", false);
            obj.put("isPlaying", false);
            obj.put("positionMs", 0);
            obj.put("durationMs", 0);
            return obj;
        }
        MusicPlayerService.TrackItem cur = musicService.getCurrentTrack();
        obj.put("hasTrack", cur != null);
        obj.put("trackId", cur != null ? cur.id : "");
        obj.put("title", cur != null ? cur.title : "");
        obj.put("artist", cur != null ? cur.artist : "");
        obj.put("folder", cur != null ? cur.folder : "");
        obj.put("isPlaying", musicService.getIsPlaying());
        obj.put("positionMs", musicService.getCurrentPositionMs());
        obj.put("durationMs", musicService.getDurationMs());
        return obj;
    }

    @Override
    protected void handleOnDestroy() {
        if (serviceBound && getContext() != null) {
            try {
                if (musicService != null) musicService.setListener(null);
                getContext().unbindService(serviceConn);
            } catch (Exception ignored) {}
            serviceBound = false;
        }
        super.handleOnDestroy();
    }

    private boolean hasImagesPermission() {
        Context ctx = getContext();
        if (ctx == null) return false;
        if (Build.VERSION.SDK_INT >= 33) {
            boolean full = ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_IMAGES) == PackageManager.PERMISSION_GRANTED;
            boolean selected = Build.VERSION.SDK_INT >= 34 &&
                ContextCompat.checkSelfPermission(ctx, "android.permission.READ_MEDIA_VISUAL_USER_SELECTED") == PackageManager.PERMISSION_GRANTED;
            return full || selected || getPermissionState("images33") == PermissionState.GRANTED;
        }
        return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
            || getPermissionState("legacyStorage") == PermissionState.GRANTED;
    }

    private boolean hasAudioPermission() {
        Context ctx = getContext();
        if (ctx == null) return false;
        if (Build.VERSION.SDK_INT >= 33) {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_MEDIA_AUDIO) == PackageManager.PERMISSION_GRANTED
                || getPermissionState("audio33") == PermissionState.GRANTED;
        }
        return ContextCompat.checkSelfPermission(ctx, Manifest.permission.READ_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
            || getPermissionState("legacyStorage") == PermissionState.GRANTED;
    }

    private JSObject buildPermResult(String type) {
        boolean img = hasImagesPermission();
        boolean aud = hasAudioPermission();
        boolean granted;
        if ("images".equals(type)) granted = img;
        else if ("audio".equals(type)) granted = aud;
        else granted = img && aud;

        JSObject res = new JSObject();
        res.put("granted", granted);
        res.put("images", img);
        res.put("audio", aud);
        res.put("sdkInt", Build.VERSION.SDK_INT);
        return res;
    }

    @PluginMethod
    public void checkMediaPermissions(PluginCall call) {
        String type = call.getString("type", "all");
        call.resolve(buildPermResult(type));
    }

    @PluginMethod
    public void ensurePermission(PluginCall call) {
        String type = call.getString("type", "all");
        JSObject current = buildPermResult(type);
        if (current.getBool("granted")) {
            call.resolve(current);
            return;
        }

        if (Build.VERSION.SDK_INT >= 33) {
            List<String> aliases = new ArrayList<>();
            if (("images".equals(type) || "all".equals(type)) && !hasImagesPermission()) {
                aliases.add("images33");
            }
            if (("audio".equals(type) || "all".equals(type)) && !hasAudioPermission()) {
                aliases.add("audio33");
            }
            if (aliases.isEmpty()) {
                call.resolve(buildPermResult(type));
                return;
            }
            requestPermissionForAliases(aliases.toArray(new String[0]), call, "onMediaPermissionResult");
        } else {
            requestPermissionForAliases(new String[]{"legacyStorage"}, call, "onMediaPermissionResult");
        }
    }

    @PermissionCallback
    private void onMediaPermissionResult(PluginCall call) {
        String type = call.getString("type", "all");
        call.resolve(buildPermResult(type));
    }

    @PluginMethod
    public void getPhotos(PluginCall call) {
        if (!hasImagesPermission()) {
            JSObject denied = new JSObject();
            denied.put("granted", false);
            denied.put("total", 0);
            denied.put("hasMore", false);
            denied.put("items", new JSArray());
            call.resolve(denied);
            return;
        }

        final int limit = Math.max(1, Math.min(call.getInt("limit", 240), 1500));
        final int offset = Math.max(0, call.getInt("offset", 0));
        final Context ctx = getContext();

        new Thread(() -> {
            JSArray items = new JSArray();
            int total = 0;
            boolean hasMore = false;

            if (ctx != null) {
                ContentResolver cr = ctx.getContentResolver();
                Uri collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                String[] projection = new String[]{
                    MediaStore.Images.Media._ID,
                    MediaStore.Images.Media.DISPLAY_NAME,
                    MediaStore.Images.Media.DATA,
                    MediaStore.Images.Media.DATE_ADDED,
                    MediaStore.Images.Media.DATE_TAKEN,
                    MediaStore.Images.Media.BUCKET_DISPLAY_NAME,
                    MediaStore.Images.Media.MIME_TYPE,
                    MediaStore.Images.Media.SIZE
                };
                String sortOrder = MediaStore.Images.Media.DATE_ADDED + " DESC, " + MediaStore.Images.Media._ID + " DESC";

                try (Cursor cursor = cr.query(collection, projection, null, null, sortOrder)) {
                    if (cursor != null) {
                        total = cursor.getCount();
                        int idCol = cursor.getColumnIndex(MediaStore.Images.Media._ID);
                        int nameCol = cursor.getColumnIndex(MediaStore.Images.Media.DISPLAY_NAME);
                        int dataCol = cursor.getColumnIndex(MediaStore.Images.Media.DATA);
                        int addedCol = cursor.getColumnIndex(MediaStore.Images.Media.DATE_ADDED);
                        int takenCol = cursor.getColumnIndex(MediaStore.Images.Media.DATE_TAKEN);
                        int bucketCol = cursor.getColumnIndex(MediaStore.Images.Media.BUCKET_DISPLAY_NAME);
                        int mimeCol = cursor.getColumnIndex(MediaStore.Images.Media.MIME_TYPE);
                        int sizeCol = cursor.getColumnIndex(MediaStore.Images.Media.SIZE);

                        if (offset < total && cursor.moveToPosition(offset)) {
                            int collected = 0;
                            do {
                                long id = idCol >= 0 ? cursor.getLong(idCol) : 0L;
                                String name = nameCol >= 0 ? cursor.getString(nameCol) : "";
                                String path = dataCol >= 0 ? cursor.getString(dataCol) : "";
                                long dateAdded = addedCol >= 0 ? cursor.getLong(addedCol) : 0L;
                                long dateTaken = takenCol >= 0 ? cursor.getLong(takenCol) : 0L;
                                String bucket = bucketCol >= 0 ? cursor.getString(bucketCol) : "Teléfono";
                                String mime = mimeCol >= 0 ? cursor.getString(mimeCol) : "image/jpeg";
                                long size = sizeCol >= 0 ? cursor.getLong(sizeCol) : 0L;

                                if (size > 0 && name != null && !name.startsWith(".")) {
                                    Uri contentUri = ContentUris.withAppendedId(collection, id);
                                    long tsMs = dateTaken > 0 ? dateTaken : (dateAdded * 1000L);
                                    JSObject obj = new JSObject();
                                    obj.put("id", "devimg-" + id);
                                    obj.put("mediaId", id);
                                    obj.put("name", name);
                                    obj.put("path", path != null ? path : "");
                                    obj.put("contentUri", contentUri.toString());
                                    obj.put("bucket", (bucket != null && !bucket.isEmpty()) ? bucket : "Teléfono");
                                    obj.put("dateMs", tsMs);
                                    obj.put("size", size);
                                    obj.put("mimeType", mime != null ? mime : "image/jpeg");
                                    items.put(obj);
                                    collected++;
                                }
                            } while (collected < limit && cursor.moveToNext());

                            hasMore = !cursor.isLast() && !cursor.isAfterLast();
                        }
                    }
                } catch (Exception e) {
                    call.reject("Error leyendo fotos del teléfono: " + e.getMessage());
                    return;
                }
            }

            JSObject result = new JSObject();
            result.put("granted", true);
            result.put("total", total);
            result.put("hasMore", hasMore);
            result.put("items", items);
            call.resolve(result);
        }).start();
    }

    @PluginMethod
    public void getAudioTracks(PluginCall call) {
        if (!hasAudioPermission()) {
            JSObject denied = new JSObject();
            denied.put("granted", false);
            denied.put("total", 0);
            denied.put("hasMore", false);
            denied.put("items", new JSArray());
            call.resolve(denied);
            return;
        }

        final int limit = Math.max(1, Math.min(call.getInt("limit", 500), 2000));
        final int offset = Math.max(0, call.getInt("offset", 0));
        final Context ctx = getContext();

        new Thread(() -> {
            JSArray items = new JSArray();
            int total = 0;
            boolean hasMore = false;

            if (ctx != null) {
                ContentResolver cr = ctx.getContentResolver();
                Uri collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
                String[] projection = new String[]{
                    MediaStore.Audio.Media._ID,
                    MediaStore.Audio.Media.TITLE,
                    MediaStore.Audio.Media.ARTIST,
                    MediaStore.Audio.Media.ALBUM,
                    MediaStore.Audio.Media.DURATION,
                    MediaStore.Audio.Media.DISPLAY_NAME,
                    MediaStore.Audio.Media.DATA,
                    MediaStore.Audio.Media.DATE_ADDED,
                    MediaStore.Audio.Media.SIZE,
                    MediaStore.Audio.Media.MIME_TYPE,
                    MediaStore.Audio.Media.IS_MUSIC
                };
                String selection = MediaStore.Audio.Media.IS_MUSIC + " != 0 OR " + MediaStore.Audio.Media.DURATION + " >= 15000";
                String sortOrder = MediaStore.Audio.Media.DATE_ADDED + " DESC, " + MediaStore.Audio.Media.TITLE + " ASC";

                try (Cursor cursor = cr.query(collection, projection, selection, null, sortOrder)) {
                    if (cursor != null) {
                        total = cursor.getCount();
                        int idCol = cursor.getColumnIndex(MediaStore.Audio.Media._ID);
                        int titleCol = cursor.getColumnIndex(MediaStore.Audio.Media.TITLE);
                        int artistCol = cursor.getColumnIndex(MediaStore.Audio.Media.ARTIST);
                        int albumCol = cursor.getColumnIndex(MediaStore.Audio.Media.ALBUM);
                        int durCol = cursor.getColumnIndex(MediaStore.Audio.Media.DURATION);
                        int nameCol = cursor.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME);
                        int dataCol = cursor.getColumnIndex(MediaStore.Audio.Media.DATA);
                        int addedCol = cursor.getColumnIndex(MediaStore.Audio.Media.DATE_ADDED);
                        int sizeCol = cursor.getColumnIndex(MediaStore.Audio.Media.SIZE);
                        int mimeCol = cursor.getColumnIndex(MediaStore.Audio.Media.MIME_TYPE);
                        int isMusicCol = cursor.getColumnIndex(MediaStore.Audio.Media.IS_MUSIC);

                        if (offset < total && cursor.moveToPosition(offset)) {
                            int collected = 0;
                            do {
                                long id = idCol >= 0 ? cursor.getLong(idCol) : 0L;
                                String title = titleCol >= 0 ? cursor.getString(titleCol) : "";
                                String artist = artistCol >= 0 ? cursor.getString(artistCol) : "";
                                String album = albumCol >= 0 ? cursor.getString(albumCol) : "";
                                long dur = durCol >= 0 ? cursor.getLong(durCol) : 0L;
                                String name = nameCol >= 0 ? cursor.getString(nameCol) : "";
                                String path = dataCol >= 0 ? cursor.getString(dataCol) : "";
                                long dateAdded = addedCol >= 0 ? cursor.getLong(addedCol) : 0L;
                                long size = sizeCol >= 0 ? cursor.getLong(sizeCol) : 0L;
                                String mime = mimeCol >= 0 ? cursor.getString(mimeCol) : "audio/mpeg";
                                int isMusic = isMusicCol >= 0 ? cursor.getInt(isMusicCol) : 1;

                                String lowPath = path != null ? path.toLowerCase() : "";
                                boolean isSystemTone = (isMusic == 0) && (lowPath.contains("/ringtones/") || lowPath.contains("/notifications/") || lowPath.contains("/alarms/"));

                                if (!isSystemTone && size > 0 && name != null && !name.startsWith(".")) {
                                    Uri contentUri = ContentUris.withAppendedId(collection, id);
                                    String folder = "Música";
                                    if (path != null && !path.isEmpty()) {
                                        File parent = new File(path).getParentFile();
                                        if (parent != null && parent.getName() != null && !parent.getName().isEmpty()) {
                                            folder = parent.getName();
                                        }
                                    }
                                    String cleanTitle = (title != null && !title.trim().isEmpty())
                                        ? title.trim()
                                        : name.replaceFirst("\\.[^.]+$", "");
                                    String cleanArtist = (artist != null && !artist.trim().isEmpty() && !"<unknown>".equalsIgnoreCase(artist.trim()))
                                        ? artist.trim()
                                        : "Artista desconocido";

                                    JSObject obj = new JSObject();
                                    obj.put("id", "devaud-" + id);
                                    obj.put("mediaId", id);
                                    obj.put("title", cleanTitle);
                                    obj.put("artist", cleanArtist);
                                    obj.put("album", (album != null && !album.trim().isEmpty()) ? album.trim() : folder);
                                    obj.put("durationMs", dur);
                                    obj.put("name", name);
                                    obj.put("path", path != null ? path : "");
                                    obj.put("contentUri", contentUri.toString());
                                    obj.put("folder", folder);
                                    obj.put("dateMs", dateAdded * 1000L);
                                    obj.put("size", size);
                                    obj.put("mimeType", mime != null ? mime : "audio/mpeg");
                                    items.put(obj);
                                    collected++;
                                }
                            } while (collected < limit && cursor.moveToNext());

                            hasMore = !cursor.isLast() && !cursor.isAfterLast();
                        }
                    }
                } catch (Exception e) {
                    call.reject("Error leyendo música del teléfono: " + e.getMessage());
                    return;
                }
            }

            JSObject result = new JSObject();
            result.put("granted", true);
            result.put("total", total);
            result.put("hasMore", hasMore);
            result.put("items", items);
            call.resolve(result);
        }).start();
    }

    @PluginMethod
    public void playTrack(PluginCall call) {
        JSArray arr = call.getArray("tracks");
        final int startIndex = call.getInt("index", 0);
        final boolean shuffle = call.getBoolean("shuffle", false);
        final String repeat = call.getString("repeat", "all");

        final List<MusicPlayerService.TrackItem> list = new ArrayList<>();
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                try {
                    JSONObject o = arr.getJSONObject(i);
                    MusicPlayerService.TrackItem t = new MusicPlayerService.TrackItem();
                    t.id = o.optString("id", "");
                    t.title = o.optString("title", "Canción");
                    t.artist = o.optString("artist", "Artista desconocido");
                    t.album = o.optString("album", "");
                    t.folder = o.optString("folder", "Música");
                    t.contentUri = o.optString("contentUri", "");
                    t.path = o.optString("path", "");
                    t.durationMs = o.optLong("durationMs", 0L);
                    list.add(t);
                } catch (Exception ignored) {}
            }
        }

        ensureMusicService(() -> {
            musicService.setQueueAndPlay(list, startIndex, shuffle, repeat);
            call.resolve(buildMusicStateObj());
        });
    }

    @PluginMethod
    public void togglePlayPause(PluginCall call) {
        ensureMusicService(() -> {
            musicService.togglePlayPause();
            call.resolve(buildMusicStateObj());
        });
    }

    @PluginMethod
    public void pausePlayback(PluginCall call) {
        if (serviceBound && musicService != null) {
            musicService.pausePlayback();
        }
        call.resolve(buildMusicStateObj());
    }

    @PluginMethod
    public void nextTrack(PluginCall call) {
        ensureMusicService(() -> {
            musicService.playNext(false);
            call.resolve(buildMusicStateObj());
        });
    }

    @PluginMethod
    public void prevTrack(PluginCall call) {
        ensureMusicService(() -> {
            musicService.playPrev();
            call.resolve(buildMusicStateObj());
        });
    }

    @PluginMethod
    public void seekTo(PluginCall call) {
        final int posMs = call.getInt("positionMs", 0);
        ensureMusicService(() -> {
            musicService.seekTo(posMs);
            call.resolve(buildMusicStateObj());
        });
    }

    @PluginMethod
    public void setPlaybackOptions(PluginCall call) {
        final boolean shuffle = call.getBoolean("shuffle", false);
        final String repeat = call.getString("repeat", "all");
        if (serviceBound && musicService != null) {
            musicService.setOptions(shuffle, repeat);
        }
        call.resolve(buildMusicStateObj());
    }

    @PluginMethod
    public void getPlaybackState(PluginCall call) {
        call.resolve(buildMusicStateObj());
    }

    @PluginMethod
    public void saveBackupFile(PluginCall call) {
        final String filename = call.getString("filename", "NotesAle-Respaldo.json");
        final String content = call.getString("content", "");
        final Context ctx = getContext();
        if (ctx == null) {
            call.reject("Contexto no disponible");
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                cv.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = ctx.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri != null) {
                    try (OutputStream os = ctx.getContentResolver().openOutputStream(uri)) {
                        if (os != null) {
                            os.write(content.getBytes(StandardCharsets.UTF_8));
                        }
                    }
                    JSObject res = new JSObject();
                    res.put("saved", true);
                    res.put("location", "Descargas/" + filename);
                    call.resolve(res);
                    return;
                }
            }
            File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null || (!dir.exists() && !dir.mkdirs()) || !dir.canWrite()) {
                dir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            }
            if (dir != null && !dir.exists()) dir.mkdirs();
            File out = new File(dir, filename);
            try (FileOutputStream fos = new FileOutputStream(out)) {
                fos.write(content.getBytes(StandardCharsets.UTF_8));
            }
            JSObject res = new JSObject();
            res.put("saved", true);
            res.put("location", out.getAbsolutePath());
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Error guardando respaldo: " + e.getMessage());
        }
    }
}
