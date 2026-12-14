// Local walkthrough. No file or contact details leave the browser.
export function studio(root, fa) {
  const tr = (en, faLabel) => (fa ? faLabel : en);
  const steps = [
    [
      tr("Choose your space", "فضای خود را انتخاب کنید"),
      [tr("Living room", "نشیمن"), tr("Dining area", "ناهارخوری"), tr("Open plan", "پلان باز")],
    ],
    [
      tr("Choose a style", "سبک مورد علاقه‌تان چیست؟"),
      [tr("Minimal", "مینیمال"), tr("Warm modern", "مدرن گرم"), tr("Contemporary", "معاصر")],
    ],
    [tr("Add a photo", "تصویر فضا را انتخاب کنید"), []],
  ];
  const samples = ["modern-minimalist-living-room-wjzay", "cozy-vibrant-living-room-doxnr", "living-space-image"];
  let step = 0,
    preview = "",
    answers = [];
  function draw() {
    const [title, choices] = steps[step] || [tr("Design preview", "پیش‌نمایش طراحی"), []];
    root.innerHTML = `<section class="studio"><p>ASMA / ${tr("Design studio", "استودیوی طراحی")} &nbsp; · &nbsp; ${Math.min(3, step + 1)} / 3</p>
 <h1>${title}</h1>
 <p>${answers.join(" · ")}</p>
 <div class="choices">${choices.map((label, i) => `<button data-index="${i}"><img src="/images/${samples[(i + step) % 3]}.webp" alt=""><span>${label}</span></button>`).join("")}</div>
 ${step === 2 ? `<label>${tr("Optional image · stays on this device", "تصویر اختیاری است و فقط در همین دستگاه نمایش داده می‌شود")}<input type="file" accept="image/png,image/jpeg,image/webp"></label>` : ""}
 <div class="comparison">${preview && step >= 2 ? `<figure><img src="${preview}" alt=""><figcaption>${tr("Your photo", "تصویر شما")}</figcaption></figure>` : ""}
 ${step === 3 ? `<figure><img src="/images/${samples[(steps[0][1].indexOf(answers[0]) + steps[1][1].indexOf(answers[1])) % samples.length]}.webp" alt=""><figcaption>${tr("Sample only · AI generation is not connected", "تصویر نمونه است و تولید با هوش مصنوعی هنوز متصل نیست")}</figcaption></figure>` : ""}</div>
 <div class="studio-actions">${step ? `<button id="back">${tr("Back", "بازگشت")}</button>` : ""}
 ${step === 2 ? `<button class="action" id="sample">${tr("View sample", "نمایش نمونه")}</button>` : ""}
 ${step === 3 ? `<a class="action" href="#/contact-one">${tr("Book consultation", "درخواست مشاوره")}</a>` : ""}</div>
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
          tr("Select a JPG, PNG or WebP under 10 MB", "تصویر JPG، PNG یا WebP تا ۱۰ مگابایت انتخاب کنید"),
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
