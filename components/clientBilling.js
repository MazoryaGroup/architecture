import {
  billingUuid,
  checkoutHref,
  getSubscriptionPlans,
  getCurrentSubscription,
  getSubscriptionOrders,
  getSubscriptionOrder,
  createSubscriptionOrder,
  startSubscriptionPayment,
  referralDiscountQuote,
} from "../code/billingApi.js";

import { getClientReferral } from "../code/referralApi.js";

import "../css/clientBilling.css";

const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);

const operations = [
  "analysis",
  "image",
  "panorama",
];

const openStatuses = [
  "pending",
  "payment_review",
];

export function mountClientBilling(
  root,
  { lang = "en", tab = "pricing", signal } = {},
) {
  const fa = lang === "fa";
  const locale = fa ? "fa" : "en";

  const t = (en, persian) => fa ? persian : en;

  const controller = new AbortController();
  const localSignal = controller.signal;

  const stop = () => controller.abort();

  if (signal?.aborted) {
    stop();
    return stop;
  }

  signal?.addEventListener("abort", stop, {
    once: true,
    signal: localSignal,
  });

  const alive = () =>
    !localSignal.aborted && root.isConnected;

  const number = new Intl.NumberFormat(
    fa ? "fa-IR" : "en-US",
  );

  const date = new Intl.DateTimeFormat(
    fa ? "fa-IR-u-ca-persian" : "en-GB",
    {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Tehran",
    },
  );

  const money = value =>
    `${number.format(value)} ${t("Toman", "تومان")}`;

  const formatDate = value =>
    value ? date.format(new Date(value)) : "—";

  const labels = {
    analysis: t("AI analysis", "تحلیل هوش مصنوعی"),
    image: t("Design images", "تصاویر طراحی"),
    panorama: t("360° panoramas", "پانوراما ۳۶۰ درجه"),
  };

  const statuses = {
    pending: t("Pending payment", "در انتظار پرداخت"),
    paid: t("Paid", "پرداخت‌شده"),
    cancelled: t("Cancelled", "لغوشده"),
    expired: t("Expired", "منقضی‌شده"),
    payment_review: t("Under review", "در حال بررسی پرداخت"),
  };

  let loading = true;
  let busy = false;
  let error = "";
  let notice = "";

  let plans = [];
  let subscription = null;
  let active = false;
  let order = null;
  let openOrder = null;

  let discounts = [];

  let selectedDiscountId = null;

  // Retain the same idempotency key for retries during this view.
  const requestKeys = new Map();

  function errorMessage(exception) {
    switch (exception?.status) {
      case 401:
        return t(
          "Please sign in again.",
          "لطفاً دوباره وارد حساب شوید.",
        );

      case 403:
      case 404:
        return t(
          "This resource is unavailable.",
          "دسترسی به این اطلاعات امکان‌پذیر نیست.",
        );

      case 409:
        return t(
          "Your subscription or order status has changed. Refresh the page.",
          "وضعیت اشتراک یا سفارش تغییر کرده است. اطلاعات را به‌روزرسانی کنید.",
        );

      case 422:
        return exception?.errors?.referral_reward_id
          ? t(
              "The selected discount is unavailable. Refresh and try again.",
              "تخفیف انتخاب‌شده در دسترس نیست. اطلاعات را بروزرسانی کنید."
            )
          : t(
              "Check the order details and try again.",
              "اطلاعات سفارش را بررسی کنید و دوباره تلاش کنید."
            );

      case 429:
        return t(
          "Please try again shortly.",
          "لطفاً کمی بعد دوباره تلاش کنید.",
        );

      default:
        return t(
          "The request could not be completed. Check the status before retrying.",
          "درخواست انجام نشد. قبل از تلاش مجدد، وضعیت را بررسی کنید.",
        );
    }
  }

  const button = (action, title, disabled = false) => `
    <button
      type="button"
      class="dbill-button"
      data-billing-action="${escape(action)}"
      ${disabled ? "disabled" : ""}
    >
      ${escape(title)}
    </button>
  `;

  const link = (href, title) => `
    <a class="dbill-link" href="${escape(href)}">
      ${escape(title)}
    </a>
  `;

  function quotaRows(value, withRemaining = false) {
    return `
      <div class="dbill-quotas">
        ${operations.map(key => `
          <div>
            <span>${escape(labels[key])}</span>

            <strong>
              <bdi>
                ${
                  withRemaining
                    ? `${number.format(value[key].remaining)} / ${number.format(value[key].limit)}`
                    : number.format(value[key])
                }
              </bdi>
            </strong>
          </div>
        `).join("")}
      </div>
    `;
  }

  /* =============================================
     PRICING
  ============================================= */

  function chosenDiscount() {
    if (openOrder) return null;

    return discounts.find(
      item => item.rewardId === selectedDiscountId
    ) ?? null;
  }

  function planQuote(plan) {
    const selected = chosenDiscount();

    if (!selected || plan.type !== "paid") {
      return null;
    }

    return referralDiscountQuote(
      plan.price_toman,
      selected.discountPercent
    );
  }

  function discountApplicable(plan) {
    const quote = planQuote(plan);

    return !quote || (
      quote.discount_toman > 0 &&
      quote.price_toman > 0
    );
  }

  function discountSelection() {
    if (
      openOrder ||
      !discounts.length
    ) return "";

    return `
      <section class="d-box dbill-referral-discount">

        <h2>
          ${t("Referral discount", "تخفیف معرفی دوستان")}
        </h2>

        <label for="dbill-referral-discount">
          ${t("Choose a discount", "انتخاب تخفیف")}
        </label>

        <select
          id="dbill-referral-discount"
          data-billing-discount
          ${busy ? "disabled" : ""}
        >
          <option value="">
            ${t("Without discount", "بدون تخفیف")}
          </option>

          ${discounts.map(item => `
            <option
              value="${item.rewardId}"
              ${selectedDiscountId === item.rewardId ? "selected" : ""}
            >
              ${escape(fa ? item.titleFa : item.titleEn)}
              — ${number.format(item.discountPercent)}%
            </option>
          `).join("")}
        </select>

        <p class="dbill-muted">
          ${t(
            "Only one reward can be used per order.",
            "در هر سفارش فقط یک تخفیف قابل استفاده است."
          )}
        </p>

      </section>
    `;
  }

  function renderPlanPrice(plan) {
    if (plan.type === "trial") {
      return `
        <div class="dbill-price">
          ${t("Free", "رایگان")}
        </div>
      `;
    }

    const quote = planQuote(plan);

    if (!quote) {
      return `
        <div class="dbill-price">
          ${escape(money(plan.price_toman))}
        </div>
      `;
    }

    if (!discountApplicable(plan)) {
      return `
        <div class="dbill-price">
          ${escape(money(plan.price_toman))}
        </div>

        <small class="dbill-error">
          ${t(
            "Selected discount is not applicable to this plan.",
            "تخفیف انتخاب‌شده برای این پلن قابل استفاده نیست."
          )}
        </small>
      `;
    }

    return `
      <div class="dbill-price-breakdown">

        <del>
          ${escape(money(quote.original_price_toman))}
        </del>

        <span class="dbill-discount-value">
          ${number.format(chosenDiscount().discountPercent)}%
          ${t("discount", "تخفیف")}
        </span>

        <div class="dbill-price">
          ${escape(money(quote.price_toman))}
        </div>

        <small class="dbill-muted">
          ${t(
            "Final price is confirmed when creating the order.",
            "مبلغ نهایی هنگام ثبت سفارش تأیید می‌شود."
          )}
        </small>

      </div>
    `;
  }

  function replacementPreview(plan) {

    if (
      !active ||
      !subscription ||
      openOrder ||
      plan.type !== "paid"
    ) return "";

    const estimated = Object.fromEntries(
      operations.map(key => [
        key,
        plan.limits[key] +
          subscription.quotas[key].remaining,
      ])
    );

    return `
      <div class="dbill-replacement-preview">

        <strong>
          ${t(
            "Estimated allowance after transfer",
            "سهمیه تقریبی پس از انتقال"
          )}
        </strong>

        ${quotaRows(estimated)}

      </div>
    `;
  }

  function pricingContent() {

    return `
      <section class="d-box dbill-current">

        <h2>${t("Your subscription", "اشتراک شما")}</h2>

        ${
          active && subscription

            ? `
              <div class="dbill-price">
                ${escape(subscription.title)}
              </div>

              <p>
                ${t("Expires on", "تاریخ پایان")}:
                ${escape(formatDate(subscription.expires_at))}
              </p>

              ${quotaRows(subscription.quotas, true)}

              <p class="dbill-muted">
                ${t(
                  "Remaining / total allowance",
                  "سهمیه باقی‌مانده / سهمیه کل",
                )}
              </p>
            `

            : `
              <p>
                ${t(
                  "You do not have an active subscription.",
                  "در حال حاضر اشتراک فعالی ندارید.",
                )}
              </p>
            `
        }

      </section>

      ${
        openOrder
          ? `
            <section class="d-box dbill-open">

              <strong>
                ${t("You have an open order.", "یک سفارش باز دارید.")}
              </strong>

              ${link(
                checkoutHref(openOrder.id),
                t("View order", "مشاهده سفارش"),
              )}

            </section>
          `
          : ""
      }

      ${
        active && subscription && !openOrder
          ? `
            <section class="d-box dbill-replacement-notice">

              <h2>
                ${t(
                  "Change or renew your subscription",
                  "تغییر یا تمدید اشتراک"
                )}
              </h2>

              <p>
                ${t(
                  "You can purchase any paid plan without waiting for your current subscription to expire.",
                  "بدون انتظار برای پایان اشتراک فعلی، می‌توانید هر پلن پولی را خریداری کنید."
                )}
              </p>

              <p>
                ${t(
                  "Eligible remaining credits are transferred when the new subscription is activated. Payment must be verified before the current subscription expires.",
                  "سهمیه معتبر باقی‌مانده هنگام فعال‌سازی به اشتراک جدید منتقل می‌شود، مشروط به تأیید پرداخت پیش از انقضای اشتراک فعلی."
                )}
              </p>

              <p class="dbill-muted">
                ${t(
                  "The full new plan price applies, less any selected discount. The new subscription starts a new term; remaining subscription days are not transferred.",
                  "مبلغ کامل پلن جدید پس از اعمال تخفیف پرداخت می‌شود. مدت اشتراک جدید از زمان فعال‌سازی شروع شده و روزهای باقی‌مانده قبلی منتقل نمی‌شوند."
                )}
              </p>

            </section>
          `
          : ""
      }

      ${discountSelection()}

      ${
        plans.length

          ? `
            <div class="dbill-plans">
              ${plans.map(plan => `
                <section class="d-box dbill-plan">

                  <h2>${escape(plan.title)}</h2>

                  ${
                    plan.description
                      ? `<p>${escape(plan.description)}</p>`
                      : ""
                  }

                  ${renderPlanPrice(plan)}

                  <p class="dbill-muted">
                    ${number.format(plan.duration_days)}
                    ${t("days", "روز")}
                  </p>

                  ${quotaRows(plan.limits)}

                  ${replacementPreview(plan)}

                  ${
                    plan.type === "trial"

                      ? `<p class="dbill-muted">
                          ${t(
                            "Available to eligible new clients.",
                            "ویژه مشتریان جدید واجد شرایط.",
                          )}
                        </p>`

                      : button(
                          "plan:" + plan.id,
                          busy
                            ? t("Please wait…", "لطفاً صبر کنید…")
                            : active
                              ? t("Change subscription", "تغییر اشتراک")
                              : t("Create order", "ثبت سفارش اشتراک"),
                          busy ||
                            Boolean(openOrder) ||
                            !plan.purchasable ||
                            !discountApplicable(plan),
                        )
                  }

                </section>
              `).join("")}
            </div>
          `

          : `<section class="d-box">
              ${t(
                "No subscription plans are available.",
                "هنوز پلن اشتراکی منتشر نشده است.",
              )}
            </section>`
      }

      <div class="dbill-nav">
        ${link(
          "#/dashboard/transactions",
          t("Transactions", "تراکنش‌ها"),
        )}

        ${link(
          "#/dashboard/invoices",
          t("Invoices", "فاکتورها"),
        )}
      </div>
    `;
  }

  /* =============================================
     CHECKOUT
  ============================================= */

  function replacementDetails() {

    if (order.replaces_subscription_id === null) {
      return "";
    }

    if (order.status === "paid") {

      const combined = Object.fromEntries(
        operations.map(key => [
          key,
          order.limits[key] + order.carryover[key],
        ])
      );

      return `
        <div class="dbill-replacement-details">

          <h3>
            ${t(
              "Transferred allowance",
              "سهمیه منتقل‌شده"
            )}
          </h3>

          ${quotaRows(order.carryover)}

          <h3>
            ${t(
              "Total allowance at activation",
              "مجموع سهمیه در زمان فعال‌سازی"
            )}
          </h3>

          ${quotaRows(combined)}

        </div>
      `;
    }

    if (!openStatuses.includes(order.status)) {
      return "";
    }

    return `
      <div class="dbill-replacement-details">

        <h3>
          ${t(
            "Subscription replacement",
            "جایگزینی اشتراک"
          )}
        </h3>

        <p>
          ${t(
            "Eligible remaining credits will be added to the new plan when activation completes. The final transferred amounts will be shown here.",
            "سهمیه معتبر باقی‌مانده هنگام فعال‌سازی به پلن جدید اضافه می‌شود. مقدار نهایی انتقال در همین بخش نمایش داده خواهد شد."
          )}
        </p>

        <p class="dbill-muted">
          ${t(
            "A new subscription term begins at activation.",
            "مدت اشتراک جدید از زمان فعال‌سازی آغاز می‌شود."
          )}
        </p>

      </div>
    `;
  }

  function checkoutContent() {
    if (!order) {
      return `
        <section class="d-box">

          <h2>${t("Checkout", "تکمیل خرید")}</h2>

          <p>
            ${t(
              "No open order was found.",
              "سفارش بازی پیدا نشد.",
            )}
          </p>

          ${link(
            "#/dashboard/pricing",
            t("View subscription plans", "مشاهده پلن‌های اشتراک"),
          )}

        </section>
      `;
    }

    const title = fa ? order.title_fa : order.title_en;

    const verifiedWaiting =
      openStatuses.includes(order.status) &&
      order.payment?.status === "verified";

    const payable =
      order.status === "pending" &&
      Date.parse(order.expires_at) > Date.now() &&
      (
        !order.payment ||
        order.payment.status === "pending"
      );

    return `
      <section class="d-box dbill-checkout">

        <span class="dbill-status" data-status="${escape(order.status)}">
          ${escape(
            verifiedWaiting
              ? t("Activation pending", "در انتظار فعال‌سازی")
              : statuses[order.status]
          )}
        </span>

        <h2>${escape(title)}</h2>


        ${
          order.discount_percent > 0

            ? `<div class="dbill-discount-summary">

                <div>
                  <span>
                    ${t("Original price", "قیمت اولیه")}
                  </span>

                  <del>
                    ${escape(money(order.original_price_toman))}
                  </del>
                </div>

                <div class="dbill-discount-value">
                  <span>
                    ${t("Referral discount", "تخفیف معرفی")}
                    (${number.format(order.discount_percent)}%)
                  </span>

                  <strong>
                    −${escape(money(order.discount_toman))}
                  </strong>
                </div>

                <div class="dbill-final-price">

                  <strong>
                    ${
                      order.payment?.status === "verified"
                        ? t("Paid amount", "مبلغ پرداخت‌شده")
                        : t("Amount payable", "مبلغ قابل پرداخت")
                    }
                  </strong>

                  <span class="dbill-price">
                    ${escape(money(order.price_toman))}
                  </span>

                </div>

              </div>`

            : `<div class="dbill-price">
                ${escape(money(order.price_toman))}
              </div>`
        }

        <p>
          ${number.format(order.duration_days)}
          ${t("days", "روز")}
        </p>

        ${quotaRows(order.limits)}

        ${replacementDetails()}

        <div class="dbill-details">

          <p>
            ${t("Order ID", "شناسه سفارش")}:
            <bdi>${escape(order.id)}</bdi>
          </p>

          <p>
            ${t("Order expires", "مهلت سفارش")}:
            ${escape(formatDate(order.expires_at))}
          </p>

          ${
            order.payment?.mode === "sandbox"

              ? `<p class="dbill-sandbox">
                  ${t(
                    "Sandbox payment — no real charge.",
                    "پرداخت آزمایشی؛ بدون برداشت واقعی.",
                  )}
                </p>`

              : ""
          }

          ${
            order.payment?.status === "verified" &&
            order.payment.ref_id

              ? `<p>
                  ${t("Payment reference", "شماره پیگیری")}:
                  <bdi>${escape(order.payment.ref_id)}</bdi>
                </p>`

              : ""
          }

        </div>

        ${
          order.status === "paid"

            ? `
              <p class="dbill-success" role="status">
                ${t(
                  "Payment verified. Your subscription has been activated.",
                  "پرداخت تأیید شد و اشتراک این سفارش فعال شد.",
                )}
              </p>

              ${link(
                "#/dashboard/invoices",
                t("View invoices", "مشاهده فاکتورها"),
              )}
            `

            : verifiedWaiting

              ? `
                <div class="dbill-activation-waiting" role="status">

                  <strong>
                    ${t(
                      "Payment verified",
                      "پرداخت تأیید شده است"
                    )}
                  </strong>

                  <p>
                    ${t(
                      "Activation is pending settlement or review. Please refresh the status shortly. Do not pay again.",
                      "فعال‌سازی در انتظار تسویه پردازش‌ها یا بررسی است. کمی بعد وضعیت را به‌روزرسانی کنید. نیازی به پرداخت مجدد نیست."
                    )}
                  </p>

                </div>
              `

              : payable

              ? button(
                  "pay",
                  busy
                    ? t("Please wait…", "لطفاً صبر کنید…")
                    : t("Pay with Zarinpal", "پرداخت از طریق زرین‌پال"),
                  busy,
                )

              : `
                <p class="dbill-muted">
                  ${t(
                    "Check the latest order status. Do not make a duplicate payment.",
                    "آخرین وضعیت سفارش را بررسی کنید و پرداخت تکراری انجام ندهید.",
                  )}
                </p>
              `
        }

        <div class="dbill-nav">

          ${button(
            "refresh",
            t("Refresh status", "بروزرسانی وضعیت"),
            busy,
          )}

          ${link(
            "#/dashboard/transactions",
            t("Transactions", "تراکنش‌ها"),
          )}

          ${link(
            "#/dashboard/pricing",
            t("Subscription plans", "پلن‌های اشتراک"),
          )}

        </div>

      </section>
    `;
  }

  /* =============================================
     RENDER
  ============================================= */

  function draw() {
    if (!alive()) return;

    root.innerHTML = `
      <div class="dbill" dir="${fa ? "rtl" : "ltr"}">

        ${
          loading

            ? `<section class="d-box" role="status">
                ${t("Loading…", "در حال دریافت اطلاعات…")}
              </section>`

            : tab === "pricing"
              ? pricingContent()
              : checkoutContent()
        }

        ${
          error
            ? `<p class="dbill-error" role="alert">
                ${escape(error)}
              </p>`
            : ""
        }

        ${
          notice
            ? `<p role="status">
                ${escape(notice)}
              </p>`
            : ""
        }

        ${
          !loading && error
            ? button(
                "refresh",
                t("Refresh", "بروزرسانی"),
                busy,
              )
            : ""
        }

      </div>
    `;
  }

  /* =============================================
     LOAD API DATA
  ============================================= */

  async function load() {
    if (!alive() || busy) return;

    loading = true;
    error = "";
    notice = "";

    draw();

    try {
      if (tab === "pricing") {

        const [
          available,
          current,
          history,
          referral,
        ] = await Promise.all([
          getSubscriptionPlans(locale, localSignal),
          getCurrentSubscription(locale, localSignal),
          getSubscriptionOrders({
            lang: locale,
            signal: localSignal,
          }),

          getClientReferral(localSignal),
        ]);

        if (!alive()) return;

        plans = available;
        subscription = current.subscription;
        active = current.has_active_subscription;

        discounts = referral.availableDiscounts;

        if (
          !discounts.some(
            item => item.rewardId === selectedDiscountId
          )
        ) {
          selectedDiscountId = null;
        }

        openOrder = history.items.find(
          item => openStatuses.includes(item.status),
        ) ?? null;

      } else {

        const params = new URLSearchParams(
          location.hash.split("?")[1] || "",
        );

        const ids = params.getAll("order_id");

        if (ids.length > 0) {

          const id = ids.length === 1
            ? billingUuid(ids[0])
            : null;

          if (!id) {
            throw new TypeError("Invalid order ID.");
          }

          order = await getSubscriptionOrder(
            id,
            localSignal,
          );

        } else {

          const history = await getSubscriptionOrders({
            lang: locale,
            signal: localSignal,
          });

          order = history.items.find(
            item => openStatuses.includes(item.status),
          ) ?? null;
        }
      }

    } catch (exception) {

      if (!alive()) return;

      // Do not show stale pricing or order data after a failed reload.
      plans = [];
      subscription = null;
      active = false;
      order = null;
      openOrder = null;
      discounts = [];
      selectedDiscountId = null;

      error = errorMessage(exception);

    } finally {

      loading = false;
      draw();
    }
  }

  /* =============================================
     MUTATIONS
  ============================================= */

  async function createOrder(planId) {
    const plan = plans.find(item => item.id === planId);

    if (
      loading ||
      busy ||
      openOrder ||
      !plan ||
      !plan.purchasable ||
      !discountApplicable(plan)
    ) return;

    if (active && subscription) {

      const quote = planQuote(plan);

      const confirmed = window.confirm([
        t(
          "Confirm subscription change",
          "تأیید تغییر اشتراک"
        ),

        `${t("Current plan", "اشتراک فعلی")}: ${subscription.title}`,

        `${t("New plan", "اشتراک جدید")}: ${plan.title}`,

        `${t("Price", "مبلغ")}: ${money(
          quote?.price_toman ?? plan.price_toman
        )}`,

        t(
          "Your current subscription will only be replaced after successful payment and settlement of existing AI requests. Eligible remaining credits will be transferred, but unused subscription days will not.",
          "اشتراک فعلی فقط پس از پرداخت موفق و تسویه درخواست‌های قبلی هوش مصنوعی جایگزین می‌شود. سهمیه معتبر باقی‌مانده منتقل می‌شود، اما روزهای باقی‌مانده منتقل نمی‌شوند."
        ),

      ].join("\n\n"));

      if (!confirmed) return;
    }

    const rewardId = chosenDiscount()?.rewardId ?? null;

    const requestMapKey =
      `${plan.id}:${rewardId ?? "none"}`;

    busy = true;
    error = "";
    notice = "";

    draw();

    try {
      let key = requestKeys.get(requestMapKey);

      if (!key) {
        key = crypto.randomUUID();
        requestKeys.set(requestMapKey, key);
      }

      const created = await createSubscriptionOrder(
        plan.id,
        key,
        localSignal,
        rewardId,
      );

      if (!alive()) return;

      requestKeys.delete(requestMapKey);

      location.hash = checkoutHref(created.id);

    } catch (exception) {

      if (alive()) {
        error = errorMessage(exception);
      }

    } finally {

      busy = false;
      draw();
    }
  }

  async function pay() {
    if (
      busy ||
      loading ||
      !order ||
      order.status !== "pending" ||
      Date.parse(order.expires_at) <= Date.now() ||
      (
        order.payment &&
        order.payment.status !== "pending"
      )
    ) return;

    busy = true;
    error = "";
    notice = "";

    draw();

    try {
      const result = await startSubscriptionPayment(
        order.id,
        localSignal,
      );

      if (!alive()) return;

      order = result.order;

      if (result.paymentUrl) {

        location.assign(result.paymentUrl);

        return;
      }

      notice = t(
        "Check the latest payment status.",
        "آخرین وضعیت پرداخت را بررسی کنید.",
      );

    } catch (exception) {

      if (alive()) {
        error = errorMessage(exception);
      }

    } finally {

      busy = false;
      draw();
    }
  }

  /* =============================================
     EVENTS
  ============================================= */

  root.addEventListener("change", event => {

    const select = event.target.closest(
      "[data-billing-discount]"
    );

    if (
      !select ||
      !root.contains(select) ||
      !alive() ||
      busy ||
      loading
    ) return;

    const id = select.value === ""
      ? null
      : Number(select.value);

    selectedDiscountId = discounts.some(
      item => item.rewardId === id
    ) ? id : null;

    draw();

    root.querySelector(
      "[data-billing-discount]"
    )?.focus({ preventScroll: true });

  }, {
    signal: localSignal,
  });

  root.addEventListener("click", event => {


    const button = event.target.closest(
      "[data-billing-action]",
    );

    if (
      !button ||
      !root.contains(button) ||
      button.disabled ||
      busy ||
      loading
    ) return;

    const action = button.dataset.billingAction;

    if (action === "refresh") {

      load();

    } else if (action === "pay") {

      pay();

    } else if (action.startsWith("plan:")) {

      createOrder(Number(action.slice(5)));
    }

  }, {
    signal: localSignal,
  });

  load();

  return stop;
}