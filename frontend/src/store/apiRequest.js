const REQUEST_TIMEOUT_MS = 15_000;

export const apiURL = import.meta.env.VITE_BACKEND_URL;

export const authHeaders = (json = true) => {
  const token = localStorage.getItem("token");
  const headers = {};
  if (json) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
};

export const requestJson = async (url, options = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    let data = {};

    try {
      data = await response.json();
    } catch {
      // Keep a readable fallback for empty or non-JSON responses.
    }

    if (!response.ok) {
      throw new Error(data.message || "The request could not be completed.");
    }

    return data;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error("The request took too long. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Could not reach the server. Check your connection and try again.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

export const friendlyAuthError = (error, fallback) => {
  const message = error?.message || fallback;
  if (/E11000|duplicate key/i.test(message)) {
    return "An account with this email already exists. Try logging in or use another email.";
  }
  return message;
};

export const formatTenure = (roleHistory = [], targetRole = null) => {
  if (!Array.isArray(roleHistory) || roleHistory.length === 0) return "—";
  const entries = targetRole
    ? roleHistory.filter((h) => h.role === targetRole)
    : roleHistory.filter((h) => !h.endedAt);

  if (entries.length === 0) return "—";

  const totalMs = entries.reduce((sum, entry) => {
    const start = new Date(entry.startedAt).getTime();
    const end = entry.endedAt ? new Date(entry.endedAt).getTime() : Date.now();
    return sum + Math.max(0, end - start);
  }, 0);

  const days = Math.floor(totalMs / (1000 * 60 * 60 * 24));
  if (days < 1) return "< 1 day";
  if (days < 30) return `${days} day${days === 1 ? "" : "s"}`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mo${months === 1 ? "" : "s"}`;
  const years = (months / 12).toFixed(1);
  return `${years} yr`;
};

export const getHomeRouteForRole = (role) => {
  switch (role) {
    case "admin":
      return "/admin";
    case "guide":
      return "/guide";
    case "trainee":
      return "/trainee";
    default:
      return "/tours";
  }
};
