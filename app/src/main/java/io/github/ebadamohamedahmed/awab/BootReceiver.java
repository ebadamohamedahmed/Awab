package io.github.ebadamohamedahmed.awab;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** المنبّهات تُمحى عند إعادة التشغيل أو تحديث التطبيق، فنعيد ضبطها. */
public final class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent.getAction() != null) Alarms.scheduleNext(context);
    }
}
