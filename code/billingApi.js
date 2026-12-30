import { apiRequest, ApiError } from "./api.js";

const OPERATIONS = ["analysis", "image", "panorama"];

const ORDER_STATUSES = [
  "pending",
  "paid",
  "cancelled",
  "expired",
  "payment_review",
];

const PAYMENT_STATUSES = [
  "created",
  "requesting",
  "pending",
  "verification_pending",
  "verified",
  "failed",
  "cancelled",
  "review",
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const invalid = () =>
  new ApiError("Unexpected billing API response.", 502);

const locale = (lang) => lang === "fa" ? "fa" : "en";

const record = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw invalid();
  }
  return value;
};

const unwrap = (body) => record(body?.data);

function integer(value, min = 0) {
  if (
    typeof value === "string" &&
    /^\d+$/.test(value)
  ) {
    value = Number(value);
  }

  if (!Number.isSafeInteger(value) || value < min) {
    throw invalid();
  }

  return value;
}

function string(value) {
  if (typeof value !== "string") throw invalid();
  return value;
}

function boolean(value) {
  if (typeof value !== "boolean") throw invalid();
  return value;
}

function choice(value, options) {
  if (!options.includes(value)) throw invalid();
  return value;
}

function date(value, nullable = false) {
  if (nullable && value == null) return null;

  if (
    typeof value !== "string" ||
    !Number.isFinite(Date.parse(value))
  ) {
    throw invalid();
  }

  return value;
}

export function billingUuid(value) {
  return typeof value === "string" &&
    UUID_PATTERN.test(value)
      ? value.toLowerCase()
      : null;
}

function requiredUuid(value) {
  const id = billingUuid(value);

  if (!id) throw new TypeError("Invalid billing ID.");

  return id;
}

function responseUuid(value) {
  const id = billingUuid(value);
  if (!id) throw invalid();
  return id;
}

function reference(value) {
  if (value == null) return null;

  if (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  ) {
    value = String(value);
  }

  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value)
  ) {
    throw invalid();
  }

  return value;
}

function money(rial, toman) {
  const priceRial = integer(rial);
  const priceToman = integer(toman);

  if (
    priceRial % 10 !== 0 ||
    priceRial / 10 !== priceToman
  ) {
    throw invalid();
  }

  return {
    price_rial: priceRial,
    price_toman: priceToman,
  };
}

function limits(value) {
  record(value);

  return Object.fromEntries(
    OPERATIONS.map((key) => [
      key,
      integer(value[key]),
    ]),
  );
}

function quotas(value) {
  record(value);

  return Object.fromEntries(
    OPERATIONS.map((key) => {
      const quota = record(value[key]);

      const limit = integer(quota.limit);
      const remaining = integer(quota.remaining);

      if (remaining > limit) throw invalid();

      return [key, { limit, remaining }];
    }),
  );
}

function pagination(data, normalize) {
  if (!Array.isArray(data.items)) throw invalid();

  const meta = record(data.meta);

  return {
    items: data.items.map(normalize),
    currentPage: integer(meta.current_page, 1),
    lastPage: integer(meta.last_page, 1),
    total: integer(meta.total),
    perPage: integer(meta.per_page, 1),
  };
}

function query(lang, page) {
  const params = new URLSearchParams({
    lang: locale(lang),
  });

  if (page !== undefined) {
    params.set("page", String(integer(page, 1)));
  }

  return "?" + params.toString();
}

/* =============================================
   SUBSCRIPTION PLANS
============================================= */

function normalizePlan(plan) {
  record(plan);

  const type = choice(plan.type, ["trial", "paid"]);
  const price = money(plan.price_rial, plan.price_toman);
  const purchasable = boolean(plan.purchasable);

  if (
    (type === "trial" && price.price_rial !== 0) ||
    (type === "paid" && price.price_rial === 0) ||
    (type === "trial" && purchasable)
  ) {
    throw invalid();
  }

  return {
    id: integer(plan.id, 1),
    slug: string(plan.slug),
    type,
    title: string(plan.title),
    description: plan.description ?? "",
    ...price,
    duration_days: integer(plan.duration_days, 1),
    purchasable,
    limits: limits(plan.limits),
  };
}

export async function getSubscriptionPlans(
  lang = "en",
  signal,
) {
  const body = await apiRequest(
    "/subscription-plans" + query(lang),
    { auth: false, signal },
  );

  const data = unwrap(body);

  if (!Array.isArray(data.plans)) throw invalid();

  return data.plans.map(normalizePlan);
}

/* =============================================
   CURRENT SUBSCRIPTION
============================================= */

function normalizeSubscription(subscription) {
  record(subscription);

  return {
    id: integer(subscription.id, 1),
    plan_id: integer(subscription.plan_id, 1),
    title: string(subscription.title),

    type: choice(
      subscription.type,
      ["trial", "paid"],
    ),

    status: choice(subscription.status, [
      "active",
      "expired",
      "cancelled",
    ]),

    is_active: boolean(subscription.is_active),

    ...money(
      subscription.price_rial,
      subscription.price_toman,
    ),

    starts_at: date(subscription.starts_at),
    expires_at: date(subscription.expires_at),

    quotas: quotas(subscription.quotas),
  };
}

export async function getCurrentSubscription(
  lang = "en",
  signal,
) {
  const data = unwrap(
    await apiRequest(
      "/client/subscription" + query(lang),
      { signal },
    ),
  );

  const active = boolean(
    data.has_active_subscription,
  );

  const subscription = data.subscription == null
    ? null
    : normalizeSubscription(data.subscription);

  if (
    active &&
    (!subscription ||
      !subscription.is_active ||
      subscription.status !== "active")
  ) {
    throw invalid();
  }

  return {
    has_active_subscription: active,
    subscription,
  };
}

export async function getSubscriptionHistory({
  lang = "en",
  page = 1,
  signal,
} = {}) {
  const data = unwrap(
    await apiRequest(
      "/client/subscriptions" + query(lang, page),
      { signal },
    ),
  );

  return pagination(data, normalizeSubscription);
}

/* =============================================
   SUBSCRIPTION ORDERS
============================================= */

function normalizePayment(payment) {
  if (payment == null) return null;

  record(payment);

  return {
    gateway: choice(payment.gateway, ["zarinpal"]),

    mode: choice(
      payment.mode ?? payment.gateway_mode,
      ["sandbox", "live"],
    ),

    status: choice(
      payment.status,
      PAYMENT_STATUSES,
    ),

    ref_id: reference(payment.ref_id),

    verified_at: date(
      payment.verified_at,
      true,
    ),
  };
}

export function referralDiscountQuote(
  originalToman,
  discountPercent
) {
  const original = integer(originalToman);
  const percent = integer(discountPercent);

  if (percent > 99) throw invalid();

  const discount = Number(
    BigInt(original) * BigInt(percent) / 100n
  );

  return {
    original_price_toman: original,
    discount_toman: discount,
    price_toman: original - discount,
  };
}

function normalizeOrder(order) {
  record(order);

  const original = money(
    order.original_price_rial,
    order.original_price_toman
  );

  const discount = money(
    order.discount_rial,
    order.discount_toman
  );

  const final = money(
    order.price_rial,
    order.price_toman
  );

  const percent = integer(order.discount_percent);

  const rewardId = order.referral_reward_id === null
    ? null
    : integer(order.referral_reward_id, 1);

  const quote = referralDiscountQuote(
    original.price_toman,
    percent
  );

  if (
    final.price_rial < 10 ||
    original.price_rial - discount.price_rial !== final.price_rial ||
    quote.discount_toman !== discount.price_toman ||
    quote.price_toman !== final.price_toman ||
    (
      rewardId === null &&
      (percent !== 0 || discount.price_rial !== 0)
    ) ||
    (
      rewardId !== null &&
      (percent < 1 || discount.price_rial < 10)
    )
  ) {
    throw invalid();
  }

  const result = {

    id: responseUuid(order.id),
    plan_id: integer(order.plan_id, 1),

    title_fa: string(order.title_fa),
    title_en: string(order.title_en),

    ...final,

    original_price_rial: original.price_rial,
    original_price_toman: original.price_toman,

    discount_percent: percent,
    discount_rial: discount.price_rial,
    discount_toman: discount.price_toman,

    referral_reward_id: rewardId,

    duration_days: integer(order.duration_days, 1),

    status: choice(order.status, ORDER_STATUSES),

    subscription_id: order.subscription_id == null
      ? null
      : integer(order.subscription_id, 1),

    limits: limits(order.limits),

    replaces_subscription_id:
      order.replaces_subscription_id === null
        ? null
        : integer(order.replaces_subscription_id, 1),

    carryover: limits(order.carryover),

    payment: normalizePayment(order.payment),

    expires_at: date(order.expires_at),
    paid_at: date(order.paid_at, true),
    created_at: date(order.created_at),
  };

  if (
    (
      result.replaces_subscription_id !== null &&
      result.replaces_subscription_id === result.subscription_id
    ) ||
    (
      (
        result.status !== "paid" ||
        result.replaces_subscription_id === null
      ) &&
      OPERATIONS.some(key => result.carryover[key] !== 0)
    )
  ) {
    throw invalid();
  }

  if (
    result.status === "paid" &&
    (
      !result.subscription_id ||
      result.payment?.status !== "verified"
    )
  ) {
    throw invalid();
  }

  return result;
}

function orderPath(orderId) {
  return "/client/subscription-orders/" +
    requiredUuid(orderId);
}

export function checkoutHref(orderId = null) {
  return "#/dashboard/checkout" +
    (orderId ? "?order_id=" + requiredUuid(orderId) : "");
}

export async function createSubscriptionOrder(
  planId,
  requestKey,
  signal,
  referralRewardId = null,
) {
  const selectedReward = referralRewardId === null
    ? null
    : integer(referralRewardId, 1);

  const data = unwrap(
    await apiRequest("/client/subscription-orders", {
      method: "POST",
      retry: false,
      signal,

      data: {
        plan_id: integer(planId, 1),
        request_key: requiredUuid(requestKey),
        referral_reward_id: selectedReward,
      },
    }),
  );

  const order = normalizeOrder(data.order ?? data);

  if (
    order.plan_id !== integer(planId, 1) ||
    order.referral_reward_id !== selectedReward
  ) {
    throw invalid();
  }

  return order;
}

export async function getSubscriptionOrder(
  orderId,
  signal,
) {
  const data = unwrap(
    await apiRequest(orderPath(orderId), { signal }),
  );

  const order = normalizeOrder(data.order ?? data);

  if (order.id !== requiredUuid(orderId)) {
    throw invalid();
  }

  return order;
}

export async function getSubscriptionOrders({
  lang = "en",
  page = 1,
  signal,
} = {}) {
  const data = unwrap(
    await apiRequest(
      "/client/subscription-orders" + query(lang, page),
      { signal },
    ),
  );

  return pagination(data, normalizeOrder);
}

/* =============================================
   ZARINPAL CHECKOUT
============================================= */

// Never redirect to an arbitrary URL supplied by an API response.
export function safePaymentUrl(value, mode) {
  if (value == null) return null;

  if (typeof value !== "string") throw invalid();

  let url;

  try {
    url = new URL(value);
  } catch {
    throw invalid();
  }

  const expectedOrigin = {
    sandbox: "https://sandbox.zarinpal.com",
    live: "https://payment.zarinpal.com",
  }[mode];

  const prefix = mode === "sandbox" ? "S" : "A";

  const pattern = new RegExp(
    "^/pg/StartPay/" + prefix + "[A-Za-z0-9]{35}$",
  );

  if (
    !expectedOrigin ||
    url.origin !== expectedOrigin ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !pattern.test(url.pathname)
  ) {
    throw invalid();
  }

  return url.href;
}

export async function startSubscriptionPayment(
  orderId,
  signal,
) {
  const data = unwrap(
    await apiRequest(
      orderPath(orderId) + "/pay",
      {
        method: "POST",
        retry: false,
        signal,
      },
    ),
  );

  const order = normalizeOrder(data.order);

  if (order.id !== requiredUuid(orderId)) {
    throw invalid();
  }

  const paymentUrl = safePaymentUrl(
    data.payment_url,
    order.payment?.mode,
  );

  if (
    paymentUrl &&
    (
      order.status !== "pending" ||
      order.payment?.status !== "pending"
    )
  ) {
    throw invalid();
  }

  return {
    order,
    paymentUrl,
  };
}

/* =============================================
   SUBSCRIPTION INVOICES
============================================= */

function normalizeInvoice(invoice) {
  record(invoice);

  const payment = record(invoice.payment);

  return {
    id: responseUuid(invoice.id),

    invoice_number: string(invoice.invoice_number),

    order_id: responseUuid(invoice.order_id),

    client_name: string(invoice.client_name),

    title: string(invoice.title),

    ...money(
      invoice.amount_rial,
      invoice.amount_toman,
    ),

    currency: choice(invoice.currency, ["IRR"]),

    duration_days: integer(invoice.duration_days, 1),

    is_sandbox: boolean(invoice.is_sandbox),

    limits: limits(invoice.limits),

    payment: {
      gateway: choice(payment.gateway, ["zarinpal"]),
      reference: reference(payment.reference),
    },

    starts_at: date(invoice.starts_at),
    expires_at: date(invoice.expires_at),
    paid_at: date(invoice.paid_at),
    issued_at: date(invoice.issued_at),
  };
}

function invoicePath(invoiceId) {
  return "/client/invoices/" +
    requiredUuid(invoiceId);
}

export async function getSubscriptionInvoices({
  lang = "en",
  page = 1,
  signal,
} = {}) {
  const data = unwrap(
    await apiRequest(
      "/client/invoices" + query(lang, page),
      { signal },
    ),
  );

  return pagination(data, normalizeInvoice);
}

export async function getSubscriptionInvoice(
  invoiceId,
  lang = "en",
  signal,
) {
  const invoice = normalizeInvoice(
    unwrap(
      await apiRequest(
        invoicePath(invoiceId) + query(lang),
        { signal },
      ),
    ),
  );

  if (invoice.id !== requiredUuid(invoiceId)) {
    throw invalid();
  }

  return invoice;
}

export async function downloadSubscriptionInvoice(
  invoiceId,
  lang = "en",
  signal,
) {
  const blob = await apiRequest(
    invoicePath(invoiceId) + "/pdf" + query(lang),
    {
      signal,
      responseType: "blob",
    },
  );

  if (
    !(blob instanceof Blob) ||
    blob.size < 5 ||
    blob.type.split(";")[0].toLowerCase() !==
      "application/pdf"
  ) {
    throw invalid();
  }

  const signature = await blob.slice(0, 5).text();

  signal?.throwIfAborted();

  if (signature !== "%PDF-") throw invalid();

  return blob;
}