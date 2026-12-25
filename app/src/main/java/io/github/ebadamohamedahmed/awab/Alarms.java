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
    static final String CH_PRAYER = "prayer", CH_DAILY = "daily";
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
        for (Schedule.Event e : due) show(c, e);
        if (!due.isEmpty()) p.edit().putLong(KEY_LAST, now).commit();
        scheduleNext(c);
    }

    static void createChannels(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel(CH_PRAYER, c.getString(R.string.ch_prayer), NotificationManager.IMPORTANCE_HIGH));
        nm.createNotificationChannel(new NotificationChannel("before", c.getString(R.string.ch_before), NotificationManager.IMPORTANCE_DEFAULT));
        nm.createNotificationChannel(new NotificationChannel(CH_DAILY, c.getString(R.string.ch_daily), NotificationManager.IMPORTANCE_LOW));
        nm.createNotificationChannel(new NotificationChannel("azkar", c.getString(R.string.ch_azkar), NotificationManager.IMPORTANCE_DEFAULT));
    }

    private static void show(Context c, Schedule.Event e) {
        createChannels(c);
        boolean azkar = "azkar".equals(e.channel);
        boolean hadith = "hadith".equals(e.channel); // يشارك قناة الذكر اليومي، بإشعار مستقل
        boolean daily = hadith || CH_DAILY.equals(e.channel);
        int id = azkar ? 11 : hadith ? 13 : daily ? 12 : 10;
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (azkar || daily) open.putExtra(EXTRA_OPEN, azkar ? "azkar" : "daily");
        PendingIntent pi = PendingIntent.getActivity(c, id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, daily ? CH_DAILY : e.channel)
                .setSmallIcon(R.drawable.ic_notification)
                .setColor(c.getColor(R.color.tide))
                .setContentTitle(e.title)
                .setContentText(e.text)
                .setStyle(new Notification.BigTextStyle().bigText(e.text))
                .setWhen(e.at)
                .setShowWhen(true)
                .setAutoCancel(true)
                .setCategory(azkar || daily ? Notification.CATEGORY_REMINDER : Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(pi)
                .build();
        // تنبيه الصلاة يحل محل تذكير ما قبلها
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, n);
    }
}
