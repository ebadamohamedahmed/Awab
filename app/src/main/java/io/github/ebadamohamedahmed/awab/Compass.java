package io.github.ebadamohamedahmed.awab;

import android.content.Context;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.SystemClock;

/** اتجاه الجهاز بالدرجات من الشمال الحقيقي (بعد تصحيح الانحراف المغناطيسي). */
final class Compass implements SensorEventListener {
    interface Listener {
        void onHeading(float degrees, int accuracy);
    }

    private final SensorManager manager;
    private final Sensor sensor;
    private final Listener listener;
    private final float[] matrix = new float[9], angles = new float[3], vector = new float[4];
    private float declination;
    private int accuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH;
    private long lastSent;

    Compass(Context c, Listener listener) {
        this.listener = listener;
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
        SensorManager.getOrientation(matrix, angles);
        listener.onHeading(((float) Math.toDegrees(angles[0]) + declination + 360) % 360, accuracy);
    }

    @Override
    public void onAccuracyChanged(Sensor s, int value) {
        accuracy = value;
    }
}
