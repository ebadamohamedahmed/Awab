package io.github.ebadamohamedahmed.awab;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.File;
import java.io.IOException;

/** يشغّل ملف الأذان كاملًا والشاشة مقفلة، مع زر إيقاف في الإشعار. */
public final class AdhanService extends Service {
    private static final String ACTION_PLAY = "play", ACTION_STOP = "stop";
    private static final String X_VOICE = "voice", X_TITLE = "title", X_TEXT = "text", X_AT = "at", X_PREVIEW = "preview";

    /** تتابعه الواجهة لتحديث زر التجربة؛ يُستدعى على الخيط الرئيسي. القيمة null تعني توقف الصوت. */
    interface Listener {
        void onVoice(String voice);
    }

    static Listener listener;

    private MediaPlayer player;
    private AudioFocusRequest focus;
    private Schedule.Event event;
    private boolean played;

    static File file(Context c, String voice) {
        // المعرّف أرقام فقط، فلا يمكن أن يشير إلى مسار خارج المجلد
        return voice != null && voice.matches("[0-9]{1,18}") ? new File(new File(c.getNoBackupFilesDir(), "adhan"), voice) : null;
    }

    /** التسجيلات المرفقة بالتطبيق؛ مصادرها ورخصها في CREDITS.md. صفر إن لم يكن المعرّف منها. */
    static int bundled(String voice) {
        if ("madinah".equals(voice)) return R.raw.adhan_madinah;
        if ("khalaf_fajr".equals(voice)) return R.raw.adhan_khalaf_fajr;
        return 0;
    }

    private static boolean exists(Context c, String voice) {
        File f = file(c, voice);
        return bundled(voice) != 0 || f != null && f.isFile();
    }

    /** يعيد false إن تعذّر الأذان أو كان الهاتف صامتًا، ليُعرض إشعار عادي بدلًا منه. */
    static boolean start(Context c, Schedule.Event e) {
        String[] p = e.channel.split(":");
        boolean evenSilent = p.length > 2 && "1".equals(p[2]);
        return p.length > 1 && (evenSilent || audible(c)) && start(c, p[1], e.title, e.text, e.at, false);
    }

    static boolean start(Context c, String voice, String title, String text, long at, boolean preview) {
        if (!exists(c, voice)) return false;
        try {
            c.startForegroundService(new Intent(c, AdhanService.class).setAction(ACTION_PLAY)
                    .putExtra(X_VOICE, voice).putExtra(X_TITLE, title).putExtra(X_TEXT, text)
                    .putExtra(X_AT, at).putExtra(X_PREVIEW, preview));
            return true;
        } catch (IllegalStateException | SecurityException ex) {
            return false; // أندرويد 12+ يمنع البدء من الخلفية إن لم يكن المنبّه دقيقًا
        }
    }

    static void stop(Context c) {
        c.stopService(new Intent(c, AdhanService.class));
    }

    static boolean audible(Context c) {
        AudioManager am = (AudioManager) c.getSystemService(AUDIO_SERVICE);
        NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
        int filter = nm.getCurrentInterruptionFilter();
        return am.getRingerMode() == AudioManager.RINGER_MODE_NORMAL
                && (filter == NotificationManager.INTERRUPTION_FILTER_ALL || filter == NotificationManager.INTERRUPTION_FILTER_UNKNOWN);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || !ACTION_PLAY.equals(intent.getAction())) {
            event = null; // أوقفه المستخدم بنفسه، فلا حاجة إلى إشعار بعده
            stopSelf();
            return START_NOT_STICKY;
        }
        release();
        String voice = intent.getStringExtra(X_VOICE);
        boolean preview = intent.getBooleanExtra(X_PREVIEW, false);
        Schedule.Event e = new Schedule.Event(intent.getLongExtra(X_AT, 0), Alarms.CH_PRAYER, intent.getStringExtra(X_TITLE), intent.getStringExtra(X_TEXT));
        event = preview ? null : e;
        foreground(e);
        played = play(voice);
        if (played) notifyListener(voice);
        else stopSelf();
        return START_NOT_STICKY;
    }

    private void foreground(Schedule.Event e) {
        Alarms.createChannels(this);
        PendingIntent stop = PendingIntent.getService(this, 20, new Intent(this, AdhanService.class).setAction(ACTION_STOP), PendingIntent.FLAG_IMMUTABLE);
        Notification n = Alarms.builder(this, Alarms.CH_ADHAN, e, null)
                .setDeleteIntent(stop)
                .addAction(new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_notification), getString(R.string.stop_adhan), stop).build())
                .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(Alarms.ID_ADHAN, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(Alarms.ID_ADHAN, n);
    }

    private boolean play(String voice) {
        if (!exists(this, voice)) return false;
        AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attrs)
                .setOnAudioFocusChangeListener(change -> {
                    // مكالمة أو تطبيق آخر: نوقف الأذان ولا نستأنفه متأخرًا
                    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) stopSelf();
                })
                .build();
        if (((AudioManager) getSystemService(AUDIO_SERVICE)).requestAudioFocus(focus) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) return false;
        player = new MediaPlayer();
        try {
            player.setAudioAttributes(attrs);
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            player.setOnCompletionListener(p -> stopSelf());
            player.setOnErrorListener((p, what, extra) -> {
                stopSelf();
                return true;
            });
            if (bundled(voice) == 0) player.setDataSource(file(this, voice).getPath());
            else try (AssetFileDescriptor d = getResources().openRawResourceFd(bundled(voice))) {
                player.setDataSource(d);
            }
            player.prepare();
            player.start();
            return true;
        } catch (IOException | IllegalStateException | IllegalArgumentException ex) {
            return false;
        }
    }

    private void release() {
        if (player != null) player.release();
        player = null;
        if (focus != null) ((AudioManager) getSystemService(AUDIO_SERVICE)).abandonAudioFocusRequest(focus);
        focus = null;
    }

    private void notifyListener(String voice) {
        if (listener != null) listener.onVoice(voice);
    }

    @Override
    public void onDestroy() {
        release();
        stopForeground(true);
        // يبقى إشعار هادئ يذكّر بالصلاة بعد انتهاء الأذان
        if (event != null) Alarms.showAfterAdhan(this, event, played);
        notifyListener(null);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
