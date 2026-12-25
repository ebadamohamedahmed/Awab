package io.github.ebadamohamedahmed.awab;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.List;

/** يحفظ الجدول ويضبط منبّهًا واحدًا للحدث التالي؛ كل تنبيه يضبط الذي بعده. */
final class Alarms {
    static final String CH_PRAYER = "prayer", CH_DAILY = "daily", CH_ADHAN = "adhan";
    static final int ID_PRAYER = 10, ID_ADHAN = 14;
    static final String EXTRA_OPEN = "open";
    private static final String PREFS = "alarms", KEY_DATA = "data", KEY_LAST = "last";

    private Alarms() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static synchronized void save(Context c, String data) {
        prefs(c).edit().putString(KEY_DATA, data).apply();
        scheduleNext(c);
    }

    static synchronized void scheduleNext(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        Schedule.Event e = Schedule.next(Schedule.parse(prefs(c).getString(KEY_DATA, "")), System.currentTimeMillis());
        if (e == null) return;
        try {
            if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, e.at, pi);
                return;
            }
        } catch (SecurityException ignored) {
            // سُحب الإذن بين الفحص والضبط: ننتقل إلى المنبّه التقريبي
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, e.at, pi);
    }

    static synchronized void fire(Context c) {
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis();
        long last = p.getLong(KEY_LAST, 0);
        if (last > now) last = 0; // أُعيدت ساعة الهاتف إلى الوراء
        List<Schedule.Event> due = Schedule.due(Schedule.parse(p.getString(KEY_DATA, "")), last, now);
        for (Schedule.Event e : due) {
            if (e.channel.startsWith("adhan:") && AdhanService.start(c, e)) {
                // يحل الأذان محل تذكير ما قبل الصلاة
                ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(ID_PRAYER);
            } else show(c, e);
        }
        if (!due.isEmpty()) p.edit().putLong(KEY_LAST, now).commit();
        scheduleNext(c);
    }

    static void createChannels(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel(CH_PRAYER, c.getString(R.string.ch_prayer), NotificationManager.IMPORTANCE_HIGH));
        NotificationChannel adhan = new NotificationChannel(CH_ADHAN, c.getString(R.string.ch_adhan), NotificationManager.IMPORTANCE_HIGH);
        adhan.setSound(null, null); // الصوت من AdhanService
        nm.createNotificationChannel(adhan);
        nm.createNotificationChannel(new NotificationChannel("before", c.getString(R.string.ch_before), NotificationManager.IMPORTANCE_DEFAULT));
        nm.createNotificationChannel(new NotificationChannel(CH_DAILY, c.getString(R.string.ch_daily), NotificationManager.IMPORTANCE_LOW));
        nm.createNotificationChannel(new NotificationChannel("azkar", c.getString(R.string.ch_azkar), NotificationManager.IMPORTANCE_DEFAULT));
    }

    /** target: ما يُفتح عند الضغط («azkar» أو «daily») أو null للشاشة الرئيسية. */
    static Notification.Builder builder(Context c, String channel, Schedule.Event e, String target) {
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (target != null) open.putExtra(EXTRA_OPEN, target);
        PendingIntent pi = PendingIntent.getActivity(c, target == null ? 10 : "azkar".equals(target) ? 11 : 12, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(c.getColor(R.color.tide))
                .setContentTitle(e.title)
                .setContentText(e.text)
                .setStyle(new Notification.BigTextStyle().bigText(e.text))
                .setWhen(e.at)
                .setShowWhen(true)
                .setAutoCancel(true)
                .setCategory(target != null ? Notification.CATEGORY_REMINDER : Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(pi);
    }

    private static void show(Context c, Schedule.Event e) {
        createChannels(c);
        switch (e.channel) {
            case "azkar":
                post(c, 11, builder(c, "azkar", e, "azkar"));
                break;
            case CH_DAILY:
                post(c, 12, builder(c, CH_DAILY, e, CH_DAILY));
                break;
            case "hadith": // يشارك قناة الذكر اليومي، بإشعار مستقل
                post(c, 13, builder(c, CH_DAILY, e, CH_DAILY));
                break;
            case "before":
                post(c, ID_PRAYER, builder(c, "before", e, null));
                break;
            default: // «prayer»، أو «adhan:…» حين لا يُشغَّل الأذان
                post(c, ID_PRAYER, builder(c, CH_PRAYER, e, null));
        }
    }

    /** قناة الأذان بلا صوت، فلا يرنّ الهاتف مرة أخرى بعد انتهائه؛ وإن تعذّر تشغيله يصل إشعار مسموع. */
    static void showAfterAdhan(Context c, Schedule.Event e, boolean played) {
        post(c, ID_PRAYER, builder(c, played ? CH_ADHAN : CH_PRAYER, e, null));
    }

    private static void post(Context c, int id, Notification.Builder b) {
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, b.build());
    }
}
