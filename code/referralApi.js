import { apiRequest, ApiError } from "./api.js";

const invalid = () =>
  new ApiError("Unexpected referral API response.", 502);

const count = value => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw invalid();
  }

  return value;
};

function referralCode(value) {
  if (
    typeof value !== "string" ||
    !/^[A-F0-9]{12}$/.test(value)
  ) {
    throw invalid();
  }

  return value;
}

function rewards(value) {
  return {
    analysis: count(value?.analysis),
    image: count(value?.image),
    panorama: count(value?.panorama),
  };
}

function positiveId(value) {
  const id = count(value);

  if (id < 1) throw invalid();

  return id;
}

function percent(value) {
  const result = count(value);

  if (result > 99) throw invalid();

  return result;
}

function title(value) {
  if (typeof value !== "string" || !value.trim()) {
    throw invalid();
  }

  return value;
}

function normalizeMilestone(item) {
  if (
    !item ||
    typeof item.is_active !== "boolean"
  ) {
    throw invalid();
  }

  const rewardId = item.reward_id === null
    ? null
    : positiveId(item.reward_id);

  if (rewardId === null) {
    if (
      item.quota_status !== null ||
      item.discount_status !== null
    ) {
      throw invalid();
    }
  } else {
    if (
      !["none", "pending", "granted"]
        .includes(item.quota_status) ||
      !["none", "available", "reserved", "redeemed"]
        .includes(item.discount_status)
    ) {
      throw invalid();
    }
  }

  return {
    id: positiveId(item.id),
    titleFa: title(item.title_fa),
    titleEn: title(item.title_en),
    isActive: item.is_active,
    requiredReferrals: positiveId(item.required_referrals),
    rewards: rewards(item.rewards),
    discountPercent: percent(item.discount_percent),
    rewardId,
    quotaStatus: item.quota_status,
    discountStatus: item.discount_status,
    earnedAt: item.earned_at,
    quotaGrantedAt: item.quota_granted_at,
    discountRedeemedAt: item.discount_redeemed_at,
  };
}

function normalizeDiscount(item) {
  const discountPercent = percent(item?.discount_percent);

  if (discountPercent < 1) throw invalid();

  return {
    rewardId: positiveId(item.reward_id),
    titleFa: title(item.title_fa),
    titleEn: title(item.title_en),
    discountPercent,
  };
}

export async function getClientReferral(signal) {

  const body = await apiRequest("/client/referral", {
    signal,
  });

  const data = body?.data;

  if (
    typeof data?.is_active !== "boolean" ||
    !Array.isArray(data.milestones) ||
    !Array.isArray(data.available_discounts)
  ) {
    throw invalid();
  }

  return {
    isActive: data.is_active,

    code: data.code === null
      ? null
      : referralCode(data.code),

    rewards: rewards(data.rewards),

    milestones: data.milestones.map(normalizeMilestone),

    availableDiscounts: data.available_discounts.map(
      normalizeDiscount
    ),

    pendingRewards: rewards(data.pending_rewards),

    earnedRewards: rewards(data.earned_rewards),

    statistics: {
      total: count(data.statistics?.total),
      pending: count(data.statistics?.pending),
      qualified: count(data.statistics?.qualified),
      rewarded: count(data.statistics?.rewarded),
      successful: count(data.statistics?.successful),
      skipped: count(data.statistics?.skipped),
    },
  };
}

export async function createClientReferralCode(signal) {
  const body = await apiRequest("/client/referral/code", {
    method: "POST",
    signal,
  });

  return referralCode(body?.data?.code);
}

export async function listClientReferrals(page = 1, signal) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new TypeError("Invalid referral page.");
  }

  const body = await apiRequest(
    "/client/referrals?page=" + page,
    { signal }
  );

  const data = body?.data;

  if (!Array.isArray(data?.items)) {
    throw invalid();
  }

  const items = data.items.map(item => {
    const id = count(item.id);

    if (
      id < 1 ||
      !["pending", "qualified", "rewarded", "skipped"]
        .includes(item.status)
    ) {
      throw invalid();
    }

    return {
      id,
      status: item.status,
      rewards: rewards(item.rewards),
      registeredAt: item.registered_at,
      qualifiedAt: item.qualified_at,
      rewardedAt: item.rewarded_at,
    };
  });

  const currentPage = count(data.meta?.current_page);

  const lastPage = count(data.meta?.last_page);

  if (currentPage < 1 || lastPage < 1) {
    throw invalid();
  }

  return {
    items,
    currentPage,
    lastPage,
    total: count(data.meta?.total),
  };
}