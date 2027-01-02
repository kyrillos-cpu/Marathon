/**
 * ماراثون — صفحة تسجيل الإيبارشيات (الفريق المحلي + تقارير الكرنفالات)
 * الكود ده بيتحط جوه أي Google Sheet جديد فاضي، من: Extensions > Apps Script
 * وبعدين تشغّل setup مرة واحدة، فيبني كل التابات واللوحات لوحده
 */

// رقم الشيت «ماراثون - سجلات الإيبارشيات».
// لو عملت شيت جديد خالص بعد كده: امسح الرقم وسيبه '' وافتح Apps Script من جوه الشيت الجديد.
const SPREADSHEET_ID = '1y5M1BQLA5QMegs22yBkJB1n1WIA5_KQo949K4HqQK1U';

const SHEET_BOOK = 'طلبات الحجز';
const SHEET_TEAM = 'الفريق المحلي';
const SHEET_REPORTS = 'تقارير الكرنفالات';
const SHEET_MISSION = 'متابعة الميشن';

// كود فريق ماراثون لتاب «Marathon Mission».
// سيبه فاضي '' = التاب مفتوح لأي حد. لو عايز تقفله بعد كده اكتب كود، مثلاً: 'marathon2026'
const SHEET_EP = 'الإيبارشيات';
const SHEET_ADMINS = 'الأدمن';               // بتكتبه بإيدك في الشيت: ليهم كل الصلاحيات
const SHEET_COORD = 'منسقين الإيبارشيات';    // الأدمن بيسجلهم من الموقع
const SHEET_MAT = 'ملفات الكرنفال';           // سطر لكل ملف أو لينك، وبيظهر في تاب «ملفات تنفيذ الكرنفال»
const MAT_STAGES = ['ابتدائي', 'إعدادي وثانوي'];
const MAT_TOPICS = ['الأكل', 'الميديا', 'السجاير', 'مواد خطرة', 'التنمر', 'العلاقات'];
const MAT_PARTS = ['عن الكرنفال', 'Station 1', 'Station 2', 'Station 3', 'Station 4', 'الفيديوهات'];
const LOGIN_DAYS = 180;
/** فروع ماراثون اللي الميشن بيتسجل تحتها (أول واحد هو الافتراضي للميشنز القديمة) */
const BRANCHES = ['San Mark', 'Rehab', 'Downtown'];                        // الدخول بيفضل محفوظ على الموبايل المدة دي

// من كشف أمناء الإيبارشيات - خدمة الأنبا ابرام للتنمية (أكتوبر 2026)
// عدّلها بعد كده من تاب «الإيبارشيات» في الشيت، والصفحة هتاخد التعديل لوحدها
const DEFAULT_EPARCHIES = {
  'القاهرة والجيزة': [
    'شبرا الخيمة',
    'شبرا مصر (الجنوبية)',
    'شبين القناطر',
    'عين شمس والمطرية وحلمية الزيتون',
    'حدائق القبة والوايلى والعباسية ومنشية الصدر',
    'عزبة النخل والمرج',
    'مدينة السلام',
    'شرق السكة الحديد',
    'حلوان والمعصرة',
    'المقطم',
    'مصر القديمة',
    'مدينة العبور',
    'الجيزة (طموة وتوابعها)',
    'الجيزة (شمال الجيزة)',
    'الجيزة (وسط الجيزة)',
    'الجيزة (6 أكتوبر والشيخ زايد)'
  ],
  'بحري': [
    'البحيرة',
    'بنها',
    'طنطا',
    'المنصورة',
    'الشرقية والعاشر من رمضان',
    'الإسماعيلية',
    'ميت غمر',
    'كفر الشيخ دمياط البرارى',
    'المنوفية',
    'بورسعيد',
    'السويس',
    'مرسى مطروح والخمس مدن الغربية',
    'قطاع المنتزه الإسكندرية',
    'قطاع شرق الإسكندرية',
    'قطاع غرب الإسكندرية',
    'قطاع وسط الإسكندرية',
    'برج العرب والعامرية'
  ],
  'الصعيد': [
    'بنى سويف',
    'الفشن وببا وسمسطا',
    'مغاغة',
    'بنى مزار',
    'شرق المنيا',
    'ابو قرقاص',
    'مطاى',
    'سمالوط',
    'دير مواس ودلجه',
    'ملوى',
    'ديروط',
    'القوصية',
    'رزقة الدير',
    'منفلوط',
    'ابنوب والفتح',
    'ابوتيج',
    'الوادى الجديد',
    'طهطا',
    'طما',
    'سوهاج',
    'جرجا',
    'أخميم',
    'البلينا غرب وشرق',
    'نجع حمادى',
    'دشنا',
    'قنا',
    'البحر الأحمر',
    'نقادة',
    'الأقصر',
    'اسنا',
    'اسوان'
  ]
};

const HEADERS = {
  [SHEET_EP]: ['القطاع', 'الإيبارشية'],
  [SHEET_BOOK]: ['وقت التسجيل', 'الإيبارشية', 'نوع الطلب',
    'تدريب: الميعاد المقترح', 'تدريب: ميعاد بديل', 'عدد الخدام المتوقع', 'مكان التدريب', 'الإقامة',
    'كرنفال: الميعاد المقترح', 'كرنفال: ميعاد بديل', 'عدد المخدومين المتوقع', 'مكان الكرنفال',
    'مسئول المتابعة', 'الصفة', 'الموبايل', 'واتساب', 'الإيميل', 'ملاحظات', 'الحالة', 'سجّله (إيميل)'],
  [SHEET_TEAM]: ['وقت التسجيل', 'الإيبارشية', 'الكنيسة', 'الاسم', 'الموبايل', 'الإيميل', 'الشهادة / المؤهل', 'الخدمة الحالية', 'سجّله'],
  [SHEET_REPORTS]: ['وقت التسجيل', 'تاريخ الكرنفال', 'الإيبارشية', 'الكنيسة', 'المركز / القرية', 'اسم الكرنفال', 'عدد الخدام', 'المرحلة العمرية', 'عدد المخدومين', 'المسئول', 'موبايل المسئول', 'ملاحظات'],
  [SHEET_MISSION]: ['وقت التسجيل', 'الإيبارشية', 'نوع الميشن', 'من تاريخ', 'إلى تاريخ', 'المكان (الكنيسة / المركز / القرية)', 'الإقامة',
    'منسق الميشن', 'عدد خدام ماراثون', 'أسماء خدام ماراثون', 'عدد الخدام المحليين المتدربين', 'المرحلة العمرية', 'عدد المخدومين', 'ملاحظات وتقييم', 'سجّله', 'عدد الخدام المحليين المشاركين', 'الفرع'],
  [SHEET_ADMINS]: ['الاسم', 'الإيبارشية', 'الكنيسة', 'الموبايل', 'الإيميل', 'الخدمة الحالية', 'المؤهل الدراسي'],
  [SHEET_COORD]: ['وقت التسجيل', 'الاسم', 'الإيبارشية', 'الكنيسة', 'الموبايل', 'الإيميل', 'الخدمة الحالية', 'المؤهل الدراسي', 'سجّله', 'الحالة'],
  [SHEET_MAT]: ['المرحلة', 'الموضوع', 'الجزء', 'العنوان', 'اللينك', 'ملاحظة']
};

const STAGES = ['ابتدائي', 'إعدادي'];

/** عنوان الموقع الجديد على GitHub. اللينك القديم بتاع جوجل بيحوّل عليه */
const SITE_URL = 'https://kyrillos-cpu.github.io/Marathon/';

function doGet() {
  const u = SITE_URL;
  return HtmlService.createHtmlOutput(
    '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;text-align:center;padding:40px 16px;color:#1b2140">' +
    '<h2 style="margin:0 0 10px">موقع ماراثون اتنقل</h2><p style="color:#5d6380">اللينك الجديد أسرع، وتقدر تنزّله على الموبايل كـ app.</p>' +
    '<a href="' + u + '" target="_top" style="display:inline-block;margin-top:14px;background:#e07a1c;color:#fff;padding:14px 26px;border-radius:12px;text-decoration:none;font-weight:bold;font-size:17px">افتح موقع ماراثون</a>' +
    '<p style="margin-top:18px;direction:ltr;color:#5d6380;font-size:13px">' + u + '</p></div>' +
    '<script>try{window.top.location.replace(' + JSON.stringify(u) + ')}catch(e){}</script>')
    .setTitle('ماراثون')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* =====================================================================
   API: الصفحة اللي على GitHub بتبعت هنا {fn, args} وبتاخد {ok, data | error}
   ===================================================================== */
function apiFns_() {
  return {getEparchies: getEparchies, getStats: getStats, login: login, whoAmI: whoAmI,
    submitBooking: submitBooking, submitTeam: submitTeam, submitReport: submitReport, submitMission: submitMission,
    submitCoordinator: submitCoordinator, getCoordinators: getCoordinators, getMyEparchy: getMyEparchy, updateServant: updateServant,
    getMaterials: getMaterials, getBookings: getBookings, setBookingStatus: setBookingStatus,
    changeBookingDate: changeBookingDate, registerCoordinator: registerCoordinator, setCoordinatorStatus: setCoordinatorStatus,
    getTopicMaterials: getTopicMaterials, addMaterial: addMaterial, deleteMaterial: deleteMaterial,
    ...(typeof confFns_ === 'function' ? confFns_() : {})};
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const fns = apiFns_();
    if (!Object.prototype.hasOwnProperty.call(fns, req.fn)) throw new Error('طلب مش معروف.');
    const fn = fns[req.fn];
    const args = Array.isArray(req.args) ? req.args : [];
    // الطلبات اللي اتحفظت على الموبايل من غير نت ممكن تتبعت مرتين: نفس الرقم = نفس الطلب
    const cid = args[1] && typeof args[1] === 'object' ? String(args[1]._cid || '').slice(0, 60) : '';
    const cache = CacheService.getScriptCache();
    const seen = cid ? cache.get('cid_' + cid) : null;
    if (seen) out = JSON.parse(seen);
    else {
      out = {ok: true, data: fn.apply(null, args)};
      if (cid) try { cache.put('cid_' + cid, JSON.stringify(out), 21600); } catch (e) {}
    }
  } catch (err) {
    out = {ok: false, error: String((err && err.message) || err)};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** بيمسح الإحصائيات المتخزنة عشان أي تسجيل جديد يظهر على طول */
function bust_() {
  try { CacheService.getScriptCache().removeAll(['stats_v1', 'eps_v1']); } catch (e) {}
}

function ss_() {
  const id = SPREADSHEET_ID || PropertiesService.getScriptProperties().getProperty('SS_ID');
  if (id) return SpreadsheetApp.openById(id);
  const a = SpreadsheetApp.getActiveSpreadsheet();
  if (!a) throw new Error('الموقع لسه متجهزش. شغّل setup من محرر Apps Script الأول.');
  return a;
}

function getSheet_(name) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.setRightToLeft(true);
    sh.appendRow(HEADERS[name]);
    sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight('bold').setBackground('#1b2140').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    if (name === SHEET_EP) fillEparchySheet_(sh);
    styleRawSheet_(sh, name);
  } else {
    ensureHeaders_(sh, name);
    if (name === SHEET_EP) stripBishopNames_(sh);
  }
  return sh;
}

/** يشيل اسم الأسقف من أسماء الإيبارشيات اللي في الشيت (لو اتسجلت بالشكل القديم) */
function stripBishopNames_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const r = sh.getRange(2, 2, n, 1);
  const vals = r.getValues();
  let changed = false;
  const out = vals.map(v => {
    const s = String(v[0]);
    const t = s.replace(/\s*-\s*(الأنبا|الانبا|الأنيا|لانبا|ابونا|أبونا)[\s\S]*$/, '').replace(/\s+-\s+/g, ' و').trim();
    if (t !== s) changed = true;
    return [t];
  });
  if (changed) r.setValues(out);
}

/** يحدّث عناوين الأعمدة لو الشيت اتعمل بنسخة أقدم من الكود */
function ensureHeaders_(sh, name) {
  const want = HEADERS[name];
  const have = sh.getRange(1, 1, 1, want.length).getValues()[0].map(String);
  if (have.join('|') === want.join('|')) return;
  // تاب الإيبارشيات من النسخة القديمة (عمود واحد بقايمة مبدئية) → نحط القايمة الجديدة بالقطاعات
  if (name === SHEET_EP) {
    sh.clear();
    sh.getRange(1, 1, 1, want.length).setValues([want]);
    fillEparchySheet_(sh);
    return;
  }
  // النسخة القديمة من التقارير: «عدد الأطفال» قبل «المرحلة العمرية» → نبدّل العمودين
  if (name === SHEET_REPORTS && have[7] === 'عدد الأطفال' && have[8] === 'المرحلة العمرية' && sh.getLastRow() > 1) {
    const r = sh.getRange(2, 8, sh.getLastRow() - 1, 2);
    r.setValues(r.getValues().map(x => [x[1], x[0]]));
  }
  sh.getRange(1, 1, 1, want.length).setValues([want])
    .setFontWeight('bold').setBackground('#1b2140').setFontColor('#ffffff');
}

function rows_(name) {
  const sh = getSheet_(name);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const h = HEADERS[name];
  return sh.getRange(2, 1, n, h.length).getValues().map(r => {
    const o = {};
    h.forEach((k, i) => o[k] = r[i]);
    return o;
  });
}

/* =====================================================================
   تسجيل الدخول: الإيميل + رقم الموبايل ككلمة سر
   الأدمن من تاب «الأدمن»، والمنسقين من تاب «منسقين الإيبارشيات»
   ===================================================================== */

/** يحوّل أي شكل للموبايل (٠١٢..، +2012..، 012 345..) لآخر ١٠ أرقام */
function normPhone_(p) {
  const s = String(p == null ? '' : p)
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/\D/g, '');
  return s.slice(-10);
}

function normEmail_(e) {
  return String(e == null ? '' : e).trim().toLowerCase();
}

/** كل اللي مسموح لهم يدخلوا: [{name, email, phone, eparchy, role}] */
function users_() {
  const out = [];
  const add = (name, role) => {
    const sh = ss_().getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    const h = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    const ix = k => h.indexOf(k);
    sh.getRange(2, 1, sh.getLastRow() - 1, h.length).getValues().forEach(r => {
      const email = normEmail_(r[ix('الإيميل')]), phone = normPhone_(r[ix('الموبايل')]);
      const st = ix('الحالة') > -1 ? String(r[ix('الحالة')] || '').trim() : '';
      if (st === COORD_PENDING || st === COORD_REJECTED) return;   // لسه مستني تأكيد الأدمن أو اترفض
      if (email && phone.length === 10) out.push({name: String(r[ix('الاسم')]).trim(), email: email, phone: phone,
        eparchy: String(r[ix('الإيبارشية')] || '').trim(), role: role});
    });
  };
  add(SHEET_ADMINS, 'admin');
  add(SHEET_COORD, 'coord');
  return out;
}

function secret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('AUTH_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('AUTH_SECRET', s); }
  return s;
}

function sign_(text) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, secret_()));
}

function publicUser_(u) {
  return {name: u.name, email: u.email, eparchy: u.eparchy, role: u.role};
}

/** الدخول: بيرجّع token يتحفظ على الموبايل */
function login(email, password) {
  email = normEmail_(email);
  const pass = normPhone_(password);
  if (!email || !pass) throw new Error('اكتب الإيميل ورقم الموبايل.');
  const cache = CacheService.getScriptCache(), key = 'fail_' + email;
  const fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw new Error('محاولات كتير غلط. استنى ربع ساعة وجرب تاني.');
  const list = users_();
  // لو نفس الإيميل في الأدمن والمنسقين، الأدمن هو اللي بيكسب
  const u = list.filter(x => x.email === email && x.phone === pass)[0];
  if (!u) {
    cache.put(key, String(fails + 1), 900);
    if (!list.some(x => x.email === email)) {
      const st = coordStatusByEmail_(email);
      if (st === COORD_PENDING) throw new Error('طلب تسجيلك كمنسق وصل، ومستني تأكيد أدمن ماراثون. هيوصلك إيميل أول ما يتأكد.');
      if (st === COORD_REJECTED) throw new Error('طلب تسجيلك كمنسق متقبلش. كلّم فريق ماراثون.');
      throw new Error('الإيميل ده مش متسجل عندنا. اتأكد إنه مكتوب صح، أو سجّل نفسك كمنسق من تاب «سجّل نفسك كمنسق».');
    }
    throw new Error('رقم الموبايل مش مطابق للمتسجل مع الإيميل ده. اكتبه ١١ رقم زي 01xxxxxxxxx.');
  }
  cache.remove(key);
  return {token: makeToken_(u), user: publicUser_(u)};
}

/** الموبايل نفسه مش بيتحط في الـ token، بنحط بصمة منه بس */
function makeToken_(u) {
  const exp = Date.now() + LOGIN_DAYS * 864e5;
  const body = Utilities.base64EncodeWebSafe(u.email + '|' + exp + '|' + sign_('p' + u.phone).slice(0, 16), Utilities.Charset.UTF_8);
  return body + '.' + sign_(body);
}

/** بيتأكد من الـ token وإن الشخص لسه متسجل في الشيت (لو اتشال من الشيت بيتقفل عليه فوراً) */
function auth_(token, needAdmin) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) throw new Error('AUTH: سجّل دخولك الأول.');
  const f = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8').split('|');
  if (Number(f[1]) < Date.now()) throw new Error('AUTH: انتهت مدة الدخول، سجّل دخولك تاني.');
  const u = users_().filter(x => x.email === f[0] && sign_('p' + x.phone).slice(0, 16) === f[2])
    .sort((a, b) => (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1))[0];
  if (!u) throw new Error('AUTH: الحساب ده مبقاش متسجل. كلّم أدمن ماراثون.');
  if (needAdmin && u.role !== 'admin') throw new Error('الجزء ده للأدمن بس.');
  return u;
}

/** الصفحة بتسأل بيه أول ما تفتح: لسه داخل ولا لأ؟ */
function whoAmI(token) {
  // كل ما حد يفتح الموقع مدة الدخول بتتجدد، فاللي بيستخدمه مش هيخرج لوحده
  const u = auth_(token);
  const o = publicUser_(u);
  o.token = makeToken_(u);
  return o;
}

/**
 * لو حد مش عارف يدخل: اكتب الإيميل والموبايل بتوعه هنا، وشغّل الدالة دي من المحرر (checkLogin ← Run)
 * وبص في Execution log هيقولك المشكلة فين بالظبط.
 */
function checkLogin() {
  const EMAIL = 'kyrillosmoussa411142@gmail.com';
  const PHONE = '01271334335';
  const list = users_();
  const admins = list.filter(x => x.role === 'admin').length;
  console.log('عدد الأدمن اللي الكود شايفهم: ' + admins + ' | المنسقين: ' + (list.length - admins));
  const same = list.filter(x => x.email === normEmail_(EMAIL));
  if (!same.length) { console.log('❌ الإيميل ده مش موجود في تاب الأدمن ولا المنسقين.'); return; }
  same.forEach(x => console.log((x.phone === normPhone_(PHONE) ? '✅ الإيميل والموبايل مظبوطين' : '❌ الموبايل المتسجل مختلف، آخر ٤ أرقام: ' + x.phone.slice(-4)) + ' (' + x.role + ')'));
  CacheService.getScriptCache().remove('fail_' + normEmail_(EMAIL));
  console.log('واتشال قفل المحاولات الغلط من على الإيميل ده لو كان موجود.');
}

/** الأدمن بيسجل منسق إيبارشية من الموقع */
function submitCoordinator(token, c) {
  const me = auth_(token, true);
  const name = clean_(c.name), eparchy = clean_(c.eparchy), email = normEmail_(c.email), phone = clean_(c.phone, 20);
  if (!name || !eparchy) throw new Error('الاسم والإيبارشية مطلوبين.');
  checkEparchy_(eparchy);
  if (!phoneOk_(phone)) throw new Error('رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 01 (ده هيبقى كلمة السر).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('الإيميل مش مظبوط (ده اللي هيدخل بيه).');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (users_().some(x => x.email === email) || coordStatusByEmail_(email) === COORD_PENDING) throw new Error('الإيميل ده متسجل قبل كده (لو مستني التأكيد، أكّده من القايمة تحت).');
    getSheet_(SHEET_COORD).appendRow([new Date(), name, eparchy, clean_(c.church), "'" + phone, email,
      clean_(c.service), clean_(c.degree), me.name, COORD_ACTIVE]);
  } finally {
    lock.releaseLock();
  }
  return name;
}

/** حالات المنسق في تاب «منسقين الإيبارشيات» (فاضية = مفعّل، زي القدام) */
const COORD_PENDING = 'مستني التأكيد', COORD_ACTIVE = 'مفعّل', COORD_REJECTED = 'مرفوض';

function coordRows_() {
  const sh = getSheet_(SHEET_COORD);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const W = HEADERS[SHEET_COORD].length;
  return sh.getRange(2, 1, n, W).getValues().map((r, i) => ({row: i + 2, r: r,
    key: r[0] instanceof Date ? r[0].getTime() : String(r[0]),
    status: String(r[9] || '').trim() || COORD_ACTIVE}));
}

function coordStatusByEmail_(email) {
  const hit = coordRows_().filter(x => normEmail_(x.r[5]) === email).pop();
  return hit ? hit.status : '';
}

/** المنسق بيسجل نفسه من الموقع (من غير حساب)، وبيستنى تأكيد الأدمن */
function registerCoordinator(c) {
  c = c || {};
  if (clean_(c.website)) throw new Error('حصلت مشكلة، جرب تاني.');   // فخ للبرامج الأوتوماتيك
  const name = clean_(c.name), eparchy = clean_(c.eparchy), email = normEmail_(c.email), phone = clean_(c.phone, 20);
  if (!name || !eparchy) throw new Error('الاسم والإيبارشية مطلوبين.');
  checkEparchy_(eparchy);
  if (!phoneOk_(phone)) throw new Error('رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 01 (ده هيبقى كلمة السر).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('الإيميل مش مظبوط (ده اللي هتدخل بيه).');
  const cache = CacheService.getScriptCache(), gk = 'reg_all', gn = Number(cache.get(gk) || 0);
  if (gn >= 30) throw new Error('فيه ضغط على التسجيل دلوقتي. جرب كمان شوية.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (users_().some(x => x.email === email)) throw new Error('الإيميل ده متسجل ومفعّل قبل كده. سجّل دخولك بيه ورقم موبايلك.');
    if (coordStatusByEmail_(email) === COORD_PENDING) throw new Error('طلبك وصل قبل كده ومستني تأكيد الأدمن. هيوصلك إيميل أول ما يتأكد.');
    getSheet_(SHEET_COORD).appendRow([new Date(), name, eparchy, clean_(c.church), "'" + phone, email,
      clean_(c.service), clean_(c.degree), 'تسجيل من الموقع', COORD_PENDING]);
  } finally {
    lock.releaseLock();
  }
  cache.put(gk, String(gn + 1), 3600);
  notifyAdmins_('منسق جديد مستني التأكيد: ' + name + ' – ' + eparchy, 'منسق سجّل نفسه ومستني تأكيدك من تاب «منسقين الإيبارشيات»', [
    ['الاسم', name], ['الإيبارشية', eparchy], ['الكنيسة', clean_(c.church)], ['الموبايل', phone], ['الإيميل', email],
    ['الخدمة الحالية', clean_(c.service)], ['المؤهل', clean_(c.degree)]]);
  return name;
}

/** قايمة المنسقين للأدمن: المستنيين التأكيد الأول */
function getCoordinators(token) {
  auth_(token, true);
  const order = {}; order[COORD_PENDING] = 0; order[COORD_ACTIVE] = 1; order[COORD_REJECTED] = 2;
  return coordRows_().map(x => ({row: x.row, key: x.key, status: x.status, name: String(x.r[1]), eparchy: String(x.r[2]),
      church: String(x.r[3]), phone: String(x.r[4]).replace("'", ''), email: normEmail_(x.r[5]), service: String(x.r[6])}))
    .sort((a, b) => order[a.status] - order[b.status]);
}

/** الأدمن بيأكد أو يرفض منسق. لما يتأكد بيوصله إيميل إنه يقدر يدخل */
function setCoordinatorStatus(token, x) {
  const me = auth_(token, true);
  const status = String(x.status || '');
  if ([COORD_ACTIVE, COORD_REJECTED].indexOf(status) === -1) throw new Error('حالة مش معروفة.');
  const row = parseInt(x.row, 10);
  const sh = getSheet_(SHEET_COORD);
  const hit = coordRows_().filter(c => c.row === row)[0];
  if (!hit || String(hit.key) !== String(x.key)) throw new Error('القايمة اتغيرت. اعمل تحديث وجرب تاني.');
  sh.getRange(row, 10).setValue(status);
  const email = normEmail_(hit.r[5]), name = String(hit.r[1]);
  if (status === COORD_ACTIVE && email) {
    try {
      MailApp.sendEmail({to: email, name: 'ماراثون', subject: 'ماراثون | اتأكد تسجيلك كمنسق ✓',
        htmlBody: mailHtml_('أهلاً ' + name + '، اتأكد تسجيلك كمنسق لإيبارشية ' + hit.r[2], [
          ['الدخول', 'بالإيميل ده، وكلمة السر هي رقم موبايلك'], ['أكّده', me.name]],
          '<a href="' + SITE_URL + '">افتح موقع ماراثون وسجّل دخولك</a>')});
    } catch (e) { console.warn('coord mail: ' + e); }
  }
  return status;
}

/** ملفات تنفيذ الكرنفال: للي عامل دخول بس. بترجع كل السطور اللي فيها لينك */
function matRows_() {
  const sh = ss_().getSheetByName(SHEET_MAT);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().map((r, i) => ({row: i + 2,
      stage: /^(إعدادي|اعدادي|ثانوي)$/.test(String(r[0]).trim()) ? 'إعدادي وثانوي' : String(r[0]).trim(),
      topic: String(r[1]).trim(), part: String(r[2]).trim(),
      title: String(r[3]).trim(), url: String(r[4]).trim(), note: String(r[5]).trim()}))
    // يا لينك/ملف، يا كلام مكتوب
    .filter(m => m.stage && m.topic && m.part && (/^https?:\/\//i.test(m.url) || (!m.url && m.note)));
}

function getMaterials(token) {
  auth_(token, true);   // المكتبة كاملة للأدمن بس
  return matRows_();
}

/** لينك المكتبة العام: أي حد معاه اللينك يشوف موضوع واحد بس (مرحلة + موضوع) من غير دخول */
function getTopicMaterials(stage, topic) {
  stage = clean_(stage, 30); topic = clean_(topic, 40);
  if (MAT_STAGES.indexOf(stage) === -1 || MAT_TOPICS.indexOf(topic) === -1) throw new Error('اللينك ده مش مظبوط.');
  const c = CacheService.getScriptCache(), key = matKey_(stage, topic);
  const hit = c.get(key);
  if (hit) return JSON.parse(hit);
  const res = matRows_().filter(m => m.stage === stage && m.topic === topic)
    .map(m => ({stage: m.stage, topic: m.topic, part: m.part, title: m.title, url: m.url, note: m.note}));
  try { c.put(key, JSON.stringify(res), 120); } catch (e) {}
  return res;
}
function matKey_(stage, topic) { return 'mat_' + Utilities.base64EncodeWebSafe(stage + '|' + topic); }

/** الأدمن بيضيف جوه أي تاب: كلام مكتوب أو لينك */
function addMaterial(token, x) {
  const me = auth_(token, true);
  x = x || {};
  const stage = clean_(x.stage, 30), topic = clean_(x.topic, 40), part = clean_(x.part, 40);
  if (MAT_STAGES.indexOf(stage) === -1 || MAT_TOPICS.indexOf(topic) === -1 || MAT_PARTS.indexOf(part) === -1)
    throw new Error('اختار المرحلة والموضوع والتاب الأول.');
  let title = clean_(x.title, 150), url = clean_(x.url, 1000), note = clean_(x.text, 4000);
  if (x.file) throw new Error('رفع الملفات من هنا لسه مش متاح. ارفع الملف على Drive وحط اللينك بتاعه.');
  if (url && !/^https?:\/\//i.test(url)) throw new Error('اللينك لازم يبدأ بـ https://');
  if (!url && !note) throw new Error('اكتب كلام، أو حط لينك، أو اختار ملف.');
  if (!title) title = url ? 'لينك' : 'ملاحظة';
  const sh = getSheet_(SHEET_MAT);
  sh.appendRow([stage, topic, part, title, url, note]);
  CacheService.getScriptCache().remove(matKey_(stage, topic));
  return {row: sh.getLastRow(), stage: stage, topic: topic, part: part, title: title, url: url, note: note};
}

/** الأدمن بيمسح عنصر من المكتبة (الملف نفسه بيفضل على Drive) */
function deleteMaterial(token, x) {
  auth_(token, true);
  const row = parseInt(x && x.row, 10);
  const hit = matRows_().filter(m => m.row === row)[0];
  if (!hit || hit.title !== String(x.title || '').trim()) throw new Error('المكتبة اتغيرت. اعمل تحديث وجرب تاني.');
  getSheet_(SHEET_MAT).deleteRow(row);
  CacheService.getScriptCache().remove(matKey_(hit.stage, hit.topic));
  return true;
}


/** الإحصائيات: للأدمن بس */
function getStats(token) {
  auth_(token, true);
  return statsCached_();
}

function statsCached_() {
  const c = CacheService.getScriptCache();
  const hit = c.get('stats_v1');
  if (hit) return JSON.parse(hit);
  const res = computeStats_();
  try { c.put('stats_v1', JSON.stringify(res), 60); } catch (e) {}
  return res;
}

function computeStats_() {
  const team = rows_(SHEET_TEAM), reps = rows_(SHEET_REPORTS), books = rows_(SHEET_BOOK), miss = rows_(SHEET_MISSION);
  const num = v => { const x = Number(v); return isNaN(x) ? 0 : x; };
  const by = {};
  const ep = e => {
    e = String(e || '').trim();
    if (!e) return null;
    return by[e] || (by[e] = {eparchy: e, servants: 0, carnivals: 0, missions: 0, served: 0});
  };
  team.forEach(r => { const o = ep(r['الإيبارشية']); if (o) o.servants++; });
  books.forEach(r => ep(r['الإيبارشية']));
  const stages = {};
  STAGES.forEach(s => stages[s] = {carnivals: 0, served: 0});
  const addStage = (st, s) => { st = String(st || '').trim(); if (stages[st]) { stages[st].carnivals++; stages[st].served += s; } };

  // كرنفالات الفريق المحلي
  let localServed = 0;
  reps.forEach(r => {
    const o = ep(r['الإيبارشية']); if (!o) return;
    const s = num(r['عدد المخدومين']);
    o.carnivals++; o.served += s; localServed += s;
    addStage(r['المرحلة العمرية'], s);
  });

  // ميشن خدام ماراثون
  const m = {missions: 0, trainings: 0, carnivals: 0, trained: 0, trainers: 0, served: 0, marathonServants: 0};
  const br = {};
  BRANCHES.forEach(b => br[b] = {branch: b, missions: 0, trainings: 0, carnivals: 0, trained: 0, served: 0, marathonServants: 0});
  miss.forEach(r => {
    const o = ep(r['الإيبارشية']); if (!o) return;
    const type = String(r['نوع الميشن'] || '');
    const hasT = type.indexOf('تدريب') > -1, hasC = type.indexOf('كرنفال') > -1;
    // الميشنز القديمة اللي من غير فرع بتتحسب على San Mark
    let bn = String(r['الفرع'] || '').trim(); if (BRANCHES.indexOf(bn) === -1) bn = BRANCHES[0];
    const b = br[bn];
    m.missions++; o.missions++; b.missions++;
    m.marathonServants += num(r['عدد خدام ماراثون']); b.marathonServants += num(r['عدد خدام ماراثون']);
    if (hasT) { m.trainings++; m.trained += num(r['عدد الخدام المحليين المتدربين']); m.trainers += num(r['عدد خدام ماراثون']);
      b.trainings++; b.trained += num(r['عدد الخدام المحليين المتدربين']); }
    if (hasC) {
      const s = num(r['عدد المخدومين']);
      m.carnivals++; m.served += s; o.carnivals++; o.served += s; b.carnivals++; b.served += s;
      addStage(r['المرحلة العمرية'], s);
    }
  });
  m.byBranch = BRANCHES.map(b => br[b]);

  const list = Object.keys(by).map(k => by[k])
    .sort((a, b) => b.served - a.served || b.missions - a.missions || b.servants - a.servants || a.eparchy.localeCompare(b.eparchy, 'ar'));
  return {
    eparchies: list.length,
    servants: team.length,
    carnivals: reps.length + m.carnivals,
    localCarnivals: reps.length,
    served: localServed + m.served,
    localServed: localServed,
    mission: m,
    stages: STAGES.map(s => ({stage: s, carnivals: stages[s].carnivals, served: stages[s].served})),
    byEparchy: list,
    updated: Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')
  };
}

/** Marathon Mission: للأدمن بس */
function submitMission(token, x) {
  const me = auth_(token, true);
  const branch = clean_(x.branch);
  if (BRANCHES.indexOf(branch) === -1) throw new Error('اختار الفرع الأول: San Mark أو Rehab أو Downtown.');
  const training = !!x.training, carnival = !!x.carnival;
  if (!training && !carnival) throw new Error('اختار تدريب أو كرنفال أو الاتنين.');
  const eparchy = clean_(x.eparchy);
  if (!eparchy) throw new Error('اختار الإيبارشية.');
  checkEparchy_(eparchy);
  if (!clean_(x.from)) throw new Error('اكتب تاريخ الميشن.');
  const n = v => { const k = parseInt(v, 10); return isNaN(k) || k < 0 ? '' : k; };
  if (!clean_(x.lead)) throw new Error('اكتب اسم منسق الميشن.');
  if (training && n(x.trained) === '') throw new Error('اكتب عدد الخدام المحليين اللي اتدربوا.');
  if (training && (parseInt(x.mCount, 10) || 0) < 1) throw new Error('اكتب عدد خدام ماراثون اللي نزلوا.');
  let stage = '';
  if (carnival) {
    stage = clean_(x.stage);
    if (STAGES.indexOf(stage) === -1) throw new Error('اختار المرحلة العمرية للكرنفال: ابتدائي أو إعدادي.');
    if (n(x.served) === '') throw new Error('اكتب عدد المخدومين في الكرنفال.');
  }
  const type = training && carnival ? 'تدريب + كرنفال' : (training ? 'تدريب' : 'كرنفال');
  const row = [new Date(), eparchy, type, clean_(x.from, 10), clean_(x.to, 10), clean_(x.place), clean_(x.stay),
    clean_(x.lead), n(x.mCount), clean_(x.mNames, 1000), training ? n(x.trained) : '', stage, carnival ? n(x.served) : '',
    clean_(x.notes, 1500), clean_(x.by) || me.name, carnival ? n(x.localServants) : '', branch];
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    getSheet_(SHEET_MISSION).appendRow(row);
  } finally {
    lock.releaseLock();
  }
  bust_();
  return type;
}

function fillEparchySheet_(sh) {
  const rows = [];
  Object.keys(DEFAULT_EPARCHIES).forEach(g => DEFAULT_EPARCHIES[g].forEach(e => rows.push([g, e])));
  sh.getRange(2, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#1b2140').setFontColor('#ffffff');
  sh.setColumnWidth(1, 140);
  sh.setColumnWidth(2, 380);
}

/** قايمة الإيبارشيات اللي بتظهر في الصفحة (من تاب «الإيبارشيات»): [{group, name}] */
function getEparchies() {
  const c = CacheService.getScriptCache();
  const hit = c.get('eps_v1');
  if (hit) return JSON.parse(hit);
  const res = readEparchies_();
  try { c.put('eps_v1', JSON.stringify(res), 60); } catch (e) {}
  return res;
}

function readEparchies_() {
  const sh = getSheet_(SHEET_EP);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const seen = {};
  return sh.getRange(2, 1, n, 2).getValues()
    .map(r => ({group: String(r[0]).trim() || 'أخرى', name: String(r[1]).trim()}))
    .filter(e => e.name && !seen[e.name] && (seen[e.name] = true));
}

function checkEparchy_(e) {
  if (!getEparchies().some(x => x.name === e)) throw new Error('اختار الإيبارشية من القايمة.');
}

/** يرتّب تاب الفريق: الإيبارشية ثم الكنيسة ثم وقت التسجيل */
function sortTeam_(sh) {
  const last = sh.getLastRow();
  if (last > 2) sh.getRange(2, 1, last - 1, HEADERS[SHEET_TEAM].length).sort([{column: 2}, {column: 3}, {column: 1}]);
}

function clean_(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max || 200);
}

function phoneOk_(p) {
  const s = String(p == null ? '' : p).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  return /^(\+?20)?0?1[0125]\d{8}$/.test(s.replace(/[\s\-()]/g, ''));
}

function submitBooking(token, b) {
  const me = auth_(token);
  const email = normEmail_(b.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('اكتب إيميل صحيح لمسئول المتابعة.');
  const training = !!b.training, carnival = !!b.carnival;
  if (!training && !carnival) throw new Error('اختار تدريب أو كرنفال أو الاتنين.');
  if (!clean_(b.eparchy) || !clean_(b.contact)) throw new Error('الإيبارشية واسم مسئول المتابعة مطلوبين.');
  checkEparchy_(clean_(b.eparchy));
  if (!phoneOk_(b.phone)) throw new Error('رقم موبايل مسئول المتابعة مش مظبوط.');
  if (training && !clean_(b.tFrom)) throw new Error('اكتب الميعاد المقترح للتدريب.');
  if (carnival && !clean_(b.cFrom)) throw new Error('اكتب الميعاد المقترح للكرنفال.');

  const type = training && carnival ? 'تدريب + كرنفال' : (training ? 'تدريب' : 'كرنفال');
  const n = v => { const x = parseInt(v, 10); return isNaN(x) ? '' : x; };
  const row = [new Date(), clean_(b.eparchy), type,
    training ? clean_(b.tFrom, 10) : '', training ? clean_(b.tAlt, 10) : '', training ? n(b.tCount) : '',
    training ? clean_(b.tPlace) : '', training ? clean_(b.tStay) : '',
    carnival ? clean_(b.cFrom, 10) : '', carnival ? clean_(b.cAlt, 10) : '', carnival ? n(b.cKids) : '',
    carnival ? clean_(b.cPlace) : '',
    clean_(b.contact), clean_(b.role), "'" + clean_(b.phone, 20), "'" + clean_(b.whatsapp, 20), email,
    clean_(b.notes, 1500), 'مبدئي', me.email];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    getSheet_(SHEET_BOOK).appendRow(row);
  } finally {
    lock.releaseLock();
  }
  bust_();
  notifyAdmins_('طلب حجز جديد: ' + type + ' – ' + row[1], 'طلب حجز جديد وصل من الموقع', [
    ['الإيبارشية', row[1]], ['نوع الطلب', type],
    ['ميعاد التدريب المقترح', row[3]], ['ميعاد الكرنفال المقترح', row[8]],
    ['مسئول المتابعة', row[12] + (row[13] ? ' (' + row[13] + ')' : '')], ['الموبايل', String(row[14]).replace("'", '')],
    ['الإيميل', email], ['ملاحظات', row[17]], ['سجّله', me.name + ' – ' + me.email]]);
  return type;
}

function submitTeam(token, payload) {
  const me = auth_(token);
  const eparchy = clean_(payload.eparchy);
  const church = clean_(payload.church);
  const by = clean_(payload.by) || me.name;
  const members = Array.isArray(payload.members) ? payload.members : [];
  if (!eparchy || !members.length) throw new Error('الإيبارشية وخادم واحد على الأقل مطلوبين.');
  if (members.length > 60) throw new Error('أقصى عدد في المرة الواحدة ٦٠ خادم. ابعت الباقي في مرة تانية.');
  checkEparchy_(eparchy);

  const now = new Date();
  const rows = members.map((m, i) => {
    const name = clean_(m.name), phone = clean_(m.phone, 20);
    if (!name || !phoneOk_(phone)) throw new Error('خادم ' + (i + 1) + ': الاسم والموبايل الصحيح مطلوبين.');
    return [now, eparchy, church, name, "'" + phone, clean_(m.email), clean_(m.degree), clean_(m.service), by];
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getSheet_(SHEET_TEAM);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    sortTeam_(sh);
  } finally {
    lock.releaseLock();
  }
  bust_();
  notifyAdmins_('خدام جداد: ' + rows.length + ' من ' + eparchy, 'اتسجل خدام جداد في الفريق المحلي', [
    ['الإيبارشية', eparchy], ['الكنيسة', church], ['العدد', rows.length],
    ['الأسماء', rows.map(r => r[3]).join('، ')], ['سجّله', me.name + ' – ' + me.email]]);
  return rows.length;
}

function submitReport(token, r) {
  const me = auth_(token);
  const req = ['eparchy', 'church', 'village', 'date', 'title', 'by'];
  for (const k of req) if (!clean_(r[k])) throw new Error('كمّل كل الخانات المطلوبة.');
  checkEparchy_(clean_(r.eparchy));
  const servants = parseInt(r.servants, 10), served = parseInt(r.served, 10);
  if (isNaN(servants) || isNaN(served) || servants < 0 || served < 0) throw new Error('عدد الخدام والمخدومين لازم يكون رقم.');
  const stage = clean_(r.stage);
  if (STAGES.indexOf(stage) === -1) throw new Error('اختار المرحلة العمرية: ابتدائي أو إعدادي.');

  const row = [new Date(), clean_(r.date, 10), clean_(r.eparchy), clean_(r.church), clean_(r.village), clean_(r.title),
    servants, stage, served, clean_(r.by), "'" + clean_(r.phone, 20), clean_(r.notes, 1500)];

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    getSheet_(SHEET_REPORTS).appendRow(row);
  } finally {
    lock.releaseLock();
  }
  bust_();
  notifyAdmins_('كرنفال جديد: ' + row[2] + ' – ' + served + ' مخدوم', 'اتسجل تقرير كرنفال جديد', [
    ['الإيبارشية', row[2]], ['الكنيسة', row[3]], ['المركز / القرية', row[4]], ['التاريخ', row[1]],
    ['الكرنفال', row[5]], ['المرحلة', stage], ['عدد الخدام', servants], ['عدد المخدومين', served],
    ['المسئول', row[9]], ['ملاحظات', row[11]], ['سجّله', me.name + ' – ' + me.email]]);
  return true;
}

/* =====================================================================
   المتابعة الأوتوماتيك: إيميلات + كالندر + ملخص أسبوعي
   شغّل setupAutomation مرة واحدة من المحرر عشان تشتغل
   ===================================================================== */

const CAL_NAME = 'ماراثون - المواعيد المؤكدة';
const CALENDAR_ON = false;   // المواعيد المؤكدة ما بتنزلش في الكالندر. خليها true لو حبيت ترجّعها
const CONFIRMED = 'تم التأكيد';

function adminEmails_() {
  return users_().filter(u => u.role === 'admin').map(u => u.email)
    .filter((e, i, a) => a.indexOf(e) === i);
}

function esc_(v) {
  return String(v == null ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
}

/** إيميل بشكل جدول بسيط (من اليمين للشمال) */
function mailHtml_(title, rows, footer) {
  const tr = rows.filter(r => r[1] !== '' && r[1] != null).map(r =>
    '<tr><td style="padding:6px 10px;color:#5d6380;white-space:nowrap;border-bottom:1px solid #eee">' + esc_(r[0]) +
    '</td><td style="padding:6px 10px;border-bottom:1px solid #eee"><b>' + esc_(fmtVal_(r[1])) + '</b></td></tr>').join('');
  return '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;color:#1b2140">' +
    '<h2 style="margin:0 0 10px;color:#e07a1c">' + esc_(title) + '</h2>' +
    '<table style="border-collapse:collapse">' + tr + '</table>' +
    (footer ? '<p style="color:#5d6380;font-size:12px;margin-top:14px">' + footer + '</p>' : '') + '</div>';
}

function fmtVal_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Africa/Cairo', 'dd/MM/yyyy');
  return v;
}

function sheetUrl_() {
  return ss_().getUrl();
}

/** يبعت للأدمن. لو حصلت مشكلة في الإيميل التسجيل نفسه ما يتأثرش */
function notifyAdmins_(subject, title, rows) {
  try {
    const to = adminEmails_();
    if (!to.length) return;
    MailApp.sendEmail({to: to.join(','), subject: 'ماراثون | ' + subject,
      htmlBody: mailHtml_(title, rows, '<a href="' + SITE_URL + '">افتح موقع ماراثون</a>'), name: 'ماراثون'});
  } catch (e) {
    console.warn('notify failed: ' + e);
  }
}

function toDate_(v) {
  if (v instanceof Date) return v;
  const m = String(v || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/) || String(v || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return null;
  return m[1].length === 4 ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(+m[3], +m[2] - 1, +m[1]);
}

function calendar_() {
  const p = PropertiesService.getScriptProperties();
  let cal = null;
  const id = p.getProperty('CAL_ID');
  if (id) cal = CalendarApp.getCalendarById(id);
  if (!cal) {
    cal = CalendarApp.getCalendarsByName(CAL_NAME)[0] || CalendarApp.createCalendar(CAL_NAME, {color: CalendarApp.Color.ORANGE});
    p.setProperty('CAL_ID', cal.getId());
  }
  return cal;
}

/** بيحط مواعيد الحجز في الكالندر أو يشيلها حسب الحالة. المفتاح: وقت تسجيل الطلب */
function syncBookingCalendar_(r) {
  const p = PropertiesService.getScriptProperties();
  const key = 'EV_' + (r[0] instanceof Date ? r[0].getTime() : String(r[0])) + '_' + r[1];
  const old = JSON.parse(p.getProperty(key) || '[]');
  // لو فيه ميعاد قديم اتعمل قبل كده بيتشال لما الحالة تتغير
  if (old.length) {
    const cal0 = calendar_();
    old.forEach(id => { try { const ev = cal0.getEventById(id); if (ev) ev.deleteEvent(); } catch (e) {} });
    p.deleteProperty(key);
  }
  if (!CALENDAR_ON || String(r[18]).trim() !== CONFIRMED) return 0;
  const cal = calendar_();
  const desc = ['الإيبارشية: ' + r[1], 'مسئول المتابعة: ' + r[12] + (r[13] ? ' (' + r[13] + ')' : ''),
    'موبايل: ' + String(r[14]).replace("'", ''), r[15] ? 'واتساب: ' + String(r[15]).replace("'", '') : '',
    r[17] ? 'ملاحظات: ' + r[17] : ''].filter(String).join('\n');
  const ids = [];
  const t = toDate_(r[3]), c = toDate_(r[8]);
  // كل الأدمن بيتبعتلهم دعوة، فالميعاد يظهر في الكالندر الشخصي بتاع كل واحد
  const guests = {guests: adminEmails_().join(','), sendInvites: true};
  if (t) ids.push(cal.createAllDayEvent('تدريب ماراثون – ' + r[1], t, Object.assign({
    description: desc + (r[5] ? '\nعدد الخدام المتوقع: ' + r[5] : '') + (r[7] ? '\nالإقامة: ' + r[7] : ''), location: String(r[6] || '')}, guests)).getId());
  if (c) ids.push(cal.createAllDayEvent('كرنفال ماراثون – ' + r[1], c, Object.assign({
    description: desc + (r[10] ? '\nعدد المخدومين المتوقع: ' + r[10] : ''), location: String(r[11] || '')}, guests)).getId());
  if (ids.length) p.setProperty(key, JSON.stringify(ids));
  return ids.length;
}

/**
 * لو ضفت أدمن جديد في تاب «الأدمن»: شغّل الدالة دي من المحرر (resyncCalendar ← Run)
 * وكل المواعيد المؤكدة هتتعمل تاني وتوصل دعواتها لكل الأدمن الحاليين.
 */
function resyncCalendar() {
  let n = 0;
  rows_(SHEET_BOOK).forEach(o => {
    const r = HEADERS[SHEET_BOOK].map(h => o[h]);
    if (String(r[18]).trim() === CONFIRMED) n += syncBookingCalendar_(r);
  });
  return 'اتعمل ' + n + ' ميعاد ووصلت الدعوات لـ: ' + adminEmails_().join('، ');
}

/** بيشتغل لوحده لما حد يغيّر «الحالة» في تاب طلبات الحجز (بعد setupAutomation) */
function handleStatusEdit(e) {
  const rng = e && e.range;
  if (!rng || rng.getSheet().getName() !== SHEET_BOOK) return;
  const statusCol = HEADERS[SHEET_BOOK].indexOf('الحالة') + 1;
  if (rng.getColumn() > statusCol || rng.getLastColumn() < statusCol) return;
  const sh = rng.getSheet();
  for (let row = Math.max(2, rng.getRow()); row <= rng.getLastRow(); row++) {
    const r = sh.getRange(row, 1, 1, HEADERS[SHEET_BOOK].length).getValues()[0];
    if (r[1]) afterStatusChange_(r);
  }
}

/** بعد تغيير حالة حجز: الكالندر + إيميل للي طلب الحجز */
function afterStatusChange_(r) {
  try { syncBookingCalendar_(r); } catch (err) { console.warn('calendar: ' + err); }
  const to = String(r[19] || '').trim();
  if (to && /@/.test(to)) {
    try {
      MailApp.sendEmail({to: to, subject: 'ماراثون | حالة طلب الحجز: ' + r[18], name: 'ماراثون',
        htmlBody: mailHtml_('حالة طلب الحجز بتاعكم اتحدثت', [['الإيبارشية', r[1]], ['نوع الطلب', r[2]],
          ['ميعاد التدريب', toDate_(r[3]) || r[3]], ['ميعاد الكرنفال', toDate_(r[8]) || r[8]], ['الحالة الجديدة', r[18]]],
          'تقدر تتابع طلباتكم من تاب «متابعة إيبارشيتي» في <a href="' + SITE_URL + '">موقع ماراثون</a>.')});
    } catch (err) { console.warn('mail: ' + err); }
  }
}

/* =====================================================================
   «تأكيد الحجوزات»: للأدمن بس. نفس اللي في تاب «طلبات الحجز» في الشيت
   ===================================================================== */
const BOOK_STATUSES = ['مبدئي', 'قيد التنسيق', 'تم التأكيد', 'تمت الخدمة', 'اتلغى'];

function getBookings(token) {
  auth_(token, true);
  const sh = getSheet_(SHEET_BOOK);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const W = HEADERS[SHEET_BOOK].length;
  const d = v => { const x = toDate_(v); return x ? Utilities.formatDate(x, 'Africa/Cairo', 'dd/MM/yyyy') : String(v || ''); };
  const t = v => v instanceof Date ? Utilities.formatDate(v, 'Africa/Cairo', 'dd/MM/yyyy HH:mm') : String(v || '');
  const ph = v => String(v || '').replace(/^'/, '');
  return sh.getRange(2, 1, n, W).getValues().map((r, i) => r[1] ? {
    row: i + 2, key: r[0] instanceof Date ? r[0].getTime() : String(r[0]),
    at: t(r[0]), eparchy: String(r[1]), type: String(r[2]),
    tDate: d(r[3]), tAlt: d(r[4]), tServants: String(r[5] || ''), tPlace: String(r[6] || ''), stay: String(r[7] || ''),
    cDate: d(r[8]), cAlt: d(r[9]), cServed: String(r[10] || ''), cPlace: String(r[11] || ''),
    contact: String(r[12] || ''), role: String(r[13] || ''), phone: ph(r[14]), whatsapp: ph(r[15]), email: String(r[16] || ''),
    notes: String(r[17] || ''), status: String(r[18] || 'مبدئي'), by: String(r[19] || '')
  } : null).filter(Boolean).reverse();
}

/** تغيير الحالة من الموقع: بيتأكد إن الصف لسه هو نفس الطلب، وبعدين نفس اللي بيحصل لما تغيرها من الشيت */
function setBookingStatus(token, x) {
  const me = auth_(token, true);
  const status = clean_(x.status);
  if (BOOK_STATUSES.indexOf(status) === -1) throw new Error('الحالة مش معروفة.');
  const row = parseInt(x.row, 10);
  if (!(row >= 2)) throw new Error('حصلت مشكلة، اعمل تحديث للصفحة.');
  const sh = getSheet_(SHEET_BOOK);
  const W = HEADERS[SHEET_BOOK].length;
  let r;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    r = sh.getRange(row, 1, 1, W).getValues()[0];
    const key = r[0] instanceof Date ? r[0].getTime() : String(r[0]);
    if (String(key) !== String(x.key) || String(r[1]) !== clean_(x.eparchy)) throw new Error('الطلبات اتغيرت في الشيت. اعمل تحديث للصفحة وجرب تاني.');
    sh.getRange(row, HEADERS[SHEET_BOOK].indexOf('الحالة') + 1).setValue(status);
    r[18] = status;
  } finally {
    lock.releaseLock();
  }
  bust_();
  afterStatusChange_(r);
  console.log('status ' + status + ' by ' + me.email + ' row ' + row);
  return status;
}

/** ملخص آخر ٧ أيام. بيوصل للأدمن كل جمعة الصبح */
function weeklySummary() {
  const since = Date.now() - 7 * 864e5;
  const recent = name => rows_(name).filter(r => { const d = r['وقت التسجيل']; return d instanceof Date && d.getTime() >= since; });
  const b = recent(SHEET_BOOK), t = recent(SHEET_TEAM), c = recent(SHEET_REPORTS), m = recent(SHEET_MISSION);
  const st = statsCached_();
  const pending = rows_(SHEET_BOOK).filter(r => ['مبدئي', 'قيد التنسيق'].indexOf(String(r['الحالة'])) > -1).length;
  const servedWeek = c.reduce((a, r) => a + (Number(r['عدد المخدومين']) || 0), 0) +
    m.reduce((a, r) => a + (Number(r['عدد المخدومين']) || 0), 0);
  const eps = list => list.map(r => r['الإيبارشية']).filter((e, i, a) => e && a.indexOf(e) === i).join('، ');
  const rows = [
    ['طلبات حجز جديدة', b.length + (b.length ? ' (' + eps(b) + ')' : '')],
    ['طلبات لسه مستنية تأكيد', pending],
    ['كرنفالات خدام الإيبارشية', c.length + (c.length ? ' (' + eps(c) + ')' : '')],
    ['Marathon Mission', m.length],
    ['مخدومين الأسبوع ده', servedWeek],
    ['خدام محليين جداد', t.length + (t.length ? ' (' + eps(t) + ')' : '')],
    ['—', ''],
    ['إجمالي الإيبارشيات', st.eparchies], ['إجمالي الخدام المحليين', st.servants],
    ['إجمالي الكرنفالات', st.carnivals], ['إجمالي المخدومين', st.served]];
  const to = adminEmails_();
  if (!to.length) return;
  MailApp.sendEmail({to: to.join(','), name: 'ماراثون',
    subject: 'ماراثون | ملخص الأسبوع (' + Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM') + ')',
    htmlBody: mailHtml_('ملخص آخر ٧ أيام', rows, '<a href="' + SITE_URL + '">افتح موقع ماراثون</a>')});
}

/**
 * شغّلها مرة واحدة من المحرر (اختار setupAutomation ← Run).
 * بتعمل: الكالندر، تشغيل تحديث الكالندر لما الحالة تتغير، والملخص الأسبوعي كل جمعة ٨ الصبح.
 * وبتبعتلك إيميل تجربة.
 */
function setupAutomation() {
  const ss = ss_();
  ScriptApp.getProjectTriggers().forEach(t => {
    if (['handleStatusEdit', 'weeklySummary'].indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('handleStatusEdit').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('weeklySummary').timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(8)
    .inTimezone('Africa/Cairo').create();
  ensureHeaders_(ss.getSheetByName(SHEET_BOOK), SHEET_BOOK);
  // الحجوزات اللي حالتها «تم التأكيد» من قبل كده تنزل في الكالندر
  let n = 0;
  rows_(SHEET_BOOK).forEach(o => {
    const r = HEADERS[SHEET_BOOK].map(h => o[h]);
    if (String(r[18]).trim() === CONFIRMED) n += syncBookingCalendar_(r);
  });
  notifyAdmins_('المتابعة الأوتوماتيك اشتغلت ✓', 'كده كل حاجة جاهزة', [
    ['إيميل لكل تسجيل جديد', 'شغال'],
    ['الكالندر', CALENDAR_ON ? CAL_NAME + ' (' + n + ' ميعاد مؤكد) – دعوات لـ ' + adminEmails_().join('، ') : 'مقفول'],
    ['الملخص الأسبوعي', 'كل جمعة الساعة ٨ الصبح لكل الأدمن']]);
  return 'تمام: الإيميلات والملخص الأسبوعي شغالين' + (CALENDAR_ON ? '، والكالندر فيه ' + n + ' ميعاد.' : '. الكالندر مقفول.');
}

/* =====================================================================
   «متابعة إيبارشيتي»: طلبات الحجز وحالتها + الخدام اللي ناقصهم بيانات
   المنسق بيشوف إيبارشيته بس، والأدمن يختار أي إيبارشية
   ===================================================================== */

function myEparchy_(me, eparchy) {
  if (me.role === 'admin') return clean_(eparchy) || me.eparchy;
  if (!me.eparchy) throw new Error('حسابك مش متسجل على إيبارشية. كلّم أدمن ماراثون.');
  return me.eparchy;
}

function getMyEparchy(token, eparchy) {
  const me = auth_(token);
  const ep = myEparchy_(me, eparchy);
  if (!ep) return {eparchy: '', bookings: [], missing: [], team: 0, admin: me.role === 'admin'};
  const d = v => { const x = toDate_(v); return x ? Utilities.formatDate(x, 'Africa/Cairo', 'dd/MM/yyyy') : String(v || ''); };
  const iso = v => { const x = toDate_(v); return x ? Utilities.formatDate(x, 'Africa/Cairo', 'yyyy-MM-dd') : ''; };
  const bsh = getSheet_(SHEET_BOOK);
  const bn = bsh.getLastRow() - 1;
  const bvals = bn > 0 ? bsh.getRange(2, 1, bn, HEADERS[SHEET_BOOK].length).getValues() : [];
  const bookings = [];
  for (let i = bvals.length - 1; i >= 0 && bookings.length < 30; i--) {
    const r = bvals[i];
    if (String(r[1]).trim() !== ep) continue;
    bookings.push({row: i + 2, key: r[0] instanceof Date ? r[0].getTime() : String(r[0]),
      at: d(r[0]), type: String(r[2]), tDate: d(r[3]), cDate: d(r[8]),
      tIso: iso(r[3]), tAltIso: iso(r[4]), cIso: iso(r[8]), cAltIso: iso(r[9]),
      contact: String(r[12]), status: String(r[18] || 'مبدئي')});
  }
  const sh = getSheet_(SHEET_TEAM);
  const n = sh.getLastRow() - 1;
  const vals = n > 0 ? sh.getRange(2, 1, n, HEADERS[SHEET_TEAM].length).getValues() : [];
  let team = 0;
  const missing = [];
  vals.forEach((r, i) => {
    if (String(r[1]).trim() !== ep) return;
    team++;
    const phone = String(r[4]).trim(), degree = String(r[6]).trim(), service = String(r[7]).trim(), church = String(r[2]).trim();
    if (!phoneOk_(phone) || !degree || !service || !church)
      missing.push({row: i + 2, name: String(r[3]), church: church, phone: phone, degree: degree, service: service});
  });
  return {eparchy: ep, bookings: bookings, missing: missing, team: team, admin: me.role === 'admin'};
}

/** تغيير ميعاد حجز من «متابعة إيبارشيتي»: المنسق لإيبارشيته بس، والحجز بيرجع «مبدئي» ويوصل إيميل للأدمن */
function changeBookingDate(token, x) {
  const me = auth_(token);
  const row = parseInt(x.row, 10);
  if (!(row >= 2)) throw new Error('حصلت مشكلة، اعمل تحديث للصفحة.');
  const isoOk = v => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);
  const nv = {t: clean_(x.tDate, 10), ta: clean_(x.tAlt, 10), c: clean_(x.cDate, 10), ca: clean_(x.cAlt, 10)};
  if (![nv.t, nv.ta, nv.c, nv.ca].every(isoOk)) throw new Error('التاريخ مش مظبوط.');
  const today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
  if ([nv.t, nv.ta, nv.c, nv.ca].some(v => v && v < today)) throw new Error('الميعاد الجديد لازم يكون من النهارده ورايح.');
  const reason = clean_(x.reason, 300);
  const sh = getSheet_(SHEET_BOOK);
  const W = HEADERS[SHEET_BOOK].length;
  const fmtD = v => { const t = toDate_(v); return t ? Utilities.formatDate(t, 'Africa/Cairo', 'dd/MM/yyyy') : String(v || ''); };
  const isoD = v => { const t = toDate_(v); return t ? Utilities.formatDate(t, 'Africa/Cairo', 'yyyy-MM-dd') : ''; };
  let r, oldR, oldStatus, changes = [];
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    r = sh.getRange(row, 1, 1, W).getValues()[0];
    const key = r[0] instanceof Date ? r[0].getTime() : String(r[0]);
    if (String(key) !== String(x.key)) throw new Error('الطلبات اتغيرت في الشيت. اعمل تحديث للصفحة وجرب تاني.');
    if (myEparchy_(me, r[1]) !== String(r[1]).trim()) throw new Error('تقدر تغيّر مواعيد إيبارشيتك بس.');
    oldStatus = String(r[18] || 'مبدئي');
    if (oldStatus === 'تمت الخدمة' || oldStatus === 'اتلغى') throw new Error('الحجز ده حالته «' + oldStatus + '»، مينفعش يتغير ميعاده.');
    const training = /تدريب/.test(r[2]), carnival = /كرنفال/.test(r[2]);
    if (training && !nv.t) throw new Error('اكتب ميعاد التدريب.');
    if (carnival && !nv.c) throw new Error('اكتب ميعاد الكرنفال.');
    oldR = r.slice();
    const set = (i, v, label) => { if (isoD(r[i]) !== v) { changes.push([label, 'من ' + (fmtD(r[i]) || '—') + ' إلى ' + (v ? fmtD(v) : '—')]); r[i] = v; } };
    if (training) { set(3, nv.t, 'ميعاد التدريب'); set(4, nv.ta, 'ميعاد التدريب البديل'); }
    if (carnival) { set(8, nv.c, 'ميعاد الكرنفال'); set(9, nv.ca, 'ميعاد الكرنفال البديل'); }
    if (!changes.length) throw new Error('المواعيد زي ما هي، مفيش حاجة اتغيرت.');
    const stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM/yyyy');
    const log = '[' + stamp + ' تغيير ميعاد – ' + me.name + '] ' + changes.map(c => c[0] + ' ' + c[1]).join('، ') + (reason ? ' – السبب: ' + reason : '');
    r[17] = (String(r[17] || '').trim() ? String(r[17]).trim() + '\n' : '') + log;
    r[18] = 'مبدئي';
    sh.getRange(row, 4, 1, 2).setValues([[r[3], r[4]]]);
    sh.getRange(row, 9, 1, 2).setValues([[r[8], r[9]]]);
    sh.getRange(row, 18, 1, 2).setValues([[r[17], r[18]]]);
  } finally {
    lock.releaseLock();
  }
  bust_();
  if (oldStatus !== 'مبدئي') { try { syncBookingCalendar_(r); } catch (err) { console.warn('calendar: ' + err); } }
  notifyAdmins_('تغيير ميعاد – ' + r[1], 'منسق غيّر ميعاد حجز ومحتاج تأكيد من جديد',
    [['الإيبارشية', r[1]], ['نوع الطلب', r[2]]].concat(changes)
      .concat([['الحالة', 'رجعت «مبدئي»' + (oldStatus !== 'مبدئي' ? ' (كانت «' + oldStatus + '»)' : '')], ['السبب', reason || '—'], ['غيّره', me.name + ' – ' + me.email]]));
  return {status: 'مبدئي'};
}

/** تكميل بيانات خادم: بيتأكد إن الصف لسه هو نفس الخادم ونفس الإيبارشية */
function updateServant(token, x) {
  const me = auth_(token);
  const row = parseInt(x.row, 10);
  if (!(row >= 2)) throw new Error('حصلت مشكلة، اعمل تحديث للصفحة.');
  const phone = clean_(x.phone, 20);
  if (phone && !phoneOk_(phone)) throw new Error(clean_(x.name) + ': رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 01.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = getSheet_(SHEET_TEAM);
    const cur = sh.getRange(row, 1, 1, HEADERS[SHEET_TEAM].length).getValues()[0];
    const ep = String(cur[1]).trim();
    if (String(cur[3]).trim() !== clean_(x.name)) throw new Error('البيانات اتغيرت. اعمل تحديث للصفحة وجرب تاني.');
    if (me.role !== 'admin' && ep !== me.eparchy) throw new Error('الخادم ده مش من إيبارشيتك.');
    if (phone) sh.getRange(row, 5).setValue("'" + phone);
    if (clean_(x.church)) sh.getRange(row, 3).setValue(clean_(x.church));
    if (clean_(x.degree)) sh.getRange(row, 7).setValue(clean_(x.degree));
    if (clean_(x.service)) sh.getRange(row, 8).setValue(clean_(x.service));
  } finally {
    lock.releaseLock();
  }
  bust_();
  return true;
}

/**
 * شغّلها مرة واحدة من المحرر (اختار setup ← Run).
 * بتعمل كل التابات وتنسقها، وتبني لوحات المتابعة والإحصائيات بالتشارتات.
 * ممكن تشغّلها تاني في أي وقت عشان ترجّع التنسيق أو اللوحات لأصلها، من غير ما البيانات تتمسح.
 */
function setup() {
  let ss;
  if (SPREADSHEET_ID) ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  else ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('افتح Apps Script من جوه الشيت نفسه: Extensions ← Apps Script، وبعدين شغّل setup.');
  PropertiesService.getScriptProperties().setProperty('SS_ID', ss.getId());
  ss.setSpreadsheetTimeZone('Africa/Cairo');

  [SHEET_EP, SHEET_BOOK, SHEET_TEAM, SHEET_REPORTS, SHEET_MISSION, SHEET_ADMINS, SHEET_COORD].forEach(n => styleRawSheet_(getSheet_(n), n));

  Object.keys(DASH_LAYOUT).forEach(n => buildDashboard_(ss, n));
  addStatsCharts_(ss.getSheetByName('الإحصائيات'));

  // يمسح التاب الفاضي اللي جوجل بيعمله أول ما الشيت يتعمل
  ss.getSheets().forEach(d => {
    if (SHEET_ORDER.indexOf(d.getName()) === -1 && d.getLastRow() === 0 && d.getCharts().length === 0 && ss.getSheets().length > 1) ss.deleteSheet(d);
  });
  orderSheets_(ss);
}

/* =====================================================================
   بناء الشيت كله (التابات + التنسيق + لوحات المتابعة + الإحصائيات)
   كل ده بيتعمل لوحده لما تشغّل setup
   ===================================================================== */

const NAVY = '#1b2140';
const STATUS_COLORS = [['مبدئي','#fff1c2','#7a5a00'],['قيد التنسيق','#fde0c6','#9a4300'],['تم التأكيد','#d5e8f5','#17607f'],['تمت الخدمة','#d3eedb','#1e6b34'],['اتلغى','#e8e8e8','#7a7a7a']];
const STAGE_COLORS = [['ابتدائي','#fde0c6','#9a4300'],['إعدادي','#d5e8f5','#17607f']];
const REGION_COLORS = [['القاهرة والجيزة','#efe3f7','#5b2a86'],['بحري','#d5e8f5','#17607f'],['الصعيد','#fde0c6','#9a4300']];
const TYPE_COLORS = [['تدريب','#d5e8f5','#17607f'],['كرنفال','#fde0c6','#9a4300'],['تدريب + كرنفال','#d3eedb','#1e6b34']];

// تنسيق التابات اللي الموقع بيكتب فيها
const RAW_STYLE = {
  [SHEET_BOOK]:    {tab:'#e07a1c', widths:[130,200,120,120,120,90,150,110,120,120,100,150,160,120,125,125,190,260,130,210], ts:[1], date:[4,5,9,10], int:[6,11], center:[8,15,16], boldCenter:[3,19], cf:[[19,STATUS_COLORS]], status:19},
  [SHEET_TEAM]:    {tab:'#17607f', widths:[130,200,170,190,125,200,170,180,150], ts:[1], center:[5], bold:[4]},
  [SHEET_REPORTS]: {tab:'#2e7d4f', widths:[130,110,200,170,160,190,90,110,110,150,125,280], ts:[1], date:[2], int:[7,9], center:[11], boldCenter:[8,9], cf:[[8,STAGE_COLORS]]},
  [SHEET_MISSION]: {tab:'#f2a623', widths:[130,190,120,110,110,190,110,150,90,230,110,100,100,260,140,120,110], ts:[1], date:[4,5], int:[9,11,13,16], center:[7,12], boldCenter:[3,13], cf:[[12,STAGE_COLORS],[3,TYPE_COLORS]]},
  [SHEET_ADMINS]:  {tab:'#5b2a86', widths:[190,200,170,125,230,180,170], text:[4], center:[4], bold:[1]},
  [SHEET_COORD]:   {tab:'#5b2a86', widths:[130,190,200,170,125,230,180,170,150,120], ts:[1], text:[5], center:[5], bold:[2]},
  [SHEET_EP]:      {tab:'#8a8fa8', widths:[150,380], boldCenter:[1], cf:[[1,REGION_COLORS]]}
};

function colorRules_(range, list) {
  return list.map(x => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(x[0])
    .setBackground(x[1]).setFontColor(x[2]).setBold(true).setRanges([range]).build());
}

function styleRawSheet_(sh, name) {
  const st = RAW_STYLE[name], n = HEADERS[name].length, R = 1000;
  if (sh.getMaxRows() < R) sh.insertRowsAfter(sh.getMaxRows(), R - sh.getMaxRows());
  sh.setRightToLeft(true);
  sh.setTabColor(st.tab);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setBackground(NAVY).setFontColor('#ffffff').setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true);
  sh.setRowHeight(1, 44);
  sh.getRange(2, 1, R - 1, n).setFontFamily('Arial').setFontSize(11).setVerticalAlignment('middle')
    .setHorizontalAlignment('right').setWrap(true);
  sh.getBandings().forEach(b => b.remove());
  sh.getRange(1, 1, R, n).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY)
    .setHeaderRowColor(NAVY).setFirstRowColor('#ffffff').setSecondRowColor('#f2f5fa');
  st.widths.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  const col = c => sh.getRange(2, c, R - 1, 1);
  (st.ts || []).forEach(c => col(c).setNumberFormat('dd/mm/yyyy hh:mm').setHorizontalAlignment('center'));
  (st.date || []).forEach(c => col(c).setNumberFormat('dd/mm/yyyy').setHorizontalAlignment('center'));
  (st.text || []).forEach(c => col(c).setNumberFormat('@'));
  (st.int || []).forEach(c => col(c).setNumberFormat('#,##0').setHorizontalAlignment('center'));
  (st.center || []).forEach(c => col(c).setHorizontalAlignment('center'));
  (st.bold || []).forEach(c => col(c).setFontWeight('bold'));
  (st.boldCenter || []).forEach(c => col(c).setFontWeight('bold').setHorizontalAlignment('center'));
  let rules = [];
  (st.cf || []).forEach(x => rules = rules.concat(colorRules_(col(x[0]), x[1])));
  sh.setConditionalFormatRules(rules);
  if (st.status) {
    col(st.status).setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(STATUS_COLORS.map(x => x[0]), true).setAllowInvalid(true).build());
  }
}

// لوحات المتابعة: معادلات بس، بتتحدث لوحدها
const DASH_CELLS = {
"لوحة الحجوزات": {
"B1": "لوحة طلبات الحجز",
"B2": "بتتحدث لوحدها من تاب «طلبات الحجز». متكتبش فيها بإيدك.",
"B4": "إجمالي الطلبات",
"C4": "مبدئي",
"D4": "قيد التنسيق",
"E4": "تم التأكيد",
"F4": "تمت الخدمة",
"G4": "اتلغى",
"B5": "=COUNTA('طلبات الحجز'!B2:B)",
"C5": "=COUNTIF('طلبات الحجز'!$S$2:$S,C$4)",
"D5": "=COUNTIF('طلبات الحجز'!$S$2:$S,D$4)",
"E5": "=COUNTIF('طلبات الحجز'!$S$2:$S,E$4)",
"F5": "=COUNTIF('طلبات الحجز'!$S$2:$S,F$4)",
"G5": "=COUNTIF('طلبات الحجز'!$S$2:$S,G$4)",
"B7": "حسب الإيبارشية",
"M7": "الطلبات المفتوحة (لسه متمتش ومتلغتش)",
"B8": "القطاع",
"C8": "الإيبارشية",
"D8": "عدد الطلبات",
"E8": "تدريب",
"F8": "كرنفال",
"G8": "مبدئي",
"H8": "قيد التنسيق",
"I8": "تم التأكيد",
"J8": "تمت الخدمة",
"K8": "اتلغى",
"M8": "الإيبارشية",
"N8": "نوع الطلب",
"O8": "ميعاد التدريب",
"P8": "ميعاد الكرنفال",
"Q8": "مسئول المتابعة",
"R8": "الموبايل",
"S8": "الحالة",
"B9": "=IFNA(FILTER('الإيبارشيات'!A2:B,'الإيبارشيات'!B2:B<>\"\",COUNTIF('طلبات الحجز'!B2:B,'الإيبارشيات'!B2:B)>0),\"\")",
"D9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIF('طلبات الحجز'!$B$2:$B,$C9:$C)))",
"E9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$C$2:$C,\"*\"&E$8&\"*\")))",
"F9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$C$2:$C,\"*\"&F$8&\"*\")))",
"G9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$S$2:$S,G$8)))",
"H9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$S$2:$S,H$8)))",
"I9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$S$2:$S,I$8)))",
"J9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$S$2:$S,J$8)))",
"K9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('طلبات الحجز'!$B$2:$B,$C9:$C,'طلبات الحجز'!$S$2:$S,K$8)))",
"M9": "=IFNA(SORT(FILTER({'طلبات الحجز'!B2:B,'طلبات الحجز'!C2:C,'طلبات الحجز'!D2:D,'طلبات الحجز'!I2:I,'طلبات الحجز'!M2:M,'طلبات الحجز'!O2:O,'طلبات الحجز'!S2:S},'طلبات الحجز'!B2:B<>\"\",'طلبات الحجز'!S2:S<>$J$8,'طلبات الحجز'!S2:S<>$K$8),3,TRUE,4,TRUE),\"\")"
},
"لوحة كرنفالات الإيبارشية": {
"B1": "لوحة كرنفالات خدام الإيبارشية",
"B2": "بتتحدث لوحدها من تاب «تقارير الكرنفالات». متكتبش فيها بإيدك.",
"E3": "المخدومين حسب المرحلة",
"B4": "عدد الكرنفالات",
"C4": "إجمالي المخدومين",
"D4": "الإيبارشيات اللي نفذت",
"E4": "ابتدائي",
"F4": "إعدادي",
"G4": "الخدام المشاركين",
"B5": "=COUNTA('تقارير الكرنفالات'!C2:C)",
"C5": "=SUM('تقارير الكرنفالات'!I2:I)",
"D5": "=COUNTUNIQUE('تقارير الكرنفالات'!C2:C)",
"E5": "=SUMIF('تقارير الكرنفالات'!$H$2:$H,E$4,'تقارير الكرنفالات'!$I$2:$I)",
"F5": "=SUMIF('تقارير الكرنفالات'!$H$2:$H,F$4,'تقارير الكرنفالات'!$I$2:$I)",
"G5": "=SUM('تقارير الكرنفالات'!G2:G)",
"B7": "حسب الإيبارشية",
"K7": "كل الكرنفالات (الأحدث الأول)",
"B8": "القطاع",
"C8": "الإيبارشية",
"D8": "عدد الكرنفالات",
"E8": "مخدومين ابتدائي",
"F8": "مخدومين إعدادي",
"G8": "إجمالي المخدومين",
"H8": "الخدام المشاركين",
"I8": "آخر كرنفال",
"K8": "التاريخ",
"L8": "الإيبارشية",
"M8": "الكنيسة",
"N8": "المركز / القرية",
"O8": "الكرنفال",
"P8": "المرحلة",
"Q8": "المخدومين",
"B9": "=IFNA(FILTER('الإيبارشيات'!A2:B,'الإيبارشيات'!B2:B<>\"\",COUNTIF('تقارير الكرنفالات'!C2:C,'الإيبارشيات'!B2:B)>0),\"\")",
"D9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIF('تقارير الكرنفالات'!$C$2:$C,$C9:$C)))",
"E9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIFS('تقارير الكرنفالات'!$I$2:$I,'تقارير الكرنفالات'!$C$2:$C,$C9:$C,'تقارير الكرنفالات'!$H$2:$H,$E$4)))",
"F9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIFS('تقارير الكرنفالات'!$I$2:$I,'تقارير الكرنفالات'!$C$2:$C,$C9:$C,'تقارير الكرنفالات'!$H$2:$H,$F$4)))",
"G9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIF('تقارير الكرنفالات'!$C$2:$C,$C9:$C,'تقارير الكرنفالات'!$I$2:$I)))",
"H9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIF('تقارير الكرنفالات'!$C$2:$C,$C9:$C,'تقارير الكرنفالات'!$G$2:$G)))",
"I9": "=BYROW(C9:C200,LAMBDA(e,IF(e=\"\",,IF(MAXIFS('تقارير الكرنفالات'!$B$2:$B,'تقارير الكرنفالات'!$C$2:$C,e)=0,,MAXIFS('تقارير الكرنفالات'!$B$2:$B,'تقارير الكرنفالات'!$C$2:$C,e)))))",
"K9": "=IFNA(SORT(FILTER({'تقارير الكرنفالات'!B2:B,'تقارير الكرنفالات'!C2:C,'تقارير الكرنفالات'!D2:D,'تقارير الكرنفالات'!E2:E,'تقارير الكرنفالات'!F2:F,'تقارير الكرنفالات'!H2:H,'تقارير الكرنفالات'!I2:I},'تقارير الكرنفالات'!C2:C<>\"\"),1,FALSE),\"\")"
},
"لوحة Marathon Mission": {
"B1": "لوحة Marathon Mission",
"B2": "بتتحدث لوحدها من تاب «متابعة الميشن». متكتبش فيها بإيدك.",
"B4": "عدد الميشن",
"C4": "تدريب",
"D4": "كرنفال",
"E4": "خدام محليين اتدربوا",
"F4": "خدام ماراثون نزلوا",
"G4": "المخدومين",
"H4": "الإيبارشيات",
"B5": "=COUNTA('متابعة الميشن'!B2:B)",
"C5": "=COUNTIF('متابعة الميشن'!$C$2:$C,\"*\"&C$4&\"*\")",
"D5": "=COUNTIF('متابعة الميشن'!$C$2:$C,\"*\"&D$4&\"*\")",
"E5": "=SUM('متابعة الميشن'!K2:K)",
"F5": "=SUM('متابعة الميشن'!I2:I)",
"G5": "=SUM('متابعة الميشن'!M2:M)",
"H5": "=COUNTUNIQUE('متابعة الميشن'!B2:B)",
"B7": "حسب الإيبارشية",
"L7": "حسب منسق الميشن",
"B8": "القطاع",
"C8": "الإيبارشية",
"D8": "الميشن",
"E8": "تدريبات",
"F8": "كرنفالات",
"G8": "خدام اتدربوا",
"H8": "خدام ماراثون",
"I8": "المخدومين",
"J8": "آخر ميشن",
"L8": "منسق الميشن",
"M8": "الميشن",
"N8": "خدام ماراثون",
"O8": "المخدومين",
"B9": "=IFNA(FILTER('الإيبارشيات'!A2:B,'الإيبارشيات'!B2:B<>\"\",COUNTIF('متابعة الميشن'!B2:B,'الإيبارشيات'!B2:B)>0),\"\")",
"D9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIF('متابعة الميشن'!$B$2:$B,$C9:$C)))",
"E9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('متابعة الميشن'!$B$2:$B,$C9:$C,'متابعة الميشن'!$C$2:$C,\"*\"&$C$4&\"*\")))",
"F9": "=ARRAYFORMULA(IF($C9:$C=\"\",,COUNTIFS('متابعة الميشن'!$B$2:$B,$C9:$C,'متابعة الميشن'!$C$2:$C,\"*\"&$D$4&\"*\")))",
"G9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIF('متابعة الميشن'!$B$2:$B,$C9:$C,'متابعة الميشن'!$K$2:$K)))",
"H9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIF('متابعة الميشن'!$B$2:$B,$C9:$C,'متابعة الميشن'!$I$2:$I)))",
"I9": "=ARRAYFORMULA(IF($C9:$C=\"\",,SUMIF('متابعة الميشن'!$B$2:$B,$C9:$C,'متابعة الميشن'!$M$2:$M)))",
"J9": "=BYROW(C9:C200,LAMBDA(e,IF(e=\"\",,IF(MAXIFS('متابعة الميشن'!$D$2:$D,'متابعة الميشن'!$B$2:$B,e)=0,,MAXIFS('متابعة الميشن'!$D$2:$D,'متابعة الميشن'!$B$2:$B,e)))))",
"L9": "=IFNA(SORT(UNIQUE(FILTER('متابعة الميشن'!H2:H,'متابعة الميشن'!H2:H<>\"\"))),\"\")",
"M9": "=ARRAYFORMULA(IF($L9:$L=\"\",,COUNTIF('متابعة الميشن'!$H$2:$H,$L9:$L)))",
"N9": "=ARRAYFORMULA(IF($L9:$L=\"\",,SUMIF('متابعة الميشن'!$H$2:$H,$L9:$L,'متابعة الميشن'!$I$2:$I)))",
"O9": "=ARRAYFORMULA(IF($L9:$L=\"\",,SUMIF('متابعة الميشن'!$H$2:$H,$L9:$L,'متابعة الميشن'!$M$2:$M)))"
},
"الإحصائيات": {
"B1": "إحصائيات ماراثون",
"B2": "بتتحدث لوحدها من كل التابات. متكتبش فيها بإيدك.",
"B4": "الإيبارشيات المشتركة",
"C4": "الخدام المحليين",
"D4": "كرنفالات خدام الإيبارشية",
"E4": "Marathon Mission",
"F4": "إجمالي المخدومين",
"B5": "=SUMPRODUCT(('الإيبارشيات'!$B$2:$B<>\"\")*((COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B))>0))",
"C5": "=COUNTA('الفريق المحلي'!B2:B)",
"D5": "=COUNTA('تقارير الكرنفالات'!C2:C)",
"E5": "=COUNTA('متابعة الميشن'!B2:B)",
"F5": "=SUM('تقارير الكرنفالات'!I2:I)+SUM('متابعة الميشن'!M2:M)",
"B7": "حسب القطاع",
"I7": "حسب الإيبارشية",
"B8": "القطاع",
"C8": "إيبارشيات مشتركة",
"D8": "الخدام المحليين",
"E8": "كرنفالات خدام الإيبارشية",
"F8": "Marathon Mission",
"G8": "المخدومين",
"I8": "القطاع",
"J8": "الإيبارشية",
"K8": "الخدام المحليين",
"L8": "كرنفالات خدام الإيبارشية",
"M8": "Marathon Mission",
"N8": "المخدومين",
"B9": "=UNIQUE(FILTER('الإيبارشيات'!A2:A,'الإيبارشيات'!A2:A<>\"\"))",
"C9": "=IF($B9=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B9)*((COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B))>0)))",
"D9": "=IF($B9=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B9)*COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"E9": "=IF($B9=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B9)*COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)))",
"F9": "=IF($B9=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B9)*COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"G9": "=IF($B9=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B9)*(SUMIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B,'متابعة الميشن'!$M$2:$M))))",
"I9": "=IFNA(FILTER('الإيبارشيات'!A2:B,'الإيبارشيات'!B2:B<>\"\",(COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!B2:B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!B2:B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!B2:B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!B2:B))>0),\"\")",
"K9": "=ARRAYFORMULA(IF($J9:$J=\"\",,COUNTIF('الفريق المحلي'!$B$2:$B,$J9:$J)))",
"L9": "=ARRAYFORMULA(IF($J9:$J=\"\",,COUNTIF('تقارير الكرنفالات'!$C$2:$C,$J9:$J)))",
"M9": "=ARRAYFORMULA(IF($J9:$J=\"\",,COUNTIF('متابعة الميشن'!$B$2:$B,$J9:$J)))",
"N9": "=ARRAYFORMULA(IF($J9:$J=\"\",,SUMIF('تقارير الكرنفالات'!$C$2:$C,$J9:$J,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$B$2:$B,$J9:$J,'متابعة الميشن'!$M$2:$M)))",
"C10": "=IF($B10=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B10)*((COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B))>0)))",
"D10": "=IF($B10=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B10)*COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"E10": "=IF($B10=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B10)*COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)))",
"F10": "=IF($B10=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B10)*COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"G10": "=IF($B10=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B10)*(SUMIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B,'متابعة الميشن'!$M$2:$M))))",
"C11": "=IF($B11=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B11)*((COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B))>0)))",
"D11": "=IF($B11=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B11)*COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"E11": "=IF($B11=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B11)*COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)))",
"F11": "=IF($B11=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B11)*COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"G11": "=IF($B11=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B11)*(SUMIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B,'متابعة الميشن'!$M$2:$M))))",
"C12": "=IF($B12=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B12)*((COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B))>0)))",
"D12": "=IF($B12=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B12)*COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"E12": "=IF($B12=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B12)*COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)))",
"F12": "=IF($B12=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B12)*COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"G12": "=IF($B12=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B12)*(SUMIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B,'متابعة الميشن'!$M$2:$M))))",
"C13": "=IF($B13=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B13)*((COUNTIF('طلبات الحجز'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)+COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)+COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B))>0)))",
"D13": "=IF($B13=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B13)*COUNTIF('الفريق المحلي'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"E13": "=IF($B13=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B13)*COUNTIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B)))",
"F13": "=IF($B13=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B13)*COUNTIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B)))",
"G13": "=IF($B13=\"\",,SUMPRODUCT(('الإيبارشيات'!$A$2:$A=$B13)*(SUMIF('تقارير الكرنفالات'!$C$2:$C,'الإيبارشيات'!$B$2:$B,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$B$2:$B,'الإيبارشيات'!$B$2:$B,'متابعة الميشن'!$M$2:$M))))",
"B15": "المخدومين حسب المرحلة",
"B16": "المرحلة",
"C16": "الكرنفالات",
"D16": "المخدومين",
"B17": "ابتدائي",
"C17": "=COUNTIF('تقارير الكرنفالات'!$H$2:$H,$B17)+COUNTIF('متابعة الميشن'!$L$2:$L,$B17)",
"D17": "=SUMIF('تقارير الكرنفالات'!$H$2:$H,$B17,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$L$2:$L,$B17,'متابعة الميشن'!$M$2:$M)",
"B18": "إعدادي",
"C18": "=COUNTIF('تقارير الكرنفالات'!$H$2:$H,$B18)+COUNTIF('متابعة الميشن'!$L$2:$L,$B18)",
"D18": "=SUMIF('تقارير الكرنفالات'!$H$2:$H,$B18,'تقارير الكرنفالات'!$I$2:$I)+SUMIF('متابعة الميشن'!$L$2:$L,$B18,'متابعة الميشن'!$M$2:$M)",
"B20": "طلبات الحجز حسب الحالة",
"B21": "الحالة",
"C21": "عدد الطلبات",
"B22": "مبدئي",
"C22": "=COUNTIF('طلبات الحجز'!$S$2:$S,$B22)",
"B23": "قيد التنسيق",
"C23": "=COUNTIF('طلبات الحجز'!$S$2:$S,$B23)",
"B24": "تم التأكيد",
"C24": "=COUNTIF('طلبات الحجز'!$S$2:$S,$B24)",
"B25": "تمت الخدمة",
"C25": "=COUNTIF('طلبات الحجز'!$S$2:$S,$B25)",
"B26": "اتلغى",
"C26": "=COUNTIF('طلبات الحجز'!$S$2:$S,$B26)"
}
};

const DASH_LAYOUT = {
  'لوحة الحجوزات': {tab:'#e07a1c', kpi:'B4:G5', sections:['B7','M7'],
    tables:[{hdr:'B8:K8', key:'C', body:'B9:K300', ints:'D9:K300'}, {hdr:'M8:S8', key:'M', body:'M9:S300', dates:'O9:P300', center:['N9:N300','R9:S300']}],
    widths:{A:24,B:130,C:190,D:95,E:95,F:95,G:95,H:95,I:95,J:95,K:95,L:24,M:170,N:120,O:110,P:110,Q:150,R:125,S:120},
    cf:[['B9:B300',REGION_COLORS],['S9:S300',STATUS_COLORS]], kpiColors:true},
  'لوحة كرنفالات الإيبارشية': {tab:'#2e7d4f', kpi:'B4:G5', sections:['B7','K7'], merge:'E3:F3',
    tables:[{hdr:'B8:I8', key:'C', body:'B9:I300', ints:'D9:H300', dates:'I9:I300'}, {hdr:'K8:Q8', key:'L', body:'K9:Q300', ints:'Q9:Q300', dates:'K9:K300', center:['P9:P300']}],
    widths:{A:24,B:130,C:190,D:105,E:110,F:110,G:110,H:110,I:110,J:24,K:105,L:160,M:150,N:150,O:170,P:90,Q:95},
    cf:[['B9:B300',REGION_COLORS],['P9:P300',STAGE_COLORS],['E4:F4',STAGE_COLORS]]},
  'لوحة Marathon Mission': {tab:'#f2a623', kpi:'B4:H5', sections:['B7','L7'],
    tables:[{hdr:'B8:J8', key:'C', body:'B9:J300', ints:'D9:I300', dates:'J9:J300'}, {hdr:'L8:O8', key:'L', body:'L9:O300', ints:'M9:O300'}],
    widths:{A:24,B:130,C:190,D:90,E:90,F:90,G:105,H:105,I:105,J:110,K:24,L:180,M:95,N:110,O:105},
    cf:[['B9:B300',REGION_COLORS]]},
  'الإحصائيات': {tab:NAVY, kpi:'B4:F5', sections:['B7','I7','B15','B20','B28'],
    tables:[{hdr:'B8:G8', key:'B', body:'B9:G13', ints:'C9:G13'}, {hdr:'B16:D16', key:'B', body:'B17:D18', ints:'C17:D18'},
            {hdr:'B21:C21', key:'B', body:'B22:C26', ints:'C22:C26'}, {hdr:'I8:N8', key:'J', body:'I9:N300', ints:'K9:N300'}],
    widths:{A:24,B:170,C:135,D:135,E:135,F:135,G:135,H:24,I:130,J:190,K:125,L:125,M:125,N:125},
    cf:[['B9:B13',REGION_COLORS],['I9:I300',REGION_COLORS],['B17:B18',STAGE_COLORS],['B22:B26',STATUS_COLORS]]}
};

const SHEET_ORDER = ['الإحصائيات', 'لوحة الحجوزات', SHEET_BOOK, 'لوحة كرنفالات الإيبارشية', SHEET_REPORTS,
  'لوحة Marathon Mission', SHEET_MISSION, SHEET_TEAM, SHEET_COORD, SHEET_ADMINS, SHEET_EP];

function buildDashboard_(ss, name) {
  const old = ss.getSheetByName(name);
  if (old) ss.deleteSheet(old);
  const sh = ss.insertSheet(name);
  const L = DASH_LAYOUT[name];
  sh.setRightToLeft(true);
  sh.setHiddenGridlines(true);
  sh.setTabColor(L.tab);
  const maxCol = Math.max.apply(null, Object.keys(L.widths).map(k => k.charCodeAt(0) - 64));
  if (sh.getMaxRows() < 300) sh.insertRowsAfter(sh.getMaxRows(), 300 - sh.getMaxRows());
  if (sh.getMaxColumns() < maxCol) sh.insertColumnsAfter(sh.getMaxColumns(), maxCol - sh.getMaxColumns());
  sh.getRange(1, 1, 300, maxCol).setFontFamily('Arial').setFontSize(11).setVerticalAlignment('middle')
    .setHorizontalAlignment('right').setWrap(true);
  Object.keys(L.widths).forEach(k => sh.setColumnWidth(k.charCodeAt(0) - 64, L.widths[k]));

  // العناوين والأرقام
  const cells = DASH_CELLS[name];
  Object.keys(cells).forEach(a1 => {
    const v = cells[a1], r = sh.getRange(a1);
    if (typeof v === 'string' && v.charAt(0) === '=') r.setFormula(v); else r.setValue(v);
  });

  sh.getRange('B1').setFontSize(20).setFontWeight('bold').setFontColor(NAVY).setWrap(false);
  sh.getRange('B2').setFontSize(10).setFontStyle('italic').setFontColor('#6b7280').setWrap(false);
  sh.setRowHeight(1, 40);
  const k = sh.getRange(L.kpi), kr = k.getRow(), kc = k.getColumn(), kw = k.getNumColumns();
  sh.getRange(kr, kc, 1, kw).setBackground('#e2eef4').setFontColor('#17607f').setFontWeight('bold').setHorizontalAlignment('center');
  sh.getRange(kr + 1, kc, 1, kw).setFontSize(24).setFontWeight('bold').setFontColor(NAVY).setHorizontalAlignment('center').setNumberFormat('#,##0');
  k.setBorder(true, true, true, true, true, false, '#c9d3e3', SpreadsheetApp.BorderStyle.SOLID);
  sh.setRowHeight(kr, 40); sh.setRowHeight(kr + 1, 58);
  L.sections.forEach(a1 => sh.getRange(a1).setFontSize(13).setFontWeight('bold').setFontColor(NAVY).setWrap(false));
  if (L.merge) sh.getRange(L.merge).merge().setHorizontalAlignment('center').setFontWeight('bold').setFontSize(10).setFontColor('#6b7280');

  let rules = [];
  L.tables.forEach(t => {
    const h = sh.getRange(t.hdr);
    h.setBackground(NAVY).setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');
    sh.setRowHeight(h.getRow(), 40);
    const body = sh.getRange(t.body);
    rules.push(SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=AND($' + t.key + body.getRow() + '<>"",ISEVEN(ROW()))')
      .setBackground('#f2f5fa').setRanges([body]).build());
    if (t.ints) sh.getRange(t.ints).setNumberFormat('#,##0').setHorizontalAlignment('center');
    if (t.dates) sh.getRange(t.dates).setNumberFormat('dd/mm/yyyy').setHorizontalAlignment('center');
    (t.center || []).forEach(a1 => sh.getRange(a1).setHorizontalAlignment('center'));
  });
  let colorRules = [];
  (L.cf || []).forEach(x => colorRules = colorRules.concat(colorRules_(sh.getRange(x[0]), x[1])));
  if (L.kpiColors) STATUS_COLORS.forEach((x, i) => colorRules = colorRules.concat(colorRules_(sh.getRange(kr, kc + 1 + i), [x])));
  sh.setConditionalFormatRules(colorRules.concat(rules));
  return sh;
}

function addStatsCharts_(sh) {
  sh.getRange('B28').setValue('الرسوم البيانية');
  const col = (title, ranges, colors, row, w, h, legend) => {
    let b = sh.newChart().setChartType(Charts.ChartType.COLUMN);
    ranges.forEach(a1 => b = b.addRange(sh.getRange(a1)));
    sh.insertChart(b.setNumHeaders(1).setPosition(row, 2, 0, 0)
      .setOption('title', title).setOption('width', w).setOption('height', h)
      .setOption('colors', colors).setOption('legend', {position: legend ? 'bottom' : 'none'})
      .setOption('fontName', 'Arial').build());
  };
  const pie = (title, ranges, row, colIdx, colors) => {
    let b = sh.newChart().setChartType(Charts.ChartType.PIE);
    ranges.forEach(a1 => b = b.addRange(sh.getRange(a1)));
    sh.insertChart(b.setPosition(row, colIdx, 0, 0).setOption('title', title).setOption('pieHole', 0.45)
      .setOption('width', 415).setOption('height', 300).setOption('colors', colors).setOption('fontName', 'Arial').build());
  };
  col('المخدومين حسب الإيبارشية', ['J8:J120', 'N8:N120'], ['#e07a1c'], 30, 840, 340, false);
  pie('المخدومين حسب المرحلة', ['B17:B18', 'D17:D18'], 48, 2, ['#e07a1c', '#17607f']);
  pie('طلبات الحجز حسب الحالة', ['B22:B26', 'C22:C26'], 48, 5, ['#f2c94c', '#e07a1c', '#17607f', '#2e7d4f', '#9aa0a6']);
  col('النشاط حسب القطاع', ['B8:B13', 'E8:F13'], ['#17607f', '#e07a1c'], 64, 840, 340, true);
}

function orderSheets_(ss) {
  SHEET_ORDER.forEach((n, i) => {
    const sh = ss.getSheetByName(n);
    if (sh) { ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); }
  });
  ss.setActiveSheet(ss.getSheetByName('الإحصائيات'));
}

/**
 * إضافة صغيرة: تجربة صلاحية الإيميل لوحدها.
 * اختار testEmail ← Run. لو طلب صلاحيات علّم على «Select all».
 * مالهاش أي تأثير على الموقع أو الشيت.
 */
function testEmail() {
  const me = Session.getEffectiveUser().getEmail();
  const left = MailApp.getRemainingDailyQuota();
  MailApp.sendEmail({to: me, name: 'ماراثون', subject: 'ماراثون | تجربة الإيميل ✓',
    htmlBody: '<div dir="rtl" style="font-family:Tahoma,Arial">الإيميلات شغالة. باقي النهارده: ' + left + ' إيميل.</div>'});
  return 'اتبعت إيميل تجربة لـ ' + me;
}
