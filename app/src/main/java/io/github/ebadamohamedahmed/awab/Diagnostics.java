package io.github.ebadamohamedahmed.awab;

import android.app.ActivityManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import org.json.JSONException;
import org.json.JSONObject;

/** ما قد يمنع وصول التنبيه أو يؤخره، لصفحة «فحص التنبيهات». */
final class Diagnostics {
    private Diagnostics() {}

    static String read(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        NotificationChannel ch = nm.getNotificationChannel(Alarms.CH_PRAYER);
        JSONObject o = new JSONObject();
        try {
            o.put("allowed", nm.areNotificationsEnabled());
            o.put("channel", ch == null || ch.getImportance() != NotificationManager.IMPORTANCE_NONE);
            o.put("exact", Alarms.exactAllowed(c));
            o.put("battery", ((PowerManager) c.getSystemService(Context.POWER_SERVICE)).isIgnoringBatteryOptimizations(c.getPackageName()));
            o.put("restricted", Build.VERSION.SDK_INT >= 28 && ((ActivityManager) c.getSystemService(Context.ACTIVITY_SERVICE)).isBackgroundRestricted());
            o.put("silent", !AdhanService.audible(c));
            o.put("volume", am.getStreamVolume(AudioManager.STREAM_ALARM));
            Alarms.describe(c, o);
        } catch (JSONException e) {
            throw new IllegalStateException(e); // المفاتيح ثابتة، فلا يحدث
        }
        return o.toString();
    }

    /** شاشة النظام التي تصلح البند. */
    static Intent fix(Context c, String what) {
        Uri app = Uri.fromParts("package", c.getPackageName(), null);
        switch (what) {
            case "app":
                return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
            case "channel":
                return new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName())
                        .putExtra(Settings.EXTRA_CHANNEL_ID, Alarms.CH_PRAYER);
            case "exact":
                if (Build.VERSION.SDK_INT >= 31) return new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app);
                break;
            case "sound":
                return new Intent(Settings.ACTION_SOUND_SETTINGS);
            default:
        }
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app); // ومنها البطارية
    }
}
