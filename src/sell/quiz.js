// "Is your business ready to sell?" quiz engine, shared by /sell/ (local) and /sell/online/.
// Runs entirely in the browser. Nothing is sent anywhere unless the visitor taps a WhatsApp button.
import { CONFIG, link } from "./config.js";
import { QUIZZES, RANGES } from "./quizzes.js";
import "./quiz.css";

var quiz = QUIZZES[document.body.dataset.quiz];
var steps = quiz.questions.map(function (q) { return { type: "scored", data: q }; })
  .concat(quiz.extra.map(function (e) { return { type: e.type, data: e }; }));
var ans = []; // scored: option index; choice: option index; text: {field: value}
var i = 0;

function $(id) { return document.getElementById(id); }
function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function show(id) {
  ["intro", "quiz", "result"].forEach(function (s) { $(s).hidden = s !== id; });
  window.scrollTo(0, 0);
}

// ---------- questions ----------
function go(n, push) {
  i = n;
  if (push) history.pushState({ step: i }, "");
  render();
}

function render() {
  show("quiz");
  var step = steps[i];
  $("fill").style.width = Math.round((i / steps.length) * 100) + "%";
  $("count").textContent = "שאלה " + (i + 1) + " מתוך " + steps.length;
  $("q").textContent = step.data.q;
  var box = $("opts");
  box.textContent = "";
  box.className = "opts";

  if (step.type === "text") {
    box.className = "opts form";
    var vals = ans[i] || {};
    step.data.fields.forEach(function (f) {
      var lab = el("label", "field");
      lab.appendChild(el("span", "", f[1]));
      var inp = el("input");
      inp.type = "text"; inp.name = f[0]; inp.placeholder = f[2]; inp.value = vals[f[0]] || "";
      inp.maxLength = 60; inp.autocomplete = "off";
      lab.appendChild(inp);
      box.appendChild(lab);
    });
    var next = el("button", "btn btn-primary", "המשך");
    next.type = "button";
    next.onclick = function () {
      var v = {};
      box.querySelectorAll("input").forEach(function (inp) { v[inp.name] = inp.value.trim(); });
      ans[i] = v;
      advance();
    };
    box.appendChild(next);
    var skip = el("button", "skip", "דלגו על השאלה");
    skip.type = "button";
    skip.onclick = function () { ans[i] = {}; advance(); };
    box.appendChild(skip);
  } else {
    var options = step.type === "scored" ? step.data.options.map(function (o) { return o[0]; }) : step.data.options;
    options.forEach(function (label, n) {
      var b = el("button", "opt" + (ans[i] === n ? " on" : ""), label);
      b.type = "button";
      b.setAttribute("aria-pressed", ans[i] === n ? "true" : "false");
      b.onclick = function () {
        ans[i] = n;
        box.querySelectorAll(".opt").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("on");
        b.setAttribute("aria-pressed", "true");
        box.classList.add("locked");
        setTimeout(function () { box.classList.remove("locked"); advance(); }, 220);
      };
      box.appendChild(b);
    });
  }
  $("back").hidden = i === 0;
  $("q").focus({ preventScroll: true });
}

function advance() {
  if (i < steps.length - 1) go(i + 1, true);
  else finish(true);
}

// ---------- result ----------
function extraAnswer(id) {
  var idx = steps.findIndex(function (s) { return s.data.id === id; });
  var step = steps[idx], a = ans[idx];
  if (step.type === "text") return a || {};
  return { index: a, label: a == null ? "" : step.data.options[a] };
}

function compute() {
  var rows = quiz.questions.map(function (q, n) {
    var o = q.options[ans[n]];
    return { q: q, n: n, p: o[1], label: o[0] };
  });
  var score = rows.reduce(function (s, r) { return s + r.p; }, 0);
  // Three weakest answers, question order breaks ties. Full marks are never listed as something to fix.
  var weak = rows.filter(function (r) { return r.p < 10; })
    .sort(function (a, b) { return a.p - b.p || a.n - b.n; }).slice(0, 3);
  var range = RANGES.find(function (r) { return score >= r.min && score <= r.max; });
  return { rows: rows, score: score, weak: weak, range: range };
}

function waLink(lines) {
  return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(lines.join("\n"));
}

function summaryLines(r, closing) {
  var lines = ["היי ישי, עשיתי את " + quiz.waTitle, "ציון: " + r.score + " מתוך 100", ""];
  steps.forEach(function (s, n) {
    if (s.type === "scored") lines.push(s.data.area + ": " + r.rows[n].label);
    else if (s.type === "text") {
      var v = ans[n] || {};
      var parts = s.data.fields.map(function (f) { return v[f[0]]; }).filter(Boolean);
      if (parts.length) lines.push("העסק: " + parts.join(", "));
    } else lines.push(s.data.q.replace(/\?$/, "") + ": " + s.data.options[ans[n]]);
  });
  if (closing) lines.push("", closing);
  return lines;
}

function waButton(text, lines, ghost) {
  var a = el("a", "btn " + (ghost ? "btn-ghost" : "btn-wa"));
  a.href = waLink(lines);
  a.target = "_blank";
  a.rel = "noopener";
  a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3c-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3Z"/></svg>';
  a.appendChild(document.createTextNode(text));
  return a;
}

function outLink(text, href, cls) {
  var a = el("a", cls || "btn btn-primary", text);
  a.href = href;
  a.target = "_blank";
  a.rel = "sponsored noopener";
  return a;
}

function ctaLocal(r, box) {
  var brokerWho = CONFIG.broker.name ? "מתווך העסקים " + CONFIG.broker.name : "מתווך עסקים שאני עובד איתו";
  if (r.score >= 41) {
    box.appendChild(el("h2", "", "רוצים לדעת כמה העסק שווה?"));
    box.appendChild(el("p", "", "שיחה קצרה עם " + brokerWho + ", בחינם ובלי התחייבות. שלחו לי את התוצאה ואחזור אליכם כדי לתאם."));
    box.appendChild(waButton("שליחת התוצאה בוואטסאפ", summaryLines(r, "אשמח לשיחה עם המתווך.")));
  } else {
    box.classList.add("quiet");
    box.appendChild(el("h2", "", "שאלה על התוצאה?"));
    box.appendChild(el("p", "", "אפשר לשלוח לי את התוצאה בוואטסאפ, ואענה לכם."));
    box.appendChild(waButton("שליחת התוצאה בוואטסאפ", summaryLines(r, "יש לי שאלה על התוצאה."), true));
  }
}

var PLATFORMS = {
  empireFlippers: {
    name: "Empire\u00a0Flippers",
    why: "בודקים כל עסק לפני שהוא עולה ומלווים את המכירה עד הסוף. הם מקבלים עסקים עם רווח של לפחות 2,000 דולר בחודש בממוצע ו-12 חודשים של הכנסות.",
  },
  acquire: {
    name: "Acquire.com",
    why: "זירה שמתמחה בתוכנות, אפליקציות וחברות SaaS. מפרסמים את העסק, וקונים פונים אליכם ישירות.",
  },
  flippa: {
    name: "Flippa",
    why: "זירה גדולה ופתוחה לעסקים אונליין בכל גודל. כל אחד יכול לפרסם, ויש הערכת שווי חינם לפני שמחליטים.",
  },
};

function platformCard(key, note, primary, r, soloWa) {
  var p = PLATFORMS[key];
  var card = el("div", "platform" + (primary ? " primary" : ""));
  if (primary) card.appendChild(el("span", "tag", "הכי מתאים לכם"));
  card.appendChild(el("h3", "", p.name));
  card.appendChild(el("p", "", p.why));
  if (note) card.appendChild(el("p", "note", note));
  if (soloWa) {
    // No card links out: one WhatsApp button under the cards does the job (see ctaOnline).
  } else if (!CONFIG.links[key]) {
    // No referral link yet (Acquire.com has none at all; EF and Flippa until they approve):
    // the lead comes to Yishai on WhatsApp and he introduces them, so the referral is not lost.
    card.appendChild(waButton("אכיר לכם אותם, בוואטסאפ", summaryLines(r, "אשמח שתכיר לי את " + p.name.replace("\u00a0", " ") + "."), !primary));
  } else {
    card.appendChild(outLink("למעבר ל-" + "\u2068" + p.name + "\u2069", link(key), primary ? "btn btn-primary" : "btn btn-ghost"));
  }
  return card;
}

function ctaOnline(r, box) {
  var goal = extraAnswer("goal").index; // 0 sell soon, 1 later, 2 grow, 3 curious
  var kind = extraAnswer("kind").index; // 3 = software / app
  var profitIdx = ans[1]; // question 2: 0 = under $2,000
  var young = ans[0] === 0; // under 12 months

  if (goal === 2) {
    box.appendChild(el("h2", "", "כתבתם שאתם רוצים לגדול"));
    if (CONFIG.features.growOffer) {
      box.appendChild(el("p", "", "יש מימון שנבנה בשביל מוכרים אונליין: 8fig מממנים מלאי ופרסום, ומחזירים להם לפי קצב המכירות. בדרך כלל הם דורשים מכירות של לפחות 8,000 דולר בחודש."));
      box.appendChild(outLink("לבדיקה ב-\u20688fig\u2069", link("eightFig")));
    } else {
      box.appendChild(el("p", "", "שלחו לי את התוצאה, ואחזור אליכם עם אפשרות מימון שמתאימה למוכרים אונליין."));
    }
    box.appendChild(waButton("שליחת התוצאה בוואטסאפ", summaryLines(r, "מעניין אותי מימון כדי לגדול."), CONFIG.features.growOffer));
    return;
  }

  if (r.score >= 41 && goal !== 3) {
    box.appendChild(el("h2", "", "איפה כדאי למכור"));
    var cards = el("div", "platforms");
    var picks; // [key, note]
    if (profitIdx >= 1 && !young) {
      picks = kind === 3 ? [["acquire", ""], ["empireFlippers", ""]] : [["empireFlippers", ""], ["acquire", ""]];
    } else if (profitIdx >= 1 && young) {
      picks = [["flippa", "Empire Flippers דורשים 12 חודשים של הכנסות. עד שתגיעו לשם, Flippa היא המקום."]];
    } else {
      picks = [["flippa", ""]];
    }
    var soloWa = !picks.some(function (pk) { return CONFIG.links[pk[0]]; });
    picks.forEach(function (pk, i) { cards.appendChild(platformCard(pk[0], pk[1], i === 0, r, soloWa)); });
    box.appendChild(cards);
    if (soloWa) {
      // No referral links yet: the lead comes to Yishai, who introduces them, so the referral is not lost.
      var firstName = PLATFORMS[picks[0][0]].name.replace("\u00a0", " ");
      box.appendChild(el("p", "small", "שלחו לי את התוצאה, ואכיר לכם אותם ישירות."));
      box.appendChild(waButton("שליחת התוצאה בוואטסאפ", summaryLines(r, "אשמח שתכיר לי את " + firstName + ".")));
    } else {
      box.appendChild(el("p", "small", "רוצים שאעזור לבחור? שלחו לי את התוצאה."));
      box.appendChild(waButton("שליחת התוצאה בוואטסאפ", summaryLines(r, "אשמח לעזרה לבחור איפה למכור."), true));
    }
    return;
  }

  box.classList.add("quiet");
  box.appendChild(el("h2", "", "רוצים מספר ראשון כבר עכשיו?"));
  box.appendChild(el("p", "", "ב-\u2068Flippa\u2069 יש הערכת שווי חינם לעסקים אונליין. זה לוקח כמה דקות ולא מחייב למכור."));
  box.appendChild(outLink("להערכת שווי חינם", link("flippaValuation"), "btn btn-ghost"));
  box.appendChild(el("p", "small", "ואם יש שאלה על התוצאה, אפשר לשלוח לי אותה:"));
  box.appendChild(waButton("שליחת התוצאה בוואטסאפ", summaryLines(r, "יש לי שאלה על התוצאה."), true));
}

function finish(push) {
  if (push) history.pushState({ step: "result" }, "");
  var r = compute();
  show("result");

  // score ring
  var C = 2 * Math.PI * 52;
  var ring = $("ring");
  ring.style.strokeDasharray = C;
  ring.style.strokeDashoffset = C;
  ring.dataset.range = r.range.key;
  requestAnimationFrame(function () { requestAnimationFrame(function () { ring.style.strokeDashoffset = C * (1 - r.score / 100); }); });
  $("score").textContent = r.score;
  $("rtitle").textContent = r.range.title;
  $("rtext").textContent = quiz.results[r.range.key];

  var tipsWrap = $("tipsWrap"), tips = $("tips");
  tips.textContent = "";
  tipsWrap.hidden = r.weak.length === 0;
  $("tipsTitle").textContent = ["", "דבר אחד שיעלה את הערך", "שני דברים שיעלו את הערך", "שלושה דברים שיעלו את הערך"][r.weak.length];
  r.weak.forEach(function (w) {
    var li = el("li");
    li.appendChild(el("b", "", w.q.area));
    li.appendChild(el("span", "", (w.q.tipByOption && w.q.tipByOption[ans[w.n]]) || w.q.tip));
    tips.appendChild(li);
  });

  var box = $("cta");
  box.textContent = "";
  box.className = "cta";
  if (quiz.id === "local") ctaLocal(r, box);
  else ctaOnline(r, box);

  var list = $("breakdown");
  list.textContent = "";
  r.rows.forEach(function (row) {
    var li = el("li");
    var top = el("div", "row");
    top.appendChild(el("span", "", row.q.area));
    top.appendChild(el("b", "", row.p + "/10"));
    li.appendChild(top);
    var bar = el("div", "bar");
    var fill = el("i");
    fill.style.width = row.p * 10 + "%";
    if (row.p <= 3) fill.className = "low";
    else if (row.p <= 6) fill.className = "mid";
    bar.appendChild(fill);
    li.appendChild(bar);
    li.appendChild(el("small", "", row.label));
    list.appendChild(li);
  });

  $("rtitle").focus({ preventScroll: true });
}

// ---------- wiring ----------
$("start").onclick = function () { ans = []; go(0, true); };
$("back").onclick = function () { history.back(); };
$("again").onclick = function () { ans = []; go(0, true); };

window.addEventListener("popstate", function (e) {
  var s = e.state && e.state.step;
  if (s === "result" && ans.length === steps.length) finish(false);
  else if (typeof s === "number" && s <= ans.length) go(s, false);
  else show("intro");
});
history.replaceState({ step: "intro" }, "");
