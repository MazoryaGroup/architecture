import "../css/dashboard.css";
import db from "../code/dashboard.mock.json";

const state = {
  credits: db.credits,
  project: 0,
  likes: new Set([0, 2]),
  messages: [],
  uploads: [],
  step: 0,
  room: 0,
  style: 0,
  photo: null,
  plan: null,
  results: [],
  pair: [0, 1],
  annual: false,
  tier: 1,
  booking: null,
  read: false,
};
const paths = {
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  projects: "M2 6q0-2 2-2h6l2 3h8q2 0 2 2v10H2z",
  designs: "M4 5h16v15H4zM4 17l5-6 4 4 3-3 4 5M15 9h1",
  favorites: "M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5Z",
  files: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h6",
  messages: "M3 4h18v13H9l-6 4zM7 9h10M7 13h6",
  studio: "M10 3q0 9 8 10-8 1-8 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6",
  questionnaire: "M9 4H4v18h16V4h-5M9 2h6v4H9zM8 11h8M8 16h5",
  results: "M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  comparison: "M12 2v20M8 5H3v14h5M16 5h5v14h-5",
  tour: "M2 6Q12 10 22 6v12q-10-4-20 0zM10 3h4M10 21h4",
  consultation: "M3 5h18v16H3zM7 3v5M17 3v5M3 11h18M8 15h2",
  pricing: "M2 5h20v14H2zM2 10h20M6 15h4",
  plus: "M12 4v16M4 12h16",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  bell: "M5 10a7 7 0 0 1 14 0l2 7H3zM10 21h4",
  home: "M3 10l9-8 9 8v11h-7v-7h-4v7H3z",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M2 6h20M2 12h20M2 18h20",
  check: "M4 13l5 5L20 6",
};
const icon = (k) =>
  `<svg class="di di-${k}" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const img = (d) => "/images/" + d.image + ".webp";
const href = (k) => "#/dashboard" + (k === "overview" ? "" : "/" + k);
const navKeys = Object.keys(db.nav);
export default function Dashboard({ tab = "overview" } = {}) {
  if (!navKeys.includes(tab))
    throw Object.assign(new Error("Unknown dashboard page"), { status: 404 });
  return `<div class="dash" data-tab="${tab}"></div>`;
}

export function mount(main, lang) {
  const root = main.querySelector(".dash"),
    tab = root.dataset.tab,
    fa = lang === "fa",
    s = state;
  const t = (a, b) => (fa ? b : a),
    l = (pair) => pair[+fa],
    n = (v) => Number(v).toLocaleString(fa ? "fa" : "en"),
    title = (k) => l(db.nav[k]);
  const link = (k, label = title(k), cls = "d-btn") =>
    `<a class="${cls}" href="${href(k)}">${label}${icon("arrow")}</a>`;
  const btn = (act, text, cls = "d-btn") =>
    `<button type="button" class="${cls}" data-action="${act}">${text}</button>`;
  const pic = (d, alt = "") => `<img src="${img(d)}" alt="${alt}">`;
  const group = (a, b, name) =>
    `<div class="d-group"><small>${name}</small>${navKeys
      .slice(a, b)
      .map(
        (k) =>
          `<a href="${href(k)}" ${tab === k ? 'aria-current="page"' : ""}>${icon(k)}${title(k)}</a>`,
      )
      .join("")}</div>`;
  const author = () =>
    `<div class="d-person"><img src="/images/profile-image-nine.webp" alt=""><div><strong>${l(db.architect)}</strong><small>${t("Project architect", "معمار پروژه")}</small></div></div>`;
  const empty = (msg) => `<p class="d-empty">${msg}</p>`;
  const demo = t(
    "Preview · changes stay in this tab until refresh.",
    "نسخه‌ی نمایشی · تغییرات تا بارگذاری مجدد در همین برگه می‌مانند.",
  );
  const grid = (ids) =>
    ids.length
      ? `<div class="d-grid">${ids
          .map((i) => {
            const d = db.designs[i];
            return `<article class="d-card">
 <button class="d-cover" data-action="view:${i}">${pic(d)}<strong>${l(d.name)}</strong><small>${l(db.rooms[d.room])} · ${l(db.styles[d.style])}</small></button>
 <button class="d-like" data-action="like:${i}" aria-label="${title("favorites")} · ${l(d.name)}" aria-pressed="${s.likes.has(i)}">${icon("favorites")}</button></article>`;
          })
          .join("")}</div>`
      : empty(
          t(
            "Select a heart on a design to save it here.",
            "با انتخاب قلب روی طرح، آن را اینجا ذخیره کنید.",
          ),
        );
  const project = (p, i) =>
    `<button class="d-project" data-action="project:${i}">${pic(p)}<span class="d-tag">${l(db.stages[p.stage])}</span><span class="d-project-name">${l(p.name)}</span><span class="d-line"><span>${n(p.size)} ${t("m²", "متر مربع")}</span><span>${t("View project", "مشاهده پروژه")} ${icon("arrow")}</span></span></button>`;
  const balance = () =>
    `<div class="d-balance"><div>${t("Design credits", "اعتبار طراحی")} · ${l(db.plans[s.tier].name)}</div><div><b>${n(s.credits)}</b> / ${n(db.plans[s.tier].credits)}</div><progress max="${db.plans[s.tier].credits}" value="${s.credits}" aria-label="${title("pricing")}"></progress>${link("pricing", t("Manage plan", "مدیریت اشتراک"), "d-text")}</div>`;
  const ids = db.designs.map((_, i) => i);
  const field = (k, options) =>
    `<select name="${k}" aria-label="${k === "project" ? title("projects") : t("Design", "طرح")}">${options.map((d, i) => `<option value="${i}" ${(k === "project" ? s.project : s.pair[+k]) === i ? "selected" : ""}>${l(d.name)}</option>`).join("")}</select>`;
  const upload = (key, label) =>
    `<label class="d-upload">${icon("plus")}${label}<input type="file" data-file="${key}" accept="image/jpeg,image/png,image/webp${key === "plan" || key === "files" ? ",application/pdf" : ""}"></label>`;
  const attachment = (k) =>
    s[k]
      ? `<p>${esc(s[k].name)} ${btn("remove:" + k, icon("close"), "d-text")}</p>`
      : "";
  const latest = () => [...new Set([...s.results, ...ids])];
  function content() {
    switch (tab) {
      case "overview":
        return `<div class="d-feature">${project(db.projects[s.project], s.project)}<div class="d-sidecards">${balance()}<div class="d-advisor">${author()}${link("messages", t("Message architect", "پیام به معمار"), "d-text")}</div></div></div>
 <div class="d-line d-sub"><h2>${t("Recent designs", "طرح‌های اخیر")}</h2>${link("designs", t("View all", "مشاهده همه"), "d-text")}</div>${grid(latest().slice(0, 3))}`;
      case "projects":
        return `<div class="d-grid">${db.projects.map(project).join("")}</div>`;
      case "designs":
        return grid(latest());
      case "favorites":
        return grid([...s.likes]);
      case "studio":
        return `<div class="d-studio">${pic(db.designs[3])}<div><h2>${t("Start with your space", "از فضای خودتان شروع کنید")}</h2><p>${t("Choose a room and a style, then add a photo or floor plan.", "نوع فضا و سبک را انتخاب کنید و در صورت تمایل عکس یا پلان فضا را اضافه کنید.")}</p>${link("questionnaire", t("Start design brief", "شروع پرسش‌نامه"))}</div></div><div class="d-sub d-grid">${["results", "comparison", "tour"].map((k) => link(k, icon(k) + title(k), "d-box d-line")).join("")}</div>`;
      case "questionnaire": {
        const key = ["room", "style"][s.step],
          options = [db.rooms, db.styles][s.step];
        return `<div class="d-box"><small>${t("Step", "مرحله")} ${n(s.step + 1)} / ${n(3)}</small><h2>${[t("Which space?", "کدام فضا را طراحی می‌کنید؟"), t("Which style?", "کدام سبک را ترجیح می‌دهید؟"), t("Add references (optional)", "عکس و پلان فضا (اختیاری)")][s.step]}</h2>
 ${options ? `<div class="d-grid">${options.map((v, i) => `<button class="d-option" data-action="pick:${i}" aria-pressed="${s[key] === i}">${pic(db.designs[(s.step ? [0, 3, 2] : [0, 1, 5])[i]])}${l(v)}</button>`).join("")}</div>` : `${l(db.rooms[s.room])} · ${l(db.styles[s.style])}${upload("photo", t("Room photo", "عکس محیط"))}${attachment("photo")}${upload("plan", t("Floor plan", "پلان معماری"))}${attachment("plan")}<p>${t("Samples come from the gallery. No upload or AI processing.", "نتایج نمونه از گالری انتخاب می‌شوند. فایلی ارسال نمی‌شود و هوش مصنوعی متصل نیست.")}</p>`}
 <div class="d-line d-sub">${s.step ? btn("prev", t("Previous", "قبلی"), "d-text") : link("studio", title("studio"), "d-text")}${btn("next", s.step === 2 ? t("View samples", "مشاهده نمونه‌ها") : t("Next", "ادامه"))}</div></div>`;
      }
      case "results":
        return `<div class="d-line d-sub"><p>${t("Sample designs · AI generation is offline.", "طرح‌های نمونه · تولید با هوش مصنوعی هنوز فعال نیست.")}</p>${link("comparison")}</div>${grid(s.results.length ? s.results : ids.slice(0, 3))}<div class="d-sub">${link("questionnaire", t("Edit brief", "ویرایش انتخاب‌ها"), "d-text")}</div>`;
      case "comparison":
        return `<div class="d-box"><div class="d-line">${field("0", db.designs)}${field("1", db.designs)}</div><div class="d-compare" dir="ltr">${s.pair.map((i) => pic(db.designs[i], l(db.designs[i].name))).join("")}<span></span><input type="range" min="0" max="100" value="50" aria-label="${title("comparison")}"></div><p>${t("Drag the divider to compare.", "خط وسط را برای مقایسه جابه‌جا کنید.")}</p></div>`;
      case "tour":
        return `<div class="d-box"><p>${t("Drag to explore the sample gallery or load a 2:1 panorama.", "برای چرخیدن در گالری نمونه تصویر را بکشید یا پانورامای ۲ به ۱ انتخاب کنید.")}</p><canvas class="d-pano" tabindex="0" aria-label="${title("tour")}"></canvas><div class="d-line">${upload("tour", t("Open panorama", "انتخاب پانوراما"))}${s.tour ? btn("sample", t("Sample gallery", "گالری نمونه"), "d-text") : ""}${btn("reset", t("Reset view", "بازنشانی دید"), "d-text")}</div></div>`;
      case "files":
        return `<div class="d-box">${upload("files", t("Add an image or PDF", "افزودن تصویر یا PDF"))}<p>${demo}</p>${s.uploads.map((file, i) => `<div class="d-file"><span>${esc(file.name)}</span>${btn("download:" + i, t("Download", "دانلود"), "d-text")}${btn("delete:" + i, t("Remove", "حذف"), "d-text")}</div>`).join("")}${db.projects
          .filter((p) => !p.sampleCover)
          .map(
            (p) =>
              `<div class="d-file">${icon("files")}${l(p.name)}.webp <a download href="${img(p)}">${t("Download", "دانلود")}</a></div>`,
          )
          .join("")}</div>`;
      case "messages":
        return `<div class="d-box">${author()}<p>${t("Demo conversation. No message will be sent.", "گفت‌وگوی نمایشی است. پیامی ارسال نمی‌شود.")}</p>${field("project", db.projects)}<div class="d-thread"><p>${t("Your concept is ready for review. What would you like to change?", "طرح اولیه برای بررسی آماده است. چه تغییراتی مدنظرتان است؟")}</p>${s.messages
          .filter((m) => m.project === s.project)
          .map(
            (m) =>
              `<p>${m.kind ? l(db.designs[m.design].name) + " · " : ""}${esc(m.text)}</p>`,
          )
          .join("")}</div>${messageForm()}</div>`;
      case "pricing":
        return `<div class="d-line"><p>${t("Sample USD pricing. No payments.", "قیمت‌ها نمونه و به دلار هستند. پرداختی انجام نمی‌شود.")}</p>${btn("annual", s.annual ? t("Switch to monthly", "نمایش ماهانه") : t("Switch to annual", "نمایش سالانه"), "d-text")}</div><div class="d-grid d-sub">${db.plans.map((plan, i) => `<div class="d-box"><h2>${l(plan.name)}</h2><strong>$${n(s.annual ? plan.yearly : plan.monthly)} / ${s.annual ? t("year", "سال") : t("month", "ماه")}</strong><p>${n(plan.credits)} ${t("credits per month", "اعتبار در ماه")}</p>${i === s.tier && s.annual === !!s.paidAnnual ? icon("check") + t("Current sample plan", "اشتراک نمونه فعلی") : btn("tier:" + i, t("Try plan", "انتخاب آزمایشی"))}</div>`).join("")}</div>`;
      case "consultation":
        return `<div class="d-box">${author()}<p>${t("Sample availability · Tehran time. No real reservation.", "زمان‌های نمونه به وقت تهران هستند. رزرو واقعی انجام نمی‌شود.")}</p>${s.booking ? `<p>${esc(s.booking)}</p>${btn("cancel", t("Cancel sample appointment", "لغو وقت نمونه"))}` : `<form data-form="book"><label>${t("Date", "تاریخ")}<input type="date" name="date" min="${new Date(Date.now() + 86400000).toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" })}" required></label><label>${t("Time", "ساعت")}<select name="time"><option>10:00</option><option>14:00</option><option>17:30</option></select></label><button class="d-btn">${t("Preview booking", "ثبت وقت نمونه")}</button></form>`}</div>`;
    }
  }
  function messageForm(i) {
    return `<form data-form="msg" data-design="${i ?? ""}">${i != null ? field("project", db.projects) : ""}<textarea name="text" aria-label="${title("messages")}" required maxlength="1500" placeholder="${t("Write a note…", "پیام خود را بنویسید…")}"></textarea><button class="d-btn">${i != null ? t("Save revision request", "ثبت درخواست اصلاح نمونه") : t("Add sample message", "ثبت پیام نمونه")}</button></form>`;
  }
  let stop = () => {};
  function draw() {
    stop();
    root.innerHTML = `<aside class="d-nav" id="customer-nav">
 <a class="d-logo" dir="ltr" href="#/home-one"><svg width="30" height="36" viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 38V17a16 16 0 0 1 32 0v21H2ZM9 38V19a12.5 12.5 0 0 1 25 0M16 38V21a9 9 0 0 1 18 0M23 38V23a5.5 5.5 0 0 1 11 0"/></svg>ASMA</a>
 ${group(0, 6, t("Workspace", "حساب من"))}${group(6, 11, t("Design tools", "ابزارهای طراحی"))}${group(11, 13, t("Services", "خدمات"))}
 <a class="d-home" href="#/home-one">${icon("home")}${t("Back to site", "بازگشت به سایت")}</a></aside>
 <button class="d-shade" data-action="menu" aria-label="${t("Close", "بستن")}"></button>
 <div class="d-main"><header class="d-top"><button class="d-menu" data-action="menu" aria-label="${t("Menu", "منو")}" aria-controls="customer-nav" aria-expanded="false">${icon("menu")}</button>
 <strong>${title(tab)}</strong><small>${t("Preview", "نمایشی")}</small><button id="language">${fa ? "EN" : "فارسی"}</button>
 <button class="d-bell" data-action="bell" aria-label="${t("Notifications", "اعلان‌ها")}">${icon("bell")}${s.read ? "" : "<i></i>"}</button><span class="d-avatar">${l(db.user)[0]}</span></header>
 <section class="d-body"><div class="d-heading"><h1>${tab === "overview" ? t("Welcome back, Nika", "خوش برگشتی، نیکا") : title(tab)}</h1>${tab === "projects" ? btn("newProject", icon("plus") + t("New project", "پروژه جدید"), "d-btn d-new") : tab === "overview" ? link("studio", icon("plus") + t("New design", "طراحی جدید"), "d-btn d-new") : ""}</div>
 ${content()}<p class="d-demo">${demo}</p><p role="status" class="d-feedback"></p></section></div>
 <dialog class="d-modal"></dialog>`;
    if (tab === "tour") stop = panorama(root, s.tour);
  }
  function modal(html) {
    const el = root.querySelector("dialog");
    el.innerHTML = `<button data-action="close" class="d-close" aria-label="${t("Close", "بستن")}">${icon("close")}</button>${html}`;
    el.showModal();
  }
  const feedback = (msg) =>
    (root.querySelector(".d-feedback").textContent = msg);
  root.onclick = (e) => {
    const b = e.target.closest("[data-action]");
    if (!b) return;
    const [a, k] = b.dataset.action.split(":"),
      i = Number(k);
    switch (a) {
      case "reset":
        break;
      case "newProject":
        modal(
          `<h2>${t("New project", "پروژه جدید")}</h2><form data-form="project"><label>${t("Project name", "نام پروژه")}<input name="name" required maxlength="70" pattern=".*[^ ]+.*"></label><label>${t("Area (m²)", "مساحت (متر مربع)")}<input type="number" min="1" max="1000000" step="any" name="size" required></label><button class="d-btn">${t("Add project", "افزودن پروژه")}</button></form>`,
        );
        return;
      case "menu":
        root
          .querySelector(".d-menu")
          .setAttribute("aria-expanded", root.classList.toggle("open"));
        return;
      case "close":
        root.querySelector("dialog").close();
        return;
      case "bell":
        s.read = true;
        root.querySelector(".d-bell i")?.remove();
        modal(
          `<h2>${t("Notifications", "اعلان‌ها")}</h2><p>${t("Sample designs are ready to review.", "طرح‌های نمونه آماده‌ی بررسی هستند.")}</p>${link("results")}`,
        );
        return;
      case "like":
        if (s.likes.has(i)) s.likes.delete(i);
        else s.likes.add(i);
        if (tab !== "favorites") {
          b.setAttribute("aria-pressed", s.likes.has(i));
          return;
        }
        break;
      case "project":
        s.project = i;
        {
          const p = db.projects[i];
          modal(
            `<h2>${l(p.name)}</h2>${pic(p)}<p>${n(p.size)} ${t("m²", "متر مربع")}</p>${db.stages.map((v, j) => `<p>${j <= p.stage ? icon("check") : "○"} ${l(v)}</p>`).join("")}${link("messages")}`,
          );
        }
        return;
      case "view":
        modal(
          `<h2>${l(db.designs[i].name)}</h2>${pic(db.designs[i])}<div class="d-line">${btn("edit:" + i, t("Request changes", "درخواست اصلاح"))}${btn("compare:" + i, title("comparison"), "d-text")}</div>`,
        );
        return;
      case "edit":
        modal(
          `<h2>${l(db.designs[i].name)}</h2><p>${demo}</p>${messageForm(i)}`,
        );
        return;
      case "compare":
        s.pair = [i, i === 0 ? 1 : 0];
        location.hash = href("comparison");
        return;
      case "prev":
        s.step--;
        break;
      case "pick":
        s[s.step ? "style" : "room"] = i;
        break;
      case "next":
        if (s.step < 2) s.step++;
        else {
          s.results = ids
            .filter((j) => db.designs[j].room === s.room)
            .sort(
              (a, b) =>
                Number(db.designs[b].style === s.style) -
                Number(db.designs[a].style === s.style),
            );
          s.pair = [s.results[0], s.results[1] ?? (s.results[0] === 0 ? 1 : 0)];
          s.step = 0;
          location.hash = href("results");
          return;
        }
        break;
      case "annual":
        s.annual = !s.annual;
        break;
      case "tier":
        s.tier = i;
        s.credits = db.plans[i].credits;
        s.paidAnnual = s.annual;
        break;
      case "cancel":
        s.booking = null;
        break;
      case "remove":
        s[k] = null;
        break;
      case "delete":
        s.uploads.splice(i, 1);
        break;
      case "download": {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(s.uploads[i]);
        a.download = s.uploads[i].name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        return;
      }
      case "sample":
        s.tour = null;
        break;
    }
    draw();
  };
  root.oninput = (e) => {
    if (e.target.type === "range")
      e.target.parentElement.style.setProperty("--pos", e.target.value + "%");
  };
  root.onchange = async (e) => {
    const input = e.target,
      key = input.dataset.file;
    if (input.name === "project") {
      s.project = +input.value;
      if (!input.closest("dialog")) draw();
      return;
    }
    if (input.matches("select") && tab === "comparison") {
      s.pair[+input.name] = +input.value;
      draw();
      return;
    }
    if (!key || !input.files.length) return;
    const file = input.files[0];
    if (
      file.size > 20 * 1024 * 1024 ||
      !(
        ["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
        (["files", "plan"].includes(key) && file.type === "application/pdf")
      )
    ) {
      feedback(
        t(
          "Choose a supported file under 20 MB.",
          "فایل مجاز زیر ۲۰ مگابایت انتخاب کنید.",
        ),
      );
      return;
    }
    if (key === "tour") {
      try {
        const bitmap = await createImageBitmap(file);
        if (!root.isConnected || bitmap.width !== 2 * bitmap.height) {
          bitmap.close();
          throw Error();
        }
        const c = document.createElement("canvas");
        c.width = 2048;
        c.height = 1024;
        c.getContext("2d").drawImage(bitmap, 0, 0, 2048, 1024);
        bitmap.close();
        s.tour = c;
      } catch {
        feedback(
          t(
            "Use a valid 2:1 panorama.",
            "تصویر پانورامای معتبر با نسبت ۲ به ۱ انتخاب کنید.",
          ),
        );
        return;
      }
    } else if (key === "files") s.uploads.push(file);
    else s[key] = file;
    draw();
  };
  root.onsubmit = (e) => {
    e.preventDefault();
    const form = e.target,
      f = new FormData(form);
    if (form.dataset.form === "project") {
      const name = esc(f.get("name").trim());
      if (!name) return;
      s.project = db.projects.length;
      db.projects.push({
        name: [name, name],
        image: db.projects[0].image,
        size: Number(f.get("size")),
        stage: 0,
        sampleCover: true,
      });
    } else if (form.dataset.form === "book")
      s.booking = f.get("date") + " · " + f.get("time");
    else {
      const text = f.get("text").trim();
      if (!text) return;
      s.messages.push({
        project: s.project,
        text,
        kind: form.dataset.design !== "",
        design: +form.dataset.design,
      });
      if (tab !== "messages") {
        location.hash = href("messages");
        return;
      }
    }
    draw();
  };
  root.onkeydown = (e) => {
    if (e.key === "Escape") {
      root.classList.remove("open");
      root.querySelector(".d-menu").setAttribute("aria-expanded", "false");
    }
  };
  draw();
  return () => stop();
}

// Perspective view of an equirectangular image, with a local cylindrical gallery as the demo.
function panorama(root, uploaded) {
  const canvas = root.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const source = uploaded || document.createElement("canvas");
  let yaw = 0,
    pitch = 0,
    frame = 0,
    last,
    texture,
    alive = true;
  function render() {
    frame = 0;
    if (!texture) return;
    const w = canvas.width,
      h = canvas.height,
      out = ctx.createImageData(w, h),
      pixels = new Uint32Array(out.data.buffer);
    const cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    for (let y = 0; y < h; y++) {
      const v = (h - 2 * y) / w;
      for (let x = 0; x < w; x++) {
        const u = (2 * x) / w - 1,
          z = cp - v * sp;
        const a = 0.5 + (yaw + Math.atan2(u, z)) / (2 * Math.PI),
          b = 0.5 - Math.atan2(v * cp + sp, Math.sqrt(z * z + u * u)) / Math.PI;
        pixels[y * w + x] =
          texture[
            Math.min(1023, Math.max(0, Math.floor(b * 1024))) * 2048 +
              (Math.floor(a * 2048) & 2047)
          ];
      }
    }
    ctx.putImageData(out, 0, 0);
  }
  function update() {
    pitch = Math.max(-1.3, Math.min(1.3, pitch));
    if (!frame) frame = requestAnimationFrame(render);
  }
  function read() {
    texture = new Uint32Array(
      source.getContext("2d").getImageData(0, 0, 2048, 1024).data.buffer,
    );
    update();
  }
  if (!uploaded) {
    source.width = 2048;
    source.height = 1024;
    const c = source.getContext("2d"),
      g = c.createLinearGradient(0, 260, 0, 760);
    g.addColorStop(0, "#b6ad90");
    g.addColorStop(0.35, "#fcf9f1");
    g.addColorStop(0.74, "#dfd7c8");
    g.addColorStop(0.75, "#ad9879");
    g.addColorStop(1, "#625444");
    c.fillStyle = g;
    c.fillRect(0, 0, 2048, 1024);
    db.designs.forEach((d, i) => {
      const a = new Image();
      a.onload = () => {
        if (!alive) return;
        const x = 1024 + (i * 2048) / 6 - 137;
        for (const dx of [x, x - 2048]) {
          c.fillStyle = "#322e23";
          c.fillRect(dx - 4, 418, 282, 188);
          const r = Math.min(a.width / 274, a.height / 180);
          c.drawImage(
            a,
            (a.width - r * 274) / 2,
            (a.height - r * 180) / 2,
            274 * r,
            180 * r,
            dx,
            422,
            274,
            180,
          );
        }
        read();
      };
      a.src = img(d);
    });
  }
  read();
  const resize = new ResizeObserver(() => {
    canvas.width = Math.min(900, canvas.clientWidth);
    canvas.height = Math.round(
      (canvas.width * canvas.clientHeight) / canvas.clientWidth,
    );
    update();
  });
  resize.observe(canvas);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    last = e;
  };
  canvas.onpointermove = (e) => {
    if (last && canvas.hasPointerCapture(e.pointerId)) {
      yaw += (last.clientX - e.clientX) * 0.006;
      pitch += (e.clientY - last.clientY) * 0.006;
      last = e;
      update();
    }
  };
  canvas.onlostpointercapture = () => (last = null);
  canvas.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    yaw += e.key === "ArrowRight" ? 0.2 : e.key === "ArrowLeft" ? -0.2 : 0;
    pitch += e.key === "ArrowUp" ? 0.15 : e.key === "ArrowDown" ? -0.15 : 0;
    update();
  };
  return () => {
    alive = false;
    resize.disconnect();
    cancelAnimationFrame(frame);
  };
}
