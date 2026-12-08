// إعدادات الاتصال بمنظومة الاستبانات (Google Apps Script)
const API_URL = 'https://script.google.com/macros/s/AKfycbw2h3JzSqdqU-gueT2JT632quu7Nk7JgZAr1I4g4fi0XEbi76LnTf8vxld4Rx69Q3Q2NQ/exec';
const SCHOOL = 'متوسطة الحارث بن هشام';
const COUNSELOR = 'سعيد بن أحمد المالكي';
const GRADES = ['الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط'];
const AGREE = ['موافق', 'إلى حد ما', 'غير موافق'];
const FREQ = ['دائمًا', 'أحيانًا', 'نادرًا'];
const SURVEYS = {
  S6: { id: 'S6', ind: 6, scale: AGREE, title: 'الاعتزاز بالقيم والهوية الوطنية',
    items: ['أفتخر بأنني مسلم وأحرص على أداء عباداتي.', 'أفتخر بانتمائي للمملكة العربية السعودية.', 'أحترم العلم الوطني والسلام الملكي.', 'أحافظ على الممتلكات العامة لأنها ملك لوطني.', 'أحرص على الصدق والأمانة في تعاملي.'] },
  S7: { id: 'S7', ind: 7, scale: FREQ, title: 'الممارسات الصحية السليمة',
    items: ['أنام ثماني ساعات على الأقل في الليل.', 'أتناول وجبة الإفطار قبل المدرسة.', 'أمارس نشاطًا بدنيًا يوميًا.', 'أتجنب التدخين والسجائر الإلكترونية ومشروبات الطاقة.', 'أغسل يديّ وأنظف أسناني بانتظام.'] },
  S9: { id: 'S9', ind: 9, scale: AGREE, title: 'الاعتزاز بالثقافة واحترام التنوع',
    items: ['أعتز بعادات مجتمعي وتراثه.', 'أحترم زملائي مهما اختلفت مناطقهم أو لهجاتهم.', 'أحترم المقيمين في وطننا من الجنسيات الأخرى.', 'أتقبل الرأي المخالف وأحاوره باحترام.', 'لا أسخر من عادات الآخرين أو أشكالهم.'] },
  P5: { id: 'P5', ind: 5, scale: AGREE, title: 'رضا أولياء الأمور عن خدمات التوجيه الطلابي',
    items: ['أشعر بالرضا عن التواصل بين المدرسة والأسرة.', 'تصلني إشعارات غياب ابني وتأخره في وقتها.', 'أجد استجابة عند تواصلي مع الموجّه الطلابي.', 'تُتاح لي فرصة المشاركة في مجلس الآباء واللقاءات.', 'أنا راضٍ بشكل عام عن خدمات التوجيه الطلابي.'] },
};

function esc(t) { return String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// إرسال طلب إلى الخادم (نص عادي لتجنب طلبات CORS الإضافية)
async function api(action, data = {}) {
  let res;
  try {
    res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(Object.assign({ action }, data)) });
  } catch (e) { throw new Error('تعذر الاتصال، تأكد من الإنترنت ثم أعد المحاولة.'); }
  let j;
  try { j = await res.json(); } catch (e) { throw new Error('استجابة غير متوقعة من الخادم، أعد المحاولة.'); }
  if (!j.ok) throw new Error(j.error || 'حدث خطأ، أعد المحاولة.');
  return j.data;
}

function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
