import { section } from "./language.js";

const mock = section("home");

// Keep the existing home-page preview behavior until its real data is connected.
export async function loadHome(lang, signal) {
  const endpoint = import.meta.env.VITE_HOME_API_URL;
  if (!endpoint) return structuredClone(mock[lang]);
  const url = new URL(endpoint, location.origin);
  url.searchParams.set("lang", lang);
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Home HTTP " + response.status);
  const body = await response.json();
  const data = body.data ?? body;
  const image = (x) => typeof x?.src === "string" && /^(?:https?:\/\/|\/[^/])/.test(x.src);
  const title = (x) => typeof x?.title === "string";
  const valid = (key, limit, check) =>
    Array.isArray(data?.[key]) && data[key].length <= limit && data[key].every(check);
  if (
    !valid(
      "stats",
      3,
      (x) =>
        title(x) &&
        Number.isFinite(x.value) &&
        typeof x.description === "string" &&
        typeof x.suffix === "string",
    ) ||
    !valid(
      "services",
      4,
      (x) => title(x) && Array.isArray(x.images) && x.images.length === 2 && x.images.every(image),
    ) ||
    !valid("solutions", 3, (x) => title(x) && typeof x.description === "string" && image(x.image)) ||
    !valid(
      "posts",
      3,
      (x) => title(x) && typeof x.slug === "string" && typeof x.date === "string" && image(x.image),
    ) ||
    !valid("gallery", 4, image)
  )
    throw new Error("Unexpected home response");
  return data;
}

// =============================================
// DUNA API CORE
// =============================================

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

// Bearer token stays in memory. Browser reload requires sign-in again.
// Persistent login will need a secure server-managed HttpOnly cookie flow.
let accessToken = null;
let refreshFlight = null;
let sessionEpoch = 0;

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
    this.errors = payload?.errors ?? {};
  }
}

export const getAccessToken = () => accessToken;
export const isAuthenticated = () => Boolean(accessToken);

function updateAccessToken(token) {
  const nextToken = typeof token === "string" && token.length > 0 ? token : null;
  if (accessToken === nextToken) return;
  accessToken = nextToken;
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("duna:auth-changed", {
        detail: { authenticated: Boolean(accessToken) },
      }),
    );
  }
}

export function setAccessToken(token) {
  sessionEpoch++;
  updateAccessToken(token);
}

export function clearAccessToken() {
  setAccessToken(null);
}

function ensureCurrentSession(epoch) {
  if (sessionEpoch !== epoch || !accessToken) {
    throw new ApiError("Session changed.", 401);
  }
}

function extractToken(body) {
  const data = body?.data;
  return [
    data?.access_token,
    data?.token,
    data?.tokens?.access_token,
    data?.token?.access_token,
    body?.access_token,
    body?.token,
  ].find((token) => typeof token === "string" && token.length > 0);
}

async function send(path, {
  method = "GET",
  data,
  token,
  signal,
  responseType = "json",
} = {}) {
  if (typeof path !== "string" || !path.startsWith("/") ||
      path.startsWith("//") || path.includes("\\")) {
    throw new TypeError("API path must be relative to API_BASE_URL.");
  }

  const headers = new Headers({
    Accept: responseType === "blob"
      ? "application/octet-stream, application/json"
      : "application/json",
  });

  if (token) headers.set("Authorization", "Bearer " + token);

  const options = { method, headers, signal, credentials: "omit" };

  if (data !== undefined) {
    if (data instanceof FormData) {
      // Browser sets multipart boundary.
      options.body = data;
    } else {
      headers.set("Content-Type", "application/json");
      options.body = JSON.stringify(data);
    }
  }

  let response;
  try {
    response = await fetch(API_BASE_URL + path, options);
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Unable to connect to the API.", 0);
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(
      typeof payload?.message === "string" ? payload.message : "Request failed.",
      response.status,
      payload,
    );
  }

  if (responseType === "blob") return response.blob();
  if (response.status === 204) return null;

  const body = await response.json().catch(() => {
    throw new ApiError("Unexpected API response.", 502);
  });

  if (body?.is_status === false) {
    const status = Number(body.statusCode);
    throw new ApiError(
      typeof body.message === "string" ? body.message : "Request failed.",
      status >= 400 && status <= 599 ? status : 400,
      body,
    );
  }

  return body;
}

async function refreshFor(staleToken, epoch) {
  ensureCurrentSession(epoch);
  if (accessToken !== staleToken) return accessToken;
  if (refreshFlight?.token === staleToken && refreshFlight.epoch === epoch) {
    return refreshFlight.promise;
  }

  const promise = (async () => {
    try {
      const body = await send("/auth/refresh", {
        method: "POST",
        token: staleToken,
      });

      const token = extractToken(body);
      if (!token) throw new ApiError("Refresh response does not contain a JWT.", 502);

      // Never replay requests under a different login. Discard (and best-effort
      // revoke) a rotated token that arrives after logout or another sign-in.
      if (sessionEpoch !== epoch || !accessToken) {
        if (token !== accessToken) {
          try {
            await send("/auth/logout", { method: "POST", token });
          } catch {
            console.warn("A superseded session could not be revoked.");
          }
        }
        throw new ApiError("Session changed.", 401);
      }

      if (accessToken !== staleToken) return accessToken;

      updateAccessToken(token);
      return token;
    } catch (error) {
      if (sessionEpoch === epoch && accessToken === staleToken &&
          [401, 403, 422].includes(error.status)) {
        clearAccessToken();
      }
      throw error;
    }
  })();

  refreshFlight = { token: staleToken, epoch, promise };

  try {
    return await promise;
  } finally {
    if (refreshFlight?.promise === promise) refreshFlight = null;
  }
}

/**
 * Returns the full Laravel response envelope, or a Blob for private downloads.
 * auth: false for public requests. Protected requests retry a 401 only once.
 */
export async function apiRequest(path, {
  method = "GET",
  data,
  auth = true,
  signal,
  responseType = "json",
  retry = true,
} = {}) {
  if (!auth) return send(path, { method, data, signal, responseType });

  const token = getAccessToken();
  if (!token) throw new ApiError("Sign in required.", 401);
  const epoch = sessionEpoch;

  const options = { method, data, signal, responseType };

  try {
    const result = await send(path, { ...options, token });
    ensureCurrentSession(epoch);
    return result;
  } catch (error) {
    if (error?.status !== 401 || !retry || signal?.aborted ||
        sessionEpoch !== epoch || !accessToken) throw error;

    const refreshedToken = await refreshFor(token, epoch);
    ensureCurrentSession(epoch);

    try {
      const result = await send(path, { ...options, token: refreshedToken });
      ensureCurrentSession(epoch);
      return result;
    } catch (retryError) {
      if (retryError?.status === 401 && sessionEpoch === epoch &&
          accessToken === refreshedToken) {
        clearAccessToken();
      }
      throw retryError;
    }
  }
}

export async function loginClient(email, password) {
  const body = await apiRequest("/auth/login", {
    method: "POST",
    auth: false,
    data: { email, password },
  });
  const token = extractToken(body);
  if (!token) throw new ApiError("Login response does not contain a JWT.", 502);
  setAccessToken(token);
  return body;
}

export async function getCurrentClient(signal) {
  return apiRequest("/auth/me", { signal });
}

export async function logoutClient() {
  const token = getAccessToken();

  // Clear local authentication immediately, including for older callers that
  // navigate away without awaiting this promise.
  clearAccessToken();
  if (!token) return null;

  try {
    return await send("/auth/logout", { method: "POST", token });
  } catch (error) {
    if (error?.status !== 401) throw error;

    // An expired but refreshable JWT may need rotation before server logout.
    // Never store the replacement token or restore the local session.
    const body = await send("/auth/refresh", { method: "POST", token });
    const replacement = extractToken(body);
    if (!replacement) {
      throw new ApiError("Logout could not be confirmed.", 502);
    }
    return send("/auth/logout", { method: "POST", token: replacement });
  }
}

// =============================================
// CLIENT REGISTRATION AND PASSWORD RECOVERY
// =============================================

export function registerClient({
  name,
  email,
  phone,
  password,
  password_confirmation,
  locale,
  referral_code = "",
}) {
  const code = String(referral_code ?? "")
    .trim()
    .toUpperCase();

  return apiRequest("/auth/register", {
    method: "POST",
    auth: false,

    data: {
      name,
      email,
      ...(phone ? { phone } : {}),
      password,
      password_confirmation,
      locale: locale === "fa" ? "fa" : "en",

      ...(code ? { referral_code: code } : {}),
    },
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    auth: false,
    data: { email },
  });
}

export function resetClientPassword({ email, token, password, password_confirmation }) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    auth: false,
    data: { email, token, password, password_confirmation },
  });
}
