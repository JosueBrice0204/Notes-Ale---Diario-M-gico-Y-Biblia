package com.notesale.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Binder;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class MusicPlayerService extends Service {

    public static final String CHANNEL_ID = "notes-ale-music";
    public static final int NOTIF_ID = 7744;

    public static final String ACTION_PREV = "com.notesale.app.MUSIC_PREV";
    public static final String ACTION_TOGGLE = "com.notesale.app.MUSIC_TOGGLE";
    public static final String ACTION_NEXT = "com.notesale.app.MUSIC_NEXT";
    public static final String ACTION_STOP = "com.notesale.app.MUSIC_STOP";

    public static class TrackItem {
        public String id;
        public String title;
        public String artist;
        public String album;
        public String folder;
        public String contentUri;
        public String path;
        public long durationMs;
    }

    public interface StateListener {
        void onMusicStateChanged();
    }

    public class LocalBinder extends Binder {
        public MusicPlayerService getService() {
            return MusicPlayerService.this;
        }
    }

    private final IBinder binder = new LocalBinder();
    private final List<TrackItem> queue = new ArrayList<>();
    private final Random random = new Random();
    private final Handler handler = new Handler(Looper.getMainLooper());

    private MediaPlayer player;
    private int currentIndex = -1;
    private boolean isPlaying = false;
    private boolean isPrepared = false;
    private boolean shuffle = false;
    private String repeatMode = "all"; // "all" | "one" | "off"
    private StateListener listener;
    private boolean triedPathFallback = false;

    private final Runnable progressTicker = new Runnable() {
        @Override
        public void run() {
            if (isPlaying) {
                emitState();
                handler.postDelayed(this, 1000);
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return binder;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            String action = intent.getAction();
            if (ACTION_TOGGLE.equals(action)) {
                togglePlayPause();
            } else if (ACTION_NEXT.equals(action)) {
                playNext(false);
            } else if (ACTION_PREV.equals(action)) {
                playPrev();
            } else if (ACTION_STOP.equals(action)) {
                stopAll();
            }
        }
        return START_STICKY;
    }

    public void setListener(StateListener l) {
        this.listener = l;
    }

    public synchronized void setQueueAndPlay(List<TrackItem> items, int startIndex, boolean shuf, String rep) {
        queue.clear();
        if (items != null) {
            queue.addAll(items);
        }
        shuffle = shuf;
        repeatMode = (rep != null) ? rep : "all";
        if (queue.isEmpty()) return;
        int idx = Math.max(0, Math.min(startIndex, queue.size() - 1));
        startTrackAt(idx);
    }

    public synchronized void setOptions(boolean shuf, String rep) {
        shuffle = shuf;
        if (rep != null) repeatMode = rep;
        emitState();
    }

    public synchronized void togglePlayPause() {
        if (player == null || !isPrepared) {
            if (!queue.isEmpty()) {
                startTrackAt(currentIndex >= 0 ? currentIndex : 0);
            }
            return;
        }
        if (player.isPlaying()) {
            player.pause();
            isPlaying = false;
            handler.removeCallbacks(progressTicker);
            updateNotification(false);
        } else {
            player.start();
            isPlaying = true;
            updateNotification(true);
            handler.removeCallbacks(progressTicker);
            handler.postDelayed(progressTicker, 800);
        }
        emitState();
    }

    public synchronized void pausePlayback() {
        if (player != null && isPrepared && player.isPlaying()) {
            player.pause();
            isPlaying = false;
            handler.removeCallbacks(progressTicker);
            updateNotification(false);
            emitState();
        }
    }

    public synchronized void seekTo(int posMs) {
        if (player != null && isPrepared) {
            try {
                player.seekTo(Math.max(0, posMs));
                emitState();
            } catch (Exception ignored) {}
        }
    }

    public synchronized void playNext(boolean autoEnded) {
        if (queue.isEmpty()) return;
        if (autoEnded && "one".equals(repeatMode) && currentIndex >= 0) {
            startTrackAt(currentIndex);
            return;
        }
        if (shuffle && queue.size() > 1) {
            int nextIdx = currentIndex;
            for (int i = 0; i < 6 && nextIdx == currentIndex; i++) {
                nextIdx = random.nextInt(queue.size());
            }
            startTrackAt(nextIdx);
            return;
        }
        if (currentIndex + 1 < queue.size()) {
            startTrackAt(currentIndex + 1);
        } else if ("all".equals(repeatMode) || !autoEnded) {
            startTrackAt(0);
        } else {
            isPlaying = false;
            handler.removeCallbacks(progressTicker);
            updateNotification(false);
            emitState();
        }
    }

    public synchronized void playPrev() {
        if (queue.isEmpty()) return;
        if (player != null && isPrepared && player.getCurrentPosition() > 4000) {
            seekTo(0);
            return;
        }
        int prevIdx = currentIndex <= 0 ? queue.size() - 1 : currentIndex - 1;
        startTrackAt(prevIdx);
    }

    private synchronized void stopAll() {
        isPlaying = false;
        isPrepared = false;
        handler.removeCallbacks(progressTicker);
        releasePlayer();
        stopForeground(true);
        emitState();
        stopSelf();
    }

    private void startTrackAt(int idx) {
        if (idx < 0 || idx >= queue.size()) return;
        currentIndex = idx;
        triedPathFallback = false;
        TrackItem item = queue.get(idx);
        prepareAndStart(item, false);
    }

    private void prepareAndStart(TrackItem item, boolean useFilePath) {
        releasePlayer();
        isPrepared = false;
        isPlaying = false;

        try {
            player = new MediaPlayer();
            player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            player.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .build()
            );

            if (!useFilePath && item.contentUri != null && !item.contentUri.isEmpty()) {
                player.setDataSource(getApplicationContext(), Uri.parse(item.contentUri));
            } else if (item.path != null && !item.path.isEmpty()) {
                player.setDataSource(item.path);
            } else {
                return;
            }

            player.setOnPreparedListener(mp -> {
                isPrepared = true;
                mp.start();
                isPlaying = true;
                updateNotification(true);
                handler.removeCallbacks(progressTicker);
                handler.postDelayed(progressTicker, 800);
                emitState();
            });

            player.setOnCompletionListener(mp -> playNext(true));

            player.setOnErrorListener((mp, what, extra) -> {
                if (!triedPathFallback && item.path != null && !item.path.isEmpty()) {
                    triedPathFallback = true;
                    prepareAndStart(item, true);
                } else {
                    isPlaying = false;
                    isPrepared = false;
                    emitState();
                }
                return true;
            });

            player.prepareAsync();
            updateNotification(true);
            emitState();
        } catch (Exception e) {
            if (!triedPathFallback && item.path != null && !item.path.isEmpty()) {
                triedPathFallback = true;
                prepareAndStart(item, true);
            } else {
                releasePlayer();
                emitState();
            }
        }
    }

    private void releasePlayer() {
        if (player != null) {
            try {
                if (player.isPlaying()) player.stop();
            } catch (Exception ignored) {}
            try {
                player.reset();
                player.release();
            } catch (Exception ignored) {}
            player = null;
        }
    }

    public synchronized TrackItem getCurrentTrack() {
        if (currentIndex >= 0 && currentIndex < queue.size()) {
            return queue.get(currentIndex);
        }
        return null;
    }

    public synchronized boolean getIsPlaying() {
        return isPlaying;
    }

    public synchronized int getCurrentPositionMs() {
        if (player != null && isPrepared) {
            try {
                return player.getCurrentPosition();
            } catch (Exception ignored) {}
        }
        return 0;
    }

    public synchronized int getDurationMs() {
        if (player != null && isPrepared) {
            try {
                return player.getDuration();
            } catch (Exception ignored) {}
        }
        TrackItem cur = getCurrentTrack();
        return cur != null ? (int) cur.durationMs : 0;
    }

    private void emitState() {
        if (listener != null) {
            listener.onMusicStateChanged();
        }
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Reproductor de Música • Notes Ale",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Controles de música en segundo plano");
            ch.setShowBadge(false);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private PendingIntent actionIntent(String action, int reqCode) {
        Intent i = new Intent(this, MusicPlayerService.class);
        i.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getService(this, reqCode, i, flags);
    }

    private void updateNotification(boolean playing) {
        TrackItem cur = getCurrentTrack();
        String title = (cur != null && cur.title != null) ? cur.title : "Notes Ale Música";
        String artist = (cur != null && cur.artist != null) ? cur.artist : "Reproduciendo en segundo plano";

        Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (openIntent == null) openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int openFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) openFlags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent contentPi = PendingIntent.getActivity(this, 10, openIntent, openFlags);

        int toggleIcon = playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play;
        String toggleLabel = playing ? "Pausar" : "Reproducir";

        Notification notif = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(getApplicationInfo().icon)
            .setContentTitle("🎵 " + title)
            .setContentText(artist)
            .setContentIntent(contentPi)
            .setOngoing(playing)
            .setOnlyAlertOnce(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(android.R.drawable.ic_media_previous, "Anterior", actionIntent(ACTION_PREV, 1))
            .addAction(toggleIcon, toggleLabel, actionIntent(ACTION_TOGGLE, 2))
            .addAction(android.R.drawable.ic_media_next, "Siguiente", actionIntent(ACTION_NEXT, 3))
            .build();

        try {
            if (playing) {
                if (Build.VERSION.SDK_INT >= 29) {
                    startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                } else {
                    startForeground(NOTIF_ID, notif);
                }
            } else {
                stopForeground(false);
                NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(NOTIF_ID, notif);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(progressTicker);
        releasePlayer();
        super.onDestroy();
    }
}
