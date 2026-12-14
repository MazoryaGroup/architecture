import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// =============================================
// DOM HELPERS
// =============================================

const all = (selector, root = document) =>
  Array.from(root.querySelectorAll(selector));

function control(element, callback) {
  if (!element) return;

  element.tabIndex = 0;
  element.setAttribute("role", "button");

  element.onclick = callback;

  element.onkeydown = (event) => {
    if (["Enter", " "].includes(event.key)) {
      event.preventDefault();
      callback();
    }
  };
}

// =============================================
// ACCORDIONS
// =============================================

function accordions() {
  const rows = all(
    ".faq-item, .faq-v2-item, .service-v2-faq-wrapper"
  );

  for (const row of rows) {
    const isService = row.matches(
      ".service-v2-faq-wrapper"
    );

    const head = row.querySelector(
      ".faq-v1-text, .faq-item-top, .faq-top-wrapper"
    );

    const body = row.querySelector(
      ".faq-v1-content, .faq-item-text, .service-v2-faq-bottom-wrapper"
    );

    if (!head || !body) continue;

    function setOpen(open) {
      row.classList.toggle("active", open);

      body.hidden = !open;

      head.setAttribute(
        "aria-expanded",
        String(open)
      );
    }

    setOpen(row.classList.contains("active"));

    control(head, () => {
      const show = body.hidden;

      if (isService) {
        const activeItems = all(
          ".service-v2-faq-wrapper.active",
          row.parentNode
        );

        for (const item of activeItems) {
          item.classList.remove("active");

          const itemBody = item.querySelector(
            ".service-v2-faq-bottom-wrapper"
          );

          const itemHead = item.querySelector(
            ".faq-top-wrapper"
          );

          if (itemBody) {
            itemBody.hidden = true;
          }

          itemHead?.setAttribute(
            "aria-expanded",
            "false"
          );
        }
      }

      setOpen(show);
    });
  }
}

// =============================================
// IMAGE GALLERY & LIGHTBOX
// =============================================

function gallery() {
  const items = all(".ui-lightbox");

  const viewer = document.querySelector("#viewer");

  if (!viewer || !items.length) return;

  const image = viewer.querySelector("img");

  const closeButton = viewer.querySelector(".dismiss");
  const prevButton = viewer.querySelector(".prev");
  const nextButton = viewer.querySelector(".next");

  if (!image) return;

  let current = 0;

  function show(index) {
    current =
      (index + items.length) % items.length;

    const item = items[current];

    if (!item) return;

    image.src = item.href;

    image.alt =
      item.querySelector("img")?.alt || "Gallery";
  }

  items.forEach((item, index) => {
    item.onclick = (event) => {
      event.preventDefault();

      show(index);

      if (!viewer.open) {
        viewer.showModal();
      }
    };
  });

  if (closeButton) {
    closeButton.onclick = () => {
      viewer.close();
    };
  }

  if (prevButton) {
    prevButton.onclick = () => {
      show(current - 1);
    };
  }

  if (nextButton) {
    nextButton.onclick = () => {
      show(current + 1);
    };
  }

  viewer.onkeydown = (event) => {
    if (event.key === "ArrowRight") {
      show(current + 1);
    }

    if (event.key === "ArrowLeft") {
      show(current - 1);
    }

    if (event.key === "Escape") {
      viewer.close();
    }
  };
}

// =============================================
// TABS & SLIDERS
// =============================================

function tabs() {
  const groups = all(".ui-tabs, .ui-slider");

  for (const group of groups) {
    const isSlider = group.matches(".ui-slider");

    const panels = all(
      isSlider ? ".ui-slide" : ".ui-tab-pane",
      group
    );

    if (!panels.length) continue;

    let buttons = [];

    if (isSlider) {
      const navigation = group.querySelector(
        ".ui-slider-nav"
      );

      if (!navigation) continue;

      navigation.replaceChildren();

      buttons = panels.map((_, index) => {
        const button = document.createElement("button");

        button.type = "button";

        button.setAttribute(
          "aria-label",
          `Slide ${index + 1}`
        );

        navigation.append(button);

        return button;
      });
    } else {
      buttons = all(".ui-tab-link", group);
    }

    if (!buttons.length) continue;

    function select(index) {
      panels.forEach((panel, panelIndex) => {
        panel.hidden = index !== panelIndex;
      });

      buttons.forEach((button, buttonIndex) => {
        const active = index === buttonIndex;

        button.classList.toggle(
          "ui-current",
          active
        );

        button.setAttribute(
          "aria-pressed",
          String(active)
        );
      });
    }

    buttons.forEach((button, index) => {
      control(button, () => select(index));
    });

    select(0);
  }
}

// =============================================
// CONTACT FORMS — DEMO
// =============================================

function initForms(fa) {
  const forms = all(".inquiry");

  forms.forEach((form) => {
    form.onsubmit = (event) => {
      event.preventDefault();

      const message =
        form.querySelector("output") ||
        document.createElement("output");

      message.textContent = fa
        ? "نسخه نمایشی است. اطلاعات ارسال نشد."
        : "Preview only. No details were sent.";

      form.append(message);
    };
  });
}

// =============================================
// SERVICES INTERACTION
// =============================================

function initServices() {
  const groups = all(
    ".service-v1, .service-v8, .feature-v1"
  );

  for (const group of groups) {
    const entries = all(
      ".service-list-item-wrapper, .feature-list-item",
      group
    );

    const images = all(
      ".service-v1-image-wrapper, .service-image-wrapper",
      group
    );

    if (!entries.length) continue;

    function select(index) {
      entries.forEach((entry, entryIndex) => {
        entry.style.opacity =
          index === entryIndex ? "1" : "0.55";
      });

      images.forEach((box, boxIndex) => {
        if (box.matches(".service-image-wrapper")) {
          box.style.opacity =
            index === boxIndex ? "1" : "0";

          return;
        }

        Array.from(box.children).forEach(
          (image, imageIndex) => {
            image.style.opacity =
              index === imageIndex ? "1" : "0";
          }
        );
      });
    }

    entries.forEach((entry, index) => {
      control(entry, () => select(index));

      entry.onmouseenter = () => select(index);
      entry.onfocus = () => select(index);
    });

    select(0);
  }
}

// =============================================
// IMAGE REVEAL ANIMATION
// =============================================

function initImageReveal() {
  const covers = all(".card-cover-wrap");

  covers.forEach((cover) => {
    if (!cover.children.length) return;

    gsap.fromTo(
      cover.children,
      {
        scaleY: 1,
      },
      {
        scaleY: 0,
        duration: 0.65,
        stagger: 0.05,
        ease: "power2.out",

        scrollTrigger: {
          trigger: cover,
          start: "top 97%",
          once: true,
        },
      }
    );
  });
}

// =============================================
// HERO ANIMATION
// =============================================

function initHeroAnimation() {
  const elements = all(
    ".hero-v1 .large-text-v1, .hero-v1 h1, .hero-v1 a"
  );

  if (!elements.length) return;

  gsap.from(elements, {
    opacity: 0,
    y: 30,
    duration: 0.85,
    stagger: 0.09,
    ease: "power3.out",
  });
}

// =============================================
// HEADING ANIMATION
// =============================================

function initHeadingAnimation() {
  const titles = all("main h2");

  titles.forEach((title) => {
    gsap.from(title, {
      y: 22,
      duration: 0.75,

      scrollTrigger: {
        trigger: title,
        start: "top 95%",
        once: true,
      },
    });
  });
}

// =============================================
// NUMBER COUNTERS
// =============================================

function initCounters() {
  const counters = all("[data-counter]");

  counters.forEach((counter) => {
    const target = Number(counter.dataset.counter);

    if (!Number.isFinite(target)) return;

    gsap.fromTo(
      counter,
      {
        innerText: 0,
      },
      {
        innerText: target,

        snap: {
          innerText: 1,
        },

        duration: 1.6,
        ease: "power2.out",

        scrollTrigger: {
          trigger: counter,
          start: "top 90%",
          once: true,
        },
      }
    );
  });
}

// =============================================
// INFINITE MARQUEE
// =============================================

function initMarquee() {
  const trains = all(
    ".gallery-marquee, .testimonial-top-marquee, .testimonial-bottom-marquee"
  );

  trains.forEach((train) => {
    const frames = Array.from(train.children);

    if (frames.length < 2) return;

    const backward = train.matches(
      ".testimonial-bottom-marquee"
    );

    const distance = () =>
      -Math.abs(
        frames[1].offsetLeft - frames[0].offsetLeft
      );

    const tween = gsap.fromTo(
      frames,
      {
        x: backward ? distance : 0,
      },
      {
        x: backward ? 0 : distance,
        duration: 32,
        ease: "none",
        repeat: -1,
      }
    );

    train.onmouseenter = () => {
      tween.pause();
    };

    train.onmouseleave = () => {
      tween.resume();
    };
  });
}

// =============================================
// STICKY GALLERY
// =============================================

function initStickyGallery() {
  const sections = all(".gallery-v1");

  sections.forEach((section) => {
    const cards = all(
      ".sticky-image-scroll .sticky-image:not(.sticky-image-v1)",
      section
    );

    if (!cards.length) return;

    gsap.from(cards, {
      yPercent: 180,
      rotation: 12,
      stagger: 0.6,

      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
      },
    });
  });
}

// =============================================
// MAIN INTERACTIONS
// =============================================

export function interactions(main, fa = false) {
  if (!main) return () => {};

  // UI Components
  accordions();
  gallery();
  tabs();
  initForms(fa);
  initServices();

  // Accessibility
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // GSAP Animation Context
  const context = gsap.context(() => {
    if (reducedMotion) return;

    initImageReveal();
    initHeroAnimation();
    initHeadingAnimation();
    initCounters();
    initMarquee();
    initStickyGallery();
  });

  // Refresh ScrollTrigger
  const refresh = () => {
    ScrollTrigger.refresh();
  };

  let disposed = false;

  if (document.fonts) {
    document.fonts.ready.then(() => {
      if (!disposed && main.isConnected) {
        refresh();
      }
    });
  }

  window.addEventListener("load", refresh);

  // Cleanup on SPA navigation
  return () => {
    disposed = true;

    context.revert();

    window.removeEventListener("load", refresh);
  };
}