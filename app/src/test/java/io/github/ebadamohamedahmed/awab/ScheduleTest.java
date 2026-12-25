package io.github.ebadamohamedahmed.awab;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

import java.util.List;

public class ScheduleTest {
    private static final String DATA = "1000|prayer|أ|ع\nتالف\nx|prayer|أ|ع\n2000|azkar|ب|\n900000|prayer|ج|ع";

    @Test public void parsesAndSkipsBrokenLines() {
        List<Schedule.Event> l = Schedule.parse(DATA);
        assertEquals(3, l.size());
        assertEquals("ب", l.get(1).title);
        assertEquals(0, Schedule.parse("").size());
        assertEquals(0, Schedule.parse(null).size());
    }

    @Test public void dueShowsOnceAndDropsLate() {
        List<Schedule.Event> l = Schedule.parse(DATA);
        assertEquals(1, Schedule.due(l, 0, 1000).size());
        assertEquals(0, Schedule.due(l, 1000, 1000).size());
        assertEquals(2, Schedule.due(l, 0, 2500).size());
        assertEquals(0, Schedule.due(l, 0, 2001 + Schedule.MAX_LATE_MS).size());
    }

    @Test public void nextIsStrictlyLater() {
        List<Schedule.Event> l = Schedule.parse(DATA);
        assertEquals(2000, Schedule.next(l, 1000).at);
        assertNull(Schedule.next(l, 900000));
    }
}
