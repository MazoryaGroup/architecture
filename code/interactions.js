import { translator } from "./language.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
const all = (s, root = document) => Array.from(root.querySelectorAll(s));
function control(el, fn) {
  if (!el) return;
  el.tabIndex = 0;
  el.setAttribute("role", "button");
  el.onclick = fn;
  el.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      fn();
    }
  };
}
function accordions() {
  for (const row of all(".faq-item,.faq-v2-item,.service-v2-faq-wrapper")) {
    const service = row.matches(".service-v2-faq-wrapper");
    const head = row.querySelector(".faq-v1-text,.faq-item-top,.faq-top-wrapper");
    const body = row.querySelector(".faq-v1-content,.faq-item-text,.service-v2-faq-bottom-wrapper");
    if (!head || !body) continue;
    function set(open) {
      row.classList.toggle("active", open);
      body.hidden = !open;
      head.setAttribute("aria-expanded", open);
    }
    set(row.classList.contains("active"));
    control(head, () => {
      const show = body.hidden;
      if (service)
        for (const peer of all(".service-v2-faq-wrapper.active", row.parentNode)) {
          peer.classList.remove("active");
          peer.querySelector(".service-v2-faq-bottom-wrapper").hidden = true;
          peer.querySelector(".faq-top-wrapper").setAttribute("aria-expanded", false);
        }
      set(show);
    });
  }
}
function gallery() {
  const items = all(".ui-lightbox"),
    viewer = document.querySelector("#viewer"),
    img = viewer.querySelector("img");
  let current;
  function show(i) {
    current = (i + items.length) % items.length;
    img.src = items[current].href;
    img.alt = items[current].querySelector("img").alt;
  }
  items.forEach(
    (item, i) =>
      (item.onclick = (e) => {
        e.preventDefault();
        show(i);
        viewer.showModal();
      }),
  );
  viewer.querySelector(".dismiss").onclick = () => viewer.close();
  viewer.querySelector(".prev").onclick = () => show(current - 1);
  viewer.querySelector(".next").onclick = () => show(current + 1);
  viewer.onkeydown = (e) => {
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  };
}
function tabs() {
  for (const group of all(".ui-tabs,.ui-slider")) {
    const slider = group.matches(".ui-slider");
    const panels = all(slider ? ".ui-slide" : ".ui-tab-pane", group);
    const buttons = slider
      ? panels.map((_, i) => {
          const btn = document.createElement("button");
          btn.setAttribute("aria-label", "Slide " + (i + 1));
          group.querySelector(".ui-slider-nav").append(btn);
          return btn;
        })
      : all(".ui-tab-link", group);
    function select(i) {
      panels.forEach((p, j) => {
        p.hidden = i !== j;
        buttons[j].classList.toggle("ui-current", i === j);
        buttons[j].setAttribute("aria-pressed", i === j);
      });
    }
    buttons.forEach((b, i) => control(b, () => select(i)));
    select(0);
  }
}
export function interactions(main, fa) {
  accordions();
  gallery();
  tabs();
  for (const form of all(".inquiry"))
    form.onsubmit = (e) => {
      e.preventDefault();
      let message = form.querySelector("output") || document.createElement("output");
      message.textContent = translator(fa, "interactions")("previewOnlyNoDetailsWereSent");
      form.append(message);
    };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const context = gsap.context(() => {
    for (const group of all(".service-v1,.service-v8,.feature-v1")) {
      const entries = all(".service-list-item-wrapper,.feature-list-item", group);
      const images = all(".service-v1-image-wrapper,.service-image-wrapper", group);
      function select(i) {
        entries.forEach((x, j) => (x.style.opacity = i === j ? 1 : 0.55));
        images.forEach((box, j) => {
          if (box.matches(".service-image-wrapper")) box.style.opacity = i === j ? 1 : 0;
          else Array.from(box.children).forEach((img, n) => (img.style.opacity = i === n ? 1 : 0));
        });
      }
      entries.forEach((x, i) => {
        control(x, () => select(i));
        x.onmouseenter = x.onfocus = () => select(i);
      });
      if (entries.length) select(0);
    }
    if (reduced) return;
    for (const cover of all(".card-cover-wrap"))
      gsap.fromTo(
        cover.children,
        { scaleY: 1 },
        {
          scaleY: 0,
          duration: 0.65,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: { trigger: cover, start: "top 97%", once: true },
        },
      );
    const intro = all(".hero-v1 .large-text-v1,.hero-v1 h1,.hero-v1 a");
    if (intro.length) gsap.from(intro, { opacity: 0, y: 30, duration: 0.85, stagger: 0.09, ease: "power3.out" });
    for (const title of all("main h2"))
      gsap.from(title, { y: 22, duration: 0.75, scrollTrigger: { trigger: title, start: "top 95%", once: true } });
    for (const count of all("[data-counter]"))
      gsap.fromTo(
        count,
        { innerText: 0 },
        {
          innerText: Number(count.dataset.counter),
          snap: { innerText: 1 },
          duration: 1.6,
          scrollTrigger: { trigger: count, once: true },
        },
      );
    for (const train of all(".gallery-marquee,.testimonial-top-marquee,.testimonial-bottom-marquee")) {
      const frames = Array.from(train.children);
      if (frames.length < 2) continue;
      const backward = train.matches(".testimonial-bottom-marquee");
      const distance = () => -Math.abs(frames[1].offsetLeft - frames[0].offsetLeft);
      const tween = gsap.fromTo(
        frames,
        { x: backward ? distance : 0 },
        { x: backward ? 0 : distance, duration: 32, ease: "none", repeat: -1 },
      );
      train.onmouseenter = () => tween.pause();
      train.onmouseleave = () => tween.resume();
    }
    for (const section of all(".gallery-v1")) {
      const cards = all(".sticky-image-scroll .sticky-image:not(.sticky-image-v1)", section);
      if (cards.length)
        gsap.from(cards, {
          yPercent: 180,
          rotation: 12,
          stagger: 0.6,
          scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: true },
        });
    }
  });
  const refresh = () => ScrollTrigger.refresh();
  document.fonts.ready.then(() => {
    if (main.isConnected) refresh();
  });
  window.addEventListener("load", refresh);
  return () => {
    context.revert();
    window.removeEventListener("load", refresh);
  };
}
