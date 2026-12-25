package io.github.ebadamohamedahmed.awab;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;
import android.view.Surface;

/** اتجاه الجهاز بالدرجات من الشمال الحقيقي (بعد تصحيح الانحراف المغناطيسي). */
final class Compass implements SensorEventListener {
    interface Listener {
        void onHeading(float degrees, int accuracy);
    }

    /** دوران الشاشة الحالي، من ثوابت Surface.ROTATION_*. */
    interface Rotation {
        int get();
    }

    private final SensorManager manager;
    private final Sensor sensor;
    private final Listener listener;
    private final Rotation rotation;
    private final float[] matrix = new float[9], screen = new float[9], angles = new float[3], vector = new float[4];
    private float declination;
    private int accuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    private long lastSent;

    Compass(Context c, Rotation rotation, Listener listener) {
        this.listener = listener;
        this.rotation = rotation;
        manager = (SensorManager) c.getSystemService(Context.SENSOR_SERVICE);
        Sensor s = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        sensor = s != null ? s : manager.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
    }

    /** يعيد false إن لم يكن في الجهاز مستشعر مناسب. */
    boolean start(double lat, double lon) {
        if (sensor == null) return false;
        declination = new GeomagneticField((float) lat, (float) lon, 0, System.currentTimeMillis()).getDeclination();
        manager.unregisterListener(this);
        return manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI);
    }

    void stop() {
        manager.unregisterListener(this);
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        long t = SystemClock.elapsedRealtime();
        if (t - lastSent < 50) return;
        lastSent = t;
        // بعض الأجهزة ترسل خمس قيم وترفضها getRotationMatrixFromVector
        System.arraycopy(e.values, 0, vector, 0, Math.min(4, e.values.length));
        SensorManager.getRotationMatrixFromVector(matrix, vector);
        // المستشعر مرجعه وضع الجهاز الطبيعي لا الشاشة؛ مهم للأجهزة القابلة للطي والأجهزة اللوحية عند تدويرها
        int x = SensorManager.AXIS_X, y = SensorManager.AXIS_Y;
        switch (rotation.get()) {
            case Surface.ROTATION_90:
                x = SensorManager.AXIS_Y;
                y = SensorManager.AXIS_MINUS_X;
                break;
            case Surface.ROTATION_180:
                x = SensorManager.AXIS_MINUS_X;
                y = SensorManager.AXIS_MINUS_Y;
                break;
            case Surface.ROTATION_270:
                x = SensorManager.AXIS_MINUS_Y;
                y = SensorManager.AXIS_X;
                break;
            default:
                break;
        }
        SensorManager.remapCoordinateSystem(matrix, x, y, screen);
        SensorManager.getOrientation(screen, angles);
        listener.onHeading(((float) Math.toDegrees(angles[0]) + declination + 360) % 360, accuracy);
    }

    @Override
    public void onAccuracyChanged(Sensor s, int value) {
        accuracy = value;
    }
}
