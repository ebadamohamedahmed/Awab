package io.github.ebadamohamedahmed.awab;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.LocaleManager;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.LocaleList;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.Locale;

/** غلاف خفيف: الواجهة في assets/index.html، وهذا الصف يصلها بالمنبّهات والبوصلة والموقع. */
public final class MainActivity extends Activity {
    private static final String PAGE = "file:///android_asset/index.html";
    private static final int REQ_LOCATION = 1, REQ_NOTIFICATIONS = 2, REQ_VOICE = 3;
    private static final long SPLASH_MAX_MS = 3000;

    private WebView web;
    private Compass compass;
    private Locator locator;
    private boolean pageReady, compassWanted, resumed;
    private double compassLat, compassLon;
    private float insetTop, insetBottom;
    private String pendingOpen, pendingVoice;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        updateOrientation(getResources().getConfiguration());
        Alarms.createChannels(this);
        compass = new Compass(this, this::displayRotation, (deg, acc) -> send("heading", String.format(Locale.US, "[%.1f,%d]", deg, acc)));
        locator = new Locator(this);
        AdhanService.listener = voice -> send("adhanPlaying", voice == null ? "null" : JSONObject.quote(voice));
        pendingOpen = getIntent().getStringExtra(Alarms.EXTRA_OPEN);

        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ground));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true; // لا نغادر صفحة التطبيق أبدًا
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        holdSplash();
        edgeToEdge();
        web.loadUrl(PAGE);
    }

    @SuppressWarnings("deprecation")
    private int displayRotation() {
        return getWindowManager().getDefaultDisplay().getRotation();
    }

    /** الهاتف العادي والشاشة الخارجية للهاتف القابل للطي: طولي فقط. الشاشات الكبيرة: تدور بحرية. */
    private void updateOrientation(Configuration c) {
        setRequestedOrientation(c.smallestScreenWidthDp >= 600
                ? ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        updateOrientation(c);
        Alarms.createChannels(this); // أسماء القنوات بلغة التطبيق الجديدة
    }

    /** يؤخر أول رسم حتى تجهز الواجهة، فتبقى شاشة البداية بدل ومضة فارغة. بحد أقصى كي لا يعلق التطبيق. */
    private void holdSplash() {
        long deadline = SystemClock.uptimeMillis() + SPLASH_MAX_MS;
        web.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (!pageReady && SystemClock.uptimeMillis() < deadline) return false;
                web.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void edgeToEdge() {
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) w.setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        else setBars(false, true);
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            int top, bottom, keyboard = 0;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                top = b.top;
                bottom = b.bottom;
                keyboard = insets.getInsets(WindowInsets.Type.ime()).bottom;
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
            }
            float d = getResources().getDisplayMetrics().density;
            insetTop = top / d;
            insetBottom = Math.max(bottom, keyboard) / d;
            sendInsets();
            return insets;
        });
    }

    private void sendInsets() {
        send("insets", String.format(Locale.US, "[%.1f,%.1f]", insetTop, insetBottom));
    }

    /** darkTop / darkBottom: أيقونات داكنة فوق خلفية فاتحة. */
    @SuppressWarnings("deprecation")
    private void setBars(boolean darkTop, boolean darkBottom) {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c == null) return;
            int top = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, bottom = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            c.setSystemBarsAppearance((darkTop ? top : 0) | (darkBottom ? bottom : 0), top | bottom);
        } else {
            int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (darkTop) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (darkBottom) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            w.getDecorView().setSystemUiVisibility(f);
        }
    }

    /** json قيمة JSON جاهزة، لا نص حر. */
    private void send(String type, String json) {
        runOnUiThread(() -> {
            if (pageReady && web != null) web.evaluateJavascript("App.onNative('" + type + "'," + json + ")", null);
        });
    }

    private void open(String target) {
        if ("azkar".equals(target) || "daily".equals(target)) send("open", "\"" + target + "\"");
    }

    private boolean notificationsAllowed() {
        return ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled();
    }

    private void locate() {
        locator.request(l -> {
            if (l == null) send("locationError", "\"unavailable\"");
            else send("location", String.format(Locale.US, "[%.5f,%.5f]", l.getLatitude(), l.getLongitude()));
        });
    }

    private void updateCompass() {
        compass.stop();
        if (compassWanted && resumed && !compass.start(compassLat, compassLon)) send("heading", "[null,0]");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == REQ_LOCATION) {
            if (ok) locate();
            else send("locationError", "\"denied\"");
        } else if (code == REQ_NOTIFICATIONS) {
            send("notifications", String.valueOf(notificationsAllowed()));
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != REQ_VOICE || result != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        Context app = getApplicationContext();
        new Thread(() -> {
            try {
                VoiceImporter.Voice v = VoiceImporter.copy(app, uri);
                String json = String.format(Locale.US, "{\"id\":%s,\"name\":%s,\"ms\":%d}", JSONObject.quote(v.id), JSONObject.quote(v.name), v.millis);
                runOnUiThread(() -> {
                    // قد يعيد النظام إنشاء الشاشة أثناء اختيار الملف، فننتظر جاهزية الواجهة
                    if (pageReady) send("adhanAdded", json);
                    else pendingVoice = json;
                });
            } catch (IOException e) {
                send("adhanError", "size".equals(e.getMessage()) ? "\"size\"" : "\"format\"");
            }
        }).start();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        open(intent.getStringExtra(Alarms.EXTRA_OPEN));
    }

    @Override
    protected void onResume() {
        super.onResume();
        resumed = true;
        web.onResume();
        send("resume", "null");
        updateCompass();
    }

    @Override
    protected void onPause() {
        resumed = false;
        compass.stop();
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        AdhanService.listener = null;
        locator.stop();
        web.destroy();
        web = null;
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (!pageReady) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript("App.back()", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    /** ما تستدعيه الواجهة باسم window.Android. تصل النداءات على خيط غير الرئيسي. */
    private final class Bridge {
        @JavascriptInterface
        public void ready() {
            runOnUiThread(() -> {
                pageReady = true;
                sendInsets();
                open(pendingOpen);
                pendingOpen = null;
                if (pendingVoice != null) send("adhanAdded", pendingVoice);
                pendingVoice = null;
            });
        }

        /** لغة الهاتف نفسه، لا اللغة المختارة للتطبيق. */
        @JavascriptInterface
        public String systemLanguage() {
            LocaleList l = Build.VERSION.SDK_INT >= 33
                    ? ((LocaleManager) getSystemService(LOCALE_SERVICE)).getSystemLocales()
                    : Resources.getSystem().getConfiguration().getLocales();
            return l.isEmpty() ? "ar" : l.get(0).getLanguage();
        }

        /** auto أو ar أو en. من أندرويد 13 تتبعها أيضًا نصوص الإشعارات التي يكتبها النظام مثل زر الإيقاف. */
        @JavascriptInterface
        public void setLanguage(String lang) {
            if (Build.VERSION.SDK_INT < 33) return;
            runOnUiThread(() -> ((LocaleManager) getSystemService(LOCALE_SERVICE)).setApplicationLocales(
                    "auto".equals(lang) ? LocaleList.getEmptyLocaleList() : LocaleList.forLanguageTags(lang)));
        }

        @JavascriptInterface
        public void schedule(String data) {
            Alarms.save(getApplicationContext(), data);
        }

        @JavascriptInterface
        public void widget(String data) {
            Alarms.saveWidget(getApplicationContext(), data);
        }

        /** يفتح نافذة النظام لإضافة الويدجت. يعيد false إن لم تدعمها الشاشة الرئيسية. */
        @JavascriptInterface
        public boolean pinWidget() {
            AppWidgetManager m = AppWidgetManager.getInstance(MainActivity.this);
            return m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(MainActivity.this, WidgetProvider.class), null, null);
        }

        @JavascriptInterface
        public String status() {
            return Diagnostics.read(getApplicationContext());
        }

        @JavascriptInterface
        public void testAlarm(String channel, String title, String text) {
            Alarms.test(getApplicationContext(), channel, title, text, Alarms.TEST_DELAY_MS);
        }

        @JavascriptInterface
        public void cancelTest() {
            Alarms.cancelTest(getApplicationContext());
        }

        @JavascriptInterface
        public void openFix(String what) {
            runOnUiThread(() -> {
                try {
                    startActivity(Diagnostics.fix(MainActivity.this, what));
                } catch (ActivityNotFoundException e) {
                    startActivity(new Intent(Settings.ACTION_SETTINGS));
                }
            });
        }

        @JavascriptInterface
        public boolean notificationsAllowed() {
            return MainActivity.this.notificationsAllowed();
        }

        @JavascriptInterface
        public void requestNotifications() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
                else send("notifications", String.valueOf(MainActivity.this.notificationsAllowed()));
            });
        }

        @JavascriptInterface
        public void openChannelSettings() {
            openFix("channel");
        }

        @JavascriptInterface
        public void pickAdhan() {
            runOnUiThread(() -> {
                try {
                    startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*"), REQ_VOICE);
                } catch (ActivityNotFoundException e) {
                    send("adhanError", "\"picker\"");
                }
            });
        }

        @JavascriptInterface
        public void playAdhan(String voice, String name) {
            runOnUiThread(() -> {
                if (!AdhanService.start(MainActivity.this, voice, getString(R.string.adhan_preview), name, System.currentTimeMillis(), true)) send("adhanError", "\"missing\"");
            });
        }

        @JavascriptInterface
        public void stopAdhan() {
            runOnUiThread(() -> AdhanService.stop(MainActivity.this));
        }

        @JavascriptInterface
        public void deleteAdhan(String voice) {
            File f = AdhanService.file(getApplicationContext(), voice);
            if (f != null) f.delete();
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> startActivity(Intent.createChooser(
                    new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        @JavascriptInterface
        public void startCompass(double lat, double lon) {
            runOnUiThread(() -> {
                compassWanted = true;
                compassLat = lat;
                compassLon = lon;
                updateCompass();
            });
        }

        @JavascriptInterface
        public void stopCompass() {
            runOnUiThread(() -> {
                compassWanted = false;
                compass.stop();
            });
        }

        @JavascriptInterface
        public void locate() {
            runOnUiThread(() -> {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) MainActivity.this.locate();
                else requestPermissions(new String[] {Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCATION);
            });
        }

        @JavascriptInterface
        public void setBars(boolean darkTop, boolean darkBottom) {
            runOnUiThread(() -> MainActivity.this.setBars(darkTop, darkBottom));
        }

        @JavascriptInterface
        public void haptic() {
            runOnUiThread(() -> {
                if (web != null) web.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
            });
        }
    }
}
