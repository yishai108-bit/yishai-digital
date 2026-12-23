// Monthly content approval page. Data: posts.json given by <body data-src>. No backend:
// the answers are posted to a Google Form in Yishai's account (responses land in a linked sheet).
var FORM = "https://docs.google.com/forms/d/e/1FAIpQLSfzxh4s125FPD_QBNcZ4InH6OMOlFBGv234_j0pfIewLxqqHw/formResponse";
var FIELD = "entry.525354703";
var PHONE = "972506592011"; // Yishai's WhatsApp, 050-659-2011
var body = document.body, base = body.dataset.base;
var $ = function (id) { return document.getElementById(id); };
var KEY = "approve:" + body.dataset.src;
var state = {};
try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
var data, NOUN = "פוסטים", ONE = "פוסט";

fetch(body.dataset.src, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
  data = d;
  if (d.noun) { NOUN = d.noun; ONE = d.one || d.noun; }
  if (d.steps) { var ol = document.querySelector(".steps"); ol.textContent = ""; d.steps.forEach(function (t) { ol.appendChild(el("li", null, t)); }); }
  $("all").textContent = "מאשרים את כל ה" + NOUN;
  $("client").textContent = d.client;
  $("title").textContent = d.title || ("התוכן של " + d.month);
  $("sub").textContent = d.posts.length + " " + NOUN + " לאינסטגרם ולפייסבוק" + (d.title ? ", " + d.month : "") + ", לאישור שלכם";
  if (d.hello) $("hello").textContent = d.hello; else $("hello").hidden = true;
  if (d.thanks) $("thanks").textContent = d.thanks;
  $("foot").textContent = d.client + " · " + (d.title || ("התוכן של " + d.month));
  document.title = (d.title || ("התוכן של " + d.month)) + " · " + d.client + " | yishai.digital";
  d.posts.forEach(render);
  $("note").value = state.note || "";
  status();
});

function render(p) {
  var s = state[p.n] = state[p.n] || {};
  var card = el("section", "box post"); card.id = "p" + p.n;
  card.appendChild(el("div", "date", p.day + " · " + p.type));
  if (p.video) {
    var vm = el("div", "media reel"), v = el("video"); v.src = base + p.video; if (p.poster) v.poster = base + p.poster;
    v.controls = true; v.playsInline = true; v.preload = "none"; v.setAttribute("playsinline", ""); vm.appendChild(v); card.appendChild(vm);
    v.onplay = function () { document.querySelectorAll("video").forEach(function (o) { if (o !== v) o.pause(); }); };
  } else {
  var tabs = el("div", "tabs"), bPost = el("button", null, "פוסט"), bStory = el("button", null, "סטורי");
  bPost.type = bStory.type = "button"; tabs.append(bPost, bStory); card.appendChild(tabs);
  var media = el("div", "media"), img = el("img"); img.loading = "lazy"; img.alt = "פוסט " + p.n; media.appendChild(img); card.appendChild(media);
  function show(k) { img.src = base + p[k]; media.className = "media " + k; bPost.setAttribute("aria-pressed", k === "post"); bStory.setAttribute("aria-pressed", k === "story"); }
  bPost.onclick = function () { show("post"); }; bStory.onclick = function () { show("story"); }; show("post");
  }
  if (p.caption) card.appendChild(el("p", "cap", p.caption));
  if (!p.video) { var tg = el("p", "tags"); ["#וילתצלילים", "#ירוחם", "#וילהבדרום", "#נגב"].forEach(function (t) { var b = el("bdi", null, t); b.dir = "ltr"; tg.append(b, " "); }); card.appendChild(tg); }
  if (p.question) {
    var q = el("div", "q"); q.appendChild(el("b", null, "שאלה אליכם: ")); q.appendChild(document.createTextNode(p.question));
    var lq = el("label", null, "התשובה שלכם"); var ta = el("textarea"); ta.rows = 2; ta.value = s.answer || "";
    ta.oninput = function () { s.answer = ta.value; save(); };
    q.append(lq, ta); card.appendChild(q);
  }
  var ch = el("div", "choice"), ok = el("button", "ok", "מאשרים"), no = el("button", "ch", "רוצים שינוי");
  ok.type = no.type = "button"; ch.append(ok, no); card.appendChild(ch);
  var lc = el("label", null, "מה לשנות?"), tc = el("textarea"); tc.rows = 2; tc.value = s.change || "";
  tc.oninput = function () { s.change = tc.value; save(); };
  card.append(lc, tc);
  function paint() {
    ok.classList.toggle("on", s.v === "ok"); no.classList.toggle("on", s.v === "ch");
    lc.hidden = tc.hidden = s.v !== "ch"; card.classList.toggle("decided", !!s.v); status();
  }
  ok.onclick = function () { s.v = "ok"; save(); paint(); };
  no.onclick = function () { s.v = "ch"; save(); paint(); tc.focus(); };
  card.paint = paint; paint();
  $("list").appendChild(card);
}

function status() {
  if (!data) return;
  var done = data.posts.filter(function (p) { return state[p.n] && state[p.n].v; }).length;
  $("status").textContent = done === data.posts.length ? "סימנתם את כל ה" + NOUN + ". אפשר לשלוח." : "סימנתם " + done + " מתוך " + data.posts.length + " " + NOUN + ".";
}
$("all").onclick = function () {
  data.posts.forEach(function (p) { state[p.n].v = "ok"; $("p" + p.n).paint(); });
  save(); $("send").scrollIntoView({ behavior: "smooth", block: "center" });
};
$("note").oninput = function () { state.note = $("note").value; save(); };
$("send").onclick = function () {
  var miss = data.posts.filter(function (p) { return !state[p.n].v; });
  if (miss.length) { $("err").textContent = "חסר סימון ב" + ONE + " " + miss.map(function (p) { return p.n; }).join(", ") + "."; $("p" + miss[0].n).scrollIntoView({ behavior: "smooth" }); return; }
  $("err").textContent = "";
  var allOk = data.posts.every(function (p) { return state[p.n].v === "ok"; });
  var lines = [(data.title || ("התוכן של " + data.month)) + ", " + data.client + ":", allOk ? "מאשרים את כל ה" + NOUN + "." : ""];
  data.posts.forEach(function (p) {
    var s = state[p.n];
    if (!allOk) lines.push(p.n + ". " + (p.video ? p.type : p.day) + ": " + (s.v === "ok" ? "מאשרים" : "שינוי: " + (s.change || "").trim()));
    if (p.question && (s.answer || "").trim()) lines.push("תשובה לשאלה בפוסט " + p.n + ": " + s.answer.trim());
  });
  if ((state.note || "").trim()) lines.push("", "הערה: " + state.note.trim());
  var msg = lines.filter(function (l, i) { return l !== "" || i > 1; }).join("\n");
  var fd = new FormData(); fd.append(FIELD, msg);
  var btn = $("send"); btn.disabled = true;
  fetch(FORM, { method: "POST", mode: "no-cors", body: fd }).then(function () {
    state.sent = new Date().toISOString(); save();
    $("list").hidden = true; document.querySelector(".intro").hidden = true; document.querySelector(".send").hidden = true;
    $("done").hidden = false; window.scrollTo(0, 0);
    $("wa").href = "https://api.whatsapp.com/send?phone=" + PHONE + "&text=" + encodeURIComponent(msg);
  }).catch(function () {
    btn.disabled = false;
    $("err").textContent = "השליחה לא עברה. בדקו חיבור לאינטרנט ונסו שוב.";
  });
};
