import translations from "../lang/fa.json";

/**
 * ASMA Language Manager
 * Translate static HTML content to Persian
 */

export function localize(root) {
  if (!root) return;

  // Translate text nodes
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT
  );

  while (walker.nextNode()) {
    const text = walker.currentNode;
    const parent = text.parentElement;

    if (!parent) continue;

    if (parent.closest("script, style, code, pre")) {
      continue;
    }

    const original = text.data.trim();

    if (!original) continue;

    const key = original.replace(/\s+/g, " ");

    if (
      Object.hasOwn(translations, key) &&
      typeof translations[key] === "string"
    ) {
      text.data = text.data.replace(
        original,
        () => translations[key]
      );
    } else if (/[a-z]/i.test(key) && key !== "ASMA") {
      parent.dir = "ltr";
    }
  }

  // Translate HTML attributes
  const elements = root.querySelectorAll(
    "[placeholder], [aria-label], [title], [alt], input[type='submit'], input[type='button']"
  );

  elements.forEach((element) => {
    const attributes = [
      "placeholder",
      "aria-label",
      "title",
      "alt",
    ];

    if (element.matches("input[type='submit'], input[type='button']")) {
      attributes.push("value");
    }

    attributes.forEach((attribute) => {
      const value = element.getAttribute(attribute);

      if (!value) return;

      const key = value.trim().replace(/\s+/g, " ");

      if (
        Object.hasOwn(translations, key) &&
        typeof translations[key] === "string"
      ) {
        element.setAttribute(attribute, translations[key]);
      }
    });
  });
}