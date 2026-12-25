package io.github.ebadamohamedahmed.awab;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import java.util.HashMap;
import java.util.Map;

/** ويدجت الشاشة الرئيسية: الصلاة القادمة بعدّ تنازلي، ومعها مواقيت اليوم إن اتسع المكان. */
public final class WidgetProvider extends AppWidgetProvider {
    /** سطر واحد (الاسم والعدّ)، أو معهما الوقت والمدينة، أو مواقيت اليوم كلها. */
    static final int TINY = 0, SMALL = 1, WIDE = 2;
    private static final int WIDE_DP = 276, TALL_DP = 124, SMALL_DP = 80;
    private static final int[] CELLS = {R.id.c0, R.id.c1, R.id.c2, R.id.c3, R.id.c4, R.id.c5};
    private static final int[] NAMES = {R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5};
    private static final int[] TIMES = {R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5};

    private static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, WidgetProvider.class));
    }

    static boolean active(Context c) {
        return ids(c).length > 0;
    }

    static void update(Context c) {
        int[] ids = ids(c);
        if (ids.length == 0) return;
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        WidgetData data = WidgetData.parse(Alarms.widgetData(c));
        long now = System.currentTimeMillis();
        for (int id : ids) m.updateAppWidget(id, views(c, data, now, m.getAppWidgetOptions(id)));
    }

    private static RemoteViews views(Context c, WidgetData data, long now, Bundle options) {
        if (Build.VERSION.SDK_INT >= 31) {
            // يختار النظام الأنسب عند كل تغيير للحجم، ومنه الانتقال بين شاشتي الهاتف القابل للطي
            Map<SizeF, RemoteViews> m = new HashMap<>();
            m.put(new SizeF(100, 40), build(c, data, now, TINY));
            m.put(new SizeF(100, SMALL_DP), build(c, data, now, SMALL));
            m.put(new SizeF(WIDE_DP, TALL_DP), build(c, data, now, WIDE));
            return new RemoteViews(m);
        }
        int w = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, WIDE_DP), h = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, TALL_DP);
        return build(c, data, now, w >= WIDE_DP && h >= TALL_DP ? WIDE : h >= SMALL_DP ? SMALL : TINY);
    }

    static RemoteViews build(Context c, WidgetData data, long now, int size) {
        boolean wide = size == WIDE;
        WidgetData.Day day = data.today(now);
        WidgetData.Cell next = data.next(now);
        PendingIntent open = PendingIntent.getActivity(c, 13, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (day == null || next == null) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_empty);
            v.setOnClickPendingIntent(R.id.widget_root, open);
            return v;
        }
        // الاتجاه يتبع لغة التطبيق لا لغة الهاتف، ولا يمكن ضبطه إلا من ملف التخطيط
        int layout = wide ? (data.rtl ? R.layout.widget_wide_rtl : R.layout.widget_wide_ltr) : (data.rtl ? R.layout.widget_small_rtl : R.layout.widget_small_ltr);
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setOnClickPendingIntent(R.id.widget_root, open);
        v.setTextViewText(R.id.label, next.label);
        v.setChronometer(R.id.count, SystemClock.elapsedRealtime() + next.at - now, null, true);
        v.setChronometerCountDown(R.id.count, true);
        v.setTextViewText(R.id.city, data.city);
        if (!wide) {
            v.setTextViewText(R.id.time, next.fullTime);
            v.setViewVisibility(R.id.foot, size == TINY ? View.GONE : View.VISIBLE);
            return v;
        }
        v.setTextViewText(R.id.date, day.date);
        for (int i = 0; i < CELLS.length; i++) {
            if (i >= day.cells.size()) {
                v.setViewVisibility(CELLS[i], View.GONE);
                continue;
            }
            WidgetData.Cell x = day.cells.get(i);
            boolean isNext = x == next, past = x.at <= now;
            int color = c.getColor(isNext ? R.color.icon_night : past ? R.color.widget_past : R.color.widget_text);
            v.setTextViewText(NAMES[i], x.name);
            v.setTextViewText(TIMES[i], x.shortTime);
            v.setTextColor(NAMES[i], color);
            v.setTextColor(TIMES[i], color);
            v.setInt(CELLS[i], "setBackgroundResource", isNext ? R.drawable.widget_next : 0);
        }
        return v;
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        update(c);
        Alarms.scheduleNext(c); // نسخة احتياطية: يعيد ضبط المنبّه إن فُقد
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        update(c);
    }

    @Override
    public void onDisabled(Context c) {
        Alarms.scheduleNext(c);
    }
}
