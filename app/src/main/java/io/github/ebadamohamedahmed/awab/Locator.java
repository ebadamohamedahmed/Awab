package io.github.ebadamohamedahmed.awab;

import android.content.Context;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import java.util.List;

/** موقع تقريبي لمرة واحدة، دون خدمات Google. */
final class Locator implements LocationListener {
    interface Callback {
        /** location يساوي null عند التعذّر. */
        void onResult(Location location);
    }

    private static final long TIMEOUT_MS = 20_000, FRESH_MS = 30 * 60 * 1000L;
    private final LocationManager manager;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> finish(null);
    private Callback callback;
    private Location fallback;

    Locator(Context c) {
        manager = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
    }

    void request(Callback cb) {
        stop();
        callback = cb;
        fallback = null;
        boolean asked = false;
        List<String> providers = manager.getProviders(true);
        for (String p : providers) {
            try {
                Location l = manager.getLastKnownLocation(p);
                if (l != null && (fallback == null || l.getTime() > fallback.getTime())) fallback = l;
            } catch (SecurityException | IllegalArgumentException ignored) {
                // مزوّد يحتاج إذن الموقع الدقيق
            }
        }
        if (fallback != null && System.currentTimeMillis() - fallback.getTime() < FRESH_MS) {
            finish(fallback);
            return;
        }
        for (String p : providers) {
            if (LocationManager.PASSIVE_PROVIDER.equals(p)) continue;
            try {
                manager.requestLocationUpdates(p, 0, 0, this, Looper.getMainLooper());
                asked = true;
            } catch (SecurityException | IllegalArgumentException ignored) {
                // نجرّب المزوّد التالي
            }
        }
        if (asked) handler.postDelayed(timeout, TIMEOUT_MS);
        else finish(null);
    }

    void stop() {
        handler.removeCallbacks(timeout);
        manager.removeUpdates(this);
        callback = null;
    }

    private void finish(Location l) {
        Callback cb = callback;
        Location result = l != null ? l : fallback;
        stop();
        if (cb != null) cb.onResult(result);
    }

    @Override
    public void onLocationChanged(Location location) {
        finish(location);
    }

    // مطلوبة صراحةً على الإصدارات الأقدم من أندرويد 11
    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {}

    @Override
    public void onProviderEnabled(String provider) {}

    @Override
    public void onProviderDisabled(String provider) {}
}
