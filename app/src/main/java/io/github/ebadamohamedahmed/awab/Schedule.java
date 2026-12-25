package io.github.ebadamohamedahmed.awab;

import java.util.ArrayList;
import java.util.List;

/** جدول التنبيهات النصي القادم من الواجهة: كل سطر «وقت|قناة|عنوان|نص» مرتّب زمنيًا. بلا اعتماد على أندرويد كي يسهل اختباره. */
final class Schedule {
    /** أقصى تأخير يُعرض بعده التنبيه، حتى لا يصل تنبيه صلاة قديم بعد تشغيل الهاتف. */
    static final long MAX_LATE_MS = 10 * 60 * 1000L;

    static final class Event {
        final long at;
        final String channel, title, text;

        Event(long at, String channel, String title, String text) {
            this.at = at;
            this.channel = channel;
            this.title = title;
            this.text = text;
        }
    }

    private Schedule() {}

    static List<Event> parse(String data) {
        List<Event> out = new ArrayList<>();
        if (data == null || data.isEmpty()) return out;
        for (String line : data.split("\n")) {
            String[] p = line.split("\\|", -1);
            if (p.length != 4) continue;
            try {
                out.add(new Event(Long.parseLong(p[0]), p[1], p[2], p[3]));
            } catch (NumberFormatException ignored) {
                // سطر تالف: نتجاوزه ونكمل بقية الجدول
            }
        }
        return out;
    }

    /** يضيف حدث التجربة إلى الجدول في موضعه الزمني. */
    static List<Event> merge(List<Event> all, List<Event> extra) {
        List<Event> out = new ArrayList<>(all);
        out.addAll(extra);
        out.sort((a, b) -> Long.compare(a.at, b.at));
        return out;
    }

    /** ما حان وقته بعد آخر تنبيه عُرض ولم يتأخر كثيرًا. */
    static List<Event> due(List<Event> all, long lastShown, long now) {
        List<Event> out = new ArrayList<>();
        for (Event e : all) if (e.at > lastShown && e.at <= now && now - e.at <= MAX_LATE_MS) out.add(e);
        return out;
    }

    static Event next(List<Event> all, long now) {
        for (Event e : all) if (e.at > now) return e;
        return null;
    }
}
