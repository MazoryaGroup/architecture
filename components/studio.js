import { translator } from "../code/language.js";
// Local walkthrough. No file or contact details leave the browser.
export function studio(root, fa) {
  const t = translator(fa, "studio");
  const steps = [
    [
      t("chooseYourSpace"),
      [t("livingRoom"), t("diningArea"), t("openPlan")],
    ],
    [
      t("chooseAStyle"),
      [t("minimal"), t("warmModern"), t("contemporary")],
    ],
    [t("addAPhoto"), []],
  ];
  const samples = ["modern-minimalist-living-room-wjzay", "cozy-vibrant-living-room-doxnr", "living-space-image"];
  let step = 0,
    preview = "",
    answers = [];
  function draw() {
    const [title, choices] = steps[step] || [t("designPreview"), []];
    root.innerHTML = `<section class="studio"><p>ASMA / ${t("designStudio")} &nbsp; · &nbsp; ${Math.min(3, step + 1)} / 3</p>
 <h1>${title}</h1>
 <p>${answers.join(" · ")}</p>
 <div class="choices">${choices.map((label, i) => `<button data-index="${i}"><img src="/images/${samples[(i + step) % 3]}.webp" alt=""><span>${label}</span></button>`).join("")}</div>
 ${step === 2 ? `<label>${t("optionalImageStaysOnThisDevice")}<input type="file" accept="image/png,image/jpeg,image/webp"></label>` : ""}
 <div class="comparison">${preview && step >= 2 ? `<figure><img src="${preview}" alt=""><figcaption>${t("yourPhoto")}</figcaption></figure>` : ""}
 ${step === 3 ? `<figure><img src="/images/${samples[(steps[0][1].indexOf(answers[0]) + steps[1][1].indexOf(answers[1])) % samples.length]}.webp" alt=""><figcaption>${t("sampleOnlyAiGenerationIsNot")}</figcaption></figure>` : ""}</div>
 <div class="studio-actions">${step ? `<button id="back">${t("back")}</button>` : ""}
 ${step === 2 ? `<button class="action" id="sample">${t("viewSample")}</button>` : ""}
 ${step === 3 ? `<a class="action" href="#/contact">${t("bookConsultation")}</a>` : ""}</div>
 </section>`;
    root.querySelectorAll("[data-index]").forEach(
      (btn) =>
        (btn.onclick = () => {
          answers[step] = choices[Number(btn.dataset.index)];
          step++;
          draw();
        }),
    );
    root.querySelector("#back")?.addEventListener("click", () => {
      step--;
      answers = answers.slice(0, step);
      draw();
    });
    root.querySelector("#sample")?.addEventListener("click", () => {
      step = 3;
      draw();
    });
    root.querySelector("input")?.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!["image/webp", "image/jpeg", "image/png"].includes(file.type) || file.size > 10 * 1024 * 1024) {
        e.target.value = "";
        e.target.setCustomValidity(
          t("selectAJpgPngOrWebp"),
        );
        e.target.reportValidity();
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (e.target.isConnected) {
          preview = reader.result;
          draw();
        }
      };
      reader.readAsDataURL(file);
    });
  }
  draw();
}
