import {
  getClientReferral,
  createClientReferralCode,
  listClientReferrals,
} from "../code/referralApi.js";

import { clearAccessToken } from "../code/api.js";
import "../css/client-referral.css";

const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

export function mountClientReferral(
  host,
  { lang = "en", signal: parentSignal } = {}
) {
  const fa = lang === "fa";

  const t = (en, faText) => fa ? faText : en;

  const controller = new AbortController();

  const signal = controller.signal;

  const abort = () => controller.abort();

  if (parentSignal?.aborted) abort();
  else {
    parentSignal?.addEventListener("abort", abort, {
      once: true,
    });
  }

  const active = () => !signal.aborted && host.isConnected;

  let summary = null;
  let history = null;
  let busy = false;
  let message = "";

  const n = value => Number(value).toLocaleString(
    fa ? "fa-IR" : "en-US"
  );

  const statuses = {
    pending: t("Awaiting purchase", "در انتظار خرید"),
    qualified: t("Successful purchase", "خرید موفق"),
    rewarded: t("Successful purchase", "خرید موفق"),
    skipped: t("Not eligible", "فاقد شرایط پاداش"),
  };

  function date(value) {
    if (!value) return "—";

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) return "—";

    return new Intl.DateTimeFormat(
      fa ? "fa-IR-u-ca-persian" : "en-GB",
      {
        dateStyle: "medium",
        timeZone: "Asia/Tehran",
      }
    ).format(parsed);
  }

  function invitationLink() {
    if (!summary?.code) return "";

    const url = new URL(location.href);

    url.search = "";

    url.hash = "/register?ref=" + summary.code;

    return url.href;
  }

  function handleError(error) {
    if (!active()) return;

    if (
      error?.status === 401 ||
      (
        error?.status === 403 &&
        /inactive/i.test(error.message ?? "")
      )
    ) {
      clearAccessToken();
      return;
    }

    message = error?.status === 422
      ? t(
          "Referral program is currently unavailable.",
          "برنامه معرفی دوستان فعلاً در دسترس نیست."
        )
      : t(
          "Unable to complete the request. Try again.",
          "انجام درخواست ممکن نشد. دوباره تلاش کنید."
        );
  }

  function row(label, value) {
    return `
      <div class="d-row">
        <div>${label}</div>
        <div>${value}</div>
      </div>
    `;
  }

  function quotaRows(values) {
    return [
      row(t("Analysis", "تحلیل طراحی"), n(values.analysis)),
      row(t("Design images", "تصویر طراحی"), n(values.image)),
      row(t("360° panorama", "پانورامای ۳۶۰ درجه"), n(values.panorama)),
    ].join("");
  }

  function button(action, label, secondary = false, disabled = false) {
    return `
      <button
        type="button"
        class="${secondary ? "d-text" : "d-btn"}"
        data-ref-action="${action}"
        ${busy || disabled ? "disabled" : ""}
      >
        ${label}
      </button>
    `;
  }

  function milestoneTitle(item) {
    return escape(
      fa ? item.titleFa : item.titleEn
    );
  }

  function rewardTags(item) {
    const tags = [];

    const values = item.rewards;

    if (values.analysis > 0) {
      tags.push(
        `${n(values.analysis)} ${t("analyses", "تحلیل")}`
      );
    }

    if (values.image > 0) {
      tags.push(
        `${n(values.image)} ${t("images", "تصویر")}`
      );
    }

    if (values.panorama > 0) {
      tags.push(
        `${n(values.panorama)} ${t("panoramas", "پانوراما")}`
      );
    }

    if (item.discountPercent > 0) {
      tags.push(
        `${n(item.discountPercent)}% ${t("discount", "تخفیف")}`
      );
    }

    return `
      <div class="dref-tags">
        ${tags.map(tag => `
          <span class="dref-tag">${escape(tag)}</span>
        `).join("")}
      </div>
    `;
  }

  function upcomingMilestones() {
    return summary.milestones

      .filter(item =>
        item.isActive && item.rewardId === null
      )

      .sort(
        (a, b) =>
          a.requiredReferrals - b.requiredReferrals
      );
  }

  function renderProgress() {
    if (!summary.isActive) return "";

    const next = upcomingMilestones()[0];

    if (!next) return "";

    const current = Math.min(
      summary.statistics.successful,
      next.requiredReferrals
    );

    const remaining = Math.max(
      0,
      next.requiredReferrals - current
    );

    return `
      <section class="d-box d-sub">

        <div class="d-line">
          <h3>
            ${t("Next milestone", "پاداش مرحله بعد")}
          </h3>

          <strong>
            ${n(current)} / ${n(next.requiredReferrals)}
          </strong>
        </div>

        <h2>${milestoneTitle(next)}</h2>

        <progress
          class="dref-progress"
          value="${current}"
          max="${next.requiredReferrals}"
          aria-label="${t(
            "Milestone progress",
            "پیشرفت مرحله پاداش"
          )}"
        ></progress>

        <p>
          ${
            remaining === 0
              ? t(
                "Milestone reached. Awaiting automatic settlement.",
                "مرحله تکمیل شده و در انتظار ثبت خودکار پاداش است."
              )
              : t(
                `${n(remaining)} more successful referrals required.`,
                `${n(remaining)} معرفی موفق دیگر تا دریافت پاداش.`
              )
          }
        </p>

        ${rewardTags(next)}

      </section>
    `;
  }

  function renderMilestones() {
    if (!summary.isActive) return "";

    const items = upcomingMilestones();

    return `
      <section class="d-box d-sub">

        <h2>
          ${t("Referral milestones", "مراحل پاداش")}
        </h2>

        ${
          items.length
            ? `<div class="dref-grid">
                ${items.map(item => {
                  const reached =
                    summary.statistics.successful >=
                    item.requiredReferrals;

                  return `
                    <article class="dref-card">

                      <div class="d-line">
                        <strong>${milestoneTitle(item)}</strong>
                      </div>

                      <p>
                        ${n(item.requiredReferrals)}
                        ${t("successful referrals", "معرفی موفق")}
                      </p>

                      ${rewardTags(item)}

                      <small class="dref-status">
                        ${
                          reached
                            ? t("Awaiting settlement", "در انتظار ثبت پاداش")
                            : t("Not yet reached", "هنوز تکمیل نشده")
                        }
                      </small>

                    </article>
                  `;
                }).join("")}
              </div>`
            : `<p class="d-empty">
                ${t(
                  "No additional milestones available.",
                  "در حال حاضر مرحله جدیدی برای دریافت پاداش وجود ندارد."
                )}
              </p>`
        }

      </section>
    `;
  }

  function renderDiscounts() {
    const items = summary.availableDiscounts;

    return `
      <section class="d-box d-sub">

        <h2>
          ${t("Available discounts", "تخفیف‌های قابل استفاده")}
        </h2>

        ${
          items.length

            ? `<div class="dref-grid">

                ${items.map(item => `
                  <article class="dref-card dref-discount">

                    <span class="dref-discount-value">
                      ${n(item.discountPercent)}%
                    </span>

                    <strong>${milestoneTitle(item)}</strong>

                    <small>
                      ${t(
                        "Available for subscription purchase",
                        "قابل استفاده برای خرید اشتراک"
                      )}
                    </small>

                  </article>
                `).join("")}

              </div>`

            : `<p class="d-empty">
                ${t(
                  "No available referral discounts.",
                  "هنوز تخفیف قابل استفاده‌ای کسب نکرده‌اید."
                )}
              </p>`
        }

      </section>
    `;
  }

  function renderRewardHistory() {

    const items = summary.milestones
      .filter(item => item.rewardId !== null);

    const discountLabels = {
      available: t("Available", "قابل استفاده"),
      reserved: t("Reserved", "رزرو شده"),
      redeemed: t("Redeemed", "مصرف شده"),
    };

    return `
      <section class="d-box d-sub">

        <h2>
          ${t("Reward history", "تاریخچه پاداش‌ها")}
        </h2>

        ${
          items.length

            ? `<div class="dref-grid">

                ${items.map(item => `
                  <article class="dref-card">

                    <strong>${milestoneTitle(item)}</strong>

                    <small>
                      ${escape(date(item.earnedAt))}
                    </small>

                    ${rewardTags(item)}

                    ${
                      item.quotaStatus === "pending"
                        ? `<small>${t(
                            "AI credits awaiting active subscription",
                            "اعتبار هوش مصنوعی در انتظار اشتراک فعال"
                          )}</small>`
                        : item.quotaStatus === "granted"
                          ? `<small class="dref-success">
                              ${t(
                                "AI credits granted",
                                "اعتبار هوش مصنوعی اعمال شده"
                              )}
                            </small>`
                          : ""
                    }

                    ${
                      item.discountPercent > 0
                        ? `<small>
                            ${t("Discount", "تخفیف")}:
                            ${escape(
                              discountLabels[item.discountStatus] ?? "—"
                            )}
                          </small>`
                        : ""
                    }

                  </article>
                `).join("")}

              </div>`

            : `<p class="d-empty">
                ${t(
                  "No milestone rewards earned yet.",
                  "هنوز پاداش مرحله‌ای دریافت نکرده‌اید."
                )}
              </p>`
        }

      </section>
    `;
  }

  function render() {

    if (!active()) return;

    if (!summary) {
      host.innerHTML = `
        <div class="d-box" role="status">
          <p>${busy
            ? t("Loading…", "در حال دریافت اطلاعات…")
            : escape(message)}</p>

          ${busy ? "" : button("refresh", t("Try again", "تلاش مجدد"))}
        </div>
      `;

      return;
    }

    const stats = summary.statistics;

    const link = invitationLink();

    host.innerHTML = `
      <div class="d-box">

        <div class="d-line">
          <h2>${t("Invite friends", "معرفی دوستان")}</h2>
          ${button("refresh", t("Refresh", "به‌روزرسانی"), true)}
        </div>

        ${
          !summary.isActive

            ? `<p>${t(
                "The referral program is currently inactive.",
                "برنامه معرفی دوستان فعلاً غیرفعال است."
              )}</p>`

            : `
              <p>${t(
                "Reach referral milestones to earn AI credits and subscription discounts.",
                "با رسیدن به مراحل معرفی موفق، اعتبار هوش مصنوعی و تخفیف خرید اشتراک دریافت کنید."
              )}</p>

              ${
                summary.code

                  ? `
                    <div class="d-fields dref-fields">

                      <label>
                        ${t("Your referral code", "کد معرفی شما")}
                        <input
                          data-ref-code
                          readonly
                          dir="ltr"
                          value="${escape(summary.code)}"
                        >
                      </label>

                      ${button("copy-code", t("Copy code", "کپی کد"))}

                      <label>
                        ${t("Invitation link", "لینک دعوت")}
                        <input
                          data-ref-link
                          readonly
                          dir="ltr"
                          value="${escape(link)}"
                        >
                      </label>

                      ${button("copy-link", t("Copy link", "کپی لینک"))}

                    </div>
                  `

                  : button(
                      "generate",
                      t("Get my referral code", "دریافت کد معرفی")
                    )
              }
            `
        }

        <p role="status" data-ref-status>${escape(message)}</p>

      </div>

      <div class="d-grid d-sub dref-stats">

        <section class="d-box">
          <h3>${t("Total referrals", "تعداد معرفی‌ها")}</h3>
          <h2>${n(stats.total)}</h2>
        </section>

        <section class="d-box">
          <h3>${t("Awaiting purchase", "در انتظار خرید")}</h3>
          <h2>${n(stats.pending)}</h2>
        </section>

        <section class="d-box">
          <h3>${t("Successful referrals", "معرفی‌های موفق")}</h3>
          <h2>${n(stats.successful)}</h2>
        </section>

      </div>


      ${renderProgress()}

      ${renderMilestones()}

      ${renderDiscounts()}

      <div class="d-grid d-sub">

        <section class="d-box">
          <h3>
            ${t("Pending AI credits", "اعتبارهای محفوظ هوش مصنوعی")}
          </h3>

          ${quotaRows(summary.pendingRewards)}

          <p>
            ${t(
              "Pending credits are granted when you have an active subscription.",
              "اعتبارهای محفوظ پس از فعال شدن اشتراک اعمال می‌شوند."
            )}
          </p>
        </section>

        <section class="d-box">
          <h3>
            ${t("Total granted credits", "مجموع اعتبارهای دریافت‌شده")}
          </h3>

          ${quotaRows(summary.earnedRewards)}
        </section>

      </div>

      ${renderRewardHistory()}

      <section class="d-box d-sub">

        <h2>${t("Referral history", "تاریخچه معرفی دوستان")}</h2>

        ${
          history?.items.length

            ? history.items.map(item => `
                <div class="d-row">

                  <div>
                    <strong>${statuses[item.status]}</strong>
                    <small>${escape(date(item.registeredAt))}</small>
                  </div>


                  <div>
                    ${
                      item.qualifiedAt
                        ? `<small>
                            ${t("Purchase date", "تاریخ خرید")}:
                            ${escape(date(item.qualifiedAt))}
                          </small>`
                        : ""
                    }
                  </div>

                </div>
              `).join("")

            : `<p class="d-empty">${t(
                "No referrals yet.",
                "هنوز معرفی ثبت نشده است."
              )}</p>`
        }

        ${
          history && history.lastPage > 1

            ? `
              <div class="d-line d-sub">

                ${button(
                  "previous",
                  t("Previous", "قبلی"),
                  true,
                  history.currentPage <= 1
                )}

                <small>
                  ${n(history.currentPage)} / ${n(history.lastPage)}
                </small>

                ${button(
                  "next",
                  t("Next", "بعدی"),
                  true,
                  history.currentPage >= history.lastPage
                )}

              </div>
            `

            : ""
        }

      </section>
    `;
  }

  async function load(page = 1) {
    if (!active() || busy) return;

    busy = true;
    message = "";

    render();

    try {
      const [nextSummary, nextHistory] = await Promise.all([
        getClientReferral(signal),
        listClientReferrals(page, signal),
      ]);

      if (!active()) return;

      summary = nextSummary;
      history = nextHistory;

    } catch (error) {

      handleError(error);

    } finally {

      busy = false;

      render();
    }
  }

  async function generate() {
    if (
      !active() ||
      busy ||
      !summary?.isActive ||
      summary.code
    ) return;

    busy = true;

    message = t("Please wait…", "لطفاً صبر کنید…");

    render();

    try {
      const code = await createClientReferralCode(signal);

      if (!active()) return;

      summary = { ...summary, code };

      message = t(
        "Your referral code is ready.",
        "کد معرفی شما آماده است."
      );

    } catch (error) {

      handleError(error);

    } finally {

      busy = false;

      render();
    }
  }

  async function copyValue(kind) {
    const input = host.querySelector(
      kind === "code" ? "[data-ref-code]" : "[data-ref-link]"
    );

    if (!input || !active()) return;

    try {

      await navigator.clipboard.writeText(input.value);

      message = t("Copied.", "کپی شد.");

    } catch {

      if (!active()) return;

      input.focus();

      input.select();

      message = t(
        "Select and copy the text manually.",
        "متن را به‌صورت دستی کپی کنید."
      );
    }

    if (!active()) return;

    const status = host.querySelector("[data-ref-status]");

    if (status) status.textContent = message;
  }

  host.addEventListener("click", event => {

    const target = event.target.closest("[data-ref-action]");

    if (!target || !active() || busy) return;

    switch (target.dataset.refAction) {

      case "generate":
        void generate();
        break;

      case "refresh":
        void load(history?.currentPage ?? 1);
        break;

      case "copy-code":
        void copyValue("code");
        break;

      case "copy-link":
        void copyValue("link");
        break;

      case "previous":
        if (history?.currentPage > 1) {
          void load(history.currentPage - 1);
        }
        break;

      case "next":
        if (history && history.currentPage < history.lastPage) {
          void load(history.currentPage + 1);
        }
        break;
    }

  }, { signal });

  void load();

  return () => {
    controller.abort();

    parentSignal?.removeEventListener("abort", abort);
  };
}