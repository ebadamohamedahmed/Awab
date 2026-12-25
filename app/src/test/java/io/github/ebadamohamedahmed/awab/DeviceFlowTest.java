package io.github.ebadamohamedahmed.awab;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.TextView;

import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.File;
import java.io.FileOutputStream;

/** يشغّل المنبّهات والويدجت على نظام أندرويد محاكى، ويحفظ صور الويدجت في build/widget-shots. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = {28, 34}, qualifiers = "xhdpi")
public class DeviceFlowTest {
    private final Context c = RuntimeEnvironment.getApplication();

    private long alarmAt() {
        return shadowOf((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).peekNextScheduledAlarm().triggerAtTime;
    }

    private static String day(long start, String date, String[][] cells, long[] minutes) {
        StringBuilder b = new StringBuilder(start + "|" + date);
        for (int i = 0; i < cells.length; i++) {
            b.append('|').append(start + minutes[i] * 60000).append(',').append(i == 1 ? 0 : 1).append(',').append(cells[i][0]).append(',').append(cells[i][1])
                    .append(',').append(cells[i][2]).append(',').append(cells[i][1]).append(cells[i][3]);
        }
        return b.toString();
    }

    private static final long[] MIN = {339, 418, 742, 918, 1060, 1139};

    private static String arabic(long start) {
        String[][] x = {{"الفجر", "5:39", "الفجر بعد", " ص"}, {"الشروق", "6:58", "الشروق بعد", " ص"}, {"الظهر", "12:22", "الظهر بعد", " م"},
                {"العصر", "3:18", "العصر بعد", " م"}, {"المغرب", "5:40", "المغرب بعد", " م"}, {"العشاء", "6:59", "العشاء بعد", " م"}};
        return "1|عجمان\n" + day(start, "16 رجب 1448 هـ", x, MIN) + "\n" + day(start + 86400000L, "17 رجب 1448 هـ", x, MIN);
    }

    private static String english(long start) {
        String[][] x = {{"Fajr", "5:39", "Fajr in", " AM"}, {"Sunrise", "6:58", "Sunrise in", " AM"}, {"Jumu’ah", "12:22", "Jumu’ah in", " PM"},
                {"Asr", "3:18", "Asr in", " PM"}, {"Maghrib", "5:40", "Maghrib in", " PM"}, {"Isha", "6:59", "Isha in", " PM"}};
        return "0|Khor Fakkan and Kalba\n" + day(start, "16 Rajab 1448 AH", x, MIN) + "\n" + day(start + 86400000L, "17 Rajab 1448 AH", x, MIN);
    }

    @Test public void testAlarmGoesThroughTheRealPath() throws Exception {
        long now = System.currentTimeMillis();
        Alarms.save(c, (now + 3600000) + "|prayer|العصر|عجمان");
        assertEquals(now + 3600000, alarmAt());
        Alarms.test(c, "prayer", "تجربة", "نص", 2000);
        long at = new JSONObject(Diagnostics.read(c)).getLong("test");
        assertEquals(at, alarmAt());
        assertTrue(at - now >= 2000 && at - now < 2900);

        Thread.sleep(at - System.currentTimeMillis() + 50); // ساعة النظام حقيقية في الاختبار
        new AlarmReceiver().onReceive(c, null);
        Notification n = shadowOf((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).getNotification(Alarms.ID_PRAYER);
        assertEquals("تجربة", n.extras.getString(Notification.EXTRA_TITLE));
        assertEquals("prayer", n.getChannelId());

        JSONObject o = new JSONObject(Diagnostics.read(c));
        assertEquals(0, o.getLong("test"));
        assertEquals("تجربة", o.getJSONObject("last").getString("title"));
        long late = o.getJSONObject("last").getLong("fired") - at;
        assertTrue(late >= 0 && late < 2000);
        assertEquals("العصر", o.getJSONObject("next").getString("title"));
        assertEquals(now + 3600000, alarmAt()); // عاد إلى موعد الصلاة
    }

    @Test public void bundledAdhanStartsAndUnknownVoiceFallsBackToANotification() throws Exception {
        for (String voice : new String[] {"madinah", "khalaf_fajr"}) {
            try (android.content.res.AssetFileDescriptor d = c.getResources().openRawResourceFd(AdhanService.bundled(voice))) {
                assertTrue(d.getLength() > 1000000);
            }
            Alarms.test(c, "adhan:" + voice + ":1", "العصر", "عجمان", 100);
            Thread.sleep(200);
            Alarms.fire(c);
            android.content.Intent i = shadowOf((android.app.Application) c).getNextStartedService();
            assertEquals(voice, i.getStringExtra("voice"));
        }
        Alarms.test(c, "adhan:../x:1", "العصر", "عجمان", 100);
        Thread.sleep(200);
        Alarms.fire(c);
        assertNull(shadowOf((android.app.Application) c).getNextStartedService());
        assertEquals("prayer", shadowOf((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).getNotification(Alarms.ID_PRAYER).getChannelId());
    }

    @Test public void cancelledTestAndSuhoorChannel() throws Exception {
        long now = System.currentTimeMillis();
        Alarms.save(c, (now + 500) + "|suhoor|السحور|بقي 60 دقيقة");
        Alarms.test(c, "prayer", "تجربة", "نص", 200);
        Alarms.cancelTest(c);
        assertEquals(0, new JSONObject(Diagnostics.read(c)).getLong("test"));
        Thread.sleep(700);
        Alarms.fire(c);
        Notification n = shadowOf((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).getNotification(15);
        assertEquals("suhoor", n.getChannelId());
        assertNull(shadowOf((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).getNotification(Alarms.ID_PRAYER));
    }

    @Test public void widgetWakesThePhoneAtTheNextTimeEvenWithoutNotifications() {
        long start = System.currentTimeMillis() - 1000 * 60000L; // بين العصر والمغرب
        int id = shadowOf(AppWidgetManager.getInstance(c)).createWidget(WidgetProvider.class, R.layout.widget_empty);
        assertTrue(WidgetProvider.active(c));
        Alarms.save(c, "");
        Alarms.saveWidget(c, arabic(start));
        assertEquals(start + 1060 * 60000L, alarmAt());
        if (android.os.Build.VERSION.SDK_INT < 31) {
            View v = shadowOf(AppWidgetManager.getInstance(c)).getViewFor(id);
            assertEquals("المغرب بعد", ((TextView) v.findViewById(R.id.label)).getText().toString());
        }
    }

    @Test public void widgetPictures() throws Exception {
        long start = System.currentTimeMillis() - 1000 * 60000L;
        shot("ar-wide", WidgetProvider.build(c, WidgetData.parse(arabic(start)), System.currentTimeMillis(), WidgetProvider.WIDE), 320, 130);
        shot("en-wide", WidgetProvider.build(c, WidgetData.parse(english(start)), System.currentTimeMillis(), WidgetProvider.WIDE), 320, 130);
        shot("en-narrow", WidgetProvider.build(c, WidgetData.parse(english(start)), System.currentTimeMillis(), WidgetProvider.WIDE), 276, 124);
        shot("en-tiny", WidgetProvider.build(c, WidgetData.parse(english(start)), System.currentTimeMillis(), WidgetProvider.TINY), 110, 56);
        shot("ar-small", WidgetProvider.build(c, WidgetData.parse(arabic(start)), System.currentTimeMillis(), WidgetProvider.SMALL), 130, 80);
        shot("en-small", WidgetProvider.build(c, WidgetData.parse(english(start)), System.currentTimeMillis(), WidgetProvider.SMALL), 130, 80);
        shot("empty", WidgetProvider.build(c, WidgetData.parse(""), System.currentTimeMillis(), WidgetProvider.WIDE), 320, 130);
        FrameLayout p = new FrameLayout(c);
        View.inflate(c, R.layout.widget_preview, p);
        draw("preview", p, 320, 130);
    }

    private void shot(String name, android.widget.RemoteViews v, int w, int h) throws Exception {
        FrameLayout p = new FrameLayout(c);
        View x = v.apply(c, p);
        p.addView(x, new FrameLayout.LayoutParams(-1, -1));
        draw(name, p, w, h);
        if (x.findViewById(R.id.count) != null) assertFalse(((TextView) x.findViewById(R.id.count)).getText().toString().startsWith("-"));
    }

    private void draw(String name, View p, int w, int h) throws Exception {
        float d = c.getResources().getDisplayMetrics().density;
        int pw = Math.round(w * d), ph = Math.round(h * d);
        p.measure(View.MeasureSpec.makeMeasureSpec(pw, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(ph, View.MeasureSpec.EXACTLY));
        p.layout(0, 0, pw, ph);
        Bitmap b = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888);
        p.draw(new Canvas(b));
        File dir = new File("build/widget-shots");
        dir.mkdirs();
        try (FileOutputStream out = new FileOutputStream(new File(dir, android.os.Build.VERSION.SDK_INT + "-" + name + ".png"))) {
            b.compress(Bitmap.CompressFormat.PNG, 100, out);
        }
    }
}
