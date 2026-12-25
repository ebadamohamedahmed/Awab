# أوّاب (Awab)

تطبيق أندرويد يعمل دون إنترنت: مواقيت الصلاة، والتقويم الهجري، والقبلة، والأذكار. أندرويد 8 فأحدث.

## الحصول على ملف APK

**الأسهل:** نزّل أحدث إصدار من [صفحة Releases](https://github.com/ebadamohamedahmed/Awab/releases/latest).

**عبر GitHub (دون تثبيت أي شيء):** ارفع محتويات هذا المجلد (ومنها `.github`) إلى جذر مستودع، ثم افتح Actions ← Build APK، ونزّل `Awab-APK` من أسفل الصفحة عند اكتمال البناء.

**عبر Android Studio:** افتح المجلد، وانتظر المزامنة، ثم Build ← Build APK(s). أو من سطر الأوامر مع JDK 17:

```
./gradlew assembleDebug
```

الناتج في `app/build/outputs/apk/debug/app-debug.apk`.

## نشر إصدار جديد

حدّث `versionCode` و`versionName` في `app/build.gradle` ونص `RELEASE_NOTES.md`، ثم أنشئ إصدارًا من [هذه الصفحة](https://github.com/ebadamohamedahmed/Awab/releases/new) بوسم يطابق الرقم، مثل `v1.4`. يُرفق ملف APK تلقائيًا خلال دقيقتين تقريبًا.

## البنية

| المسار | المحتوى |
|---|---|
| `ui/src/times.js` | المواقيت والقبلة وجدول التنبيهات |
| `ui/src/hijri.js` | تقويم أم القرى 1440–1500هـ والمناسبات |
| `ui/src/i18n.js` | الترجمة الإنجليزية، مفتاحها النص العربي |
| `ui/src/azkar.js` | نصوص الأذكار وأعدادها ومصادرها |
| `ui/src/hadith.js`، `daily.js` | حديث اليوم وذكره. يُولَّد `hadith.js` من قاعدة بيانات بـ `tools/extract-hadith.py` |
| `ui/src/app.js`، `style.css` | الشاشات |
| `app/src/main/java` | المنبّهات، والبوصلة، والموقع |
| `app/src/main/res/drawable` | الشعار (`ic_launcher_foreground`) وشاشة البداية (`splash_*`) |
| `store/icon-512.png` | أيقونة Google Play |
| `app/src/main/assets/index.html` | ناتج بناء الواجهة، لا تعدّله يدويًا |

بعد تعديل الواجهة:

```
cd ui && npm ci && npm run build && npm test
```

## ملاحظات

- **المواقيت:** الإمارات والسعودية ومصر وقطر وعُمان والأردن وفق طرق جهاتها الرسمية بمكتبة mihrab-methods. بقية المدن بحساب فلكي عام بمكتبة adhan. جداول التصحيح الدقيقة للإمارات تنتهي في 31 ديسمبر 2027، وبعدها يستمر الحساب بالطريقة نفسها دون تصحيحات؛ حدّث المكتبة قبل ذلك.
- **التنبيهات:** تُجدول لسنة كاملة، وتتجدد كلما فُتح التطبيق. على هواتف Xiaomi وHuawei وOppo وما شابهها، استثنِ التطبيق من توفير البطارية.
- **الأذان:** لا توجد تسجيلات مرفقة. يضيف المستخدم ملفاته من الإعدادات، وتُنسخ إلى مساحة التطبيق الخاصة. لا ترفق تسجيلًا هنا إلا برخصة تسمح بإعادة نشره.
- **الخصوصية:** لا يطلب التطبيق إذن الإنترنت أصلًا.
- **النشر على Google Play:** أنشئ مفتاح توقيع خاصًا بك. المفتاح المرفق `debug.keystore` للتجربة فقط. إذن `USE_EXACT_ALARM` يحتاج تصريحًا في لوحة المتجر.

## التراخيص

adhan (MIT)، mihrab-methods (MPL-2.0)، quran-json (CC BY 4.0)، hadith (MIT، استُخرجت منه نصوص الأحاديث)، وخطوط IBM Plex Sans Arabic وReem Kufi وScheherazade New وAmiri Quran (OFL 1.1).
