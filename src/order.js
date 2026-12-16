import { jsPDF } from "jspdf";
import logoUrl from "../brand/yishai-digital-onlight.svg";

// Shared engine for the signable work-order pages (/order/<client>/).
// Each client page has its own small entry file in src/orders/ that calls initOrder(ORDER).
// ORDER: { title, sub, biz, file, unit, plans: { key: {name, desc, price, unit?} }, steps: [[lead, text]], terms, agree, planLabel? }
var PHONE = "972506592011"; // Yishai's WhatsApp, 050-659-2011
// Apps Script web app "Signed work orders - yishai.digital" (yishai108@gmail.com): emails the signed PDF
// to yishai.digital@gmail.com and keeps a copy in Drive folder "הזמנות עבודה חתומות".
var NOTIFY = "https://script.google.com/macros/s/AKfycby1swQhdp0tbG6sAPyMSfVbWDu9j17Zo4easV86-9EWzj7uDKFg9BsUdMnS9mb6t6mU/exec";

function toBase64(blob) {
  return new Promise(function (ok, no) {
    var r = new FileReader();
    r.onload = function () { ok(String(r.result).split(",")[1]); };
    r.onerror = no; r.readAsDataURL(blob);
  });
}
// Fire-and-forget copy to Yishai's email. The page never waits on it or shows its errors.
function sendCopy(blob, file, data, msg) {
  if (!/^https:/.test(NOTIFY)) return Promise.resolve();
  return toBase64(blob).then(function (b64) {
    return fetch(NOTIFY, {
      method: "POST", mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ pdf: b64, file: file, biz: data.biz, name: data.name, msg: msg })
    });
  }).catch(function (e) { console.error("copy failed", e); });
}

export function initOrder(ORDER) {
var $ = function (id) { return document.getElementById(id); };

// ---------- Signature pad ----------
var pad = $("pad"), pctx = pad.getContext("2d");
var strokes = [], cur = null;
function sizePad() {
  var r = pad.getBoundingClientRect(), d = window.devicePixelRatio || 1;
  pad.width = Math.round(r.width * d); pad.height = Math.round(r.height * d);
  pctx.setTransform(d, 0, 0, d, 0, 0);
  redraw();
}
function drawStroke(ctx, s, k) {
  k = k || 1;
  ctx.lineWidth = 2.6 * k; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#16181a";
  ctx.beginPath();
  if (s.length === 1) { ctx.arc(s[0][0] * k, s[0][1] * k, 1.4 * k, 0, 7); ctx.fillStyle = "#16181a"; ctx.fill(); return; }
  ctx.moveTo(s[0][0] * k, s[0][1] * k);
  for (var i = 1; i < s.length - 1; i++) {
    var mx = (s[i][0] + s[i + 1][0]) / 2, my = (s[i][1] + s[i + 1][1]) / 2;
    ctx.quadraticCurveTo(s[i][0] * k, s[i][1] * k, mx * k, my * k);
  }
  var l = s[s.length - 1]; ctx.lineTo(l[0] * k, l[1] * k); ctx.stroke();
}
function redraw() {
  var r = pad.getBoundingClientRect();
  pctx.clearRect(0, 0, r.width, r.height);
  strokes.forEach(function (s) { drawStroke(pctx, s); });
}
function pt(e) { var r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
pad.addEventListener("pointerdown", function (e) {
  e.preventDefault(); pad.setPointerCapture(e.pointerId);
  cur = [pt(e)]; strokes.push(cur); pad.classList.remove("bad"); redraw();
});
pad.addEventListener("pointermove", function (e) { if (!cur) return; e.preventDefault(); cur.push(pt(e)); redraw(); });
["pointerup", "pointercancel", "pointerleave"].forEach(function (t) { pad.addEventListener(t, function () { cur = null; }); });
$("clear").onclick = function () { strokes = []; redraw(); };
var lastW = 0;
window.addEventListener("resize", function () { var w = pad.getBoundingClientRect().width; if (w !== lastW) { lastW = w; sizePad(); } });
lastW = pad.getBoundingClientRect().width; sizePad();

function signatureCanvas() {
  // Crop the signature to its ink, return a canvas at 3x.
  var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  strokes.forEach(function (s) { s.forEach(function (p) { minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]); maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]); }); });
  var padd = 6, k = 3;
  var c = document.createElement("canvas");
  c.width = Math.max(1, (maxX - minX + padd * 2) * k); c.height = Math.max(1, (maxY - minY + padd * 2) * k);
  var x = c.getContext("2d"); x.translate((padd - minX) * k, (padd - minY) * k);
  strokes.forEach(function (s) { drawStroke(x, s, k); });
  return c;
}
function inkLength() {
  var n = 0;
  strokes.forEach(function (s) { for (var i = 1; i < s.length; i++) n += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); });
  return n;
}

// ---------- Helpers ----------
function v(id) { return $(id).value.trim(); }
function two(n) { return (n < 10 ? "0" : "") + n; }
function fmtDate(d) { return d.getDate() + "." + (d.getMonth() + 1) + "." + d.getFullYear(); }
function fmtTime(d) { return two(d.getHours()) + ":" + two(d.getMinutes()); }
function fmtIso(s) { if (!s) return ""; var p = s.split("-"); return +p[2] + "." + +p[1] + "." + p[0]; }
function loadImg(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }

// ---------- Signed document (drawn on canvas, then wrapped as PDF) ----------
var C = { bg: "#f7f6f3", surface: "#ffffff", ink: "#16181a", muted: "#5f6366", line: "#e2ded6", accent: "#2f5d50", deep: "#1f3d35", mint: "#9cc2b4", soft: "#e3ece7" };
var W = 1240, A4H = 1754, M = 96, R = W - M, L = M;

async function renderDoc(data) {
  await Promise.all(["400", "500", "700", "800"].map(function (w) { return document.fonts.load(w + " 30px Heebo", "אבגד 123"); }));
  var logo = null; try { logo = await loadImg(logoUrl); } catch (e) {}

  var cv = document.createElement("canvas"); cv.width = W; cv.height = 2600;
  var x = cv.getContext("2d");
  x.direction = "rtl"; x.textBaseline = "alphabetic";
  x.fillStyle = C.bg; x.fillRect(0, 0, W, cv.height);
  function f(w, s) { x.font = w + " " + s + "px Heebo, sans-serif"; }
  function t(str, px, py, color, align) { x.fillStyle = color || C.ink; x.textAlign = align || "right"; x.fillText(str, px, py); }
  function wrap(str, max) {
    var words = str.split(" "), lines = [], line = "";
    words.forEach(function (w) { var test = line ? line + " " + w : w; if (x.measureText(test).width > max && line) { lines.push(line); line = w; } else line = test; });
    if (line) lines.push(line); return lines;
  }
  function box(px, py, w, h, r, fill, stroke) {
    x.beginPath(); x.roundRect(px, py, w, h, r); x.fillStyle = fill; x.fill();
    if (stroke) { x.lineWidth = 2; x.strokeStyle = stroke; x.stroke(); }
  }
  function hr(py) { x.fillStyle = C.line; x.fillRect(L, py, R - L, 2); }
  function h2(str, py) { f(800, 34); t(str, R, py); }

  var y = 70;
  if (logo) { var lh = 52, lw = lh * logo.naturalWidth / logo.naturalHeight; x.drawImage(logo, R - lw, y, lw, lh); }
  f(400, 22); t("נחתם ב-" + data.date + " בשעה " + data.time, L, y + 38, C.muted, "left");
  y += 92; hr(y);

  y += 70; f(500, 22); t("yishai.digital · " + (data.biz || ORDER.biz), R, y, C.accent);
  y += 74; f(800, 72); t(ORDER.title, R, y);
  y += 50; f(400, 28); t(ORDER.sub, R, y, C.muted);

  // Client details
  y += 78; h2("פרטי המזמין", y);
  var rows = [["שם העסק", data.biz], ["שם המזמין", data.name], ["ח.פ. / ע.מ. / ת.ז.", data.taxid], ["טלפון", data.phone], ["מייל לחשבוניות", data.email], ["תאריך התחלה", data.start || "בתיאום"]];
  var cardTop = y + 24, colW = (R - L - 64 - 40) / 2, rowH = 84;
  box(L, cardTop, R - L, 32 + rowH * 3, 24, C.surface, C.line);
  rows.forEach(function (r, i) {
    var col = i % 2, row = Math.floor(i / 2);
    var cx = R - 32 - col * (colW + 40), cy = cardTop + 28 + row * rowH;
    f(400, 20); t(r[0], cx, cy + 20, C.muted);
    f(500, 27); t(r[1] || "", cx, cy + 56, C.ink);
    x.fillStyle = C.line; x.fillRect(cx - colW, cy + 68, colW, 1.5);
  });
  y = cardTop + 32 + rowH * 3;

  // Chosen plan
  y += 70; h2(ORDER.planLabel || "המסלול שנבחר", y);
  var p = ORDER.plans[data.plan], pTop = y + 24, pH = 150;
  box(L, pTop, R - L, pH, 30, C.deep);
  f(800, 36); t(p.name, R - 40, pTop + 64, "#fff");
  f(400, 23); t(p.desc, R - 40, pTop + 106, C.mint);
  f(800, 60); t(p.price, L + 40, pTop + 80, "#fff", "left");
  f(500, 21); t(p.unit || ORDER.unit, L + 40, pTop + 116, C.mint, "left");
  y = pTop + pH + 40; f(400, 21); t(ORDER.terms, R, y, C.muted);
  if (ORDER.terms2) { y += 32; t(ORDER.terms2, R, y, C.muted); }

  // What's included
  y += 70; h2("מה כלול", y); y += 22;
  ORDER.steps.forEach(function (s, i) {
    y += 34;
    f(400, 34); t("0" + (i + 1), R, y + 4, C.accent);
    var text = s[0] + " " + s[1];
    f(400, 23); var lines = wrap(text, R - L - 70);
    lines.forEach(function (ln, j) {
      if (j === 0) { // bold lead-in on the first line
        f(700, 23); var lead = s[0]; t(lead, R - 70, y, C.ink);
        var lw2 = x.measureText(lead + " ").width; f(400, 23); t(ln.slice(lead.length + 1), R - 70 - lw2, y, C.muted);
      } else { f(400, 23); t(ln, R - 70, y, C.muted); }
      y += 34;
    });
    y += 4;
  });

  // Approval + signatures
  y += 50; h2("אישור", y);
  y += 50; f(500, 24); t(ORDER.agree, R, y, C.ink);
  var sTop = y + 28, sH = 270, gap = 32, bw = (R - L - gap) / 2;
  box(R - bw, sTop, bw, sH, 24, C.surface, C.line);
  box(L, sTop, bw, sH, 24, C.surface, C.line);
  // client box (right)
  var bx = R - 30;
  f(700, 26); t("המזמין", bx, sTop + 48, C.accent);
  f(400, 20); t("שם", bx, sTop + 86, C.muted); f(500, 24); t(data.name, bx - 60, sTop + 86, C.ink);
  f(400, 20); t("תאריך", bx, sTop + 120, C.muted); f(500, 24); t(data.date + " בשעה " + data.time, bx - 60, sTop + 120, C.ink);
  f(400, 20); t("חתימה", bx, sTop + 156, C.muted);
  var sig = data.sig, maxW = bw - 60, maxH = 96, sc = Math.min(maxW / sig.width, maxH / sig.height, 1);
  var sw = sig.width * sc, sh = sig.height * sc;
  x.drawImage(sig, R - bw + (bw - sw) / 2, sTop + 162 + (maxH - sh) / 2, sw, sh);
  x.fillStyle = "#b9b4aa"; x.fillRect(R - bw + 30, sTop + 262 - 6, bw - 60, 1.5);
  // provider box (left)
  var lx = L + bw - 30;
  f(700, 26); t("yishai.digital", lx, sTop + 48, C.accent);
  f(400, 20); t("שם", lx, sTop + 86, C.muted); f(500, 24); t("ישי", lx - 60, sTop + 86, C.ink);
  f(400, 20); t("וואטסאפ", lx, sTop + 120, C.muted); f(500, 24); t("050-659-2011", lx - 92, sTop + 120, C.ink);
  f(400, 20); t("מייל", lx, sTop + 154, C.muted); f(500, 22); t("yishai.digital@gmail.com", lx - 60, sTop + 154, C.ink);
  y = sTop + sH;

  // footer
  var H = Math.max(A4H, y + 110);
  var out = document.createElement("canvas"); out.width = W; out.height = H;
  var o = out.getContext("2d"); o.drawImage(cv, 0, 0);
  o.fillStyle = C.bg; o.fillRect(0, y + 1, W, H - y);
  o.fillStyle = C.line; o.fillRect(L, H - 80, R - L, 2);
  o.direction = "rtl"; o.font = "400 19px Heebo, sans-serif"; o.fillStyle = C.muted;
  o.textAlign = "right"; o.fillText((data.biz || ORDER.biz) + " · הזמנת עבודה · נחתם דיגיטלית ב-" + data.date + " בשעה " + data.time, R, H - 44);
  o.textAlign = "left"; o.fillText("yishai.digital", L, H - 44);
  return out;
}

function makePdf(canvas) {
  var hmm = 210 * canvas.height / canvas.width;
  var doc = new jsPDF({ unit: "mm", format: [210, hmm], orientation: "portrait", compress: true });
  doc.setProperties({ title: ORDER.title + " חתומה", author: "yishai.digital" });
  doc.addImage(canvas.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 210, hmm);
  return doc.output("blob");
}

// ---------- Submit ----------
var result = null;
function fail(msg, el) {
  $("err").textContent = msg;
  if (el) { el.classList.add("bad"); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
}
document.querySelectorAll("input").forEach(function (i) { i.addEventListener("input", function () { i.classList.remove("bad"); $("err").textContent = ""; }); });
document.querySelectorAll("input[name=plan]").forEach(function (i) { i.addEventListener("change", function () { document.querySelector(".plans").classList.remove("bad"); $("err").textContent = ""; }); });
$("agree").addEventListener("change", function () { $("agree").parentNode.classList.remove("bad"); });

$("f").addEventListener("submit", async function (e) {
  e.preventDefault();
  document.querySelectorAll(".bad").forEach(function (b) { b.classList.remove("bad"); });
  var need = [["name", "שם המזמין"], ["taxid", "ח.פ. / ע.מ. / ת.ז."], ["phone", "טלפון"], ["email", "מייל לחשבוניות"]];
  for (var i = 0; i < need.length; i++) if (!v(need[i][0])) return fail("חסר: " + need[i][1] + ".", $(need[i][0]));
  if (!/^\S+@\S+\.\S+$/.test(v("email"))) return fail("כתובת המייל לא נראית תקינה.", $("email"));
  var plan = document.querySelector("input[name=plan]:checked");
  if (!plan) return fail("צריך לבחור " + (ORDER.planLabel ? "חבילה אחת" : "מסלול אחד") + ".", document.querySelector(".plans"));
  if (!$("agree").checked) return fail("צריך לסמן את האישור.", $("agree").parentNode);
  if (inkLength() < 40) return fail("צריך לחתום במשטח החתימה.", pad);

  var btn = $("go"); btn.disabled = true; btn.textContent = "מכין את ההזמנה החתומה...";
  try {
    var now = new Date();
    var data = { biz: v("biz"), name: v("name"), taxid: v("taxid"), phone: v("phone"), email: v("email"), start: fmtIso($("start").value), plan: plan.value, date: fmtDate(now), time: fmtTime(now), sig: signatureCanvas() };
    var canvas = await renderDoc(data);
    var blob = makePdf(canvas);
    var p = ORDER.plans[data.plan];
    var msg = [
      "היי ישי, חתמתי על הזמנת העבודה.", "",
      "עסק: " + data.biz, "שם: " + data.name, "ח.פ. / ת.ז.: " + data.taxid, "טלפון: " + data.phone, "מייל לחשבוניות: " + data.email,
      (ORDER.planLabel ? "חבילה: " : "מסלול: ") + p.name + ", " + p.price + " " + (p.unit || ORDER.unit),
      "תאריך התחלה: " + (data.start || "בתיאום"),
      "נחתם דיגיטלית: " + data.date + " בשעה " + data.time
    ].join("\n");
    result = { file: new File([blob], ORDER.file, { type: "application/pdf" }), msg: msg };
    sendCopy(blob, ORDER.file, data, msg);
    $("preview").src = canvas.toDataURL("image/jpeg", 0.8);
    $("f").hidden = true; $("done").hidden = false; window.scrollTo(0, 0);
  } catch (err) {
    console.error(err);
    fail("משהו השתבש בהכנת הקובץ. נסו שוב, או שלחו לי הודעה ל-050-659-2011.");
  } finally { btn.disabled = false; btn.textContent = "אישור וחתימה"; }
});

function download() {
  var a = document.createElement("a"), u = URL.createObjectURL(result.file);
  a.href = u; a.download = ORDER.file; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
}
function waText() { window.location.href = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(result.msg); }

$("send").onclick = async function () {
  if (!result) return;
  if (navigator.canShare && navigator.canShare({ files: [result.file] })) {
    try { await navigator.share({ files: [result.file], text: result.msg }); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  // Desktop or no file sharing: save the PDF, then open WhatsApp with the details.
  download();
  setTimeout(waText, 600);
};
$("dl").onclick = function () { if (result) download(); };
$("txt").onclick = function (e) { e.preventDefault(); if (result) waText(); };
$("back").onclick = function (e) { e.preventDefault(); $("done").hidden = true; $("f").hidden = false; };
}
