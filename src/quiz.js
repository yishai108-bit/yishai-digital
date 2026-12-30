// Quiz "is your online business ready to sell?" - everything runs in the browser.
// Nothing is sent anywhere unless the visitor presses the WhatsApp button.
var PHONE = "972506592011"; // Yishai's WhatsApp, international format without "+"

// Each scored question: text, short name, options [label, points], and the tip shown when it is among the 3 weakest.
var Q = [
  { k: "ותק", q: "כמה זמן העסק פעיל ומוכר?",
    o: [["פחות משנה", 0], ["שנה עד שנתיים", 5], ["שנתיים עד שלוש", 8], ["יותר משלוש שנים", 10]],
    tip: "קונים רוצים לראות לפחות שנה של מכירות, ועדיף שנתיים. כל חודש נוסף של נתונים מעלה את המחיר." },
  { k: "רווח", q: "כמה רווח נקי נשאר בממוצע בחודש, ב-12 החודשים האחרונים?",
    o: [["פחות מ-2,000 דולר", 0], ["2,000 עד 5,000 דולר", 5], ["5,000 עד 20,000 דולר", 8], ["יותר מ-20,000 דולר", 10]],
    tip: "מתווכים גדולים מקבלים עסק מרווח של בערך 2,000 דולר בחודש. מתחת לזה מוכרים בזירות פתוחות, במחיר נמוך יותר." },
  { k: "מגמה", q: "איך הרווח בשנה האחרונה לעומת השנה שלפניה?",
    o: [["ירד", 2], ["בערך אותו דבר", 6], ["עלה", 10]],
    tip: "ירידה ברווח מורידה את המחיר. כדאי להבין את הסיבה ולהראות כמה חודשים של התאוששות לפני שמוכרים." },
  { k: "מקור המכירות", q: "מאיפה מגיעות המכירות?",
    o: [["כמעט הכול ממקור אחד, למשל רק אמזון או רק פרסום ממומן", 3], ["משני מקורות", 7], ["משלושה מקורות או יותר", 10]],
    tip: "עסק שתלוי במקור אחד נחשב מסוכן. ערוץ שני, אפילו קטן, משפר את התמונה." },
  { k: "מוצר מוביל", q: "כמה מההכנסות מגיע מהמוצר הכי נמכר?",
    o: [["יותר מחצי", 2], ["רבע עד חצי", 6], ["פחות מרבע", 10]],
    tip: "כשמוצר אחד מביא את רוב הכסף, מתחרה אחד יכול להפיל את העסק. מוצר שני שמוכר מעלה את הערך." },
  { k: "השעות שלך", q: "כמה שעות בשבוע אתה עובד בעסק?",
    o: [["יותר מ-30", 2], ["10 עד 30", 6], ["פחות מ-10", 10]],
    tip: "קונה משלם יותר על עסק שלא דורש משרה מלאה. אפשר להתחיל להעביר משימה אחת בשבוע לעובד או לפרילנסר." },
  { k: "דוחות", q: "יש לך דוח רווח והפסד לכל חודש, וחשבון בנק נפרד לעסק?",
    o: [["אין", 0], ["חלקי", 5], ["כן, לפחות לשנתיים", 10]],
    tip: "בלי רווח והפסד חודשי אי אפשר לקבוע מחיר. זה הדבר הראשון שמתווך מבקש." },
  { k: "בעלות", q: "על שם מי החשבונות והנכסים? חשבון המוכר, הדומיין, סימן המסחר",
    o: [["חלק על שמי הפרטי או על שם מישהו אחר", 2], ["הכול על שם העסק, בלי סימן מסחר", 6], ["הכול על שם העסק, כולל סימן מסחר רשום", 10]],
    tip: "חשבון או דומיין על שם פרטי מעכבים את ההעברה לקונה. כדאי להעביר הכול לשם העסק כבר עכשיו." },
  { k: "נהלים", q: "העבודה כתובה? נהלים, ספקים, מחירים, מי עושה מה",
    o: [["הכול בראש שלי", 0], ["חלק כתוב", 5], ["כן, מישהו אחר יכול להיכנס ולהמשיך", 10]],
    tip: "רשימת ספקים ונהלים כתובים מקצרים את המכירה ומרגיעים את הקונה." },
  { k: "מצב החשבון", q: "מה מצב החשבון בפלטפורמה שבה אתה מוכר?",
    o: [["היו השעיות או אזהרות בשנה האחרונה", 0], ["אזהרה אחת שנסגרה", 5], ["נקי", 10], ["אין לי תלות בפלטפורמה", 10]],
    tip: "השעיה או אזהרה פתוחה עוצרות עסקה. סוגרים אותן לפני שמגישים את העסק." }
];
// Not scored: what the owner wants now. Decides the closing offer.
var GOAL = { k: "מה עכשיו", q: "מה הכי מתאר אותך עכשיו?",
  o: [["שוקל למכור בשנה הקרובה", "sell"], ["אולי למכור בעוד שנה עד שלוש", "later"], ["רוצה לגדול, וחסר לי כסף למלאי או לפרסום", "grow"], ["סתם סקרן", "curious"]] };
var ALL = Q.concat([GOAL]);

var ans = [], i = 0;
function $(id) { return document.getElementById(id); }
function show(id) { ["intro", "quiz", "result"].forEach(function (s) { $(s).hidden = s !== id; }); }

function render() {
  var item = ALL[i];
  $("fill").style.width = Math.round((i / ALL.length) * 100) + "%";
  $("step").textContent = "שאלה " + (i + 1) + " מתוך " + ALL.length;
  $("q").textContent = item.q;
  var box = $("opts"); box.textContent = "";
  item.o.forEach(function (o, n) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = o[0];
    if (ans[i] === n) b.className = "on";
    b.onclick = function () { ans[i] = n; if (i < ALL.length - 1) { i++; render(); } else finish(); };
    box.appendChild(b);
  });
  $("back").hidden = i === 0;
  $("q").focus();
}

function finish() {
  var score = 0, rows = [];
  Q.forEach(function (item, n) { var p = item.o[ans[n]][1]; score += p; rows.push({ item: item, p: p, n: n }); });
  var goal = GOAL.o[ans[Q.length]][1];
  // The three weakest answers, in question order when tied. Full marks are never shown as something to fix.
  var weak = rows.filter(function (r) { return r.p < 10; }).sort(function (a, b) { return a.p - b.p || a.n - b.n; }).slice(0, 3);

  $("score").textContent = score;
  var title, text;
  if (score <= 40) { title = "העסק עוד לא מוכן למכירה"; text = "רוב המתווכים לא יקבלו אותו כרגע. זה לא אומר שהוא לא שווה כלום, זה אומר שקונה יתקשה לבדוק אותו."; }
  else if (score <= 70) { title = "אפשר למכור, עם קצת הכנה"; text = "יש לעסק בסיס טוב. כמה תיקונים יעלו את המחיר שתקבל."; }
  else { title = "העסק במצב טוב למכירה"; text = "עסקים כאלה מתקבלים אצל מתווכים בינלאומיים."; }
  $("rtitle").textContent = title; $("rtext").textContent = text;

  var tips = $("tips"); tips.textContent = "";
  weak.forEach(function (r) {
    var li = document.createElement("li"), b = document.createElement("b");
    b.textContent = r.item.k; li.appendChild(b); li.appendChild(document.createTextNode(r.item.tip)); tips.appendChild(li);
  });
  tips.previousElementSibling.hidden = tips.hidden = weak.length === 0;
  tips.previousElementSibling.textContent = weak.length === 1 ? "דבר אחד שיעלה את הערך" : weak.length === 2 ? "שני דברים שיעלו את הערך" : "שלושה דברים שיעלו את הערך";

  var offer;
  if (goal === "grow") offer = "כתבת שאתה רוצה לגדול. אם תשלח לי את התוצאה, אחזור אליך עם אפשרות מימון שמתאימה למוכרים אונליין.";
  else if (score > 40 && goal !== "curious") offer = "אם תשלח לי את התוצאה, אחזור אליך ואגיד לאיזה מתווך העסק מתאים ואיך מגישים אותו.";
  else offer = "רוצה לשאול משהו על התוצאה? אפשר לשלוח לי אותה ואחזור אליך.";
  $("offer").textContent = offer;

  var lines = ["שאלון: העסק האונליין שלי מוכן למכירה?", "ציון: " + score + " מתוך 100", ""];
  ALL.forEach(function (item, n) { lines.push(item.k + ": " + item.o[ans[n]][0]); });
  $("wa").href = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(lines.join("\n"));

  $("fill").style.width = "100%";
  show("result"); $("rtitle").focus();
}

$("start").onclick = function () { show("quiz"); render(); };
$("back").onclick = function () { if (i > 0) { i--; render(); } };
$("again").onclick = function () { ans = []; i = 0; show("quiz"); render(); };
