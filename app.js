(() => {
'use strict';

/* =====================================================================
   Data
   ===================================================================== */
const APP_VERSION = self.APP_VERSION || '';   // single source: version.js
let   TZ = 3;                         // UTC offset (hours) of the selected city; set by applyTimezone()
const H  = 3600e3, MIN = 60e3;
const HURRY_MS = 30*MIN;   // "Hurry up!" warning in the last 30 minutes of a prayer's time
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);   // own keys only: "constructor" is not a language / city / method

// Every city has a default calculation method (a key of METHODS below) and a default school.
// The school changes Asr (2x shadow for Hanafi is about an hour later than 1x; every official timetable in the Arab
// world, Turkey (Diyanet) and South-East Asia uses 1x) and where the "preferred" part of Asr / Isha ends.
// A city only gets a school where one clearly dominates; a mixed or non-Sunni/Shia-majority place gets 'g' (general):
// the widely published timetable rules, without claiming a school for the user.
// A 9th value (1 or 2) overrides the Asr shadow for the place: Turkey is Hanafi but Diyanet publishes the 1x Asr.
const SCHOOL = { h:'hanafi', s:'shafii', m:'maliki', b:'hanbali', j:'jafari', g:'general' };
const CITY_ROWS = [
  // key, English, Arabic, lat, lng, time zone, method, school (h/s/m/b/j/g), [Asr shadow]
  ['makkah','Makkah','مكة المكرمة',21.4225,39.8262,'Asia/Riyadh','ummalqura','b'],
  ['madinah','Madinah','المدينة المنورة',24.4672,39.6111,'Asia/Riyadh','ummalqura','b'],
  ['jeddah','Jeddah','جدة',21.5433,39.1728,'Asia/Riyadh','ummalqura','b'],
  ['taif','Taif','الطائف',21.2703,40.4158,'Asia/Riyadh','ummalqura','b'],
  ['riyadh','Riyadh','الرياض',24.7136,46.6753,'Asia/Riyadh','ummalqura','b'],
  ['dammam','Dammam','الدمام',26.4207,50.0888,'Asia/Riyadh','ummalqura','b'],
  ['abha','Abha','أبها',18.2164,42.5053,'Asia/Riyadh','ummalqura','b'],
  ['tabuk','Tabuk','تبوك',28.3838,36.5550,'Asia/Riyadh','ummalqura','b'],
  ['dubai','Dubai','دبي',25.2048,55.2708,'Asia/Dubai','dubai','m'],
  ['abudhabi','Abu Dhabi','أبوظبي',24.4539,54.3773,'Asia/Dubai','dubai','m'],
  ['sharjah','Sharjah','الشارقة',25.3463,55.4209,'Asia/Dubai','dubai','m'],
  ['kuwait','Kuwait City','مدينة الكويت',29.3759,47.9774,'Asia/Kuwait','kuwait','m'],
  ['doha','Doha','الدوحة',25.2854,51.5310,'Asia/Qatar','qatar','b'],
  ['manama','Manama','المنامة',26.2285,50.5860,'Asia/Bahrain','gulf','g'],
  ['muscat','Muscat','مسقط',23.5880,58.3829,'Asia/Muscat','gulf','g'],
  ['sanaa','Sanaa','صنعاء',15.3694,44.1910,'Asia/Aden','ummalqura','g'],
  ['baghdad','Baghdad','بغداد',33.3152,44.3661,'Asia/Baghdad','mwl','g'],
  ['damascus','Damascus','دمشق',33.5138,36.2765,'Asia/Damascus','mwl','g'],
  ['beirut','Beirut','بيروت',33.8938,35.5018,'Asia/Beirut','mwl','g'],
  ['jerusalem','Jerusalem','القدس',31.7683,35.2137,'Asia/Jerusalem','jordan','s'],
  ['gaza','Gaza','غزة',31.5017,34.4668,'Asia/Gaza','jordan','s'],
  ['amman','Amman','عمّان',31.9454,35.9284,'Asia/Amman','jordan','g'],
  ['cairo','Cairo','القاهرة',30.0444,31.2357,'Africa/Cairo','egypt','s'],
  ['alexandria','Alexandria','الإسكندرية',31.2001,29.9187,'Africa/Cairo','egypt','s'],
  ['khartoum','Khartoum','الخرطوم',15.5007,32.5599,'Africa/Khartoum','mwl','m'],
  ['tripoli','Tripoli','طرابلس',32.8872,13.1913,'Africa/Tripoli','mwl','m'],
  ['tunis','Tunis','تونس',36.8065,10.1815,'Africa/Tunis','tunisia','m'],
  ['algiers','Algiers','الجزائر',36.7538,3.0588,'Africa/Algiers','algeria','m'],
  ['oran','Oran','وهران',35.6971,-0.6308,'Africa/Algiers','algeria','m'],
  ['casablanca','Casablanca','الدار البيضاء',33.5731,-7.5898,'Africa/Casablanca','morocco','m'],
  ['rabat','Rabat','الرباط',34.0209,-6.8416,'Africa/Casablanca','morocco','m'],
  ['marrakesh','Marrakesh','مراكش',31.6295,-7.9811,'Africa/Casablanca','morocco','m'],
  ['dakar','Dakar','داكار',14.7167,-17.4677,'Africa/Dakar','mwl','m'],
  ['lagos','Lagos','لاغوس',6.5244,3.3792,'Africa/Lagos','mwl','m'],
  ['mogadishu','Mogadishu','مقديشو',2.0469,45.3182,'Africa/Mogadishu','mwl','s'],
  ['nairobi','Nairobi','نيروبي',-1.2921,36.8219,'Africa/Nairobi','mwl','s'],
  ['daressalaam','Dar es Salaam','دار السلام',-6.7924,39.2083,'Africa/Dar_es_Salaam','mwl','s'],
  ['capetown','Cape Town','كيب تاون',-33.9249,18.4241,'Africa/Johannesburg','mwl','s'],
  ['johannesburg','Johannesburg','جوهانسبرغ',-26.2041,28.0473,'Africa/Johannesburg','mwl','g'],
  ['istanbul','Istanbul','إسطنبول',41.0082,28.9784,'Europe/Istanbul','turkey','h',1],
  ['ankara','Ankara','أنقرة',39.9334,32.8597,'Europe/Istanbul','turkey','h',1],
  ['izmir','Izmir','إزمير',38.4237,27.1428,'Europe/Istanbul','turkey','h',1],
  ['tehran','Tehran','طهران',35.6892,51.3890,'Asia/Tehran','tehran','j'],
  ['mashhad','Mashhad','مشهد',36.2605,59.6168,'Asia/Tehran','tehran','j'],
  ['qom','Qom','قم',34.6416,50.8746,'Asia/Tehran','jafari','j'],
  ['karachi','Karachi','كراتشي',24.8607,67.0011,'Asia/Karachi','karachi','h'],
  ['lahore','Lahore','لاهور',31.5204,74.3587,'Asia/Karachi','karachi','h'],
  ['islamabad','Islamabad','إسلام آباد',33.6844,73.0479,'Asia/Karachi','karachi','h'],
  ['delhi','Delhi','دلهي',28.6139,77.2090,'Asia/Kolkata','karachi','h'],
  ['mumbai','Mumbai','مومباي',19.0760,72.8777,'Asia/Kolkata','karachi','h'],
  ['dhaka','Dhaka','دكا',23.8103,90.4125,'Asia/Dhaka','karachi','h'],
  ['kabul','Kabul','كابل',34.5553,69.2075,'Asia/Kabul','karachi','h'],
  ['colombo','Colombo','كولومبو',6.9271,79.8612,'Asia/Colombo','karachi','s'],
  ['tashkent','Tashkent','طشقند',41.2995,69.2401,'Asia/Tashkent','karachi','h'],
  ['jakarta','Jakarta','جاكرتا',-6.2088,106.8456,'Asia/Jakarta','indonesia','s'],
  ['surabaya','Surabaya','سورابايا',-7.2575,112.7521,'Asia/Jakarta','indonesia','s'],
  ['makassar','Makassar','ماكاسار',-5.1477,119.4327,'Asia/Makassar','indonesia','s'],
  ['kualalumpur','Kuala Lumpur','كوالالمبور',3.1390,101.6869,'Asia/Kuala_Lumpur','malaysia','s'],
  ['singapore','Singapore','سنغافورة',1.3521,103.8198,'Asia/Singapore','singapore','s'],
  ['tokyo','Tokyo','طوكيو',35.6762,139.6503,'Asia/Tokyo','mwl','g'],
  ['london','London','لندن',51.5074,-0.1278,'Europe/London','mwl','g'],
  ['birmingham','Birmingham','برمنغهام',52.4862,-1.8904,'Europe/London','mwl','g'],
  ['manchester','Manchester','مانشستر',53.4808,-2.2426,'Europe/London','mwl','g'],
  ['paris','Paris','باريس',48.8566,2.3522,'Europe/Paris','france','g'],
  ['berlin','Berlin','برلين',52.5200,13.4050,'Europe/Berlin','mwl','g'],
  ['amsterdam','Amsterdam','أمستردام',52.3676,4.9041,'Europe/Amsterdam','mwl','g'],
  ['brussels','Brussels','بروكسل',50.8503,4.3517,'Europe/Brussels','mwl','g'],
  ['madrid','Madrid','مدريد',40.4168,-3.7038,'Europe/Madrid','mwl','g'],
  ['rome','Rome','روما',41.9028,12.4964,'Europe/Rome','mwl','g'],
  ['vienna','Vienna','فيينا',48.2082,16.3738,'Europe/Vienna','mwl','g'],
  ['stockholm','Stockholm','ستوكهولم',59.3293,18.0686,'Europe/Stockholm','mwl','g'],
  ['oslo','Oslo','أوسلو',59.9139,10.7522,'Europe/Oslo','mwl','g'],
  ['copenhagen','Copenhagen','كوبنهاغن',55.6761,12.5683,'Europe/Copenhagen','mwl','g'],
  ['helsinki','Helsinki','هلسنكي',60.1699,24.9384,'Europe/Helsinki','mwl','g'],
  ['moscow','Moscow','موسكو',55.7558,37.6173,'Europe/Moscow','russia','g'],
  ['kazan','Kazan','قازان',55.7887,49.1221,'Europe/Moscow','russia','g'],
  ['sarajevo','Sarajevo','سراييفو',43.8563,18.4131,'Europe/Sarajevo','mwl','g'],
  ['lisbon','Lisbon','لشبونة',38.7223,-9.1393,'Europe/Lisbon','portugal','g'],
  ['newyork','New York','نيويورك',40.7128,-74.0060,'America/New_York','isna','g'],
  ['chicago','Chicago','شيكاغو',41.8781,-87.6298,'America/Chicago','isna','g'],
  ['houston','Houston','هيوستن',29.7604,-95.3698,'America/Chicago','isna','g'],
  ['losangeles','Los Angeles','لوس أنجلوس',34.0522,-118.2437,'America/Los_Angeles','isna','g'],
  ['toronto','Toronto','تورنتو',43.6532,-79.3832,'America/Toronto','isna','g'],
  ['montreal','Montreal','مونتريال',45.5017,-73.5673,'America/Toronto','isna','g'],
  ['vancouver','Vancouver','فانكوفر',49.2827,-123.1207,'America/Vancouver','isna','g'],
  ['saopaulo','São Paulo','ساو باولو',-23.5505,-46.6333,'America/Sao_Paulo','mwl','g'],
  ['sydney','Sydney','سيدني',-33.8688,151.2093,'Australia/Sydney','mwl','g'],
  ['melbourne','Melbourne','ملبورن',-37.8136,144.9631,'Australia/Melbourne','mwl','g'],
];
const CITIES = {};
CITY_ROWS.forEach(([k, en, ar, lat, lng, tz, method, sc, asr]) => { CITIES[k] = { lat, lng, tz, method, madhhab:SCHOOL[sc], asr, ar, en }; });
// What a school changes in the times:
//   factor:    Asr shadow, Hanafi (Abu Hanifa) = 2x object height, all the others = 1x.
//   ishaShare: where the preferred part of Isha ends, as a share of the night:
//              a third for Shafi'i and Maliki, the middle of the night for Hanafi, Hanbali and Ja'fari.
//   nightEnd:  what that night is measured to. 'fajr' (true dawn): Hanafi, Maliki, Shafi'i (the apparent position) and
//              Ja'fari (Sistani: "midnight is halfway between sunset and true dawn"). 'sunrise': the Hanbali madhhab's
//              own texts (Kashshaf al-Qina', Ibn Taymiyya; contemporary Hanbalis such as Ibn Uthaymeen use Fajr) and
//              'general', the usual sunset-to-sunrise midpoint.
//   asrPref:   where the preferred part of Asr ends: 'mithlayn' = shadow twice the object (Shafi'i),
//              'isfirar' = the sun turning yellow (the others).
// 'general' is the widely published rule set (Asr 1x, preferred until midnight) for people who follow no named school.
const MADHHABS = {
  hanafi:  { factor:2, ishaShare:1/2, nightEnd:'fajr',    asrPref:'isfirar',  ar:'الحنفي',  en:'Hanafi'  },
  shafii:  { factor:1, ishaShare:1/3, nightEnd:'fajr',    asrPref:'mithlayn', ar:'الشافعي', en:'Shafi\u2019i' },
  maliki:  { factor:1, ishaShare:1/3, nightEnd:'fajr',    asrPref:'isfirar',  ar:'المالكي', en:'Maliki'  },
  hanbali: { factor:1, ishaShare:1/2, nightEnd:'sunrise', asrPref:'isfirar',  ar:'الحنبلي', en:'Hanbali' },
  jafari:  { factor:1, ishaShare:1/2, nightEnd:'fajr',    asrPref:'isfirar',  ar:'الجعفري', en:'Ja\u2019fari (Shia)' },
  general: { factor:1, ishaShare:1/2, nightEnd:'sunrise', asrPref:'isfirar',  ar:'عام (دون مذهب)', en:'General (no school)' },
};
const ASR_RULES = ['auto', 'standard', 'hanafi'];   // the Asr setting: by school / region, or forced
// Ja'fari fiqh: Dhuhr and Asr (and Maghrib and Isha) share a time. The first part belongs to the first prayer alone and
// the last part to the second, as long as it takes to pray four (or three) rak'ahs. Approximate lengths:
const FOUR_RAKAAT = 10*MIN, THREE_RAKAAT = 8*MIN;
// Calculation methods.
//   fajr:         sun angle below the horizon at Fajr (deg)
//   isha:         sun angle below the horizon at Isha (deg)   -- or --
//   ishaMin:      minutes after Maghrib (ishaMinRamadan: a longer gap during Ramadan)
//   maghribAngle: Maghrib when the sun is this far below the horizon (Shia methods); default = sunset
// Methods marked "(approx.)" use the authority's twilight angles only: their official minute
// adjustments (safety margins) are not applied, so they can differ from the published timetable by a few minutes.
const METHODS = {
  ummalqura: { fajr:18.5, ishaMin:90, ishaMinRamadan:120, ar:'لجنة أم القرى',                   en:'Umm Al-Qura Committee' },
  mwl:       { fajr:18,   isha:17,                         ar:'رابطة العالم الإسلامي',           en:'Muslim World League' },
  egypt:     { fajr:19.5, isha:17.5,                       ar:'الهيئة المصرية العامة للمساحة',    en:'Egyptian General Authority of Survey' },
  karachi:   { fajr:18,   isha:18,                         ar:'جامعة العلوم الإسلامية، كراتشي',   en:'University of Islamic Sciences, Karachi' },
  isna:      { fajr:15,   isha:15,                         ar:'الجمعية الإسلامية لأمريكا الشمالية', en:'Islamic Society of North America (ISNA)' },
  gulf:      { fajr:19.5, ishaMin:90,                      ar:'منطقة الخليج',                    en:'Gulf Region' },
  kuwait:    { fajr:18,   isha:17.5,                       ar:'الكويت',                          en:'Kuwait' },
  qatar:     { fajr:18,   ishaMin:90,                      ar:'قطر',                             en:'Qatar' },
  dubai:     { fajr:18.2, isha:18.2,                       ar:'دبي',                             en:'Dubai' },
  jordan:    { fajr:18,   isha:18,                         ar:'وزارة الأوقاف الأردنية (تقريبي)',   en:'Ministry of Awqaf, Jordan (approx.)' },
  turkey:    { fajr:18,   isha:17,                         ar:'رئاسة الشؤون الدينية التركية (تقريبي)', en:'Diyanet, Turkey (approx.)' },
  russia:    { fajr:16,   isha:15,                         ar:'الإدارة الروحية لمسلمي روسيا',     en:'Spiritual Administration of Muslims of Russia' },
  france:    { fajr:12,   isha:12,                         ar:'اتحاد المنظمات الإسلامية في فرنسا', en:'UOIF, France' },
  portugal:  { fajr:18,   ishaMin:77,                      ar:'الجالية الإسلامية في لشبونة',      en:'Islamic Community of Lisbon' },
  morocco:   { fajr:19,   isha:17,                         ar:'المغرب',                          en:'Morocco' },
  algeria:   { fajr:18,   isha:17,                         ar:'الجزائر',                         en:'Algeria' },
  tunisia:   { fajr:18,   isha:18,                         ar:'تونس',                            en:'Tunisia' },
  singapore: { fajr:20,   isha:18,                         ar:'مجلس الشؤون الإسلامية بسنغافورة',  en:'Majlis Ugama Islam Singapura' },
  malaysia:  { fajr:18,   isha:18,                         ar:'جاكيم، ماليزيا',                  en:'JAKIM, Malaysia' },   // 20 deg until 2019, then 18 deg (MKI, Nov 2019)
  indonesia: { fajr:20,   isha:18,                         ar:'وزارة الشؤون الدينية الإندونيسية (تقريبي)', en:'Kemenag, Indonesia (approx.)' },
  moonsight: { fajr:18,   isha:18,                         ar:'لجنة رؤية الهلال العالمية (تقريبي)', en:'Moonsighting Committee Worldwide (approx.)' },
  jafari:    { fajr:16,   isha:14, maghribAngle:4,         ar:'الجعفري (معهد ليفا، قم)',          en:'Shia Ithna-Ashari (Leva Institute, Qom)' },
  tehran:    { fajr:17.7, isha:14, maghribAngle:4.5,       ar:'معهد الجيوفيزياء، جامعة طهران',    en:'Institute of Geophysics, University of Tehran' },
};
const SUN_HORIZON = -0.833;           // sunrise / sunset
const ASR_URGENT_ALT = 5;             // sun altitude (deg) ~ when it turns yellow -> Asr urgent time

const PRAYERS = ['fajr','dhuhr','asr','maghrib','isha'];
const COLORS  = { fajr:'#5b7cfa', dhuhr:'#f0b429', asr:'#2fbf8f', maghrib:'#e8486f', isha:'#9b5de5' };
const INK     = { fajr:'#ffffff', dhuhr:'#2b1d00', asr:'#04271b', maghrib:'#ffffff', isha:'#ffffff' };
// The dial shows 24h on a 12h face, so AM and PM times share angles. Fajr and Isha each get their
// own lane (Fajr can collide with Isha and with Maghrib/Asr depending on season); the daytime
// prayers share the outer one. Inner -> outer: Fajr, Isha, Dhuhr/Asr/Maghrib.
const LANE_OF = { fajr:'in', isha:'mid', dhuhr:'out', asr:'out', maghrib:'out' };

const I18N = {
  ar: {
    title:'مدار الصلاة', city:'المدينة', timezone:'المنطقة الزمنية (تلقائي)', madhhab:'المذهب', langBtn:'EN',
    method:'طريقة الحساب', settings:'الموقع والمذهب وطريقة الحساب', editLoc:'تغيير الموقع والمذهب وطريقة الحساب', defaultTag:'افتراضي', defaultFor:'الطريقة الافتراضية لـ', done:'تم',
    names:{fajr:'الفجر',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'},
    noPrayer:'لا وقت صلاة',
    preferred:'وقت الاختيار', urgent:'وقت الاضطرار', prayerTime:'وقت الصلاة',
    sub:{
      fajr:'حتى الشروق', dhuhr:'حتى دخول العصر', maghrib:'حتى دخول العشاء',
      asrUrgent:'اصفرار الشمس', asrUrgentMithlayn:'بعد صيرورة الظل مثليه',
      ishaPref:'حتى منتصف الليل', ishaUrgent:'بعد منتصف الليل',
      ishaPrefThird:'حتى ثلث الليل', ishaUrgentThird:'بعد ثلث الليل',
    },
    validNow:'يجوز أداؤها الآن', stillValid:'ما زال وقتها قائمًا',
    sharedWith: n => `مشتركة مع ${n}`, shares: (a,b) => `${a} و${b} يشتركان في هذا الوقت`,
    fq:{
      btn:'أقوال المذاهب في وقت الصلاة', title: n => n, sub:'أقوال المذاهب في وقت الصلاة',
      starts:'أوله', ends:'آخره', best:'الأفضل', yours:'مذهبك', jumuah:'صلاة الجمعة',
      general:'لم تحدد مذهبًا، فيعتمد التطبيق القواعد الأشهر في التقاويم: العصر عند مثل الشيء، والأفضل في العشاء إلى منتصف الليل.',
      used:'يحسب التطبيق وقت العصر، وحدود وقتي العصر والعشاء المعروضة في البطاقة، على مذهبك. ويبقى الباقي للاطلاع.',
      disclaimer:'ملخّص لما هو مشهور في كتب المذاهب. وللفتوى الشخصية يُرجع إلى عالم من أهل مذهبك.',
    },
    left:'متبقي', startsIn:'تبدأ بعد', ended:'انتهى الوقت', now:'الآن',
    prefEndsIn:'الاختيار ينتهي بعد', inUrgent:'أنت الآن في وقت الاضطرار',
    onTime:'أنت الآن في وقت الصلاة', hurry: d => `أسرع! بقي ${d} فقط!`,
    notYet: n => `لم يحن وقت ${n} بعد`, passed: n => `لقد مضى وقت ${n}`,
    midnight:'منتصف الليل',
    updTitle:'يتوفر إصدار جديد', updMsg: s => `سيتم تحديث التطبيق تلقائيًا خلال ${s} ثوانٍ…`,
    today:'اليوم', editDate:'تغيير التاريخ', close:'إغلاق', info:'معلومات',
    full:'ملء الشاشة', fullHint:'تُخفى الأزرار. اضغط في أي مكان للعودة.',
    aboutTitle:'ساعة مرئية لمواقيت الصلاة', by:'إعداد', author:'شعيب فدا', version:'الإصدار',
    dedication:'صدقة جارية عن أبيه', dedName:'محمد مسعود مولوي حامد',
    useGps:'📍 استخدام موقعي الحالي (GPS)', locating:'جارٍ تحديد موقعك…', myLoc:'موقعي', customLoc:'إحداثيات مخصصة',
    jumuah:'الجمعة', allTimes:'مواقيت الصلوات الخمس', dialLabel:'ساعة مواقيت الصلاة',
    notSet:'لم يُحدَّد بعد', searchCity:'ابحث عن مدينة', noResults:'لا توجد نتائج', refreshLoc:'تحديث موقعي', refreshing:'جارٍ التحديث…',
    enterCoords:'إدخال الإحداثيات', advanced:'خيارات متقدمة',
    asrRule:'وقت العصر', asrAuto: f => `تلقائي (${f}× الظل)`, asrStd:'مثل الشيء (الجمهور)', asrHanafi:'مثلا الشيء (الحنفي)',
    hlRule:'قاعدة خطوط العرض العليا', hlAuto:'تلقائي (موصى به)', hlSeventh:'سُبع الليل', hlAngle:'حسب الزاوية',
    digits:'الأرقام', digitsArab:'هندية (٠١٢٣)', digitsLatn:'غربية (0123)',
    hlNote: r => `عند هذا الخط من العرض لا تصل الشمس إلى زاوية الفجر أو العشاء (أو تكون الليلة قصيرة جدًا)، لذا قُدِّر الفجر والعشاء بقاعدة «${r}». راجع الجهة الرسمية في بلدك.`,
    polarNote:'لا تشرق الشمس ولا تغرب بشكل معتاد عند هذا الخط من العرض، لذا حُسبت المواقيت على خط العرض 64°. راجع الجهة الرسمية في بلدك.',
    disclaimer:'مواقيت محسوبة وليست من تقويم رسمي، وقد تختلف ببضع دقائق عن مسجدك أو الجهة الرسمية في بلدك.',
    hijriNote:'التاريخ الهجري بحسب تقويم أم القرى، وقد يختلف بيوم عن الرؤية المحلية للهلال.',
    privacy:'يُحفظ في متصفحك فقط (localStorage) المدينة التي اخترتها وإحداثيات موقعك إن استخدمت GPS. لا يُرسَل أي شيء إلى خادم. إذا أضفت الصفحة إلى المفضلة فقد يتضمن الرابط الإعدادات (وإحداثياتك إن كان موقعك مخصصًا). كما يتذكر المتصفح إن أخفيت تلميح تثبيت التطبيق.',
    live:{ now: n => `حان وقت ${n}`, sel: (n,a,b) => `${n}، من ${a} إلى ${b}` },
    install:{
      title:'ثبّت التطبيق', textMobile:'افتحه من شاشتك الرئيسية بسرعة، ويعمل دون إنترنت.', textDesktop:'افتحه في نافذته الخاصة بسرعة، ويعمل دون إنترنت.',
      btn:'تثبيت', how:'الطريقة', close:'إغلاق',
      iosTitle:'تثبيت على الآيفون والآيباد', iosIntro:'أضف مدار الصلاة إلى الشاشة الرئيسية ليفتح كتطبيق بملء الشاشة ويعمل دون إنترنت.',
      s1:'اضغط على زر المشاركة', s1Pad:'اضغط على زر المشاركة أعلى الشاشة', s1Hint:'لا تراه؟ اضغط أولًا على «⋯» (أو زر القائمة بجانب شريط العنوان) ثم «مشاركة».',
      s2:'اختر «إضافة إلى الشاشة الرئيسية»', s2Hint:'اضغط «عرض المزيد» إن لزم. وإن لم تجدها فمرّر إلى آخر القائمة، واضغط «تعديل الإجراءات» ثم أضفها.', row:'إضافة إلى الشاشة الرئيسية',
      s3:'فعّل «فتح كتطبيق ويب» ثم اضغط «إضافة»', webApp:'فتح كتطبيق ويب', add:'إضافة', cancel:'إلغاء', got:'فهمت',
      inApp:'أنت داخل متصفح مدمج في تطبيق آخر (مثل إنستغرام أو واتساب)، ولا يتيح الإضافة إلى الشاشة الرئيسية. افتح هذه الصفحة في Safari أولًا، من قائمة «⋯» اختر «فتح في المتصفح».',
      menuText:'افتح قائمة المتصفح (⋮ أو ⋯) ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». إن لم تجد الخيار فقد لا يدعم متصفحك التثبيت، جرّب Chrome أو Safari.',
    },
    manualTitle:'إدخال الإحداثيات', manualText:'أدخل خط العرض وخط الطول والمنطقة الزمنية لأي مكان في العالم.', useGpsShort:'استخدام موقعي الحالي (GPS)',
    gps:{
      denied:{ title:'الوصول إلى الموقع محظور', text:'نحتاج إلى موقعك لحساب مواقيت الصلاة بدقة. يمكنك السماح بالوصول من إعدادات المتصفح، أو إدخال الإحداثيات يدويًا.',
        help:'اضغط على أيقونة القفل (أو الإعدادات) بجانب عنوان الموقع، ثم اختر «الموقع» ← «سماح»، وبعدها اضغط «حاول مرة أخرى».' },
      prompt:{ title:'نحتاج إلى إذنك', text:'اسمح بالوصول إلى موقعك ليتمكن التطبيق من حساب مواقيت الصلاة في مكانك. لا يُرسَل موقعك إلى أي جهة.' },
      unavailable:{ title:'تعذّر تحديد موقعك', text:'لم يتمكن الجهاز من تحديد موقعك. تأكد من تشغيل خدمة الموقع (GPS) ثم حاول مرة أخرى، أو أدخل الإحداثيات يدويًا.' },
      timeout:{ title:'استغرق تحديد الموقع وقتًا طويلًا', text:'لم نحصل على إشارة الموقع في الوقت المناسب. جرّب مكانًا أكثر انفتاحًا، أو أدخل الإحداثيات يدويًا.' },
      unsupported:{ title:'تحديد الموقع غير مدعوم', text:'هذا المتصفح أو الجهاز لا يدعم تحديد الموقع. يمكنك إدخال الإحداثيات يدويًا.' },
      insecure:{ title:'يتطلب اتصالًا آمنًا', text:'لا يسمح المتصفح بتحديد الموقع إلا عبر اتصال آمن (HTTPS). افتح التطبيق عبر رابط آمن، أو أدخل الإحداثيات يدويًا.' },
    },
    allow:'السماح بالوصول إلى الموقع', retry:'حاول مرة أخرى', manual:'إدخال الإحداثيات يدويًا', manualHide:'إخفاء الإحداثيات اليدوية',
    backTo: n => `العودة إلى ${n}`,
    lat:'خط العرض', lng:'خط الطول', fTz:'المنطقة الزمنية', useCoords:'استخدام هذه الإحداثيات',
    badLat:'خط العرض يجب أن يكون رقمًا بين 90- و 90', badLng:'خط الطول يجب أن يكون رقمًا بين 180- و 180', badTz:'المنطقة الزمنية غير معروفة، مثال: Asia/Riyadh',
  },
  en: {
    title:'Prayer Orbit', city:'City', timezone:'Time zone (automatic)', madhhab:'School of thought', langBtn:'ع',
    method:'Calculation method', settings:'Location, school & calculation method', editLoc:'Change location, school & calculation method', defaultTag:'default', defaultFor:'Default for', done:'Done',
    names:{fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'},
    noPrayer:'No prayer now',
    preferred:'Preferred', urgent:'Urgent', prayerTime:'Prayer time',
    sub:{
      fajr:'Until sunrise', dhuhr:'Until Asr', maghrib:'Until Isha',
      asrUrgent:'Sun turns yellow', asrUrgentMithlayn:'Shadow twice the object',
      ishaPref:'Until midnight', ishaUrgent:'After midnight',
      ishaPrefThird:'Until a third of the night', ishaUrgentThird:'After a third of the night',
    },
    validNow:'Valid to pray now', stillValid:'Still valid',
    sharedWith: n => `Shared with ${n}`, shares: (a,b) => `${a} and ${b} share this time`,
    fq:{
      btn:'What the schools say about this prayer\u2019s time', title: n => n, sub:'Positions of the schools of thought',
      starts:'Starts', ends:'Ends', best:'Preferred', yours:'Your school', jumuah:'Jumu\u2019ah',
      general:'No school is selected, so the app uses the most widely published timetable rules: Asr at one shadow, and Isha preferred until midnight.',
      used:'The app uses your school for the start of Asr and for the limits shown on the card for Asr and Isha. The rest is for reference.',
      disclaimer:'A summary of what is commonly stated in the schools\u2019 texts. For a personal ruling, ask a qualified scholar of your school.',
    },
    left:'left', startsIn:'Starts in', ended:'Time has ended', now:'Now',
    prefEndsIn:'Preferred time ends in', inUrgent:'You are in the urgent time',
    onTime:'You are on time to pray', hurry: d => `Hurry up! Only ${d} left!`,
    notYet: n => `It's not time for ${n} yet`, passed: n => `The time for ${n} has already passed`,
    midnight:'Midnight',
    updTitle:'A new version is available', updMsg: s => `The app will refresh automatically in ${s} second${s===1?'':'s'}…`,
    today:'Today', editDate:'Change date', close:'Close', info:'About',
    full:'Full screen', fullHint:'Hides the buttons. Tap anywhere to go back.',
    aboutTitle:'Visual clock for prayer times', by:'Created by', author:'Shoaib Feda', version:'Version',
    dedication:'Ongoing charity on behalf of his father', dedName:'Mohammad Masood Mawlawi Hamid',
    useGps:'📍 Use my GPS location', locating:'Finding your location…', myLoc:'My location', customLoc:'Custom coordinates',
    jumuah:'Jumu\u2019ah', allTimes:'All five prayer times', dialLabel:'Prayer times clock',
    notSet:'Not set yet', searchCity:'Search for a city', noResults:'No results', refreshLoc:'Refresh my location', refreshing:'Refreshing…',
    enterCoords:'Enter coordinates', advanced:'Advanced options',
    asrRule:'Asr time', asrAuto: f => `Automatic (${f}\u00d7 shadow)`, asrStd:'Shadow once the object (most schools)', asrHanafi:'Shadow twice the object (Hanafi)',
    hlRule:'High-latitude rule', hlAuto:'Automatic (recommended)', hlSeventh:'One-seventh of the night', hlAngle:'Angle-based',
    digits:'Numerals', digitsArab:'Arabic-Indic (٠١٢٣)', digitsLatn:'Western (0123)',
    hlNote: r => `At this latitude the sun doesn\u2019t get far enough below the horizon for Fajr / Isha (or the night is very short), so they are estimated with the \u201c${r}\u201d rule. Check your local authority.`,
    polarNote:'The sun doesn\u2019t rise or set normally at this latitude, so times are calculated for latitude 64\u00b0. Check your local authority.',
    disclaimer:'Calculated times, not from an official timetable. They may differ by a few minutes from your local mosque or authority.',
    hijriNote:'The Hijri date follows the Umm al-Qura calendar and can differ by a day from local moon sighting.',
    privacy:'Only this browser stores (in localStorage) the city you chose and, if you use GPS, your coordinates. Nothing is sent to a server. If you bookmark the page, the link may carry your settings (and your coordinates for a custom location). It also remembers if you dismissed the install hint.',
    live:{ now: n => `It is time for ${n}`, sel: (n,a,b) => `${n}, ${a} to ${b}` },
    install:{
      title:'Install the app', textMobile:'Open it from your home screen, and it works offline.', textDesktop:'Open it in its own window, and it works offline.',
      btn:'Install', how:'How to', close:'Close',
      iosTitle:'Install on iPhone & iPad', iosIntro:'Add Prayer Orbit to your Home Screen so it opens full screen like an app and works offline.',
      s1:'Tap the Share button', s1Pad:'Tap the Share button at the top of the screen', s1Hint:'Can\u2019t see it? First tap \u201c\u22ef\u201d (or the menu button beside the address bar), then \u201cShare\u201d.',
      s2:'Choose \u201cAdd to Home Screen\u201d', s2Hint:'Tap \u201cView More\u201d if needed. Not listed? Scroll to the end of the list, tap \u201cEdit Actions\u201d and add it.', row:'Add to Home Screen',
      s3:'Turn on \u201cOpen as Web App\u201d, then tap \u201cAdd\u201d', webApp:'Open as Web App', add:'Add', cancel:'Cancel', got:'Got it',
      inApp:'You\u2019re in a browser built into another app (such as Instagram or WhatsApp), and it can\u2019t add to the Home Screen. Open this page in Safari first: tap \u201c\u22ef\u201d and choose \u201cOpen in Browser\u201d.',
      menuText:'Open your browser menu (\u22ee or \u22ef) and choose \u201cInstall app\u201d or \u201cAdd to Home screen\u201d. If you don\u2019t see it, your browser may not support installing: try Chrome or Safari.',
    },
    manualTitle:'Enter coordinates', manualText:'Enter the latitude, longitude and time zone of any place in the world.', useGpsShort:'Use my GPS location',
    gps:{
      denied:{ title:'Location access is blocked', text:'We need your location to calculate accurate prayer times. You can allow access in your browser settings, or enter coordinates manually.',
        help:'Tap the lock (or settings) icon next to the address bar, set \u201cLocation\u201d to \u201cAllow\u201d, then press \u201cTry again\u201d.' },
      prompt:{ title:'We need your permission', text:'Allow access to your location so prayer times can be calculated for where you are. Your location never leaves your device.' },
      unavailable:{ title:'Couldn\u2019t find your location', text:'Your device couldn\u2019t work out where you are. Make sure location services (GPS) are turned on and try again, or enter coordinates manually.' },
      timeout:{ title:'Locating took too long', text:'We didn\u2019t get a location signal in time. Try somewhere more open, or enter coordinates manually.' },
      unsupported:{ title:'Location isn\u2019t supported', text:'This browser or device can\u2019t provide your location. You can enter coordinates manually instead.' },
      insecure:{ title:'A secure connection is required', text:'Browsers only share your location over a secure connection (HTTPS). Open the app through a secure link, or enter coordinates manually.' },
    },
    allow:'Allow location access', retry:'Try again', manual:'Enter coordinates manually', manualHide:'Hide manual coordinates',
    backTo: n => `Back to ${n}`,
    lat:'Latitude', lng:'Longitude', fTz:'Time zone', useCoords:'Use these coordinates',
    badLat:'Latitude must be a number between -90 and 90', badLng:'Longitude must be a number between -180 and 180', badTz:'Unknown time zone, e.g. Asia/Riyadh',
  },
};

// The two parts of Asr's and Isha's time, named the way each school names them. 'general' keeps the plain words
// (I18N: preferred / urgent). Hanafi has no time of necessity: after the preferred time it is makruh. Shafi'i: the time of
// choice, then the permissible time. Maliki and Hanbali: the time of choice, then the time of necessity (Ja'fari: idtirar).
const TERMS = (() => {
  const choice = { ar:'وقت الاختيار', en:'Time of choice' };
  const mk = (late, inLate, lateEn, inLateEn, lateAr) => ({
    ar:{ pref:choice.ar, late:lateAr || late, ends:'يخرج وقت الاختيار بعد', inLate },
    en:{ pref:choice.en, late:lateEn, ends:'Time of choice ends in', inLate:inLateEn },
  });
  const necessity = mk('وقت الضرورة', 'أنت الآن في وقت الضرورة', 'Time of necessity', 'You are in the time of necessity');
  return {
    hanafi:  { ar:{ pref:'بلا كراهة', late:'مكروه', ends:'ينتهي وقت عدم الكراهة بعد', inLate:'أنت الآن في وقت الكراهة' },
               en:{ pref:'Without karaha', late:'Makruh', ends:'Time without karaha ends in', inLate:'You are in the makruh time' } },
    shafii:  mk('وقت الجواز', 'خرج وقت الاختيار، والصلاة جائزة', 'Permissible (jawaz)', 'The time of choice has passed; still permissible'),
    maliki:  necessity,
    hanbali: necessity,
    jafari:  mk('وقت الاضطرار', 'أنت الآن في وقت الاضطرار', 'Time of necessity', 'You are in the time of necessity'),
  };
})();

/* =====================================================================
   Astronomy (no API, pure math)
   ===================================================================== */
const rad = d => d*Math.PI/180, deg = r => r*180/Math.PI;
const sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d)), tan = d => Math.tan(rad(d));
const fix = (a,b) => a - b*Math.floor(a/b);

function sunPosition(jd){
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028*D, 360);
  const q = fix(280.459 + 0.98564736*D, 360);
  const L = fix(q + 1.915*sin(g) + 0.020*sin(2*g), 360);
  const e = 23.439 - 0.00000036*D;
  const RA = fix(deg(Math.atan2(cos(e)*sin(L), cos(L)))/15, 24);
  let eqt = q/15 - RA; if (eqt > 12) eqt -= 24; if (eqt < -12) eqt += 24;
  const decl = deg(Math.asin(sin(e)*sin(L)));
  return { decl, eqt };
}

function isRamadan(y,m,d){
  try{
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',timeZone:'UTC'})
      .formatToParts(new Date(Date.UTC(y,m,d,12)));
    return Number(parts.find(p => p.type==='month').value) === 9;
  }catch(e){ return false; }
}

// High-latitude rules. Where the sun never gets 15-19 degrees below the horizon (northern Europe and
// Canada in summer), Fajr / Isha by angle don't exist. These rules limit how far Fajr may be before
// sunrise and Isha after sunset to a share of the night:
//   seventh = one seventh of the night   angle = angle/60 of the night (18 degrees = 30% of the night)
// ("Middle of the night" is left out on purpose: it puts Fajr and Isha on the very same minute.)
const HL_RULES = ['seventh','angle'];
const HL_LAT   = 48;                  // from this latitude the rule also caps angle-based times
const POLAR_LAT = 64;                 // where the sun doesn't rise or set, calculate as if at this latitude
const hlRuleFor = (lat, rule) => HL_RULES.includes(rule) ? rule : (Math.abs(lat) > HL_LAT ? 'seventh' : 'angle');
const hlPortion = (rule, angle) => rule === 'seventh' ? 1/7 : angle/60;

// y, m (0-based), d are the calendar date in the city's time zone.
// Times are absolute instants built from UTC, so they don't depend on the zone's offset
// (which can change on a daylight-saving day).
// Asr shadow factor: the user's Asr setting, else the place's own rule (Turkey), else the school's.
const asrFactor = (city, madhhab) =>
  state.asr === 'hanafi' ? 2 : state.asr === 'standard' ? 1 : (city.asr || MADHHABS[madhhab].factor);

function dayTimes(city, madhhab, method, y, m, d){
  const M = METHODS[method];
  const jafari = madhhab === 'jafari';
  const base = Date.UTC(y,m,d);                              // UTC midnight of that calendar date
  // the sun's position at local solar noon (not UTC noon), so far-east / far-west cities are not off by a minute
  const jd   = Date.UTC(y,m,d,12)/864e5 + 2440587.5 - city.lng/360;
  const { decl, eqt } = sunPosition(jd);
  const transit = 12 - city.lng/15 - eqt;                    // hours after `base` (UTC)
  const cosHA = (alt, lat) => (sin(alt) - sin(lat)*sin(decl)) / (cos(lat)*cos(decl));
  const info = { hl:null, polar:false };

  // Midnight sun / polar night: sunrise and sunset don't exist, so calculate for a latitude that has them.
  let lat = city.lat;
  if (Math.abs(cosHA(SUN_HORIZON, lat)) > 1){
    lat = Math.max(-POLAR_LAT, Math.min(POLAR_LAT, lat));
    info.polar = true;
  }
  // hours from transit at an altitude; NaN when the sun never reaches it
  const ha = alt => {
    const c = cosHA(alt, lat);
    return Math.abs(c) > 1 ? NaN : deg(Math.acos(c))/15;
  };
  // Round to the minute on the safe side: a prayer (or a fast broken) before its time is not valid, and a prayer
  // after the sun has risen is not a Fajr. So a time that STARTS is rounded up and a time that ENDS is rounded down.
  const up   = h => Math.ceil((base + h*H)/MIN - 1e-6)*MIN;
  const down = h => Math.floor((base + h*H)/MIN + 1e-6)*MIN;
  const near = h => Math.round((base + h*H)/MIN)*MIN;       // the night's length is measured without any bias

  const sunriseH = transit - ha(SUN_HORIZON), sunsetH = transit + ha(SUN_HORIZON);
  const nightH   = sunriseH + 24 - sunsetH;                  // sunset -> next sunrise
  const rule     = hlRuleFor(city.lat, state.hl);
  // the chosen share of the night also caps angle times that do exist: always at high latitudes or when a rule
  // was picked by hand; otherwise only the "never more than half the night" sanity limit applies
  const strict   = Math.abs(city.lat) > HL_LAT || state.hl !== 'auto';

  const factor = asrFactor(city, madhhab);
  const shadowAlt = f => deg(Math.atan(1/(f + tan(Math.abs(lat - decl)))));   // sun altitude when the shadow = f x object + noon shadow
  const maghribH = M.maghribAngle != null && !isNaN(ha(-M.maghribAngle)) ? transit + ha(-M.maghribAngle) : sunsetH;
  const maghrib = up(maghribH);
  const asr = up(transit + ha(shadowAlt(factor)));
  // Asr lasts until Maghrib begins. For Ja'fari that is the disappearance of the eastern redness (4 deg), about 20
  // minutes after the geometric sunset, so the two must meet: otherwise Asr would "end" while it is still its time.
  const asrEnd = (jafari || M.maghribAngle == null) ? maghrib : down(sunsetH);
  // the end of Asr's preferred part: the sun turning yellow, or (Shafi'i) the shadow reaching twice the object
  const mithlayn = MADHHABS[madhhab].asrPref === 'mithlayn' && factor < 2;
  let asrUrgent = down(transit + ha(mithlayn ? shadowAlt(2) : ASR_URGENT_ALT));
  if (isNaN(asrUrgent)) asrUrgent = asrEnd - 30*MIN;
  asrUrgent = Math.min(Math.max(asrUrgent, asr + 10*MIN), asrEnd - 5*MIN);

  // Fajr: the angle time, or when it doesn't exist / is too far from sunrise, a share of the night before sunrise
  let fajrH = transit - ha(-M.fajr);
  const fajrMax = nightH * hlPortion(rule, M.fajr);
  if (isNaN(fajrH) || sunriseH - fajrH > (strict ? fajrMax : nightH/2)){
    fajrH = sunriseH - fajrMax; info.hl = rule;
  }

  let isha;
  if (M.ishaMin != null){
    const gap = (M.ishaMinRamadan && isRamadan(y,m,d)) ? M.ishaMinRamadan : M.ishaMin;
    isha = Math.min(maghrib + gap*MIN, up(sunsetH + nightH/2));   // never past the middle of a (very short) night
  } else {
    let ishaH = transit + ha(-M.isha);
    const ishaMax = nightH * hlPortion(rule, M.isha);
    if (isNaN(ishaH) || ishaH - sunsetH > (strict ? ishaMax : nightH/2)){
      ishaH = sunsetH + ishaMax; info.hl = rule;
    }
    isha = Math.max(up(ishaH), maghrib + MIN);
  }

  return {
    fajr:    up(fajrH),
    sunrise: down(sunriseH),
    dhuhr:   up(transit + 1/60),
    asr, asrUrgent, asrEnd, maghrib, isha, info,
    // the night, for its middle and its third: from sunset (for Ja'fari the disappearance of the eastern redness) to
    // the next true dawn or sunrise, as the school measures it
    night:   near(jafari && !isNaN(maghribH) ? maghribH : sunsetH),
    fajrN:   near(fajrH),
    sunriseN: near(sunriseH),
  };
}

// A "cycle" runs from Fajr to the next Fajr, so after midnight we are still in
// yesterday's Isha (urgent part) and the dial stays correct.
// `date` ({y,m,d}) is an optional chosen day; without it the cycle follows the live time.
function buildCycle(now, cityKey, madhhab, method, date){
  const city = CITIES[cityKey];
  let y, m, d;
  if (date){
    ({ y, m, d } = date);
  } else {
    const r = new Date(now + TZ*H);
    y = r.getUTCFullYear(); m = r.getUTCMonth(); d = r.getUTCDate();
    if (now < dayTimes(city, madhhab, method, y, m, d).fajr){
      const p = new Date(Date.UTC(y,m,d-1)); y = p.getUTCFullYear(); m = p.getUTCMonth(); d = p.getUTCDate();
    }
  }
  const n = new Date(Date.UTC(y,m,d+1));
  const a = dayTimes(city, madhhab, method, y, m, d);
  const b = dayTimes(city, madhhab, method, n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
  // The night is measured to the next true dawn or to sunrise, as the school does (see MADHHABS). The school also decides
  // which part of it Isha's preferred time covers: a third or the middle.
  const nightEnd = MADHHABS[madhhab].nightEnd === 'fajr' ? b.fajrN : b.sunriseN;
  const limit = Math.round((a.night + (nightEnd - a.night)*MADHHABS[madhhab].ishaShare)/MIN)*MIN;
  const midnight = Math.round((a.night + (nightEnd - a.night)/2)/MIN)*MIN;
  // keep the preferred part of Isha non-empty even if a high-latitude rule puts Isha at/after that limit
  const ishaUrgent = Math.min(Math.max(limit, a.isha + 10*MIN), Math.max(b.fajr - 10*MIN, a.isha + 10*MIN));
  // Ja'fari: Dhuhr / Asr and Maghrib / Isha share a time. Asr is valid once Dhuhr's four rak'ahs can be prayed and Dhuhr
  // until Asr's last four before sunset; Isha is valid after Maghrib's three and Maghrib until midnight (less Isha's four).
  const jafari = madhhab === 'jafari';
  const shared = {
    asrFrom:     jafari ? Math.min(a.asr,  a.dhuhr + FOUR_RAKAAT)   : null,
    dhuhrUntil:  jafari ? a.asrEnd - FOUR_RAKAAT                    : null,
    ishaFrom:    jafari ? Math.min(a.isha, a.maghrib + THREE_RAKAAT) : null,
    maghribUntil: jafari ? midnight - FOUR_RAKAAT                    : null,
  };
  return {
    fajr:    { start:a.fajr,    end:a.sunrise },
    dhuhr:   { start:a.dhuhr,   end:a.asr,     until:shared.dhuhrUntil },
    // Ja'fari fiqh has no "sun turns yellow" boundary inside Asr's time: it simply lasts until Maghrib begins
    asr:     { start:a.asr,     end:a.asrEnd,  urgent:jafari ? null : a.asrUrgent, from:shared.asrFrom },
    maghrib: { start:a.maghrib, end:a.isha,    until:shared.maghribUntil },
    isha:    { start:a.isha,    end:b.fajr,    urgent:ishaUrgent, from:shared.ishaFrom },
    end: b.fajr,
    friday: new Date(Date.UTC(y,m,d)).getUTCDay() === 5,
    hl: a.info.hl || b.info.hl,                    // rule used for Fajr / Isha, or null
    polar: a.info.polar || b.info.polar,
  };
}

/* =====================================================================
   Formatting
   ===================================================================== */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
// North Africa writes Western digits even in Arabic; everywhere else Arabic-Indic is the default. The user can switch.
const WESTERN_DIGIT_TZ = ['Africa/Casablanca','Africa/El_Aaiun','Africa/Algiers','Africa/Tunis','Africa/Tripoli','Africa/Nouakchott'];
const arabDigits = () => state.lang === 'ar' && (state.digits ? state.digits === 'arab' : !WESTERN_DIGIT_TZ.includes(CITIES[state.city].tz));
const num = n => arabDigits() ? String(n).replace(/\d/g, d => AR_DIGITS[d]) : String(n);
const nuTag = () => arabDigits() ? 'nu-arab' : 'nu-latn';
const T = () => I18N[state.lang];

function fmtTime(ts){
  const r = new Date(ts + TZ*H);
  const h = r.getUTCHours(), mi = r.getUTCMinutes();
  const h12 = h%12 || 12;
  const suffix = state.lang==='ar' ? (h<12 ? 'ص':'م') : (h<12 ? 'AM':'PM');
  return `<span class="tm">${num(h12)}:${num(String(mi).padStart(2,'0'))}<small>${suffix}</small></span>`;
}
function fmtTimeText(ts){
  const r = new Date(ts + TZ*H);
  const h = r.getUTCHours(), mi = r.getUTCMinutes();
  return { digits: `${num(h%12||12)}:${num(String(mi).padStart(2,'0'))}`,
           suffix: state.lang==='ar' ? (h<12?'ص':'م') : (h<12?'AM':'PM') };
}
const fmtTimeLabel = ts => { const q = fmtTimeText(ts); return `${q.digits} ${q.suffix}`; };
function fmtDur(ms){
  const total = Math.max(1, Math.ceil(ms/MIN));
  const h = Math.floor(total/60), m = total%60;
  if (state.lang === 'en'){
    return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ');
  }
  const hw = h===1 ? 'ساعة' : h===2 ? 'ساعتان' : (h>=3 && h<=10) ? `${num(h)} ساعات` : `${num(h)} ساعة`;
  const mw = m===1 ? 'دقيقة' : m===2 ? 'دقيقتان' : (m>=3 && m<=10) ? `${num(m)} دقائق` : `${num(m)} دقيقة`;
  return [h && hw, m && mw].filter(Boolean).join(' و');
}

/* =====================================================================
   State
   ===================================================================== */
// ?date=, ?at= and ?sel= only exist to preview a given day / time / prayer while developing: they are ignored on a real host.
const DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
const params = new URLSearchParams(location.search);
const testParam = k => DEV ? params.get(k) : null;
const saved = (() => { try { const o = JSON.parse(localStorage.getItem('prayer-clock')||'{}'); return o && typeof o === 'object' ? o : {}; } catch(e){ return {}; } })();
if (saved.v !== 2) delete saved.madhhab;     // older versions saved Hanafi for everybody: use the region's default instead

/* ---- "My location": one extra place (key 'gps') filled from the GPS or typed-in coordinates ---- */
const deviceTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch(e){ return 'UTC'; } };
const validTz  = z => typeof z === 'string' && z.length < 64 && zoneOffset(z, Date.now()) != null;
const validLat = v => Number.isFinite(v) && v >= -90  && v <= 90;
const validLng = v => Number.isFinite(v) && v >= -180 && v <= 180;
// accepts Arabic-Indic / Persian digits, a decimal comma and the typographic minus
const parseCoord = s => {
  const clean = String(s == null ? '' : s).trim()
    .replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x0660)
    .replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x06F0)
    .replace(/[,\u066B\u060C]/g, '.').replace(/[\u2212\u2012-\u2014]/g, '-').replace(/\u00b0/g, '');
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : NaN;
};
const km = (a, b) => {                                   // great-circle distance
  const dLa = rad(b.lat-a.lat), dLo = rad(b.lng-a.lng);
  const h = Math.sin(dLa/2)**2 + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLo/2)**2;
  return 12742*Math.asin(Math.sqrt(h));
};
// Best default calculation method for a spot: by time zone (the first matching entry wins, so exceptions come
// before their "America/" style prefix), else the nearest known city (<= 600 km), else MWL.
const TZ_METHODS = {
  'America/Sao_Paulo':'mwl', 'America/Argentina/':'mwl', 'America/Bogota':'mwl', 'America/Santiago':'mwl', 'America/Lima':'mwl', 'America/Caracas':'mwl',
  'America/':'isna', 'US/':'isna', 'Canada/':'isna',
  'Africa/Cairo':'egypt',
  'Asia/Karachi':'karachi', 'Asia/Kolkata':'karachi', 'Asia/Calcutta':'karachi', 'Asia/Dhaka':'karachi', 'Asia/Kabul':'karachi',
  'Asia/Riyadh':'ummalqura', 'Asia/Dubai':'dubai', 'Asia/Muscat':'gulf', 'Asia/Kuwait':'kuwait', 'Asia/Qatar':'qatar', 'Asia/Bahrain':'gulf', 'Asia/Amman':'jordan',
  'Asia/Singapore':'singapore', 'Asia/Kuala_Lumpur':'malaysia', 'Asia/Kuching':'malaysia',
  'Asia/Jakarta':'indonesia', 'Asia/Pontianak':'indonesia', 'Asia/Makassar':'indonesia', 'Asia/Jayapura':'indonesia',
  'Africa/Casablanca':'morocco', 'Africa/Algiers':'algeria', 'Africa/Tunis':'tunisia',
  'Europe/Paris':'france', 'Asia/Tehran':'tehran', 'Europe/Moscow':'russia', 'Europe/Istanbul':'turkey', 'Asia/Istanbul':'turkey', 'Europe/Lisbon':'portugal',
};
const tzHit = (table, tz) => Object.keys(table).find(k => k.endsWith('/') ? tz.startsWith(k) : tz === k);
function nearestCity(lat, lng){
  let best = null, bd = 600;
  Object.entries(CITIES).forEach(([k, c]) => {
    if (k === 'gps') return;
    const d = km({lat,lng}, c); if (d < bd){ bd = d; best = c; }
  });
  return best;
}
function guessMethod(lat, lng, tz){
  const hit = tzHit(TZ_METHODS, tz);
  if (hit) return TZ_METHODS[hit];
  const c = nearestCity(lat, lng);
  return c ? c.method : 'mwl';
}
// Default school by region (same idea as the method): where one clearly dominates. Hanafi (2x Asr shadow) where timetables
// use it: South Asia, Afghanistan and Central Asia. Elsewhere 'general': the standard 1x Asr, which is what the Arab
// world, Turkey (Diyanet, via TZ_ASR) and South-East Asia publish, without claiming a school for the user.
const TZ_SCHOOLS = {
  'Asia/Karachi':'hanafi', 'Asia/Kolkata':'hanafi', 'Asia/Calcutta':'hanafi', 'Asia/Dhaka':'hanafi', 'Asia/Kabul':'hanafi',
  'Europe/Istanbul':'hanafi', 'Asia/Istanbul':'hanafi',
  'Asia/Tashkent':'hanafi', 'Asia/Samarkand':'hanafi', 'Asia/Dushanbe':'hanafi', 'Asia/Bishkek':'hanafi', 'Asia/Ashgabat':'hanafi',
  'Asia/Tehran':'jafari', 'Asia/Riyadh':'hanbali', 'Asia/Qatar':'hanbali', 'Asia/Kuwait':'maliki',
  'Africa/Casablanca':'maliki', 'Africa/Algiers':'maliki', 'Africa/Tunis':'maliki', 'Africa/Tripoli':'maliki', 'Africa/Nouakchott':'maliki',
};
const TZ_ASR = ['Europe/Istanbul', 'Asia/Istanbul'];     // Hanafi, but the official (Diyanet) Asr is the 1x one
function guessMadhhab(lat, lng, tz){
  const hit = tzHit(TZ_SCHOOLS, tz);
  if (hit) return TZ_SCHOOLS[hit];
  const c = nearestCity(lat, lng);
  return c ? c.madhhab : 'general';
}
function setCustomPlace(lat, lng, tz, kind){
  const nm = kind === 'manual' ? I18N.ar.customLoc : I18N.ar.myLoc, ne = kind === 'manual' ? I18N.en.customLoc : I18N.en.myLoc;
  const co = ` \u2066(${lat.toFixed(2)}\u00b0, ${lng.toFixed(2)}\u00b0)\u2069`;
  CITIES.gps = { lat, lng, tz, kind, method:guessMethod(lat, lng, tz), madhhab:guessMadhhab(lat, lng, tz),
    asr: TZ_ASR.includes(tz) ? 1 : undefined, ar:nm + co, en:ne + co };
}

// Where the settings come from: a link (?city=&method=&madhhab=&lat=&lng=&tz=) wins over this browser's storage,
// so a bookmark or a Home Screen app still opens with the right setup after the browser forgot its data.
const urlCustom = (() => {
  const lat = parseCoord(params.get('lat')), lng = parseCoord(params.get('lng')), tz = params.get('tz');
  return validLat(lat) && validLng(lng) && validTz(tz) ? { lat, lng, tz, kind: params.get('kind') === 'manual' ? 'manual' : 'gps' } : null;
})();
const custom = urlCustom || (saved.custom && validLat(saved.custom.lat) && validLng(saved.custom.lng) && validTz(saved.custom.tz) ? saved.custom : null);
if (custom) setCustomPlace(custom.lat, custom.lng, custom.tz, custom.kind === 'manual' ? 'manual' : 'gps');

const fromUrl = ['city','method','madhhab','lat','lng'].some(k => params.has(k));
const src = fromUrl ? { city:params.get('city'), method:params.get('method'), madhhab:params.get('madhhab') } : saved;
// first visit: the city that shares the device's time zone (London for a UK phone), else Makkah
const startCity = () => Object.keys(CITIES).find(k => k !== 'gps' && CITIES[k].tz === deviceTz()) || 'makkah';
const cityKey = has(CITIES, src.city) ? src.city : (fromUrl && urlCustom ? 'gps' : startCity());

const state = {
  lang:     has(I18N, params.get('lang')) ? params.get('lang') : has(I18N, saved.lang) ? saved.lang : 'ar',
  city:     cityKey,
  madhhab:  has(MADHHABS, src.madhhab) ? src.madhhab : CITIES[cityKey].madhhab,
  method:   has(METHODS, src.method) ? src.method : CITIES[cityKey].method,
  hl:       ['auto', ...HL_RULES].includes(params.get('hl')) ? params.get('hl') : ['auto', ...HL_RULES].includes(saved.hl) ? saved.hl : 'auto',
  asr:      ASR_RULES.includes(params.get('asr')) ? params.get('asr') : ASR_RULES.includes(saved.asr) ? saved.asr : 'auto',
  digits:   ['arab','latn'].includes(params.get('digits')) ? params.get('digits') : ['arab','latn'].includes(saved.digits) ? saved.digits : null,   // null = by region
  // chosen day {y,m,d}; null = today (live). Never saved: every page load starts on today.
  date: (m => m ? { y:+m[1], m:+m[2]-1, d:+m[3] } : null)(/^(\d{4})-(\d{2})-(\d{2})$/.exec(testParam('date') || '')),
  sel: PRAYERS.includes(testParam('sel')) ? testParam('sel') : null,  // manually selected prayer (null = follow current time)
  cycle: null,
  minuteKey: -1,
};
// The last real city picked: where "City" mode returns to when leaving "My location". `uiMode` is which of the two
// the settings dialog shows (a choice between a listed city and a GPS / typed-in place).
let lastCity = has(CITIES, saved.lastCity) && saved.lastCity !== 'gps' ? saved.lastCity : state.city !== 'gps' ? state.city : startCity();
let uiMode = state.city === 'gps' ? 'loc' : 'city';
// Remember the setup in this browser and in the address bar (history.replaceState: no new history entries).
function syncUrl(){
  try{
    const u = new URL(location.href), q = u.searchParams;
    ['city','method','madhhab','lat','lng','tz','kind','lang','hl','asr','digits'].forEach(k => q.delete(k));
    q.set('city', state.city); q.set('method', state.method); q.set('madhhab', state.madhhab);
    if (state.city === 'gps' && CITIES.gps){
      const g = CITIES.gps;
      q.set('lat', g.lat.toFixed(4)); q.set('lng', g.lng.toFixed(4)); q.set('tz', g.tz);
      if (g.kind === 'manual') q.set('kind', 'manual');
    }
    q.set('lang', state.lang);
    if (state.hl !== 'auto') q.set('hl', state.hl);
    if (state.asr !== 'auto') q.set('asr', state.asr);
    if (state.digits) q.set('digits', state.digits);
    history.replaceState(history.state, '', u.pathname + '?' + q.toString() + u.hash);
  }catch(e){}
}
const save = () => {
  try {
    const g = CITIES.gps;
    localStorage.setItem('prayer-clock', JSON.stringify({ v:2, lang:state.lang, city:state.city, lastCity, madhhab:state.madhhab, method:state.method,
      hl:state.hl, asr:state.asr, digits:state.digits, custom: g ? { lat:g.lat, lng:g.lng, tz:g.tz, kind:g.kind } : undefined }));
  } catch(e){}
  syncUrl();
};

// UTC offset (hours) of an IANA time zone at a given instant, independent of the device's own zone.
function zoneOffset(zone, ts){
  try{
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone:zone, hourCycle:'h23', year:'numeric', month:'numeric',
      day:'numeric', hour:'numeric', minute:'numeric', second:'numeric' })
      .formatToParts(new Date(ts)).forEach(x => { p[x.type] = +x.value; });
    const asUtc = Date.UTC(p.year, p.month-1, p.day, p.hour, p.minute, p.second);
    return Math.round((asUtc - Math.floor(ts/1000)*1000)/MIN)/60;
  }catch(e){ return null; }
}
// Demo only: Ctrl+←/→ (Ctrl+Shift for bigger steps) shifts the app's clock back / forward. Memory only, a reload resets it.
let demoShift = 0;
// Every city has its own time zone; all times shown use it, whatever the device's zone is.
// Evaluated at the chosen day (or now), so daylight saving is respected where a city has it.
function applyTimezone(){
  const zone = CITIES[state.city].tz;
  const ref = state.date ? Date.UTC(state.date.y, state.date.m, state.date.d, 12) - TZ*H : Date.now() + demoShift;
  const off = zoneOffset(zone, ref);
  if (off != null) TZ = off;
}
const tzLabel = () => {
  const o = TZ, sign = o < 0 ? '-' : '+', a = Math.abs(o), h = Math.floor(a), mi = Math.round((a-h)*60);
  return `${CITIES[state.city].tz.replace(/_/g,' ')} (UTC${sign}${h}${mi ? ':' + String(mi).padStart(2,'0') : ''})`;
};
applyTimezone();

// ?at=15:30 lets you preview any time of day (city time) while developing (localhost only)
function nowMs(){
  const at = testParam('at');
  if (at && /^\d{1,2}:\d{2}$/.test(at)){
    const r = new Date(Date.now() + demoShift + TZ*H);
    const [hh,mm] = at.split(':').map(Number);
    return Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), hh, mm) - TZ*H;
  }
  return Date.now() + demoShift;
}

/* =====================================================================
   Dial
   ===================================================================== */
const $ = s => document.querySelector(s);
const svg = $('#dial');
const CX = 200, CY = 200;
const DISC_R = 54;                       // centre disc (clock time only)
const LANES = { out:{ r:149.5, w:33 }, mid:{ r:112.5, w:33 }, in:{ r:75.5, w:33 } };   // 59-92, 96-129, 133-166
const EDGE = 4, SW = 3;                  // gap at a real break in time / half stroke (px)
const HALF = 12*H;

const angleOf = ts => (fix(ts + TZ*H, HALF)/HALF)*360;
const pt = (r,a) => [CX + r*sin(a), CY - r*cos(a)];
const f = n => n.toFixed(2);

function sectorPath(lane, a0, span, trimS, trimE){
  const rIn = lane.r - lane.w/2 + SW, rOut = lane.r + lane.w/2 - SW;
  const s = a0 + deg((trimS+SW)/lane.r), e = a0 + span - deg((trimE+SW)/lane.r);
  if (e - s < 1) return null;
  const big = (e-s) > 180 ? 1 : 0;
  const [x0,y0] = pt(rOut,s), [x1,y1] = pt(rOut,e), [x2,y2] = pt(rIn,e), [x3,y3] = pt(rIn,s);
  return { s, e, d:`M${f(x0)} ${f(y0)}A${rOut} ${rOut} 0 ${big} 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${rIn} ${rIn} 0 ${big} 0 ${f(x3)} ${f(y3)}Z` };
}

// choose the label angle inside [lo,hi] that reads closest to horizontal, near the middle
function labelAngle(lo, hi){
  const mid = (lo+hi)/2;
  if (hi <= lo) return mid;
  let best = null, bestScore = Infinity;
  for (let a = lo; a <= hi; a += 1){
    const tilt = Math.abs(sin(a));
    const score = (tilt <= 0.5 ? 0 : 10 + tilt*10) + Math.abs(a-mid)/Math.max(1,(hi-lo));
    if (score < bestScore){ bestScore = score; best = a; }
  }
  return best;
}

// does another prayer in the same lane end exactly where `p` starts (or start where it ends)?
const TOUCH = 3*MIN;
function touchesBefore(p){
  const c = state.cycle;
  return PRAYERS.some(q => q!==p && LANE_OF[q]===LANE_OF[p] && Math.abs(c[q].end - c[p].start) < TOUCH);
}
function touchesAfter(p){
  const c = state.cycle;
  return PRAYERS.some(q => q!==p && LANE_OF[q]===LANE_OF[p] && Math.abs(c[q].start - c[p].end) < TOUCH);
}

function buildDial(){
  const t = T(), c = state.cycle;
  let defs = '', body = '', labels = '';

  // lane tracks
  Object.values(LANES).forEach(l => {
    body += `<circle class="track" cx="${CX}" cy="${CY}" r="${l.r}" stroke-width="${l.w}"/>`;
  });

  PRAYERS.forEach(p => {
    const lane = LANES[LANE_OF[p]], { start, end, urgent } = c[p];
    const a0 = angleOf(start);
    const k = 360/HALF;
    const parts = urgent
      ? [{ from:start, to:urgent, u:false }, { from:urgent, to:end, u:true }]
      : [{ from:start, to:end, u:false }];

    if (urgent){
      defs += `<pattern id="h-${p}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="9" height="9" fill="${COLORS[p]}" fill-opacity=".2"/><rect width="4.5" height="9" fill="${COLORS[p]}"/></pattern>`;
    }

    const tf = fmtTimeLabel;
    let g = `<g class="prayer" data-p="${p}" style="--c:${COLORS[p]}" tabindex="0" role="button" aria-pressed="false" aria-label="${pname(p)}, ${tf(start)} \u2013 ${tf(end)}">`;
    let prefRange = null;
    parts.forEach((part,i) => {
      // only leave a gap where there is a real gap in time; touching times sit flush
      const trimS = i===0 ? (touchesBefore(p) ? 0 : EDGE) : 0;
      const trimE = i===parts.length-1 ? (touchesAfter(p) ? 0 : EDGE) : 0;
      const pa0 = a0 + (part.from-start)*k, span = (part.to-part.from)*k;
      const sp = sectorPath(lane, pa0, span, trimS, trimE);
      if (!sp) return;
      g += `<path class="sector${part.u?' urgent':''}" d="${sp.d}" ${part.u?`style="fill:url(#h-${p})"`:''}/>`;
      if (!part.u) prefRange = sp;
    });

    // label sits on the solid (preferred) part
    if (prefRange){
      const name = pname(p), perEm = name.length * (state.lang==='ar' ? .58 : .62);
      // shrink the font on short arcs so the name never spills onto the neighbouring ring
      const arcLen = (prefRange.e - prefRange.s) * Math.PI/180 * lane.r;
      const fs = Math.max(11, Math.min(18, (arcLen - 10) / perEm));
      const textLen = perEm * fs;
      const pad = deg((textLen/2 + 5)/lane.r);
      const lo = prefRange.s + pad, hi = prefRange.e - pad;
      const th = fix(labelAngle(lo, hi), 360);
      const [x,y] = pt(lane.r, th);
      const rot = (th > 90 && th < 270) ? th + 180 : th;
      g += `<text class="lbl" fill="${INK[p]}" font-size="${f(fs)}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">${name}</text>`;
    }
    g += '</g>';
    body += g;
  });

  // hour ticks + numerals (drawn under hand)
  let face = '';
  for (let h = 1; h <= 12; h++){
    const a = h*30, [x1,y1] = pt(171,a), [x2,y2] = pt(176,a), [nx,ny] = pt(188,a);
    face += `<line class="tick" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
    face += `<text class="num${h%3===0?' big':''}" x="${f(nx)}" y="${f(ny)}">${num(h)}</text>`;
  }

  svg.innerHTML = `
    <defs>${defs}</defs>
    ${face}
    ${body}
    <g id="hand">
      <line class="hl" x1="${CX}" y1="${CY-DISC_R}" x2="${CX}" y2="${CY-LANES.out.r}" stroke="#0a1020" stroke-width="7" stroke-linecap="round" opacity=".55"/>
      <line class="hl" x1="${CX}" y1="${CY-DISC_R}" x2="${CX}" y2="${CY-LANES.out.r}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <circle id="knob" cx="${CX}" cy="${CY-LANES.out.r}" r="9" fill="#fff" stroke="#0a1020" stroke-width="3.5"/>
    </g>
    <circle class="disc" cx="${CX}" cy="${CY}" r="${DISC_R}"/>
    <text id="csuf" x="${CX}" y="${CY+22}" text-anchor="middle" font-size="15" font-weight="700" fill="#aab4d6"></text>
    <text id="ctime" x="${CX}" y="${CY+1}" text-anchor="middle" font-size="30"></text>
    <text id="csub" x="${CX}" y="${CY+34}"></text>`;
  applySelection();
}

function applySelection(){
  const sel = currentSel();
  svg.classList.add('has-sel');
  svg.querySelectorAll('.prayer').forEach(g => {
    g.classList.toggle('sel', g.dataset.p === sel);
    g.setAttribute('aria-pressed', String(g.dataset.p === sel));
  });
}

/* =====================================================================
   Current / selected prayer, live update
   ===================================================================== */
function currentPrayer(now){
  if (state.date) return null;            // browsing another day: nothing is "current"
  const c = state.cycle;
  return PRAYERS.find(p => now >= c[p].start && now < c[p].end) || null;
}
function nextPrayer(now){
  if (state.date) return 'fajr';
  const c = state.cycle;
  return PRAYERS.find(p => c[p].start > now) || 'fajr';
}
function currentSel(){ const now = nowMs(); return state.sel || currentPrayer(now) || nextPrayer(now); }
// Dhuhr is called Jumu'ah on Fridays (the day of the displayed cycle)
const pname = p => (p === 'dhuhr' && state.cycle && state.cycle.friday) ? T().jumuah : T().names[p];

function renderCard(now){
  const t = T(), p = currentSel(), { start, end, urgent, from, until } = state.cycle[p];
  const cur = currentPrayer(now), pn = pname(p);
  const school = MADHHABS[state.madhhab];
  const tm = TERMS[state.madhhab] ? TERMS[state.madhhab][state.lang]
    : { pref:t.preferred, late:t.urgent, ends:t.prefEndsIn, inLate:t.inUrgent };       // the school's own words

  // Ja'fari: Dhuhr / Asr and Maghrib / Isha share a time. `from` = valid before its own preferred time, `until` = still
  // valid after it (null for every other school and for Fajr).
  const pair = (p === 'dhuhr' || p === 'asr') ? ['dhuhr', 'asr'] : ['maghrib', 'isha'];
  const partner = pair[0] === p ? pair[1] : pair[0];
  const sharedMsg = `<span class="ok">${t.shares(pname(pair[0]), pname(pair[1]))}</span>`;
  const early = from != null && now >= from && now < start;
  const late  = until != null && now >= end && now < until;
  const hurryMsg = left => left <= HURRY_MS ? `<span class="warn">${t.hurry(fmtDur(left))}</span>` : '';

  // status
  let big, cap = '';
  const preview = !!state.date;
  const active = !preview && now >= start && now < end;
  if (preview) big = '';
  else if (early){
    big = t.validNow;
    cap = sharedMsg;
  }
  else if (now < start){
    big = `${t.startsIn} ${fmtDur(start-now)}`;
    cap = `<span>${t.notYet(pn)}</span>`;
  }
  else if (late){
    big = `${t.left} ${fmtDur(until-now)}`;
    cap = hurryMsg(until-now) || sharedMsg;
  }
  else if (now >= end){
    big = t.ended;
    cap = `<span>${t.passed(pn)}</span>`;
  }
  else {
    big = `${t.left} ${fmtDur(end-now)}`;
    // the last line is a dedicated message slot: info, or a warning in the last 30 minutes
    const hurry = hurryMsg(end-now);
    if (urgent && now < urgent) cap = `<span>${tm.ends} <b>${fmtDur(urgent-now)}</b></span>`;
    else if (urgent)            cap = hurry || `<span class="warn">${tm.inLate}</span>`;
    else                        cap = hurry || `<span class="ok">${t.onTime}</span>`;
  }

  // rows
  const row = (label, sub, from, to, isUrgent) => `
    <div class="row">
      <div class="rl"><span class="sw${isUrgent?' urgent':''}"></span>
        <div><div class="rt">${label}</div>${sub?`<div class="rs">${sub}</div>`:''}</div></div>
      <div class="rv">${fmtTime(from)}<span class="arrow">${state.lang==='ar'?'←':'→'}</span>${fmtTime(to)}</div>
    </div>`;
  let rows;
  if (p === 'asr' && urgent){
    // Shafi'i: the preferred part ends when the shadow is twice the object; the others: when the sun turns yellow
    const mithlayn = school.asrPref === 'mithlayn' && asrFactor(CITIES[state.city], state.madhhab) < 2;
    rows = row(tm.pref,'',start,urgent,false) + row(tm.late,mithlayn ? t.sub.asrUrgentMithlayn : t.sub.asrUrgent,urgent,end,true);
  } else if (p === 'isha'){
    // a third of the night for Shafi'i and Maliki, the middle of the night for the others
    const third = school.ishaShare < .5;
    rows = row(tm.pref,third ? t.sub.ishaPrefThird : t.sub.ishaPref,start,urgent,false)
         + row(tm.late,third ? t.sub.ishaUrgentThird : t.sub.ishaUrgent,urgent,end,true);
  } else if (until != null && until > end){
    rows = row(t.prayerTime,t.sub[p],start,end,false) + row(t.stillValid,t.sharedWith(pname(partner)),end,until,true);
  } else {
    // an invisible second row keeps the card (and so the clock above it) the same height as Asr / Isha
    rows = row(t.prayerTime,t.sub[p],start,end,false)
      + row(t.urgent,t.sub.asrUrgent,start,end,true).replace('class="row"', 'class="row ghost" aria-hidden="true"');
  }

  // slider
  const total = end - start;
  const prog = Math.max(0, Math.min(1, (now-start)/total));
  const segs = urgent
    ? `<div class="seg" style="flex:${urgent-start}"></div><div class="seg urgent" style="flex:${end-urgent}"></div>`
    : `<div class="seg" style="flex:1"></div>`;

  $('#card').style.setProperty('--c', COLORS[p]);
  // the card is rebuilt every minute: keep keyboard focus on the info button if it had it
  const refocus = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#card .cinfo'));
  const infoBtn = `<button type="button" class="cinfo" data-p="${p}" aria-haspopup="dialog" aria-label="${t.fq.btn}" title="${t.fq.btn}">`
    + `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/></svg></button>`;
  $('#card').innerHTML = `
    <div class="ctop">
      <div class="cname"><span class="dot"></span>${pn}${infoBtn}</div>
      <div class="status">${big}</div>
    </div>
    <div class="rows">${rows}</div>
    <div class="slider">
      <div class="strack">${segs}${active?`<div class="past" style="width:${(prog*100).toFixed(2)}%"></div>`:''}</div>
      ${active?`<div class="thumb" style="inset-inline-start:${(prog*100).toFixed(2)}%"></div>`:''}
    </div>
    <div class="cap">${cap}</div>`;
  if (refocus){ const b = $('#card .cinfo'); if (b) b.focus({ preventScroll:true }); }
  return cur;
}

function renderCenter(now, cur){
  const t = T(), tt = fmtTimeText(now);
  const sub = $('#csub'), hand = $('#hand'), knob = $('#knob');

  if (state.date){
    // browsing another day: no hand, the centre shows that day instead of the clock
    const { y, m, d } = state.date, ts = Date.UTC(y, m, d, 12);
    const loc = state.lang==='ar' ? `ar-u-ca-gregory-${nuTag()}` : 'en-u-ca-gregory';
    const fmt = o => new Intl.DateTimeFormat(loc, { ...o, timeZone:'UTC' }).format(new Date(ts));
    $('#ctime').textContent = num(d);
    $('#csuf').textContent = fmt({ month:'long' });
    sub.textContent = fmt({ weekday:'long' });
    // three lines: month / day / weekday
    $('#csuf').setAttribute('y', CY-20);
    $('#ctime').setAttribute('y', CY+12);
    sub.setAttribute('y', CY+34);
    hand.style.display = 'none';
    return;
  }

  hand.style.display = '';
  $('#ctime').textContent = tt.digits;
  $('#csuf').textContent = tt.suffix;
  sub.textContent = '';            // the prayer name lives in the card below, the centre only shows the time
  // two lines: time / AM-PM
  $('#ctime').setAttribute('y', CY+1);
  $('#csuf').setAttribute('y', CY+22);

  hand.style.transform = `rotate(${angleOf(now).toFixed(2)}deg)`;
  // The face is 12h but the day is 24h, so any ring could hold another prayer at this angle (after Fajr the
  // outer ring is Maghrib's). So between prayers the hand stays short, in the gap between the centre disc and
  // the rings, and only reaches out to a prayer's own ring while that prayer is active.
  const idle = !cur;
  const tipR = idle ? 57.5 : LANES[LANE_OF[cur]].r;
  knob.setAttribute('cy', CY - tipR);
  knob.setAttribute('r', idle ? 4 : 9);
  knob.setAttribute('stroke-width', idle ? 2 : 3.5);
  hand.querySelectorAll('.hl').forEach(l => l.setAttribute('y2', CY - tipR));   // hand ends at the knob
}

function cityToday(now){
  const r = new Date(now + TZ*H);
  return { y:r.getUTCFullYear(), m:r.getUTCMonth(), d:r.getUTCDate() };
}
const isoOf = ({ y, m, d }) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

function renderDate(now){
  // a chosen day is a plain calendar date: format it at noon UTC in UTC so it never shifts;
  // the live day is formatted in the selected city's time zone
  const ts = state.date ? Date.UTC(state.date.y, state.date.m, state.date.d, 12) : now;
  const zone = state.date ? 'UTC' : CITIES[state.city].tz;
  const ar = state.lang === 'ar';

  // Gregorian date: what most people plan their day by
  try{
    $('#gdate').textContent = new Intl.DateTimeFormat(ar ? `ar-u-ca-gregory-${nuTag()}` : 'en-u-ca-gregory',
      { weekday:'short', day:'numeric', month:'short', year:'numeric', timeZone:zone }).format(new Date(ts));
  }catch(e){ $('#gdate').textContent = isoOf(state.date || cityToday(now)); }

  // Hijri date (Umm al-Qura calendar)
  const loc = ar ? `ar-SA-u-ca-islamic-umalqura-${nuTag()}` : 'en-u-ca-islamic-umalqura';
  const o = { day:'numeric', month:'long', year:'numeric', timeZone:zone };
  const hj = $('#date');
  try{
    const fmt = new Intl.DateTimeFormat(loc, o);
    if (ar){
      hj.textContent = fmt.format(new Date(ts));
    }else{
      // some browsers label Hijri years with the wrong era (e.g. "BC"), so drop it and add AH ourselves
      const parts = fmt.formatToParts(new Date(ts));
      const s = parts.filter(p=>p.type!=='era').map(p=>p.value).join('').replace(/\s+/g,' ').trim();
      hj.textContent = /islamic/.test(fmt.resolvedOptions().calendar) ? s + ' AH' : fmt.format(new Date(ts));
    }
    hj.hidden = false;
  }catch(e){
    hj.hidden = true;            // no Hijri calendar in this browser: show nothing rather than a wrong date
  }
  hj.title = T().hijriNote;

  const iso = isoOf(state.date || cityToday(now));
  if ($('#dateIn').value !== iso) $('#dateIn').value = iso;
  $('#todayBtn').hidden = !state.date;
}

// ---- all five prayers at a glance (buttons are built once per cycle / language, then only their state changes) ----
let stripKey = '';
function renderStrip(cur){
  const t = T(), c = state.cycle, strip = $('#strip');
  const key = [state.lang, arabDigits(), TZ, c.friday, ...PRAYERS.map(p => c[p].start)].join('|');
  if (key !== stripKey){
    stripKey = key;
    strip.setAttribute('aria-label', t.allTimes);
    strip.innerHTML = PRAYERS.map(p => {
      const tt = fmtTimeText(c[p].start);
      return `<button type="button" class="pbtn" data-p="${p}" style="--c:${COLORS[p]}" aria-pressed="false" aria-label="${pname(p)} ${tt.digits} ${tt.suffix}">`
        + `<span class="pn">${pname(p)}</span><span class="pt">${fmtTime(c[p].start)}</span></button>`;
    }).join('');
  }
  const sel = currentSel();
  strip.querySelectorAll('.pbtn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.p === sel));
    b.classList.toggle('now', b.dataset.p === cur);
  });
}

// ---- notes under the details: high-latitude / polar estimate ----
function renderNotes(){
  const t = T(), c = state.cycle, el = $('#note');
  const rule = { seventh:t.hlSeventh, angle:t.hlAngle };
  const parts = [];
  if (c.polar) parts.push(t.polarNote);
  if (c.hl) parts.push(t.hlNote(rule[c.hl].toLowerCase()));
  el.textContent = parts.join(' ');
  el.hidden = !parts.length;
}

// Screen readers hear a change of prayer or selection once (the card is rebuilt every minute, so it is not a live region)
function announce(msg){
  const el = $('#live');
  el.textContent = '';
  setTimeout(() => { el.textContent = msg; }, 50);
}

function update(force){
  let now = nowMs();
  const key = Math.floor(now/MIN);
  if (!force && key === state.minuteKey) return;
  state.minuteKey = key;

  // Re-read the city's UTC offset every minute (and on return to the tab), so a daylight-saving change
  // takes effect without a reload. A new offset means every cached time is wrong: rebuild everything.
  const oldTz = TZ;
  applyTimezone();
  const tzChanged = TZ !== oldTz;
  if (tzChanged){
    now = nowMs();
    state.minuteKey = Math.floor(now/MIN);
    state.cycle = null;
    renderLocation(false);       // shows the zone's UTC offset
  }

  if (!state.cycle || (!state.date && (now >= state.cycle.end || now < state.cycle.fajr.start))){
    state.cycle = buildCycle(now, state.city, state.madhhab, state.method, state.date);
    buildDial();
    renderNotes();
  }
  // When a new prayer's time begins, drop any manual selection and follow the clock again.
  const live = currentPrayer(now);
  if (live && state.liveCur !== undefined && live !== state.liveCur){
    state.sel = null;
    announce(T().live.now(pname(live)));
  }
  state.liveCur = state.date ? undefined : live;   // browsing another day: don't track
  applySelection();                                // keep the dial's highlighted sector on the current prayer
  renderDate(now);
  const cur = renderCard(now);
  renderCenter(now, cur);
  renderStrip(cur);
}

function recompute(){
  applyTimezone();
  state.cycle = buildCycle(nowMs(), state.city, state.madhhab, state.method, state.date);
  buildDial();
  renderNotes();
  update(true);
}

/* =====================================================================
   UI: language, pickers, selection
   ===================================================================== */
// Syncs everything that shows the city / calculation method: the city box on the main
// screen and the dropdowns + hint in the dialog. The method list is only rebuilt
// when `rebuildMethods` is set (language or city changed), so the select being used is never replaced.
function renderLocation(rebuildMethods){
  const t = T(), L = state.lang, city = CITIES[state.city], def = city.method;
  const loc = [city[L], MADHHABS[state.madhhab][L], METHODS[state.method][L]].join(' \u00b7 ');
  $('#locText').textContent = loc;
  $('#locText').title = loc;
  $('#madhhab').value = state.madhhab;
  $('#mCity').value = state.city === 'gps' ? lastCity : state.city;
  $('#mTz').innerHTML = `<bdi dir="ltr">${tzLabel()}</bdi>`;
  if (rebuildMethods){
    $('#mMethod').innerHTML = Object.entries(METHODS).map(([k,v]) =>
      `<option value="${k}">${v[L]}${k===def ? ` (${t.defaultTag})` : ''}</option>`).join('');
  }
  $('#mMethod').value = state.method;
  $('#mHl').value = state.hl;
  // "automatic" names the shadow it currently means (by school, or the place's own rule)
  $('#mAsr').querySelector('option[value="auto"]').textContent = t.asrAuto(num(city.asr || MADHHABS[state.madhhab].factor));
  $('#mAsr').value = state.asr;
  $('#mDigits').value = arabDigits() ? 'arab' : 'latn';
  $('#mDigits').closest('.pick').hidden = state.lang !== 'ar';      // the numerals only matter in Arabic
  $('#sHint').innerHTML = `${t.defaultFor} ${city[L]}: <b>${METHODS[def][L]}</b> \u00b7 <b>${MADHHABS[city.madhhab][L]}</b>`;
  const busy = geo.locating;
  $('#sRefresh').textContent = busy ? t.refreshing : CITIES.gps ? t.refreshLoc : t.useGpsShort;
  $('#sRefresh').disabled = busy;
  // City / My location: only the controls of the chosen one are shown
  const isLoc = uiMode === 'loc';
  $('#modeCity').setAttribute('aria-checked', String(!isLoc));
  $('#modeLoc').setAttribute('aria-checked', String(isLoc));
  $('#paneCity').hidden = isLoc;
  $('#paneLoc').hidden = !isLoc;
  $('#mPlace').innerHTML = busy ? t.locating : CITIES.gps ? `<bdi>${CITIES.gps[L]}</bdi>` : t.notSet;
}

// City dropdown: the cities sorted by name in the current language (Arabic alphabet order in Arabic, A-Z in English).
// "My location" is not in the list: it has its own mode.
function renderCityOptions(){
  const L = state.lang;
  const cities = Object.entries(CITIES).filter(([k]) => k !== 'gps')
    .sort((a, b) => a[1][L].localeCompare(b[1][L], L));
  $('#mCity').innerHTML = cities.map(([k,v]) => `<option value="${k}">${v[L]}</option>`).join('');
  $('#mCity').value = state.city === 'gps' ? lastCity : state.city;
  $('#lblMCity').textContent = T().city;
}

// City search: matches the English or Arabic name, ignoring case, accents and Arabic diacritics
const norm = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u2066\u2069]/g, '').toLowerCase()
  .replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A').replace(/[\u2019']/g, '');
function searchCities(){
  const q = norm($('#cSearch').value.trim()), box = $('#cResults');
  if (!q){ box.hidden = true; box.innerHTML = ''; return; }
  const L = state.lang;
  const hits = Object.entries(CITIES).filter(([k, c]) => k !== 'gps' && norm(c.en + ' ' + c.ar).includes(q))
    .sort((a, b) => a[1][L].localeCompare(b[1][L], L)).slice(0, 8);
  box.innerHTML = hits.length
    ? hits.map(([k, c]) => `<li><button type="button" data-city="${k}">${c[L]}</button></li>`).join('')
    : `<li class="none">${T().noResults}</li>`;
  box.hidden = false;
}

function applyLang(){
  const t = T();
  document.documentElement.lang = state.lang;
  document.documentElement.dir  = state.lang==='ar' ? 'rtl' : 'ltr';
  document.title = t.title;
  $('#title').textContent = t.title;
  $('#lang').textContent = t.langBtn;
  $('#lang').setAttribute('aria-label', state.lang==='ar' ? 'English' : 'العربية');
  // the home-screen name follows the language (Chrome reads the manifest when installing, iOS the meta tag)
  $('#manifestLink').setAttribute('href', state.lang==='ar' ? 'manifest.webmanifest' : 'manifest.en.webmanifest');
  $('#iosTitle').setAttribute('content', t.title);
  $('#dial').setAttribute('aria-label', t.dialLabel);
  $('#info').setAttribute('aria-label', t.info);
  $('#info').title = t.info;
  $('#dateIn').setAttribute('aria-label', t.editDate);
  $('#editWrap').title = t.editDate;
  $('#todayBtn').textContent = t.today;
  $('#mTitle').innerHTML = `<img class="mlogo" src="icons/icon.svg" alt="" width="48" height="48"><span class="mtxt"><span>${t.title}</span><span class="mtag">${t.aboutTitle}</span></span>`;
  $('#mVer').innerHTML = `${t.version} <bdi dir="ltr">${APP_VERSION}</bdi>`;
  $('#mBy').innerHTML = `<span class="lbl">${t.by}</span><b>${t.author}</b>`;
  $('#mDedication').innerHTML = `<span class="lbl">${t.dedication}</span><b>${t.dedName}</b>`;
  $('#mDisclaimer').innerHTML = $('#sDisclaimer').innerHTML = `<b>${t.disclaimer}</b> ${t.hijriNote}`;
  $('#mPrivacy').textContent = $('#sPrivacy').textContent = t.privacy;
  $('#mClose').setAttribute('aria-label', t.close);
  $('#mFullT').textContent = t.full;
  $('#fullBtn').setAttribute('aria-label', t.full);
  $('#fullBtn').title = t.full;
  $('#mFullH').textContent = t.fullHint;
  $('#lblMadhhab').textContent = t.madhhab;
  $('#sTitle').textContent = t.settings;
  $('#locBtn').setAttribute('aria-label', t.editLoc);
  $('#locBtn').title = t.editLoc;
  $('#sClose').setAttribute('aria-label', t.close);
  $('#sDone').textContent = t.done;
  $('#lblTz').textContent = t.timezone;
  $('#lblMMethod').textContent = t.method;
  $('#lblSearch').textContent = t.searchCity;
  $('#modeCity').textContent = t.city;
  $('#modeLoc').textContent = t.myLoc;
  $('#lblPlace').textContent = t.myLoc;
  $('#modes').setAttribute('aria-label', t.settings);
  $('#sManual').textContent = t.enterCoords;
  $('#sAdv').textContent = t.advanced;
  $('#lblHl').textContent = t.hlRule;
  $('#lblAsr').textContent = t.asrRule;
  $('#lblDigits').textContent = t.digits;
  $('#mHl').innerHTML = [['auto',t.hlAuto],['seventh',t.hlSeventh],['angle',t.hlAngle]]
    .map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  $('#mAsr').innerHTML = `<option value="auto"></option><option value="standard">${t.asrStd}</option><option value="hanafi">${t.asrHanafi}</option>`;
  $('#mDigits').innerHTML = `<option value="arab">${t.digitsArab}</option><option value="latn">${t.digitsLatn}</option>`;
  renderCityOptions();
  renderLocation(true);
  searchCities();
  renderGpsError();
  $('#madhhab').innerHTML = Object.entries(MADHHABS).map(([k,v]) => `<option value="${k}"${k===state.madhhab?' selected':''}>${v[state.lang]}</option>`).join('');
  if (state.cycle) renderNotes();
  install.render();
}

$('#lang').addEventListener('click', () => {
  state.lang = state.lang==='ar' ? 'en' : 'ar';
  save(); applyLang(); buildDial(); update(true);
});
// ---- date picker (the native date input sits invisibly on top of the calendar icon) ----
$('#dateIn').addEventListener('click', e => { try { e.target.showPicker(); } catch(_){} });
$('#dateIn').addEventListener('change', e => {
  const mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e.target.value);
  const picked = mt ? { y:+mt[1], m:+mt[2]-1, d:+mt[3] } : null;
  const today = cityToday(nowMs());
  const isToday = !picked || isoOf(picked) === isoOf(today);
  state.date = isToday ? null : picked;
  recompute();
});
$('#todayBtn').addEventListener('click', () => { state.date = null; recompute(); });

// ---- dialogs: native <dialog> (focus is trapped, the page behind is inert, Esc closes, focus returns) ----
const openers = new WeakMap();
function openDlg(d, trigger){
  if (d.open) return;
  openers.set(d, trigger || document.activeElement);       // Safari doesn't focus a button on click, so name it
  if (d.showModal) d.showModal();
  else { d.setAttribute('open', ''); $('#app').inert = true; }          // very old browsers
}
function closeDlg(d){
  if (!d.open) return;
  if (d.close) d.close();
  else { d.removeAttribute('open'); $('#app').inert = false; d.dispatchEvent(new Event('close')); }
}
const anyDlg = () => !!document.querySelector('dialog[open]');
[$('#modal'), $('#settings'), $('#iosDlg'), $('#fqDlg')].forEach(d => {
  d.addEventListener('click', e => { if (e.target === d) closeDlg(d); });                       // click on the backdrop
  d.addEventListener('close', () => { const o = openers.get(d); if (o && o.focus && o.isConnected) o.focus(); });
  if (!d.showModal) d.addEventListener('keydown', e => { if (e.key === 'Escape') closeDlg(d); });
});

// ---- what the schools say about a prayer's time (the (i) button on the details card) ----
const fqDlg = $('#fqDlg');
const SCHOOL_ORDER = ['hanafi', 'shafii', 'maliki', 'hanbali', 'jafari'];
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
function openFiqh(p, trigger){
  const data = self.FIQH && self.FIQH[p];
  if (!data) return;
  const t = T(), L = state.lang, mine = state.madhhab;
  const order = SCHOOL_ORDER.includes(mine) ? [mine, ...SCHOOL_ORDER.filter(k => k !== mine)] : SCHOOL_ORDER;   // your school first
  fqDlg.style.setProperty('--c', COLORS[p]);
  fqDlg.style.setProperty('--ink', INK[p]);
  $('#fqTitle').innerHTML = `<span class="dot"></span>${esc(pname(p))}`;
  $('#fqSub').textContent = t.fq.sub;
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3L2.8 9.5l6.4-.9z" fill="currentColor"/></svg>';
  $('#fqList').innerHTML = order.map(k => {
    const s = data.schools[k], you = k === mine;
    return `<article class="fqs${you ? ' mine' : ''}">
      <div class="fqh"><h3>${esc(MADHHABS[k][L])}</h3>${you ? `<span class="fqtag">${t.fq.yours}</span>` : ''}</div>
      <dl>
        <div class="fqr"><dt>${t.fq.starts}</dt><dd>${esc(s.s[L])}</dd></div>
        <div class="fqr"><dt>${t.fq.ends}</dt><dd>${esc(s.e[L])}</dd></div>
        <div class="fqr best"><dt>${STAR}${t.fq.best}</dt><dd>${esc(s.b[L])}</dd></div>
      </dl></article>`;
  }).join('');
  const ex = $('#fqExtra');
  ex.hidden = !data.extra;
  if (data.extra) ex.innerHTML = `<b>${esc(data.extra.title[L])}</b>${esc(data.extra.text[L])}`;
  $('#fqNote').textContent = mine === 'general' ? t.fq.general : t.fq.used;
  $('#fqDisc').textContent = t.fq.disclaimer;
  $('#fqDone').textContent = t.done;
  $('#fqClose').setAttribute('aria-label', t.close);
  openDlg(fqDlg, trigger);
  $('#fqSheet').scrollTop = 0;
}
$('#card').addEventListener('click', e => {
  const b = e.target.closest('.cinfo');
  if (b) openFiqh(b.dataset.p, b);
});
$('#fqClose').addEventListener('click', () => closeDlg(fqDlg));
$('#fqDone').addEventListener('click', () => closeDlg(fqDlg));
// the card is rebuilt every minute, so the button that opened the dialog may be gone: land on the new one
fqDlg.addEventListener('close', () => {
  const o = openers.get(fqDlg), b = $('#card .cinfo');
  if (b && !(o && o.isConnected)) b.focus({ preventScroll:true });
});

// ---- info dialog ----
const modal = $('#modal');
const openInfo = () => {
  const a = $('#mMail');
  if (a.hidden){                                    // built here, so the address isn't sitting in the page source for scrapers
    const addr = ['salam', 'prayer-orbit.com'].join('@');
    a.href = 'mailto:' + addr; a.textContent = addr; a.hidden = false;
  }
  openDlg(modal, $('#info'));
};
$('#info').addEventListener('click', openInfo);
$('#mClose').addEventListener('click', () => closeDlg(modal));

// ---- page scale: tablets, big monitors and wall displays get the same layout, scaled up to fill the screen ----
// (app.css multiplies the layout by --z). Never below 1, so phones and laptops are untouched. The reference sizes are
// the smallest screens that still look right unscaled: 1100x720 for the two-column landscape layout, 540x760 for one column.
// In the two-column layout the screen is always split 50/50 between the clock and the text (app.css). The clock takes the
// largest square that fits its half; the text is scaled up (--k) to fill its half, but never taller than the screen.
// Both views (normal and full screen) use the same numbers, so they look identical.
const root = document.documentElement;
const clampN = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function fitScale(){
  const w = innerWidth, h = innerHeight;
  const land = w >= 700 && w >= h;
  const z = clampN(land ? Math.min(w / 1100, h / 720) : Math.min(w / 540, h / 760), 1, 4);
  root.style.setProperty('--z', String(Math.round(z * 100) / 100));
  if (land){                                           // keep these numbers in step with the landscape block of app.css
    const W = w / z, H = h / z;
    const half = (Math.min(W, 1500) - 56 - 36) / 2;    // one column: the app's width minus its side padding and the gap, halved
    // text scale: fill the width of its half (the text is about 420px wide at 1x), but stay within the height (about 430px tall at 1x, with its gap)
    const k = Math.min(clampN(half / 420, 0.8, 1.6), (H - 28) / 430);
    root.style.setProperty('--k', String(Math.round(Math.max(0.8, k) * 100) / 100));
  }
}
fitScale();

// Short landscape screens (phones on their side): the header and details block must fit the screen, because a page that
// can scroll is a page the OS can rubber-band (blank space above, scrollbar) when pulled down. app.css centres the block
// and multiplies it by --s; this finds the --s (at most 1) at which it is exactly as tall as the room it has.
const shortLand = matchMedia('(min-width:560px) and (orientation:landscape) and (max-height:560px)');
const appEl = $('#app');
function fitSide(){
  if (!shortLand.matches || appEl.classList.contains('is-err')){ root.style.removeProperty('--s'); return; }
  root.style.setProperty('--s', '1');                              // measure at natural size
  const hd = appEl.querySelector('header'), lo = appEl.querySelector('.lower');
  const cs = getComputedStyle(appEl);
  const room = appEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const need = hd.getBoundingClientRect().height + lo.getBoundingClientRect().height + parseFloat(getComputedStyle(lo).marginTop);
  const s = need > room ? clampN(Math.floor(room / need * 1000) / 1000 - 0.002, 0.4, 1) : 1;
  root.style.setProperty('--s', String(s));
}
let sideQueued = 0;
const queueSide = () => { if (!sideQueued) sideQueued = requestAnimationFrame(() => { sideQueued = 0; fitSide(); }); };
fitSide();
new MutationObserver(queueSide).observe(appEl, { childList:true, subtree:true, characterData:true });
new MutationObserver(queueSide).observe(appEl, { attributes:true, subtree:true, attributeFilter:['class', 'hidden'] });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueSide);
shortLand.addEventListener ? shortLand.addEventListener('change', queueSide) : shortLand.addListener(queueSide);
addEventListener('resize', queueSide);
addEventListener('orientationchange', queueSide);

addEventListener('resize', fitScale);
document.addEventListener('fullscreenchange', fitScale);
document.addEventListener('webkitfullscreenchange', fitScale);

// ---- full screen (button in the About dialog) ----
// Hides the buttons (app.css: html.kiosk), asks the browser for real full screen where it can (iPhone can't: there the
// page just loses its buttons), and keeps the screen awake. A click or tap anywhere (or Esc) undoes it all and is not
// passed on, so it never presses a prayer by accident.
const kiosk = (() => {
  let real = false, lock = null, idle = 0;
  const on = () => root.classList.contains('kiosk');
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  async function keepAwake(){
    try {
      if (!on() || lock || !navigator.wakeLock) return;
      const l = await navigator.wakeLock.request('screen');
      if (!on()) { l.release().catch(() => {}); return; }
      lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; });
    } catch(_) { /* not allowed (e.g. low battery): the screen may sleep, nothing else changes */ }
  }
  function enter(){
    closeDlg(modal);
    root.classList.add('kiosk');
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (req) {
      real = true;
      try { const p = req.call(root); if (p && p.catch) p.catch(() => { real = false; }); } catch(_) { real = false; }
    }
    keepAwake();
  }
  function exit(){
    if (!on()) return;
    root.classList.remove('kiosk', 'moved');
    const out = document.exitFullscreen || document.webkitExitFullscreen;
    if (real && fsEl() && out) { try { const p = out.call(document); if (p && p.catch) p.catch(() => {}); } catch(_) {} }
    real = false;
    if (lock) { lock.release().catch(() => {}); lock = null; }
  }
  document.addEventListener('click', e => { if (on()) { e.preventDefault(); e.stopPropagation(); exit(); } }, true);
  document.addEventListener('keydown', e => { if (on() && e.key === 'Escape') exit(); });
  const left = () => { if (real && !fsEl()) exit(); };                       // Esc / F11 / the browser's own way out
  document.addEventListener('fullscreenchange', left);
  document.addEventListener('webkitfullscreenchange', left);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
  document.addEventListener('mousemove', () => {                             // show the mouse arrow for a moment
    if (!on()) return;
    root.classList.add('moved'); clearTimeout(idle);
    idle = setTimeout(() => root.classList.remove('moved'), 2500);
  });
  return { enter, on };
})();
$('#mFull').addEventListener('click', kiosk.enter);
$('#fullBtn').addEventListener('click', kiosk.enter);
// like the install button: not offered inside the installed app (it already opens in its own window)
$('#fullBtn').hidden = navigator.standalone === true
  || ['standalone', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia(`(display-mode: ${m})`).matches);

// ---- city + calculation method dialog ----
const settings = $('#settings');
const openSettings = () => { uiMode = state.city === 'gps' ? 'loc' : 'city'; renderLocation(false); openDlg(settings, $('#locBtn')); };
$('#locBtn').addEventListener('click', openSettings);
$('#sClose').addEventListener('click', () => closeDlg(settings));
$('#sDone').addEventListener('click', () => closeDlg(settings));

// picking a city switches to that city's default method and school; both can then be changed freely
function chooseCity(key){
  geo.token++; setLocating(false);       // picking a city cancels a pending GPS lookup
  hideGpsError();
  state.city = key;
  if (key !== 'gps') lastCity = key;
  state.method = CITIES[key].method;
  state.madhhab = CITIES[key].madhhab;
  applyTimezone();                       // before renderLocation, which shows the zone
  save(); renderLocation(true); recompute();
}
$('#mCity').addEventListener('change', e => chooseCity(e.target.value));
// City / My location switch. Going to "My location" uses the saved place, or asks for the GPS position when there is none.
$('#modeCity').addEventListener('click', () => {
  if (uiMode === 'city') return;
  uiMode = 'city';
  geo.token++; setLocating(false);       // leaving "My location" cancels a pending GPS lookup
  if (state.city === 'gps') chooseCity(lastCity); else renderLocation(false);
});
$('#modeLoc').addEventListener('click', () => {
  if (uiMode === 'loc') return;
  uiMode = 'loc';
  if (CITIES.gps){ chooseCity('gps'); return; }
  renderLocation(false);
  requestGps();
});
$('#cSearch').addEventListener('input', searchCities);
$('#cSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter'){ e.preventDefault(); const b = $('#cResults button'); if (b) b.click(); }
});
$('#cResults').addEventListener('click', e => {
  const b = e.target.closest('button[data-city]');
  if (!b || !has(CITIES, b.dataset.city)) return;
  $('#cSearch').value = ''; searchCities();
  chooseCity(b.dataset.city);
});
$('#sRefresh').addEventListener('click', () => { requestGps(); });
$('#sManual').addEventListener('click', () => { closeDlg(settings); showGpsError('manual'); });

/* =====================================================================
   GPS location. It never throws and never changes the current city unless a position is found.
   Every failure replaces the clock + details card with an explanation and a way forward.
   ===================================================================== */
const geo = { token:0, locating:false, kind:null, perm:null };
const errBox = $('#err');

function setLocating(on){
  geo.locating = on;
}

// Applies a new "My location" and makes it the active place.
function useCustomPlace(lat, lng, tz, kind){
  const prev = CITIES.gps, refresh = state.city === 'gps' && prev;
  setCustomPlace(lat, lng, tz, kind);
  const g = CITIES.gps;
  // refreshing the same region keeps the method / school the user picked; a new region gets its own defaults
  if (!(refresh && prev.method === g.method && prev.madhhab === g.madhhab)){ state.method = g.method; state.madhhab = g.madhhab; }
  state.city = 'gps'; uiMode = 'loc';
  applyTimezone();
  save();
  renderCityOptions();
  renderLocation(true);
  recompute();
}

async function watchPermission(){
  // lets the error screen recover by itself when the user flips the switch in the browser settings
  if (geo.perm){ geo.perm.onchange = null; geo.perm = null; }
  try{
    const st = await navigator.permissions.query({ name:'geolocation' });
    geo.perm = st;
    st.onchange = () => { if (geo.kind && geo.kind !== 'manual' && st.state === 'granted') requestGps(); };
    return st.state;
  }catch(e){ return null; }
}

// `silent`: a background refresh of a saved location - never shows an error screen or changes anything on failure
function requestGps(silent){
  if (!silent) hideGpsError(true);
  const token = ++geo.token;
  const fail = kind => { if (!silent) showGpsError(kind); };
  if (!('geolocation' in navigator)) return fail('unsupported');
  if (window.isSecureContext === false) return fail('insecure');
  setLocating(true); renderLocation(false);
  const done = () => { setLocating(false); renderLocation(false); };
  const stale = () => token !== geo.token;
  try{
    navigator.geolocation.getCurrentPosition(
      pos => {
        if (stale()) return;
        done();
        const { latitude:lat, longitude:lng } = pos.coords || {};
        if (!validLat(lat) || !validLng(lng)) return fail('unavailable');
        useCustomPlace(lat, lng, deviceTz(), 'gps');
      },
      async err => {
        if (stale()) return;
        done();
        if (silent) return;
        if (err && err.code === 1){
          const s = await watchPermission();
          if (stale()) return;
          showGpsError(s === 'prompt' ? 'prompt' : 'denied');    // 'prompt' = the request was dismissed, we can ask again
        }
        else if (err && err.code === 3) showGpsError('timeout');
        else showGpsError('unavailable');
      },
      { enableHighAccuracy:false, timeout:15000, maximumAge:silent ? 30*MIN : 10*MIN }
    );
  }catch(e){
    done();
    fail('unsupported');
  }
}

const PIN = '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>';
const GPS_ICON = {
  denied:'<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/><path d="M3.5 3.5l17 17"/>',
  prompt:PIN, unavailable:PIN + '<path d="M3.5 3.5l17 17"/>', timeout:PIN + '<path d="M3.5 3.5l17 17"/>',
  unsupported:PIN + '<path d="M3.5 3.5l17 17"/>', manual:PIN,
  insecure:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
};

function renderGpsError(){
  const kind = geo.kind;
  if (!kind) return;
  const t = T(), manual = kind === 'manual';
  const m = manual ? { title:t.manualTitle, text:t.manualText } : t.gps[kind];
  const canAsk = kind !== 'unsupported' && kind !== 'insecure';
  $('#eCard').dataset.kind = kind;
  $('#eIco').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GPS_ICON[kind]}</svg>`;
  $('#eTitle').textContent = m.title;
  $('#eText').textContent = m.text;
  $('#eHelp').textContent = m.help || '';
  $('#eHelp').hidden = !m.help;
  $('#eMain').hidden = !canAsk;
  $('#eMain').textContent = manual ? t.useGpsShort : kind === 'prompt' ? t.allow : t.retry;
  $('#eManual').hidden = manual;
  $('#eManual').textContent = $('#eForm').hidden ? t.manual : t.manualHide;
  $('#eManual').setAttribute('aria-expanded', String(!$('#eForm').hidden));
  $('#eBack').textContent = t.backTo(CITIES[state.city][state.lang].replace(/[\u2066\u2069]/g,''));
  $('#lblLat').textContent = t.lat;
  $('#lblLng').textContent = t.lng;
  $('#lblFTz').textContent = t.fTz;
  $('#eSubmit').textContent = t.useCoords;
}

// shows the coordinates form (with the time zone list ready) and puts the cursor in it
function openManualForm(){
  const form = $('#eForm');
  form.hidden = false;
  if (!$('#fTz').value) $('#fTz').value = deviceTz();
  const dl = $('#tzList');
  if (!dl.childElementCount && Intl.supportedValuesOf){
    try { dl.innerHTML = Intl.supportedValuesOf('timeZone').map(z => `<option value="${z}">`).join(''); } catch(_){}
  }
  $('#fLat').focus({ preventScroll:true });
  form.scrollIntoView({ block:'nearest', behavior:'smooth' });
}
// `kind` is a GPS failure, or 'manual': the coordinates form opened on purpose from the settings dialog
function showGpsError(kind){
  geo.kind = kind;
  $('#eForm').hidden = true;
  $('#eFormErr').textContent = '';
  closeDlg(settings);
  renderGpsError();
  $('#app').classList.add('is-err');
  errBox.hidden = false;
  errBox.scrollTop = 0;
  if (kind === 'manual'){ openManualForm(); renderGpsError(); return; }
  const first = $('#eMain').hidden ? $('#eManual') : $('#eMain');
  try { first.focus({ preventScroll:true }); } catch(_){}
}
// `keepWatch`: a new request is about to start, so keep the permission listener alive
function hideGpsError(keepWatch){
  geo.kind = null;
  if (!keepWatch && geo.perm){ geo.perm.onchange = null; geo.perm = null; }
  $('#app').classList.remove('is-err');
  errBox.hidden = true;
}

$('#eMain').addEventListener('click', () => requestGps());
$('#eBack').addEventListener('click', () => { geo.token++; setLocating(false); hideGpsError(); });
$('#eManual').addEventListener('click', () => {
  const form = $('#eForm');
  if (form.hidden) openManualForm(); else form.hidden = true;
  renderGpsError();
});
$('#eForm').addEventListener('submit', e => {
  e.preventDefault();
  const t = T(), lat = parseCoord($('#fLat').value), lng = parseCoord($('#fLng').value);
  const tz = $('#fTz').value.trim() || deviceTz();
  const err = !validLat(lat) ? ['#fLat', t.badLat] : !validLng(lng) ? ['#fLng', t.badLng] : !validTz(tz) ? ['#fTz', t.badTz] : null;
  $('#eFormErr').textContent = err ? err[1] : '';
  if (err){ $(err[0]).focus(); return; }
  geo.token++; setLocating(false);
  hideGpsError();
  useCustomPlace(lat, lng, tz, 'manual');
});
['#fLat','#fLng','#fTz'].forEach(s => $(s).addEventListener('input', () => { $('#eFormErr').textContent = ''; }));
$('#mMethod').addEventListener('change', e => {
  state.method = e.target.value;
  save(); renderLocation(false); recompute();
});
$('#mHl').addEventListener('change', e => { state.hl = e.target.value; save(); recompute(); });
$('#mAsr').addEventListener('change', e => { state.asr = e.target.value; save(); renderLocation(false); recompute(); });
$('#mDigits').addEventListener('change', e => { state.digits = e.target.value; save(); applyLang(); recompute(); });

$('#madhhab').addEventListener('change', e => { state.madhhab = e.target.value; save(); renderLocation(false); recompute(); });

function choose(p){
  state.sel = p; applySelection(); update(true);
  const { start, end } = state.cycle[p];
  announce(T().live.sel(pname(p), fmtTimeLabel(start), fmtTimeLabel(end)));
}
// ---- swipe the details card to move between prayers ----
// dir: +1 = next prayer, -1 = previous. enterFrom: px offset the new content slides in from.
function step(dir, enterFrom){
  const i = PRAYERS.indexOf(currentSel());
  choose(PRAYERS[(i + dir + PRAYERS.length) % PRAYERS.length]);
  const card = $('#card');
  if (enterFrom && card.animate){
    card.animate([{ transform:`translateX(${enterFrom}px)`, opacity:.2 }, { transform:'none', opacity:1 }],
                 { duration:240, easing:'cubic-bezier(.2,.8,.2,1)' });
  }
}
// finger moving right (dx>0) goes "forward" in Arabic (RTL), finger moving left goes forward in English
const dirOf = dx => ((dx > 0) === (state.lang === 'ar')) ? 1 : -1;

(() => {
  const card = $('#card');
  let drag = null;
  card.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { x:e.clientX, y:e.clientY, dx:0, moved:false };
  });
  card.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)){
      drag.moved = true; card.style.transition = 'none';
      try { card.setPointerCapture(e.pointerId); } catch(_){}
    }
    if (drag.moved){ drag.dx = dx; card.style.transform = `translateX(${dx*0.35}px)`; }
  });
  const end = () => {
    if (!drag) return;
    const { moved, dx } = drag; drag = null;
    if (!moved) return;
    card.style.transition = 'transform .2s'; card.style.transform = '';
    setTimeout(() => { card.style.transition = ''; }, 220);
    if (Math.abs(dx) > 50) step(dirOf(dx), dx > 0 ? -50 : 50);
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
})();

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;          // Alt+Left / Alt+Right are the browser's back / forward
  if (e.target.closest && e.target.closest('select, input, textarea, details')) return;
  if (anyDlg()) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight'){
    const rtl = state.lang === 'ar';
    const dir = ((e.key === 'ArrowLeft') === rtl) ? 1 : -1;   // next prayer sits to the left in Arabic, right in English
    step(dir, dir * (rtl ? -50 : 50));
  }
});

// ---- pull down from the top of the page to reload ----
// The native one (and iOS rubber-banding) is off: the document can't scroll and overscroll-behavior is none (app.css),
// so pulling never opens blank space above the page - only the round indicator moves.
// A reload re-fetches the app (network first), re-reads the clock and quietly refreshes a saved GPS location.
(() => {
  const ptr = $('#ptr');
  const TRIGGER = 56, MAX = 80;
  let t = null, busy = false;                  // t: { x, y, on } while a touch may become a pull
  const setPull = v => ptr.style.setProperty('--pull', v);
  const atTop = () => document.body.scrollTop <= 0;   // the body is the scroller (the document itself is locked, see app.css)
  const reset = () => { ptr.classList.add('snap'); setPull(0); t = null; };

  document.addEventListener('touchstart', e => {
    if (busy || e.touches.length !== 1 || !atTop() || anyDlg() || kiosk.on()) { t = null; return; }
    if (e.target.closest && e.target.closest('input, select, textarea, .results')) { t = null; return; }
    ptr.classList.remove('snap');
    t = { x:e.touches[0].clientX, y:e.touches[0].clientY, on:false };
  }, { passive:true });

  document.addEventListener('touchmove', e => {
    if (!t) return;
    const dx = e.touches[0].clientX - t.x, dy = e.touches[0].clientY - t.y;
    if (!t.on){
      if (dy < -6 || Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)){ t = null; return; }   // scrolling up / swiping sideways
      if (dy < 10){ if (dy > Math.abs(dx) && e.cancelable) e.preventDefault(); return; }
      t.on = true;
    }
    if (!atTop()){ reset(); return; }
    // Own the gesture: otherwise the OS rubber-bands the whole page (iOS) / shows scrollbars while we pull.
    if (e.cancelable) e.preventDefault();
    setPull(Math.min(MAX, Math.max(0, dy - 10) * 0.5));
  }, { passive:false });

  document.addEventListener('touchend', () => {
    if (!t) return;
    const ready = t.on && parseFloat(ptr.style.getPropertyValue('--pull')) >= TRIGGER;
    if (!ready){ reset(); return; }
    busy = true; t = null;
    ptr.classList.add('snap', 'spin');
    setPull(TRIGGER);
    setTimeout(() => location.reload(), 250);
  }, { passive:true });
  document.addEventListener('touchcancel', () => { if (t) reset(); }, { passive:true });

  // Edge guard. Where the layout really scrolls (short landscape screens), the body is a scroller, and dragging it past
  // its top or bottom edge makes the OS rubber-band: blank space opens and a scrollbar flashes up. That also happens when
  // the drag started mid-page and ran on up to the edge, which the pull gesture above (it needs a start at the top) ignores.
  // So any drag that pushes against an edge is swallowed here.
  let lx = 0, ly = 0;
  document.addEventListener('touchstart', e => {
    if (e.touches.length === 1){ lx = e.touches[0].clientX; ly = e.touches[0].clientY; }
  }, { passive:true });
  document.addEventListener('touchmove', e => {
    if (e.touches.length !== 1) return;
    const x = e.touches[0].clientX, y = e.touches[0].clientY, dx = x - lx, dy = y - ly;
    lx = x; ly = y;
    if (!e.cancelable || anyDlg() || Math.abs(dy) <= Math.abs(dx)) return;
    if (e.target.closest && e.target.closest('input, select, textarea, .results')) return;
    const b = document.body;
    if ((dy > 0 && b.scrollTop <= 0) || (dy < 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1)) e.preventDefault();
  }, { passive:false });

  window.addEventListener('pageshow', e => {   // restored from the back-forward cache mid-refresh
    if (busy){ busy = false; ptr.classList.remove('spin'); reset(); }
  });
})();

$('#strip').addEventListener('click', e => {
  const b = e.target.closest('.pbtn'); if (b) choose(b.dataset.p);
});
svg.addEventListener('click', e => {
  const g = e.target.closest('.prayer'); if (g) choose(g.dataset.p);
});
svg.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const g = e.target.closest('.prayer'); if (g){ e.preventDefault(); choose(g.dataset.p); }
});

/* =====================================================================
   "Install the app" hint
   A small bar at the bottom that is easy to ignore and easy to get rid of:
   - right away on load (as soon as the browser allows installing), once per page load
   - never while a dialog / the location screen is showing, and never inside the installed app
   - "x" hides it for 14 days; a 2nd dismissal for 60 days; a 3rd one for good. Remembered in localStorage
   - Android / desktop Chrome, Edge, Samsung Internet: the real browser prompt (beforeinstallprompt)
   - iPhone / iPad (Safari has no prompt): the button opens a dialog with the three taps drawn out
   Everywhere else (Firefox, desktop Safari) there is nothing to offer, so nothing is shown.
   ===================================================================== */
const install = (() => {
  const KEY = 'prayer-install', DAY = 864e5, DELAY = 0, COOLDOWN = [14, 60];   // days hidden after the 1st / 2nd dismissal
  const box = $('#install'), dlg = $('#iosDlg');
  const ua = navigator.userAgent;
  const iPhone = /iphone|ipod/i.test(ua);
  const ios = iPhone || /ipad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);   // iPadOS poses as a Mac
  // ?install=1 (any host) shows the hint right away, ignoring the delay and any earlier dismissal, but only where this
  // browser can really install. localhost only: ?install=ios | ?install=native pretend to be iOS / a browser with a prompt.
  const asked = params.get('install');
  const force = DEV && (asked === 'ios' || asked === 'native') ? asked : null;
  const now = force || asked === '1';
  const mode = force === 'ios' || (ios && force !== 'native') ? 'ios' : 'native';
  // A browser built into another app (Instagram, Facebook, WhatsApp, Google app...) has no "Add to Home Screen" at all.
  // Real iOS browsers (Safari, Chrome, Firefox, Edge...) all carry "Safari/" in their user agent; these web views usually don't.
  const inApp = ios && (!/safari\//i.test(ua) || /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|GSA\//i.test(ua));
  const mobile = ios || /android|mobile/i.test(ua);
  const standalone = () => navigator.standalone === true
    || ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia(`(display-mode: ${m})`).matches);

  // { dismissed: how often the hint was closed, at: when last }
  const st = { dismissed:0, at:0 };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    ['dismissed', 'at'].forEach(k => { if (Number.isFinite(o[k]) && o[k] > 0) st[k] = o[k]; });
  } catch(e){}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e){} };

  let deferred = force === 'native' ? { prompt(){}, userChoice:Promise.resolve({ outcome:'dismissed' }) } : null;
  let shown = false, timer = 0, guideKind = 'steps';   // guideKind: 'steps' (iPhone / iPad) or 'menu' (any other browser without a prompt)
  const readyAt = Date.now() + (now ? 0 : DELAY);

  const eligible = () => {
    if (force) return true;
    if (standalone()) return false;
    if (now) return true;
    if (st.dismissed === 0) return true;
    return st.dismissed <= COOLDOWN.length && Date.now() - st.at > COOLDOWN[st.dismissed - 1] * DAY;
  };
  const later = ms => { clearTimeout(timer); timer = setTimeout(tryShow, ms); };
  function tryShow(){
    if (shown || (mode === 'native' && !deferred) || !eligible()) return;
    const wait = readyAt - Date.now();
    if (wait > 0) return later(wait);
    if (document.hidden || anyDlg() || !errBox.hidden) return later(10e3);   // not now: look again in a moment
    render();
    box.hidden = false; shown = true;
  }
  const hide = () => { box.hidden = true; shown = false; };
  const dismiss = () => { st.dismissed++; st.at = Date.now(); persist(); hide(); };

  function render(){
    const t = T().install;
    $('#insTitle').textContent = t.title;
    $('#insText').textContent = mobile ? t.textMobile : t.textDesktop;
    $('#insGo').textContent = mode === 'ios' ? t.how : t.btn;
    $('#insX').setAttribute('aria-label', t.close);
    $('#iosClose').setAttribute('aria-label', t.close);
    const menu = guideKind === 'menu';
    dlg.querySelector('.steps').hidden = menu;
    $('#guideTitle').textContent = menu ? t.title : t.iosTitle;
    $('#iosIntro').textContent = menu ? t.menuText : t.iosIntro;
    $('#mInstall').textContent = t.title;
    $('#mInstall').hidden = $('#instBtn').hidden = standalone();   // nothing to install from inside the installed app
    $('#instBtn').setAttribute('aria-label', t.title);
    $('#instBtn').title = t.title;
    $('#iosS1').textContent = iPhone || !ios ? t.s1 : t.s1Pad;
    $('#iosS1Hint').textContent = t.s1Hint;
    $('#iosS2').textContent = t.s2;
    $('#iosS2Hint').textContent = t.s2Hint;
    $('#iosRow').textContent = t.row;
    $('#iosS3').textContent = t.s3;
    $('#iosWebApp').textContent = t.webApp;
    $('#iosWarn').textContent = t.inApp;
    $('#iosWarn').hidden = menu || !inApp;
    $('#iosCancel').textContent = t.cancel;
    $('#iosAdd').textContent = t.add;
    $('#iosName').textContent = T().title;
    $('#iosDone').textContent = t.got;
    dlg.querySelectorAll('.snum').forEach(n => { n.textContent = num(n.dataset.n); });
  }

  $('#insX').addEventListener('click', dismiss);
  // `manual`: the button in the About dialog (works any time, never counts as a dismissal). Otherwise the bar's own button.
  async function go(manual, from){
    from = from || (manual ? $('#info') : $('#insGo'));
    hide();
    if (manual) closeDlg(modal);
    if (mode === 'ios'){                       // they are about to do it (or not): count the bar as seen, then show the steps
      if (!manual) dismiss();
      guideKind = 'steps'; render(); openDlg(dlg, from); return;
    }
    const ev = deferred;
    if (!ev){ guideKind = 'menu'; render(); openDlg(dlg, from); return; }   // no prompt from this browser: say where the menu entry is
    deferred = null;
    try {
      ev.prompt();
      if ((await ev.userChoice).outcome !== 'accepted' && !manual) dismiss();
    } catch(e){}
  }
  $('#insGo').addEventListener('click', () => go(false));
  $('#mInstall').addEventListener('click', () => go(true));
  $('#instBtn').addEventListener('click', () => go(true, $('#instBtn')));
  $('#iosClose').addEventListener('click', () => closeDlg(dlg));
  $('#iosDone').addEventListener('click', () => closeDlg(dlg));

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();                        // keep the browser's own mini-bar away; we offer it ourselves, later and politely
    deferred = e;
    tryShow();
  });
  window.addEventListener('appinstalled', () => { deferred = null; hide(); });

  later(Math.max(0, readyAt - Date.now()));
  return { render };
})();

applyLang();
recompute();
save();                                   // writes the setup to this browser and to the address bar (bookmarkable)
if (params.get('info') === '1') openInfo();

// A saved "My location" can be stale (travel): if the browser already has permission, refresh it quietly.
// (It never asks for permission on its own: GPS is only requested from a button.)
if (state.city === 'gps' && CITIES.gps && CITIES.gps.kind === 'gps' && navigator.permissions && navigator.permissions.query){
  navigator.permissions.query({ name:'geolocation' }).then(st => { if (st.state === 'granted') requestGps(true); }).catch(() => {});
}

// Offline support once installed (service workers only run on https:// or localhost)
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// ---- new version: tell the user, then reload by itself after 5 seconds ----
const UPDATE_DELAY = 5;
let updating = false;
function announceUpdate(){
  if (updating) return;
  updating = true;
  const t = T(), dlg = $('#updDlg');
  let left = UPDATE_DELAY;
  const paint = () => { $('#updMsg').textContent = t.updMsg(left).replace(/\d+/, num(left)); };
  $('#updTitle').textContent = t.updTitle;
  paint();
  dlg.addEventListener('cancel', e => e.preventDefault());       // Esc must not dismiss it
  openDlg(dlg);
  const timer = setInterval(() => {
    left--;
    if (left > 0) return paint();
    clearInterval(timer);
    location.reload();
  }, 1000);
}
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  // 1) a new service worker took over a page that was already controlled by the old one
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) announceUpdate();
    hadController = true;
  });
  // 2) version.js on the server no longer matches the one this page loaded
  const checkVersion = async () => {
    if (updating || !APP_VERSION || !navigator.onLine) return;
    try {
      const res = await fetch('version.js', { cache:'no-store' });
      if (!res.ok) return;
      const m = /APP_VERSION\s*=\s*['"]([^'"]+)['"]/.exec(await res.text());
      if (m && m[1] !== APP_VERSION) announceUpdate();
    } catch(_) { /* offline: try again later */ }
  };
  const checkForUpdate = () => {
    if (document.hidden) return;
    navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});
    checkVersion();
  };
  setInterval(checkForUpdate, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', checkForUpdate);
}
setInterval(() => update(false), 1000);

// ---- demo shortcut (keyboard only, not persisted): Ctrl+←/→ = ∓5 minutes, Ctrl+Shift+←/→ = ∓1 day; hold the keys to keep going ----
document.addEventListener('keydown', e => {
  if (!e.ctrlKey || e.altKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const t = e.target;
  if (t && t.closest && t.closest('input,textarea,select,[contenteditable]')) return;   // keep word-jumping in text fields
  if (anyDlg()) return;
  e.preventDefault();
  const step = e.shiftKey ? 24*H : 5*MIN;
  demoShift += e.key === 'ArrowRight' ? step : -step;
  update(true);
});
// coming back to the tab / app (or a page restored from the back-forward cache): re-check the clock and the zone's UTC offset
document.addEventListener('visibilitychange', () => { if (!document.hidden) update(true); });
window.addEventListener('pageshow', e => { if (e.persisted) update(true); });
})();
