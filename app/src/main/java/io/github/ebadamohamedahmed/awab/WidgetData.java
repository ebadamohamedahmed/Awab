package io.github.ebadamohamedahmed.awab;

import java.util.ArrayList;
import java.util.List;

/**
 * بيانات الويدجت النصية القادمة من الواجهة (انظر widgetData في times.js).
 * السطر الأول «rtl|المدينة»، ثم سطر لكل يوم. بلا اعتماد على أندرويد كي يسهل اختباره.
 */
final class WidgetData {
    static final class Cell {
        final long at;
        final boolean prayer;
        final String name, shortTime, label, fullTime;

        Cell(String[] f) {
            at = Long.parseLong(f[0]);
            prayer = "1".equals(f[1]);
            name = f[2];
            shortTime = f[3];
            label = f[4];
            fullTime = f[5];
        }
    }

    static final class Day {
        final long start;
        final String date;
        final List<Cell> cells = new ArrayList<>();

        Day(long start, String date) {
            this.start = start;
            this.date = date;
        }
    }

    boolean rtl = true;
    String city = "";
    final List<Day> days = new ArrayList<>();

    static WidgetData parse(String data) {
        WidgetData w = new WidgetData();
        if (data == null || data.isEmpty()) return w;
        String[] lines = data.split("\n");
        String[] head = lines[0].split("\\|", -1);
        if (head.length != 2) return w;
        w.rtl = "1".equals(head[0]);
        w.city = head[1];
        for (int i = 1; i < lines.length; i++) {
            String[] p = lines[i].split("\\|", -1);
            if (p.length < 3) continue;
            try {
                Day d = new Day(Long.parseLong(p[0]), p[1]);
                for (int k = 2; k < p.length; k++) {
                    String[] f = p[k].split(",", -1);
                    if (f.length == 6) d.cells.add(new Cell(f));
                }
                w.days.add(d);
            } catch (NumberFormatException ignored) {
                // سطر تالف: نتجاوزه
            }
        }
        return w;
    }

    /** اليوم الجاري، أو null إن انتهت البيانات (لم يُفتح التطبيق منذ سنة). */
    Day today(long now) {
        for (int i = days.size() - 1; i >= 0; i--) {
            if (days.get(i).start <= now) return i == days.size() - 1 && next(now) == null ? null : days.get(i);
        }
        return null;
    }

    Cell next(long now) {
        for (Day d : days) for (Cell c : d.cells) if (c.prayer && c.at > now) return c;
        return null;
    }

    /** أول لحظة يتغير بعدها شكل الويدجت: دخول وقت، أو بداية يوم. صفر إن لم يبقَ شيء. */
    long nextChange(long now) {
        long best = 0;
        for (Day d : days) {
            if (d.start > now && (best == 0 || d.start < best)) best = d.start;
            for (Cell c : d.cells) if (c.at > now && (best == 0 || c.at < best)) best = c.at;
            if (best != 0 && d.start > best) break;
        }
        return best;
    }
}
