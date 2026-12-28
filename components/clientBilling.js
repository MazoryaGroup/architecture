import {
  billingUuid,
  checkoutHref,
  getSubscriptionPlans,
  getCurrentSubscription,
  getSubscriptionOrders,
  getSubscriptionOrder,
  createSubscriptionOrder,
  startSubscriptionPayment,
} from "../code/billingApi.js";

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
          "An active subscription or open order already exists. Refresh the page.",
          "اشتراک فعال یا سفارش باز وجود دارد. اطلاعات را بروزرسانی کنید.",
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

                  <div class="dbill-price">
                    ${
                      plan.type === "trial"
                        ? t("Free", "رایگان")
                        : escape(money(plan.price_toman))
                    }
                  </div>

                  <p class="dbill-muted">
                    ${number.format(plan.duration_days)}
                    ${t("days", "روز")}
                  </p>

                  ${quotaRows(plan.limits)}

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
                            : t("Create order", "ثبت سفارش اشتراک"),
                          busy ||
                            active ||
                            Boolean(openOrder) ||
                            !plan.purchasable,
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
          ${escape(statuses[order.status])}
        </span>

        <h2>${escape(title)}</h2>

        <div class="dbill-price">
          ${escape(money(order.price_toman))}
        </div>

        <p>
          ${number.format(order.duration_days)}
          ${t("days", "روز")}
        </p>

        ${quotaRows(order.limits)}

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
                  "پرداخت تأیید شد و اشتراک شما فعال است.",
                )}
              </p>

              ${link(
                "#/dashboard/invoices",
                t("View invoices", "مشاهده فاکتورها"),
              )}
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
        ] = await Promise.all([
          getSubscriptionPlans(locale, localSignal),
          getCurrentSubscription(locale, localSignal),
          getSubscriptionOrders({
            lang: locale,
            signal: localSignal,
          }),
        ]);

        if (!alive()) return;

        plans = available;
        subscription = current.subscription;
        active = current.has_active_subscription;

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
      active ||
      openOrder ||
      !plan ||
      !plan.purchasable
    ) return;

    busy = true;
    error = "";
    notice = "";

    draw();

    try {
      let key = requestKeys.get(plan.id);

      if (!key) {
        key = crypto.randomUUID();
        requestKeys.set(plan.id, key);
      }

      const created = await createSubscriptionOrder(
        plan.id,
        key,
        localSignal,
      );

      if (!alive()) return;

      requestKeys.delete(plan.id);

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