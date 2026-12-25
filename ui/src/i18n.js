// الترجمة: المفتاح هو النص العربي نفسه، و{0} و{1} للقيم. نصوص الأذكار والأحاديث لا تُترجم.
let lang = 'ar';
export const setLang = l => { lang = l === 'en' ? 'en' : 'ar'; };
export const isEn = () => lang === 'en';
export function L(ar, ...v) {
  const s = lang === 'en' ? EN[ar] ?? ar : ar;
  return v.length ? s.replace(/\{(\d)\}/g, (_, i) => v[i]) : s;
}
export const comma = () => (lang === 'en' ? ', ' : '، ');
/** اسم الدولة منفصل، لأن «تونس» و«الجزائر» اسم للمدينة والدولة معًا. */
export const country = ar => (lang === 'en' ? COUNTRY[ar] ?? ar : ar);
/** المصدر مثل «البخاري (15) ومسلم» أو «البقرة 255». */
export function source(s) {
  return lang === 'en' ? s.replace(SOURCE_RE, (_, and, n) => (and ? ' and ' : '') + SOURCE[n]) : s;
}
export const narrator = r => (lang === 'en' ? NARRATOR[r] ?? r : r);
export const inEnglish = ar => EN[ar] || '';

const SOURCE = {
  'أبو داود': 'Abu Dawud', 'ابن ماجه': 'Ibn Majah', 'ابن السني': 'Ibn al-Sunni', 'ابن حبان': 'Ibn Hibban', 'البخاري': 'al-Bukhari', 'مسلم': 'Muslim',
  'الترمذي': 'al-Tirmidhi', 'النسائي': 'al-Nasa’i', 'الحاكم': 'al-Hakim', 'أحمد': 'Ahmad',
  'سورة ': 'Surah ', 'آل عمران': 'Al Imran', 'البقرة': 'al-Baqarah', 'الإخلاص': 'al-Ikhlas', 'الفلق': 'al-Falaq', 'الناس': 'al-Nas', 'الزخرف': 'al-Zukhruf',
  'الأنبياء': 'al-Anbiya', 'الأعراف': 'al-A’raf', 'إبراهيم': 'Ibrahim', 'الإسراء': 'al-Isra', 'الكهف': 'al-Kahf', 'طه': 'Ta-Ha', 'المؤمنون': 'al-Mu’minun',
  'الفرقان': 'al-Furqan', 'القصص': 'al-Qasas', 'الحشر': 'al-Hashr', 'الممتحنة': 'al-Mumtahanah', 'التحريم': 'al-Tahrim',
};
const SOURCE_RE = new RegExp(`( و)?(${Object.keys(SOURCE).join('|')})`, 'g');
const NARRATOR = {
  'عمر بن الخطاب': 'Umar ibn al-Khattab', 'ابن عمر': 'Ibn Umar', 'أنس بن مالك': 'Anas ibn Malik', 'عبد الله بن عمرو': 'Abdullah ibn Amr', 'أبو هريرة': 'Abu Hurayrah',
  'تميم الداري': 'Tamim al-Dari', 'عثمان بن عفان': 'Uthman ibn Affan', 'أبو مالك الأشعري': 'Abu Malik al-Ash’ari', 'جرير بن عبد الله': 'Jarir ibn Abdullah', 'عائشة': 'Aishah',
  'أبو ذر': 'Abu Dharr', 'جابر بن عبد الله': 'Jabir ibn Abdullah', 'أبو موسى الأشعري': 'Abu Musa al-Ash’ari', 'النعمان بن بشير': 'al-Nu’man ibn Bashir', 'عبد الله بن مسعود': 'Abdullah ibn Mas’ud',
  'عدي بن حاتم': 'Adi ibn Hatim', 'أم حبيبة': 'Umm Habibah', 'أبو أمامة الباهلي': 'Abu Umamah al-Bahili', 'سمرة بن جندب': 'Samurah ibn Jundub', 'صهيب': 'Suhayb',
  'أبو سعيد الخدري وأبو هريرة': 'Abu Sa’id al-Khudri and Abu Hurayrah', 'عمر بن أبي سلمة': 'Umar ibn Abi Salamah', 'ابن عباس': 'Ibn Abbas', 'النواس بن سمعان': 'al-Nawwas ibn Sam’an',
  'سهل بن سعد': 'Sahl ibn Sa’d', 'أبو أيوب الأنصاري': 'Abu Ayyub al-Ansari', 'أبو مسعود الأنصاري': 'Abu Mas’ud al-Ansari', 'سعد بن أبي وقاص': 'Sa’d ibn Abi Waqqas', 'المقدام بن معديكرب': 'al-Miqdam ibn Ma’dikarib',
};
const COUNTRY = {
  'الإمارات': 'UAE', 'السعودية': 'Saudi Arabia', 'مصر': 'Egypt', 'قطر': 'Qatar', 'عُمان': 'Oman', 'الكويت': 'Kuwait', 'البحرين': 'Bahrain', 'الأردن': 'Jordan', 'فلسطين': 'Palestine', 'سوريا': 'Syria',
  'لبنان': 'Lebanon', 'العراق': 'Iraq', 'اليمن': 'Yemen', 'السودان': 'Sudan', 'ليبيا': 'Libya', 'تونس': 'Tunisia', 'الجزائر': 'Algeria', 'المغرب': 'Morocco', 'تركيا': 'Türkiye', 'باكستان': 'Pakistan', 'الهند': 'India',
  'بنغلاديش': 'Bangladesh', 'ماليزيا': 'Malaysia', 'إندونيسيا': 'Indonesia', 'بريطانيا': 'United Kingdom', 'فرنسا': 'France', 'ألمانيا': 'Germany', 'الولايات المتحدة': 'United States', 'كندا': 'Canada',
};

export const EN = {
  // عام وتنقّل
  'أوّاب': 'Awab', 'الصلاة': 'Prayer', 'التقويم': 'Calendar', 'القبلة': 'Qibla', 'الأذكار': 'Adhkar', 'أقسام التطبيق': 'App sections', 'رجوع': 'Back', 'الإعدادات': 'Settings', 'مشاركة': 'Share',
  'نُسخ النص': 'Text copied', 'تعذّر النسخ': 'Couldn’t copy the text', ' ص': ' AM', ' م': ' PM', '{0} {1} {2} هـ': '{0} {1} {2} AH', '{0} {1} {2} م': '{0} {1} {2}',
  // الصلوات والأشهر والأيام
  'الفجر': 'Fajr', 'الشروق': 'Sunrise', 'الظهر': 'Dhuhr', 'العصر': 'Asr', 'المغرب': 'Maghrib', 'العشاء': 'Isha', 'الجمعة': 'Friday',
  'محرّم': 'Muharram', 'صفر': 'Safar', 'ربيع الأول': 'Rabi al-Awwal', 'ربيع الآخر': 'Rabi al-Thani', 'جمادى الأولى': 'Jumada al-Ula', 'جمادى الآخرة': 'Jumada al-Akhirah',
  'رجب': 'Rajab', 'شعبان': 'Sha’ban', 'رمضان': 'Ramadan', 'شوّال': 'Shawwal', 'ذو القعدة': 'Dhu al-Qa’dah', 'ذو الحجة': 'Dhu al-Hijjah',
  'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April', 'مايو': 'May', 'يونيو': 'June', 'يوليو': 'July', 'أغسطس': 'August', 'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December',
  'الأحد': 'Sunday', 'الاثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday', 'الخميس': 'Thursday', 'السبت': 'Saturday',
  'رأس السنة الهجرية': 'Islamic New Year', 'تاسوعاء': 'Tasu’a', 'عاشوراء': 'Ashura', 'المولد النبوي': 'The Prophet’s birthday', 'الإسراء والمعراج': 'Isra and Mi’raj', 'أول رمضان': 'First day of Ramadan',
  'بداية العشر الأواخر': 'Last ten nights begin', 'عيد الفطر': 'Eid al-Fitr', 'أول عشر ذي الحجة': 'First ten days of Dhu al-Hijjah', 'يوم التروية': 'Day of Tarwiyah', 'يوم عرفة': 'Day of Arafah', 'عيد الأضحى': 'Eid al-Adha', 'أيام التشريق': 'Days of Tashriq',
  // شاشة الصلاة
  'موضع الشمس الآن على مسارها اليومي بين الصلوات': 'Where the sun is now on its daily path between prayers', '{0} بعد': '{0} in', 'لا يوجد وقت محسوب': 'No time could be calculated',
  'التنبيهات متوقفة. فعّلها ليصلك إشعار عند دخول كل صلاة.': 'Notifications are off. Turn them on to be told when each prayer begins.', 'تفعيل': 'Turn on', 'تنبيه {0}': '{0} notification',
  'ذكر اليوم': 'Dhikr of the day', 'حديث اليوم': 'Hadith of the day', 'عن {0}، ': 'Narrated by {0}, ', 'التنبيهات تعمل داخل تطبيق أندرويد فقط': 'Notifications only work in the Android app', 'فُعّلت التنبيهات': 'Notifications are on',
  // التقويم
  'من الأيام البيض': 'one of the White Days', 'اليوم': 'Today', 'غدًا': 'Tomorrow', 'بعد يومين': 'in 2 days', 'بعد {0} أيام': 'in {0} days', 'بعد {0} يومًا': 'in {0} days', 'الشهر السابق': 'Previous month', 'الشهر التالي': 'Next month',
  'المناسبات القادمة': 'Coming up',
  'التواريخ حسب تقويم أم القرى، وقد يختلف الإعلان الرسمي يومًا حسب رؤية الهلال. يمكنك ضبط الفرق من الإعدادات.': 'Dates follow the Umm al-Qura calendar. The official announcement can differ by a day, depending on the moon sighting. You can adjust for this in Settings.',
  // القبلة
  'شمال': 'North', 'شمال شرق': 'Northeast', 'شرق': 'East', 'جنوب شرق': 'Southeast', 'جنوب': 'South', 'جنوب غرب': 'Southwest', 'غرب': 'West', 'شمال غرب': 'Northwest',
  'القبلة من {0}': 'Qibla from {0}', 'القبلة على {0} درجة من الشمال': 'Qibla at {0} degrees from north', 'القبلة على {0} درجة، وعربسات 5A على {1} درجة من الشمال': 'Qibla at {0} degrees and Arabsat 5A at {1} degrees from north',
  '{0} كم إلى الكعبة': '{0} km to the Kaaba', 'عربسات 5A': 'Arabsat 5A', 'الارتفاع {0}، ميل LNB {1} مع عقارب الساعة': 'Elevation {0}, LNB skew {1} clockwise', 'الارتفاع {0}، ميل LNB {1} عكس عقارب الساعة': 'Elevation {0}, LNB skew {1} counterclockwise',
  '{0} تحت الأفق من هذا الموقع.': '{0} is below the horizon from here.', 'ضع الهاتف أفقيًا أمامك': 'Hold the phone flat in front of you',
  'الزوايا من الشمال الحقيقي باتجاه عقارب الساعة. تعمل البوصلة الحية داخل التطبيق.': 'Angles are clockwise from true north. The live compass works in the app.',
  'لا توجد بوصلة في هذا الجهاز. الزوايا محسوبة من الشمال الحقيقي باتجاه عقارب الساعة.': 'This device has no compass. Angles are clockwise from true north.',
  'أمامك': 'Straight ahead', '{0} يمينًا': '{0} right', '{0} يسارًا': '{0} left', 'أنت باتجاه القبلة': 'You are facing the Qibla', 'اتجاه الهاتف الآن': 'Phone direction now',
  'دقة البوصلة منخفضة. حرّك الهاتف على شكل رقم 8 وأبعده عن المعادن.': 'Compass accuracy is low. Move the phone in a figure 8, away from metal.',
  // الأذكار
  'ذكر واحد': '1 dhikr', 'ذكران': '2 adhkar', '{0} أذكار': '{0} adhkar', '{0} ذكرًا': '{0} adhkar', 'اكتملت': 'Done', '{0} من {1}': '{0} of {1}', 'المسبحة': 'Tasbih counter', 'عدّاد حر': 'Count freely', 'أحاديث من الصحيحين': 'Hadith from the two Sahihs', '{0} حديثًا': '{0} hadith',
  'أدعية اليوم والليلة': 'Duas for day and night', 'إعادة العدّ من البداية': 'Start the count again', 'تم': 'Done', 'اكتملت {0}': 'Completed: {0}', 'تصفير العدّاد': 'Reset the counter', 'العدد المستهدف': 'Target count', 'بلا حد': 'No limit', 'الذكر': 'Dhikr', 'من {0}': 'of {0}', 'اضغط للعدّ': 'Tap to count', 'أتممت {0}': '{0} completed',
  'أذكار الصباح': 'Morning adhkar', 'أذكار المساء': 'Evening adhkar', 'أذكار بعد الصلاة': 'After prayer', 'أذكار النوم': 'Before sleep', 'عند الاستيقاظ': 'On waking', 'الأذان والوضوء': 'Adhan and wudu', 'المسجد والمنزل': 'Mosque and home', 'الطعام والإفطار': 'Food and breaking the fast', 'السفر': 'Travel', 'الهم والكرب': 'Worry and distress', 'المطر والريح': 'Rain and wind',
  'من الفجر إلى الشروق': 'From Fajr to sunrise', 'من العصر إلى المغرب': 'From Asr to Maghrib', 'بعد السلام من الفريضة': 'After the obligatory prayer', 'عند النوم': 'At bedtime',
  'آية الكرسي': 'Ayat al-Kursi', 'سيد الاستغفار': 'The best way to seek forgiveness', 'مئة مرة في اليوم': 'One hundred times a day', 'تمام المئة': 'To complete one hundred', 'ثلاث مرات بعد الفجر والمغرب': 'Three times after Fajr and Maghrib',
  'اجمع كفيك وانفث فيهما واقرأ السور الثلاث، ثم امسح ما استطعت من جسدك': 'Cup your hands, blow lightly into them and recite the three surahs, then wipe over as much of your body as you can',
  'قبل الوضوء': 'Before wudu', 'بعد الوضوء': 'After wudu', 'بعد الأذان': 'After the adhan', 'عند دخول المسجد': 'Entering the mosque', 'عند الخروج من المسجد': 'Leaving the mosque', 'عند الخروج من المنزل': 'Leaving home', 'عند دخول المنزل، ثم سلّم على أهلك': 'Entering home, then greet your family',
  'قبل الطعام': 'Before eating', 'لمن نسي التسمية': 'If you forgot to say it at the start', 'بعد الطعام': 'After eating', 'عند الإفطار': 'Breaking the fast', 'تُزاد عند الرجوع': 'Added on the way back', 'دعوة ذي النون': 'The dua of Dhu al-Nun (Yunus)', 'عند صعوبة أمر': 'When something is difficult', 'عند نزول المطر': 'When it rains', 'بعد نزول المطر': 'After rain', 'عند هبوب الريح': 'When the wind blows',
  // الأذان
  'صوت الأذان': 'Adhan sound', 'إيقاف {0}': 'Stop {0}', 'استماع إلى {0}': 'Listen to {0}', 'حذف {0}': 'Delete {0}', 'إضافة صوت من الهاتف': 'Add a sound from this phone', 'أضف ملف أذان بصوت المؤذن الذي تحبه، وسيُشغَّل كاملًا عند دخول وقت الصلاة.': 'Add an adhan file by the muezzin you like. It plays in full when a prayer begins.',
  'الصلوات': 'Prayers', 'إشعار فقط': 'Notification only', 'صوت الصلوات نفسه': 'Same as other prayers', 'المسجد النبوي': 'The Prophet’s Mosque', 'أذان الفجر، أحمد خلف': 'Fajr adhan, Ahmed Khalaf', 'مصادر الأذان': 'Adhan recordings', 'تسجيل {0}': 'recorded by {0}', 'يُسمع في الوضع الصامت': 'Play in silent mode', 'وإلا يصل إشعار فقط حين يكون الهاتف صامتًا أو في وضع عدم الإزعاج': 'Otherwise you only get a notification when the phone is silent or on Do Not Disturb', 'اضغط مرة أخرى للحذف': 'Tap again to delete',
  'أُضيف: {0}': 'Added: {0}', 'الملف أكبر من 30 ميغابايت. اختر ملفًا أصغر.': 'The file is larger than 30 MB. Choose a smaller one.', 'تعذّرت قراءة الملف. اختر ملفًا صوتيًا مثل MP3.': 'The file couldn’t be read. Choose an audio file such as an MP3.', 'لا يوجد في الهاتف تطبيق لاختيار الملفات.': 'This phone has no app for choosing files.', 'ملف الصوت غير موجود. احذفه وأضفه من جديد.': 'The sound file is missing. Delete it and add it again.',
  // الإعدادات
  'إنقاص {0}': 'Decrease {0}', 'زيادة {0}': 'Increase {0}', 'التنبيهات': 'Notifications', 'تنبيه أوقات الصلاة': 'Prayer times', 'تذكير قبل الصلاة': 'Reminder before prayer', 'بلا': 'None', '5 دقائق': '5 minutes', '10 دقائق': '10 minutes', '15 دقيقة': '15 minutes', '30 دقيقة': '30 minutes',
  'نغمة الإشعار': 'Notification tone', 'تُسمع عند اختيار «إشعار فقط»': 'Heard when you choose “Notification only”', 'تذكير بأذكار الصباح والمساء': 'Morning and evening adhkar', 'ذكر اليوم وحديثه': 'Dhikr and hadith of the day', 'وقت الذكر والحديث': 'Time for dhikr and hadith', '12 ظهرًا': '12 noon', '{0} صباحًا': '{0} AM', '{0} مساءً': '{0} PM',
  'المواقيت': 'Prayer times', 'المدينة': 'City', 'طريقة الحساب': 'Calculation method', 'وقت العصر': 'Asr time', 'الجمهور': 'Standard', 'الحنفي': 'Hanafi', 'تعديل بالدقائق': 'Adjust by minutes', 'التقويم والعرض': 'Calendar and display', 'فرق رؤية الهلال': 'Moon sighting difference', 'اليوم: {0}': 'Today: {0}',
  'المظهر': 'Theme', 'حسب الهاتف': 'Same as phone', 'فاتح': 'Light', 'داكن': 'Dark', 'حجم خط الأذكار': 'Adhkar text size', 'صغير': 'Small', 'متوسط': 'Medium', 'كبير': 'Large', 'كبير جدًا': 'Extra large', 'عربسات 5A في شاشة القبلة': 'Arabsat 5A on the Qibla screen', 'توقيت 24 ساعة': '24-hour time', 'أرقام عربية (١٢٣)': 'Arabic digits (١٢٣)', 'عن التطبيق': 'About',
  'يعمل دون إنترنت، ولا يرسل موقعك إلى أي جهة. المواقيت محسوبة على الجهاز، فإن اختلفت عن أذان مسجدك فاعتمد المسجد واضبط الفرق بالدقائق أعلاه.': 'Works offline and never sends your location anywhere. Times are calculated on this phone. If they differ from your mosque’s adhan, follow the mosque and adjust the minutes above.',
  // المدن والموقع
  'الحالية': 'Current', 'لا توجد مدينة بهذا الاسم. استخدم موقعك بدلًا منها.': 'No city with that name. Use your location instead.', 'اختر المدينة': 'Choose a city', 'ابحث عن مدينة': 'Search for a city', 'تحديد موقعي': 'Use my location', 'جارٍ تحديد الموقع…': 'Finding your location…', 'تم ضبط الموقع: {0}': 'Location set: {0}', 'موقعي الحالي': 'My location',
  'لم يُسمح بالوصول إلى الموقع. اختر مدينتك من القائمة.': 'Location access wasn’t allowed. Choose your city from the list.', 'تعذّر تحديد الموقع. شغّل خدمة الموقع أو اختر مدينتك من القائمة.': 'Your location couldn’t be found. Turn on location or choose your city from the list.', 'الإشعارات محظورة. اسمح بها من إعدادات الهاتف لهذا التطبيق.': 'Notifications are blocked. Allow them for this app in the phone’s settings.',
  // طرق الحساب
  'تلقائي حسب الموقع': 'Automatic, by location', 'رابطة العالم الإسلامي': 'Muslim World League', 'أم القرى': 'Umm al-Qura', 'الهيئة المصرية العامة للمساحة': 'Egyptian General Authority of Survey', 'دبي (حساب فلكي عام)': 'Dubai (general astronomical)', 'الكويت': 'Kuwait', 'جامعة العلوم الإسلامية بكراتشي': 'University of Islamic Sciences, Karachi', 'أمريكا الشمالية (ISNA)': 'North America (ISNA)', 'تركيا (تقريبي)': 'Türkiye (approximate)', 'سنغافورة وماليزيا وإندونيسيا': 'Singapore, Malaysia and Indonesia',
  'وفق طريقة الهيئة العامة للشؤون الإسلامية والأوقاف والزكاة': 'Following the method of the UAE General Authority of Islamic Affairs, Endowments and Zakat', 'وفق تقويم أم القرى': 'Following the Umm al-Qura calendar', 'وفق الهيئة المصرية العامة للمساحة': 'Following the Egyptian General Authority of Survey', 'وفق دار التقويم القطري': 'Following Qatar Calendar House', 'وفق وزارة الأوقاف والشؤون الدينية العُمانية': 'Following Oman’s Ministry of Endowments and Religious Affairs', 'وفق وزارة الأوقاف الأردنية': 'Following Jordan’s Ministry of Awqaf',
  // رمضان
  'الإفطار': 'Iftar', 'الإمساك': 'Imsak', 'الإمساكية': 'Timetable', 'اليوم {0} من رمضان': 'Day {0} of Ramadan', 'مدة الصيام {0}': 'Length of fast {0}', 'دعاء الإفطار': 'Dua for breaking the fast', 'إمساكية رمضان {0}': 'Ramadan {0} timetable', 'التاريخ': 'Date',
  'بداية رمضان ونهايته حسب تقويم أم القرى، وقد تختلفان يومًا حسب رؤية الهلال.': 'The start and end of Ramadan follow the Umm al-Qura calendar and can differ by a day, depending on the moon sighting.', 'الإمساك هنا احتياط يسبق الفجر، والصيام يبدأ مع الفجر.': 'Imsak here is a precaution before Fajr. The fast begins at Fajr.',
  'تنبيه السحور قبل الفجر': 'Suhoor alert before Fajr', 'الإمساك قبل الفجر': 'Imsak before Fajr', '45 دقيقة': '45 minutes', 'ساعة': '1 hour', 'ساعة ونصف': '1½ hours', 'وقت السحور': 'Time for suhoor', 'بقي {0} دقيقة على الفجر': '{0} minutes until Fajr', 'حان وقت الإفطار': 'Time to break the fast',
  // فحص التنبيهات والويدجت
  'فحص التنبيهات': 'Check notifications', 'تأكد من وصولها، وجرّبها بعد دقيقة': 'Make sure they arrive, and try one in a minute', 'تجربة بعد دقيقة': 'Try in one minute', 'إلغاء': 'Cancel', 'تجربة التنبيه': 'Test notification', 'هكذا يصلك تنبيه الصلاة': 'This is how a prayer notification reaches you',
  'اقفل الشاشة الآن. يصل التنبيه بعد {0}': 'Lock the screen now. The notification arrives in {0}', 'يصلك تنبيه حقيقي بالصوت الذي اخترته، كما يصل عند دخول وقت الصلاة.': 'You get a real notification with the sound you chose, just as when a prayer begins.',
  'إشعارات التطبيق': 'App notifications', 'مسموحة': 'Allowed', 'محظورة، ولن يصلك أي تنبيه': 'Blocked, so nothing will reach you', 'قناة أوقات الصلاة': 'Prayer times channel', 'مفعّلة': 'On', 'موقوفة من إعدادات الهاتف': 'Turned off in the phone’s settings',
  'المنبّهات الدقيقة': 'Exact alarms', 'غير مسموحة، وقد تتأخر التنبيهات دقائق': 'Not allowed, so notifications can be minutes late', 'البطارية': 'Battery', 'التطبيق مقيّد في الخلفية، وقد لا تصل التنبيهات': 'Restricted in the background, so notifications may not arrive', 'غير مقيّد': 'Unrestricted',
  'محسَّن. إن تأخرت التنبيهات فاختر «غير مقيّد» من إعدادات البطارية': 'Optimized. If notifications are late, choose “Unrestricted” in the battery settings', 'صوت الهاتف': 'Phone sound', 'صوت المنبّه صفر، ولن يُسمع الأذان': 'Alarm volume is zero, so the adhan won’t be heard', 'الهاتف صامت أو في وضع عدم الإزعاج': 'The phone is silent or on Do Not Disturb', 'مسموع': 'On',
  'التنبيه القادم': 'Next notification', 'لا يوجد. فعّل تنبيه أوقات الصلاة من الإعدادات.': 'None. Turn on prayer times in Settings.', 'آخر تنبيه وصل': 'Last notification', 'وصل في موعده': 'Arrived on time', 'تأخر {0} ثانية': '{0} seconds late', 'تأخر {0} دقيقة': '{0} minutes late',
  'إضافة ويدجت إلى الشاشة الرئيسية': 'Add a widget to the home screen', 'الصلاة القادمة ومواقيت اليوم': 'The next prayer and today’s times', 'شاشتك الرئيسية لا تدعم الإضافة من هنا. اضغط مطولًا عليها ثم اختر الأدوات.': 'Your home screen can’t add it from here. Touch and hold the home screen, then choose Widgets.',
  // نصوص الإشعارات
  'حان وقت صلاة {0}': 'Time for {0}', 'صلاة {0} بعد {1} دقيقة': '{0} in {1} minutes', 'افتح التطبيق لقراءتها': 'Open the app to read them',
  // مدن الإمارات
  'عجمان': 'Ajman', 'دبي': 'Dubai', 'الشارقة': 'Sharjah', 'أبوظبي': 'Abu Dhabi', 'العين': 'Al Ain', 'رأس الخيمة': 'Ras Al Khaimah', 'الفجيرة': 'Fujairah', 'أم القيوين': 'Umm Al Quwain', 'خورفكان وكلباء': 'Khor Fakkan and Kalba', 'الذيد': 'Al Dhaid', 'دبا': 'Dibba', 'حتا': 'Hatta', 'المنامة (عجمان)': 'Manama (Ajman)', 'مصفوت ومزيرع': 'Masfout and Muzairi',
  'لهباب ومرغم': 'Lahbab and Margham', 'مسافي (الفجيرة) والسيجي': 'Masafi (Fujairah) and Al Siji', 'مسافي (رأس الخيمة)': 'Masafi (Ras Al Khaimah)', 'مليحة والمدام': 'Mleiha and Al Madam', 'غليلة وشعم': 'Ghalilah and Sha’am', 'جبل جيس': 'Jebel Jais', 'الحويلات': 'Al Huwaylat', 'السرم': 'Al Sarm', 'الشهامة وغنتوت': 'Al Shahama and Ghantoot', 'مدينة زايد': 'Madinat Zayed', 'ليوا': 'Liwa', 'الرويس والظنة': 'Ruwais and Al Dhannah', 'المرفأ': 'Al Mirfa',
  'السلع والغويفات': 'Sila and Ghuwaifat', 'سويحان': 'Sweihan', 'الخزنة': 'Al Khaznah', 'الظاهرة': 'Al Dhahrah', 'الشويب': 'Al Shuwaib', 'القوع والوقن': 'Al Qua’a and Al Wagan', 'جبل حفيت': 'Jebel Hafeet', 'حميم': 'Hameem', 'جزيرة داس': 'Das Island', 'جزيرة دلما': 'Delma Island', 'جزيرة زركوه': 'Zirku Island', 'صير بونعير': 'Sir Bu Nair', 'أبو موسى': 'Abu Musa', 'طنب الكبرى والصغرى': 'Greater and Lesser Tunb',
  // مدن أخرى
  'مكة المكرمة': 'Makkah', 'المدينة المنورة': 'Madinah', 'الرياض': 'Riyadh', 'جدة': 'Jeddah', 'الدمام': 'Dammam', 'القاهرة': 'Cairo', 'الإسكندرية': 'Alexandria', 'أسوان': 'Aswan', 'الدوحة': 'Doha', 'مسقط': 'Muscat', 'صلالة': 'Salalah', 'مدينة الكويت': 'Kuwait City', 'المنامة': 'Manama', 'عمّان': 'Amman', 'القدس': 'Jerusalem', 'دمشق': 'Damascus', 'بيروت': 'Beirut', 'بغداد': 'Baghdad', 'صنعاء': 'Sana’a', 'الخرطوم': 'Khartoum',
  'طرابلس': 'Tripoli', 'تونس': 'Tunis', 'الجزائر': 'Algiers', 'الرباط': 'Rabat', 'إسطنبول': 'Istanbul', 'كراتشي': 'Karachi', 'نيودلهي': 'New Delhi', 'دكا': 'Dhaka', 'كوالالمبور': 'Kuala Lumpur', 'جاكرتا': 'Jakarta', 'لندن': 'London', 'باريس': 'Paris', 'برلين': 'Berlin', 'نيويورك': 'New York', 'تورونتو': 'Toronto',
};
