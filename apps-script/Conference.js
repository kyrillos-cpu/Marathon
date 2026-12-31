/** ===== مؤتمر كرنفالات ماراثون جنوب الصعيد =====
 * ملف لوحده جوه نفس المشروع. البيانات في ٤ شيتات بتتعمل لوحدها أول مرة:
 *  - «إعدادات المؤتمر»: الاسم، المكان، الاشتراك، آخر يوم للتسجيل، رقم التحويل، رقم واتساب الإيصال (تتعدل من الشيت)
 *  - «إيبارشيات المؤتمر»: كل إيبارشية ويوم حضورها (تتعدل من الشيت)
 *  - «تسجيل المؤتمر»: الخدام المسجلين
 *  - «مدفوعات المؤتمر»: الفلوس اللي وصلت من كل إيبارشية
 */
const CONF_SET = 'إعدادات المؤتمر', CONF_EPS = 'إيبارشيات المؤتمر', CONF_REG = 'تسجيل المؤتمر', CONF_PAY = 'مدفوعات المؤتمر';
const CONF_DEFAULTS = [
  ['اسم المؤتمر', 'مؤتمر كرنفالات ماراثون جنوب الصعيد'],
  ['المكان', 'بيت سان مارك – قنا'],
  ['الاشتراك للخادم', 250],
  ['آخر يوم للتسجيل', '15/01/2027'],
  ['طريقة التحويل', ''],
  ['رقم التحويل', ''],
  ['رقم واتساب الإيصال', '01274550707']
];
const CONF_DAYS = [
  ['طما', '29/01/2027'], ['طهطا', '29/01/2027'], ['سوهاج', '29/01/2027'], ['أخميم', '29/01/2027'],
  ['جرجا', '29/01/2027'], ['البلينا غرب وشرق', '29/01/2027'], ['نجع حمادى', '29/01/2027'],
  ['دشنا', '30/01/2027'], ['قنا', '30/01/2027'], ['نقادة', '30/01/2027'], ['البحر الأحمر', '30/01/2027'],
  ['الأقصر', '30/01/2027'], ['اسنا', '30/01/2027'], ['اسوان', '30/01/2027']
];
const CONF_REG_H = ['وقت التسجيل', 'الإيبارشية', 'يوم المؤتمر', 'الاسم', 'الموبايل', 'واتساب', 'الكنيسة', 'الخدمة الحالية', 'المرحلة اللي بيخدمها', 'حضر تدريب ماراثون قبل كده', 'سجّله', 'الحضور'];
const CONF_PAY_H = ['وقت التسجيل', 'الإيبارشية', 'المبلغ', 'ملاحظة', 'سجّله'];

function confFns_() {
  return {getConfInfo: getConfInfo, submitConf: submitConf, getConference: getConference,
    addConfPayment: addConfPayment, deleteConfReg: deleteConfReg, setConfAttend: setConfAttend};
}

function confSheet_(name) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (sh) return sh;
  sh = ss.insertSheet(name);
  sh.setRightToLeft(true);
  let rows;
  if (name === CONF_SET) rows = [['البند', 'القيمة']].concat(CONF_DEFAULTS);
  else if (name === CONF_EPS) rows = [['الإيبارشية', 'اليوم']].concat(CONF_DAYS);
  else if (name === CONF_REG) rows = [CONF_REG_H];
  else rows = [CONF_PAY_H];
  sh.getRange(1, 1, rows.length, rows[0].length).setNumberFormat('@').setValues(rows);
  sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#1b2140').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, rows[0].length);
  return sh;
}

function confDate_(v) {
  const t = toDate_(v);
  if (t) return Utilities.formatDate(t, 'Africa/Cairo', 'yyyy-MM-dd');
  const m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}

function confCfg_() {
  const c = CacheService.getScriptCache(), hit = c.get('conf_cfg');
  if (hit) return JSON.parse(hit);
  const kv = {};
  confSheet_(CONF_SET).getDataRange().getValues().slice(1).forEach(r => { if (String(r[0]).trim()) kv[String(r[0]).trim()] = r[1]; });
  const eps = confSheet_(CONF_EPS).getDataRange().getValues().slice(1)
    .filter(r => String(r[0]).trim()).map(r => ({name: String(r[0]).trim(), day: confDate_(r[1])}));
  const cfg = {
    name: String(kv['اسم المؤتمر'] || 'مؤتمر كرنفالات ماراثون جنوب الصعيد'),
    place: String(kv['المكان'] || ''),
    fee: Number(String(kv['الاشتراك للخادم'] || 0).replace(/[^\d.]/g, '')) || 0,
    deadline: confDate_(kv['آخر يوم للتسجيل']),
    payMethod: String(kv['طريقة التحويل'] || ''),
    payNumber: String(kv['رقم التحويل'] || ''),
    waNumber: String(kv['رقم واتساب الإيصال'] || ''),
    eparchies: eps
  };
  c.put('conf_cfg', JSON.stringify(cfg), 120);
  return cfg;
}

function confOpen_(cfg) {
  const today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
  return !cfg.deadline || today <= cfg.deadline;
}

/** للصفحة العامة: بيانات المؤتمر من غير أي أسماء */
function getConfInfo() {
  const cfg = confCfg_();
  return Object.assign({}, cfg, {open: confOpen_(cfg)});
}

/** تسجيل خادم: من اللينك العام (من غير دخول) أو من المنسق/الأدمن */
function submitConf(token, x) {
  x = x || {};
  let me = null;
  if (token) { try { me = auth_(token); } catch (e) { me = null; } }
  const cfg = confCfg_();
  if (!confOpen_(cfg) && !(me && me.role === 'admin')) throw new Error('التسجيل في المؤتمر اتقفل.');
  const ep = clean_(x.eparchy, 80);
  const epRow = cfg.eparchies.filter(e => e.name === ep)[0];
  if (!epRow) throw new Error('اختار الإيبارشية من القايمة.');
  if (me && me.role !== 'admin' && myEparchy_(me, ep) !== ep) throw new Error('تقدر تسجّل خدام إيبارشيتك بس.');
  const name = clean_(x.name, 80);
  if (name.split(/\s+/).length < 2) throw new Error('اكتب الاسم ثلاثي.');
  const phone = normPhone_(x.phone);
  if (!phoneOk_(x.phone)) throw new Error('رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 01.');
  const wa = clean_(x.whatsapp, 20);
  if (wa && !phoneOk_(wa)) throw new Error('رقم الواتساب لازم يكون ١١ رقم ويبدأ بـ 01.');
  const church = clean_(x.church, 120);
  if (!church) throw new Error('اكتب الكنيسة.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let count;
  try {
    const sh = confSheet_(CONF_REG);
    const data = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, CONF_REG_H.length).getValues() : [];
    if (data.some(r => normPhone_(r[4]) === phone)) throw new Error('الرقم ده متسجل قبل كده في المؤتمر.');
    const day = epRow.day ? epRow.day.split('-').reverse().join('/') : '';
    sh.appendRow([Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM/yyyy HH:mm'), ep, day, name, "'0" + phone,
      wa ? "'" + wa : '', church, clean_(x.service, 120), clean_(x.stage, 60), x.before ? 'أيوه' : 'لأ',
      me ? me.name : 'اللينك العام', '']);
    count = data.filter(r => String(r[1]).trim() === ep).length + 1;
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('conf_all');
  return {eparchy: ep, day: epRow.day, fee: cfg.fee, count: count};
}

function confAll_() {
  const c = CacheService.getScriptCache(), hit = c.get('conf_all');
  if (hit) return JSON.parse(hit);
  const reg = confSheet_(CONF_REG), pay = confSheet_(CONF_PAY);
  const regs = reg.getLastRow() > 1 ? reg.getRange(2, 1, reg.getLastRow() - 1, CONF_REG_H.length).getValues().map((r, i) => ({
    row: i + 2, at: String(r[0] instanceof Date ? Utilities.formatDate(r[0], 'Africa/Cairo', 'dd/MM/yyyy HH:mm') : r[0]),
    eparchy: String(r[1]).trim(), name: String(r[3]).trim(), phone: String(r[4]).replace(/^'/, ''), whatsapp: String(r[5]).replace(/^'/, ''),
    church: String(r[6]), service: String(r[7]), stage: String(r[8]), before: String(r[9]), by: String(r[10]), attend: String(r[11] || '')
  })).filter(r => r.name) : [];
  const pays = pay.getLastRow() > 1 ? pay.getRange(2, 1, pay.getLastRow() - 1, CONF_PAY_H.length).getValues().map((r, i) => ({
    row: i + 2, at: String(r[0] instanceof Date ? Utilities.formatDate(r[0], 'Africa/Cairo', 'dd/MM/yyyy HH:mm') : r[0]),
    eparchy: String(r[1]).trim(), amount: Number(r[2]) || 0, note: String(r[3] || ''), by: String(r[4] || '')
  })).filter(p => p.eparchy) : [];
  const out = {regs: regs, pays: pays};
  try { c.put('conf_all', JSON.stringify(out), 60); } catch (e) {}
  return out;
}

/** للأدمن: كل الإيبارشيات. للمنسق: إيبارشيته بس */
function getConference(token) {
  const me = auth_(token);
  const cfg = getConfInfo(), all = confAll_();
  if (me.role === 'admin') return {cfg: cfg, regs: all.regs, pays: all.pays, admin: true};
  const ep = me.eparchy;
  return {cfg: cfg, admin: false, eparchy: ep,
    regs: all.regs.filter(r => r.eparchy === ep), pays: all.pays.filter(p => p.eparchy === ep)};
}

/** الأدمن بيسجّل فلوس وصلت من إيبارشية */
function addConfPayment(token, x) {
  const me = auth_(token, true);
  const cfg = confCfg_();
  const ep = clean_(x.eparchy, 80);
  if (!cfg.eparchies.some(e => e.name === ep)) throw new Error('الإيبارشية مش في قايمة المؤتمر.');
  const amount = Number(String(x.amount || '').replace(/[^\d.\-]/g, ''));
  if (!amount) throw new Error('اكتب المبلغ.');
  confSheet_(CONF_PAY).appendRow([Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM/yyyy HH:mm'), ep, amount, clean_(x.note, 200), me.name]);
  CacheService.getScriptCache().remove('conf_all');
  return {ok: true};
}

/** مسح خادم متسجل غلط أو مكرر: الأدمن، أو منسق نفس الإيبارشية */
function deleteConfReg(token, x) {
  const me = auth_(token);
  const row = parseInt(x.row, 10);
  if (!(row >= 2)) throw new Error('حصلت مشكلة، اعمل تحديث للصفحة.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = confSheet_(CONF_REG);
    const r = sh.getRange(row, 1, 1, CONF_REG_H.length).getValues()[0];
    if (normPhone_(r[4]) !== normPhone_(x.phone)) throw new Error('البيانات اتغيرت. اعمل تحديث للصفحة وجرب تاني.');
    if (me.role !== 'admin' && String(r[1]).trim() !== me.eparchy) throw new Error('الخادم ده مش من إيبارشيتك.');
    sh.deleteRow(row);
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('conf_all');
  return {ok: true};
}

/** تسجيل حضور يوم المؤتمر (الأدمن) */
function setConfAttend(token, x) {
  auth_(token, true);
  const row = parseInt(x.row, 10);
  if (!(row >= 2)) throw new Error('حصلت مشكلة، اعمل تحديث للصفحة.');
  const sh = confSheet_(CONF_REG);
  const r = sh.getRange(row, 1, 1, CONF_REG_H.length).getValues()[0];
  if (normPhone_(r[4]) !== normPhone_(x.phone)) throw new Error('البيانات اتغيرت. اعمل تحديث للصفحة وجرب تاني.');
  sh.getRange(row, 12).setValue(x.on ? 'حضر ' + Utilities.formatDate(new Date(), 'Africa/Cairo', 'dd/MM HH:mm') : '');
  CacheService.getScriptCache().remove('conf_all');
  return {ok: true};
}
