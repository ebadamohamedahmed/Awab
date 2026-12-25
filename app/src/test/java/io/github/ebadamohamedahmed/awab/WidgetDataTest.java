package io.github.ebadamohamedahmed.awab;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class WidgetDataTest {
    private static final String DATA = "0|Ajman\n"
            + "1000|A|1100,1,Fajr,5:39,Fajr in,5:39 AM|1200,0,Sunrise,6:58,x,6:58 AM|1900,1,Isha,6:59,Isha in,6:59 PM\n"
            + "broken|B|1,1\n"
            + "2000|B|2100,1,Fajr,5:40,Fajr in,5:40 AM";

    @Test public void parses() {
        WidgetData w = WidgetData.parse(DATA);
        assertFalse(w.rtl);
        assertEquals("Ajman", w.city);
        assertEquals(2, w.days.size());
        assertEquals(3, w.days.get(0).cells.size());
        assertEquals(0, WidgetData.parse("").days.size());
        assertEquals(0, WidgetData.parse(null).days.size());
    }

    @Test public void sunriseIsNotAPrayerAndNextCrossesMidnight() {
        WidgetData w = WidgetData.parse(DATA);
        assertEquals("Isha", w.next(1100).name);
        assertEquals(2100, w.next(1900).at);
        assertEquals("A", w.today(1999).date);
        assertEquals("B", w.today(2000).date);
        assertNull(w.today(500));
        assertNull(w.next(2100));
        assertNull(w.today(2100)); // انتهت البيانات
    }

    @Test public void changesAtEveryTimeAndAtMidnight() {
        WidgetData w = WidgetData.parse(DATA);
        long[] at = {1100, 1200, 1900, 2000, 2100, 0};
        long now = 1000;
        for (long x : at) {
            assertEquals(x, w.nextChange(now));
            now = x;
        }
        assertTrue(w.nextChange(0) == 1000);
    }
}
