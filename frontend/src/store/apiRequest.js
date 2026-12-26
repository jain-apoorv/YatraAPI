const REQUEST_TIMEOUT_MS = 15_000;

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
