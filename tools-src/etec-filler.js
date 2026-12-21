/* معبّئ خطة التحسين — منصة تميز (زر في شريط الإشارات المرجعية)
   يقرأ ملف JSON المصدَّر من «أداة خطة التحسين» ويضيف المعايير والمؤشرات في صفحة إجراءات الخطة،
   ثم يكتب التوصيات في صفحة التوصيات. لا يضغط «التالي» ولا يؤشر الإقرار ولا يحفظ الخطة النهائية. */
(() => {
  if (window.__etecFiller) { const p = document.getElementById("efp"); if (p) { p.style.display = ""; p.classList.add("open"); } return; } window.__etecFiller = true;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => (s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
    .replace(/[،؛,;.:()\-]+/g, " ").replace(/\s+/g, " ").trim();
  const words = s => norm(s).split(" ").filter(w => w.length > 2);
  const sim = (a, b) => { const A = words(a), B = new Set(words(b)); if (!A.length || !B.size) return 0; let n = 0; A.forEach(w => { if (B.has(w)) n++; }); return n / Math.max(A.length, B.size); };
  const vis = e => !!(e && e.offsetParent);
  const dlg = () => [...document.querySelectorAll('[role=dialog]')].filter(vis).pop();
  const btnByText = (re, root) => [...(root || document).querySelectorAll("button")].find(b => re.test(b.textContent) && vis(b));
  const setVal = (el, v) => {
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
  };
  async function waitFor(fn, ms = 6000) { const t = Date.now(); while (Date.now() - t < ms) { const r = fn(); if (r) return r; await sleep(150); } return null; }

  let DATA = null, STOP = false, RUNNING = false;

  /* ---------- واجهة اللوحة ---------- */
  const css = `#efp{position:fixed;bottom:18px;left:18px;z-index:2147483000;font-family:inherit;direction:rtl}
  #efp .fab{background:#127860;color:#fff;border:0;border-radius:24px;padding:10px 16px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;font-size:14px}
  #efp .box{display:none;width:380px;max-height:78vh;overflow:auto;background:#fff;border:1px solid #cfdcd8;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:14px;margin-bottom:8px;font-size:13px;color:#1d2b28}
  #efp.open .box{display:block}
  #efp h3{margin:0 0 6px;font-size:15px;color:#127860}
  #efp .hint{color:#5d6d69;font-size:12px;margin:4px 0}
  #efp button.b{border:0;border-radius:8px;padding:7px 12px;font-weight:700;cursor:pointer;font-size:13px;margin:4px 0 0 6px}
  #efp .p{background:#127860;color:#fff}#efp .g{background:#c9a227;color:#fff}#efp .l{background:#eef3f2;color:#1d2b28}#efp .r{background:#c0392b;color:#fff}
  #efp .log{background:#f6f8f8;border:1px solid #e1e8e6;border-radius:8px;padding:6px 8px;margin-top:8px;max-height:200px;overflow:auto;white-space:pre-wrap;font-size:12px;line-height:1.6}
  #efp label.ck{display:flex;gap:6px;align-items:center;margin:4px 0}
  #efp .sum{background:#f0f7f5;border-radius:8px;padding:6px 8px;margin-top:6px}`;
  const st = document.createElement("style"); st.textContent = css; document.documentElement.appendChild(st);
  const root = document.createElement("div"); root.id = "efp";
  root.innerHTML = `<div class="box">
    <h3>معبّئ خطة التحسين</h3>
    <div class="hint">١) من «أداة خطة التحسين» ← المراجعة والطباعة ← صيغة منصة تميز ← «تصدير ملف إضافة كروم».<br>٢) حمّل الملف هنا، ثم اضغط «ابدأ التعبئة» وأنت في صفحة إجراءات الخطة.</div>
    <input type="file" accept=".json,application/json" id="efpFile" style="margin-top:6px;width:100%">
    <div id="efpSum"></div>
    <label class="ck"><input type="checkbox" id="efpSkip" checked> تخطَّ المؤشرات المضافة مسبقًا</label>
    <div><button class="b p" id="efpRun">▶ ابدأ تعبئة المؤشرات</button><button class="b g" id="efpRecs">✎ تعبئة التوصيات</button><button class="b r" id="efpStop">■ إيقاف</button></div>
    <div class="hint">لا تضغط شيئًا في الصفحة أثناء التعبئة. الإضافة لا تضغط «التالي» ولا تحفظ الخطة النهائية؛ راجع ثم احفظ بنفسك.</div>
    <div class="log" id="efpLog">جاهز.</div></div>
    <button class="fab" id="efpFab">📋 تعبئة خطة التحسين</button>`;
  document.documentElement.appendChild(root);
  const $ = id => root.querySelector("#" + id);
  const log = m => { const l = $("efpLog"); l.textContent += "\n" + m; l.scrollTop = l.scrollHeight; };
  $("efpFab").onclick = () => root.classList.toggle("open");
  root.classList.add("open");
  $("efpStop").onclick = () => { STOP = true; log("⏹ طلب إيقاف — سيتوقف بعد المؤشر الحالي."); };
  $("efpFile").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (d.kind !== "etec-improvement-plan" || !Array.isArray(d.items)) throw new Error("ليس ملف خطة تحسين من الأداة");
        DATA = d;
        const byTab = {}; d.items.forEach(x => byTab[x.area] = (byTab[x.area] || 0) + 1);
        $("efpSum").innerHTML = `<div class="sum"><b>${esc(d.school || "")}</b><br>${d.items.length} مؤشر — ${Object.keys(byTab).map(k => `${esc(k)}: ${byTab[k]}`).join("، ")}<br>مدة الإنجاز: ${d.period ? esc(d.period.from + " - " + d.period.to) : "غير محددة"}</div>`;
        log("✓ تم تحميل الملف.");
      } catch (err) { DATA = null; $("efpSum").innerHTML = ""; log("✖ " + err.message); }
    };
    rd.readAsText(f, "utf-8");
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  /* إظهار الزر في صفحات خطة التحسين فقط (الموقع تطبيق صفحة واحدة) */
  setInterval(() => { root.style.display = /improvement-plan/.test(location.pathname) ? "" : "none"; }, 800);

  /* ---------- عمليات الصفحة ---------- */
  async function openTab(area) {
    const t = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.includes(area));
    if (!t) return false;
    t.click(); await sleep(900); return true;
  }
  function findStdEl(name) {
    const n = norm(name);
    const cands = [...document.querySelectorAll("li, [role=listitem], [role=option], div, span")]
      .filter(e => vis(e) && e.children.length < 8 && !e.closest("#efp") && !e.closest("[role=dialog]") && !e.closest("table") && norm(e.textContent).startsWith(n));
    return cands.pop() || null;
  }
  async function ensureStd(name) {
    let el = findStdEl(name);
    if (!el) {
      const b = btnByText(/إضافة معيار/); if (!b) throw new Error("لم أجد زر «إضافة معيار»");
      b.click(); const d = await waitFor(dlg); if (!d) throw new Error("لم تفتح نافذة إضافة المعيار");
      d.querySelector('[role=combobox]').click(); await sleep(500);
      const opts = [...document.querySelectorAll('[role=option]')];
      const o = opts.find(e => norm(e.textContent) === norm(name)) || opts.find(e => norm(e.textContent).includes(norm(name)));
      if (!o) { const c = btnByText(/إلغاء/, d); c && c.click(); throw new Error(`المعيار «${name}» غير موجود في القائمة (قد يكون مضافًا)`); }
      o.click(); await sleep(400); document.body.click(); await sleep(200);
      const sb = btnByText(/إضافة المعايير/, d); sb.click();
      await waitFor(() => !dlg(), 5000); await sleep(800);
      el = await waitFor(() => findStdEl(name), 4000);
    }
    if (el) { el.click(); await sleep(800); }
    return true;
  }
  function existingInds() { return [...document.querySelectorAll("table tbody tr")].filter(vis).map(r => norm(r.cells[0] ? r.cells[0].textContent : "")); }
  function pickOption(opts, it) {
    let best = null, bs = 0;
    opts.forEach(o => { const s = sim(it.text, o.textContent); if (s > bs) { bs = s; best = o; } });
    if (best && bs >= 0.45) return best;
    const last = parseInt(String(it.code).split("-").pop(), 10);
    return (last >= 1 && opts[last - 1]) ? opts[last - 1] : null;
  }
  const MONTHS = { january: 0, february: 1, march: 2, april: 3, may: 4, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
    "يناير": 0, "فبراير": 1, "مارس": 2, "أبريل": 3, "ابريل": 3, "مايو": 4, "يونيو": 5, "يوليو": 6, "أغسطس": 7, "اغسطس": 7, "سبتمبر": 8, "أكتوبر": 9, "اكتوبر": 9, "نوفمبر": 10, "ديسمبر": 11 };
  function calYM() {
    const t = document.querySelector(".p-datepicker-title"); if (!t) return null;
    const txt = t.textContent.toLowerCase(); let m = null;
    for (const k in MONTHS) if (txt.includes(k)) { m = MONTHS[k]; break; }
    const y = (txt.match(/\d{4}/) || [])[0];
    return m === null || !y ? null : { m, y: +y };
  }
  async function pickDate(dmy) {
    const [d, mo, y] = dmy.split("/").map(Number);
    for (let i = 0; i < 40; i++) {
      const c = calYM(); if (!c) throw new Error("لم أقرأ التقويم");
      const diff = (y - c.y) * 12 + (mo - 1 - c.m); if (!diff) break;
      const b = document.querySelector(diff > 0 ? ".p-datepicker-next-button, .p-datepicker-next" : ".p-datepicker-prev-button, .p-datepicker-prev");
      if (!b) throw new Error("لم أجد أزرار التقويم"); b.click(); await sleep(140);
    }
    const cell = [...document.querySelectorAll(".p-datepicker-calendar td:not(.p-datepicker-other-month) span, .p-datepicker-day-cell:not(.p-datepicker-other-month) span")]
      .find(s => s.textContent.trim() === String(d));
    if (!cell) throw new Error("لم أجد اليوم " + d); cell.click(); await sleep(300);
  }
  async function addIndicator(it, period) {
    const ob = await waitFor(() => btnByText(/إضافة مؤشر/), 6000); if (!ob) throw new Error("لم أجد زر «إضافة مؤشر»");
    ob.click(); const d = await waitFor(dlg); if (!d) throw new Error("لم تفتح نافذة المؤشر");
    d.querySelector('[role=combobox]').click(); await sleep(500);
    const opts = [...document.querySelectorAll('[role=option]')];
    const o = pickOption(opts, it);
    if (!o) { document.body.click(); const c = btnByText(/إلغاء/, d); c && c.click(); throw new Error("لم أجد المؤشر في القائمة"); }
    o.click(); await sleep(700);
    const cur = d.querySelector('input[placeholder="الدرجة الحالية"]');
    const tgt = d.querySelector('input[placeholder="الدرجة المستهدفة"]');
    const curV = cur ? parseFloat(String(cur.value).replace(",", ".")) : NaN;
    /* المستهدف يُحسب من الدرجة الحالية في المنصة: دون التميز ← بداية المستوى التالي، والتميز ← الاستدامة (نفس الدرجة) */
    const target = isNaN(curV) ? String(it.tgt || "") : String(curV >= 90 ? curV : curV >= 75 ? 90 : curV >= 50 ? 75 : 50);
    tgt.focus(); tgt.select(); document.execCommand("insertText", false, target); tgt.dispatchEvent(new Event("blur", { bubbles: true })); await sleep(200);
    if (period && period.from && period.to) {
      const di = d.querySelector('input[placeholder="يوم/شهر/سنة"]'); di.click(); di.focus(); await sleep(500);
      await pickDate(period.from); await pickDate(period.to); await sleep(300);
    }
    setVal(d.querySelector('input[placeholder="مسؤولية التنفيذ"]'), it.resp || "مدير المدرسة");
    setVal(d.querySelector('textarea[placeholder="اكتب وصف الاحتياج"]'), it.need || "");
    setVal(d.querySelector('textarea[placeholder="اكتب إجراءات التحسين"]'), it.proc || "");
    setVal(d.querySelector('textarea[placeholder="اكتب آليات تنفيذ إجراءات التحسين"]'), it.mech || "");
    await sleep(300);
    const sb = btnByText(/إضافة خطة التحسين/, d);
    if (!sb || sb.disabled) { throw new Error("زر الإضافة غير مفعّل — حقل ناقص (راجع النافذة المفتوحة)"); }
    sb.click();
    const closed = await waitFor(() => !document.body.contains(d) || !vis(d), 6000);
    if (!closed) throw new Error("لم تُغلق النافذة بعد الإضافة — راجع رسالة المنصة");
    await sleep(700);
    return { cur: isNaN(curV) ? "" : curV, tgt: target };
  }

  $("efpRun").onclick = async () => {
    if (RUNNING) return; if (!DATA) { log("✖ حمّل ملف الخطة أولًا."); return; }
    if (!/improvement-plan\/[^/]+\/procedures/.test(location.pathname)) { log("✖ افتح صفحة «إجراءات» خطة التحسين أولًا (الخطوة الأولى في المنصة)."); return; }
    if (dlg()) { log("✖ أغلق النافذة المفتوحة في الصفحة ثم ابدأ."); return; }
    RUNNING = true; STOP = false; let ok = 0, skip = 0, fail = 0;
    const groups = []; DATA.items.forEach(it => { let g = groups.find(x => x.area === it.area && x.std === it.std); if (!g) { g = { area: it.area, std: it.std, items: [] }; groups.push(g); } g.items.push(it); });
    try {
      for (const g of groups) {
        if (STOP) break;
        if (!(await openTab(g.area))) { log(`✖ لم أجد تبويب «${g.area}»`); fail += g.items.length; continue; }
        try { await ensureStd(g.std); } catch (e) { log(`✖ ${g.std}: ${e.message}`); fail += g.items.length; continue; }
        log(`— ${g.area} / ${g.std}`);
        for (const it of g.items) {
          if (STOP) break;
          if ($("efpSkip").checked) { const ex = existingInds(), k = norm(it.text).slice(0, 25); if (ex.some(x => x.startsWith(k) || sim(it.text, x) > 0.7)) { skip++; log(`  ↷ ${it.code} مضاف مسبقًا`); continue; } }
          try { const r = await addIndicator(it, DATA.period); ok++; log(`  ✓ ${it.code} (الحالية ${r.cur} ← المستهدفة ${r.tgt})`); }
          catch (e) { fail++; log(`  ✖ ${it.code}: ${e.message}`); if (dlg()) { log("  توقفت لتراجع النافذة المفتوحة."); STOP = true; } }
        }
      }
    } finally {
      RUNNING = false;
      log(`انتهى: أُضيف ${ok}، تخطي ${skip}، تعذر ${fail}.${STOP ? " (متوقف)" : ""} راجع الصفحة ثم اضغط «التالي» بنفسك.`);
    }
  };

  $("efpRecs").onclick = async () => {
    if (!DATA || !DATA.recs) { log("✖ حمّل ملف الخطة أولًا."); return; }
    const tas = [...document.querySelectorAll("textarea")].filter(vis);
    if (!/recommendations/.test(location.pathname) || !tas.length) { log("✖ افتح صفحة «التوصيات والمقترحات العامة» أولًا (بعد «التالي»)."); return; }
    const order = ["الإدارة المدرسية", "التعليم والتعلم", "نواتج التعلم", "البيئة المدرسية"]; let n = 0;
    tas.forEach((ta, i) => { const t = DATA.recs[order[i]]; if (t) { setVal(ta, t); n++; } });
    log(`✓ كُتبت التوصيات في ${n} مجال. راجعها، ثم أشّر الإقرار واحفظ الخطة بنفسك.`);
  };
})();
