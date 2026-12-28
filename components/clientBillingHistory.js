import {
  checkoutHref,
  getSubscriptionOrders,
  getSubscriptionInvoices,
  getSubscriptionInvoice,
  downloadSubscriptionInvoice,
} from "../code/billingApi.js";

import {
  savePrivateDownload,
} from "../code/projectFilesApi.js";

import "../css/clientBilling.css";

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);

export function mountClientBillingHistory(
  root,
  { lang = "en", tab = "transactions", signal } = {},
) {

  const fa = lang === "fa";
  const locale = fa ? "fa" : "en";
  const invoices = tab === "invoices";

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
    number.format(value) + " " + t("Toman", "تومان");

  const formatDate = value =>
    value ? date.format(new Date(value)) : "—";

  const statuses = {
    pending: t("Pending", "در انتظار پرداخت"),
    paid: t("Paid", "پرداخت‌شده"),
    cancelled: t("Cancelled", "لغوشده"),
    expired: t("Expired", "منقضی‌شده"),
    payment_review: t("Under review", "در حال بررسی"),
  };

  let items = [];
  let page = 1;
  let lastPage = 1;
  let requestedPage = 1;

  let loading = true;
  let busy = false;
  let error = "";
  let feedback = "";

  let detail = null;

  const button = (
    action,
    title,
    disabled = false,
  ) => `
    <button
      type="button"
      class="dbill-button"
      data-history-action="${esc(action)}"
      ${disabled ? "disabled" : ""}
    >
      ${esc(title)}
    </button>
  `;

  /* =============================================
     TRANSACTIONS
  ============================================= */

  function transactionsContent() {

    return items.map(order => `
      <article class="dbill-history-row">

        <div class="dbill-history-main">

          <span
            class="dbill-status"
            data-status="${esc(order.status)}"
          >
            ${esc(statuses[order.status])}
          </span>

          <h3>
            ${esc(fa ? order.title_fa : order.title_en)}
          </h3>

          <p class="dbill-muted">
            ${esc(formatDate(order.created_at))}
          </p>

          ${
            order.payment?.mode === "sandbox"
              ? `<span class="dbill-mode">
                  ${t("Sandbox", "آزمایشی")}
                </span>`
              : ""
          }

          ${
            order.payment?.status === "verified" &&
            order.payment.ref_id

              ? `<p>
                  ${t("Reference", "شماره پیگیری")}:
                  <bdi>${esc(order.payment.ref_id)}</bdi>
                </p>`

              : ""
          }

        </div>

        <div class="dbill-history-actions">

          <strong>
            ${esc(money(order.price_toman))}
          </strong>

          <a
            class="dbill-link"
            href="${checkoutHref(order.id)}"
          >
            ${t("View order", "جزئیات سفارش")}
          </a>

        </div>

      </article>
    `).join("");
  }

  /* =============================================
     INVOICES
  ============================================= */

  function invoicesContent() {

    return items.map(invoice => `
      <article class="dbill-history-row">

        <div class="dbill-history-main">

          <h3>${esc(invoice.title)}</h3>

          <p>
            <bdi>${esc(invoice.invoice_number)}</bdi>
          </p>

          <p class="dbill-muted">
            ${esc(formatDate(invoice.issued_at))}
          </p>

          ${
            invoice.is_sandbox
              ? `<span class="dbill-mode">
                  ${t("Sandbox receipt", "رسید آزمایشی")}
                </span>`
              : ""
          }

        </div>

        <div class="dbill-history-actions">

          <strong>
            ${esc(money(invoice.price_toman))}
          </strong>

          ${button(
            "details:" + invoice.id,
            t("View invoice", "مشاهده فاکتور"),
            busy,
          )}

          ${button(
            "pdf:" + invoice.id,
            t("Download PDF", "دانلود PDF"),
            busy,
          )}

        </div>

      </article>
    `).join("");
  }

  /* =============================================
     INVOICE DETAILS
  ============================================= */

  function invoiceDetail() {

    if (!detail) return "";

    return `
      <section class="d-box dbill-invoice-detail">

        <div class="dbill-nav">

          <h2>
            ${t("Invoice details", "جزئیات فاکتور")}
          </h2>

          ${button(
            "close-detail",
            t("Close", "بستن"),
            busy,
          )}

        </div>

        <h3>${esc(detail.title)}</h3>

        ${
          detail.is_sandbox

            ? `<p class="dbill-sandbox">
                ${t(
                  "Sandbox receipt — no real payment.",
                  "رسید آزمایشی؛ بدون پرداخت واقعی.",
                )}
              </p>`

            : ""
        }

        <div class="dbill-quotas">

          <div>
            <span>${t("Invoice number", "شماره فاکتور")}</span>
            <bdi>${esc(detail.invoice_number)}</bdi>
          </div>

          <div>
            <span>${t("Customer", "مشتری")}</span>
            <strong>${esc(detail.client_name)}</strong>
          </div>

          <div>
            <span>${t("Payment date", "تاریخ پرداخت")}</span>
            <strong>${esc(formatDate(detail.paid_at))}</strong>
          </div>

          <div>
            <span>${t("Subscription starts", "شروع اشتراک")}</span>
            <strong>${esc(formatDate(detail.starts_at))}</strong>
          </div>

          <div>
            <span>${t("Subscription expires", "پایان اشتراک")}</span>
            <strong>${esc(formatDate(detail.expires_at))}</strong>
          </div>

          <div>
            <span>${t("AI Analysis", "تحلیل هوش مصنوعی")}</span>
            <strong>${number.format(detail.limits.analysis)}</strong>
          </div>

          <div>
            <span>${t("Design Images", "تصاویر طراحی")}</span>
            <strong>${number.format(detail.limits.image)}</strong>
          </div>

          <div>
            <span>${t("360° Panoramas", "پانوراما ۳۶۰")}</span>
            <strong>${number.format(detail.limits.panorama)}</strong>
          </div>

          <div>
            <span>${t("Payment Reference", "شماره پیگیری")}</span>
            <bdi>${esc(detail.payment.reference ?? "—")}</bdi>
          </div>

          <div>
            <span>${t("Total paid", "مبلغ پرداخت‌شده")}</span>
            <strong>${esc(money(detail.price_toman))}</strong>
          </div>

        </div>

        ${button(
          "pdf:" + detail.id,
          t("Download PDF", "دانلود PDF"),
          busy,
        )}

      </section>
    `;
  }

  /* =============================================
     PAGINATION
  ============================================= */

  function pagination() {

    if (lastPage <= 1) return "";

    return `
      <nav
        class="dbill-pagination"
        aria-label="${t("Pagination", "صفحه‌بندی")}"
      >

        ${button(
          "previous",
          t("Previous", "قبلی"),
          busy || loading || page <= 1,
        )}

        <span>
          ${number.format(page)} /
          ${number.format(lastPage)}
        </span>

        ${button(
          "next",
          t("Next", "بعدی"),
          busy || loading || page >= lastPage,
        )}

      </nav>
    `;
  }

  /* =============================================
     RENDER
  ============================================= */

  function draw() {

    if (!alive()) return;

    root.innerHTML = `
      <div class="dbill" dir="${fa ? "rtl" : "ltr"}">

        <div class="dbill-nav">

          <a class="dbill-link" href="#/dashboard/pricing">
            ${t("Subscription plans", "پلن‌های اشتراک")}
          </a>

          <a
            class="dbill-link"
            href="#/dashboard/${invoices ? "transactions" : "invoices"}"
          >
            ${
              invoices
                ? t("Transactions", "تراکنش‌ها")
                : t("Invoices", "فاکتورها")
            }
          </a>

        </div>

        ${
          loading

            ? `<div class="d-box" role="status">
                ${t("Loading…", "در حال دریافت اطلاعات…")}
              </div>`

            : items.length

              ? `<section class="d-box">
                  ${
                    invoices
                      ? invoicesContent()
                      : transactionsContent()
                  }
                </section>`

              : !error

                ? `<section class="d-box">
                    ${
                      invoices
                        ? t(
                            "No invoices have been issued.",
                            "هنوز فاکتوری صادر نشده است.",
                          )
                        : t(
                            "No transactions were found.",
                            "هنوز تراکنشی ثبت نشده است.",
                          )
                    }
                  </section>`

                : ""
        }

        ${pagination()}

        ${invoices ? invoiceDetail() : ""}

        ${
          error

            ? `<p role="alert" class="dbill-error">
                ${esc(error)}
              </p>
              ${button(
                "refresh",
                t("Try again", "تلاش مجدد"),
                busy,
              )}`

            : ""
        }

        <p role="status" aria-live="polite">
          ${esc(feedback)}
        </p>

      </div>
    `;
  }

  /* =============================================
     LOAD RECORDS
  ============================================= */

  async function load(targetPage = 1) {

    if (!alive() || busy) return;

    requestedPage = targetPage;

    loading = true;
    error = "";
    feedback = "";
    detail = null;
    items = [];

    draw();

    try {

      const options = {
        lang: locale,
        page: targetPage,
        signal: localSignal,
      };

      const data = invoices

        ? await getSubscriptionInvoices(options)

        : await getSubscriptionOrders(options);

      if (!alive()) return;

      items = data.items;
      page = data.currentPage;
      lastPage = data.lastPage;

    } catch (exception) {

      if (!alive()) return;

      error = t(
        "Unable to load billing records.",
        "دریافت اطلاعات مالی انجام نشد.",
      );

    } finally {

      loading = false;
      draw();
    }
  }

  /* =============================================
     VIEW INVOICE
  ============================================= */

  async function showInvoice(id) {

    if (
      !invoices ||
      busy ||
      loading ||
      !items.some(item => item.id === id)
    ) return;

    busy = true;
    error = "";
    feedback = "";

    draw();

    try {

      const invoice = await getSubscriptionInvoice(
        id,
        locale,
        localSignal,
      );

      if (!alive()) return;

      detail = invoice;

    } catch (exception) {

      if (alive()) {

        error = t(
          "Unable to load invoice.",
          "دریافت جزئیات فاکتور انجام نشد.",
        );
      }

    } finally {

      busy = false;
      draw();
    }
  }

  /* =============================================
     PRIVATE PDF DOWNLOAD
  ============================================= */

  async function downloadInvoice(id) {

    if (!invoices || busy || loading) return;

    const invoice =
      items.find(item => item.id === id) ??
      (detail?.id === id ? detail : null);

    if (!invoice) return;

    busy = true;
    error = "";

    feedback = t(
      "Preparing PDF…",
      "در حال آماده‌سازی PDF…",
    );

    draw();

    try {

      const blob = await downloadSubscriptionInvoice(
        id,
        locale,
        localSignal,
      );

      if (!alive()) return;

      savePrivateDownload(
        blob,
        invoice.invoice_number + ".pdf",
        invoice.id,
      );

      feedback = t(
        "Download started.",
        "دانلود فاکتور آغاز شد.",
      );

    } catch (exception) {

      if (alive()) {

        feedback = "";

        error = t(
          "Unable to download PDF.",
          "دانلود فایل PDF امکان‌پذیر نیست.",
        );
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
      "[data-history-action]",
    );

    if (
      !button ||
      !root.contains(button) ||
      button.disabled ||
      busy ||
      loading
    ) return;

    const action = button.dataset.historyAction;

    if (action === "previous") {

      if (page > 1) load(page - 1);

    } else if (action === "next") {

      if (page < lastPage) load(page + 1);

    } else if (action === "refresh") {

      load(requestedPage);

    } else if (action === "close-detail") {

      detail = null;
      draw();

    } else if (action.startsWith("details:")) {

      showInvoice(action.slice(8));

    } else if (action.startsWith("pdf:")) {

      downloadInvoice(action.slice(4));
    }

  }, {
    signal: localSignal,
  });

  load();

  return stop;
}