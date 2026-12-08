// Monthly content approval page. Data: posts.json given by <body data-src>. No backend:
// the client's answers go to Yishai as one WhatsApp message.
var PHONE = "972506592011"; // Yishai's WhatsApp, 050-659-2011
var body = document.body, base = body.dataset.base;
var $ = function (id) { return document.getElementById(id); };
var KEY = "approve:" + body.dataset.src;
var state = {};
try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
var data;

fetch(body.dataset.src).then(function (r) { return r.json(); }).then(function (d) {
  data = d;
  $("client").textContent = d.client;
  $("title").textContent = "התוכן של " + d.month;
  $("sub").textContent = d.posts.length + " פוסטים לאינסטגרם ולפייסבוק, לאישור שלכם";
  $("foot").textContent = d.client + " · התוכן של " + d.month;
  document.title = "התוכן של " + d.month + " · " + d.client + " | yishai.digital";
  d.posts.forEach(render);
  $("note").value = state.note || "";
  status();
});

function render(p) {
  var s = state[p.n] = state[p.n] || {};
  var card = el("section", "box post"); card.id = "p" + p.n;
  card.appendChild(el("div", "date", p.day + " · " + p.type));
  var tabs = el("div", "tabs"), bPost = el("button", null, "פוסט"), bStory = el("button", null, "סטורי");
  bPost.type = bStory.type = "button"; tabs.append(bPost, bStory); card.appendChild(tabs);
  var media = el("div", "media"), img = el("img"); img.loading = "lazy"; img.alt = "פוסט " + p.n; media.appendChild(img); card.appendChild(media);
  function show(k) { img.src = base + p[k]; media.className = "media " + k; bPost.setAttribute("aria-pressed", k === "post"); bStory.setAttribute("aria-pressed", k === "story"); }
  bPost.onclick = function () { show("post"); }; bStory.onclick = function () { show("story"); }; show("post");
  card.appendChild(el("p", "cap", p.caption));
  var tg = el("p", "tags"); ["#וילתצלילים", "#ירוחם", "#וילהבדרום", "#נגב"].forEach(function (t) { var b = el("bdi", null, t); b.dir = "ltr"; tg.append(b, " "); }); card.appendChild(tg);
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
  $("status").textContent = done === data.posts.length ? "סימנתם את כל הפוסטים. אפשר לשלוח." : "סימנתם " + done + " מתוך " + data.posts.length + " פוסטים.";
}
$("all").onclick = function () {
  data.posts.forEach(function (p) { state[p.n].v = "ok"; $("p" + p.n).paint(); });
  save(); $("send").scrollIntoView({ behavior: "smooth", block: "center" });
};
$("note").oninput = function () { state.note = $("note").value; save(); };
$("send").onclick = function () {
  var miss = data.posts.filter(function (p) { return !state[p.n].v; });
  if (miss.length) { $("err").textContent = "חסר סימון בפוסט " + miss.map(function (p) { return p.n; }).join(", ") + "."; $("p" + miss[0].n).scrollIntoView({ behavior: "smooth" }); return; }
  $("err").textContent = "";
  var allOk = data.posts.every(function (p) { return state[p.n].v === "ok"; });
  var lines = ["התוכן של " + data.month + ", " + data.client + ":", allOk ? "מאשרים את כל הפוסטים." : ""];
  data.posts.forEach(function (p) {
    var s = state[p.n];
    if (!allOk) lines.push(p.n + ". " + p.day + ": " + (s.v === "ok" ? "מאשרים" : "שינוי: " + (s.change || "").trim()));
    if (p.question && (s.answer || "").trim()) lines.push("תשובה לשאלה בפוסט " + p.n + ": " + s.answer.trim());
  });
  if ((state.note || "").trim()) lines.push("", "הערה: " + state.note.trim());
  window.location.href = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(lines.filter(function (l, i) { return l !== "" || i > 1; }).join("\n"));
};
