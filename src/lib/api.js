const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

let csrfRequest = null;

function getApiUrl(path) {
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function readApiResponse(response) {
  const text = await response.text();
  let data = null;

  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const detailMessages =
      data?.details && typeof data.details === "object"
        ? Object.values(data.details)
            .flat()
            .filter((message) => typeof message === "string")
        : [];

    if (typeof data?.error === "string" && data.error) {
      const error = new Error(
        detailMessages.length
          ? `${data.error}: ${detailMessages[0]}`
          : data.error,
      );
      error.status = response.status;

      if (
        data.details &&
        typeof data.details === "object" &&
        !Array.isArray(data.details)
      ) {
        error.details = data.details;
      }

      throw error;
    }

    if (typeof data?.message === "string" && data.message) {
      throw new Error(data.message);
    }

    throw new Error(
      text.trim()
        ? `The server returned a non-JSON error response (HTTP ${response.status}).`
        : `The server returned an empty error response (HTTP ${response.status}).`,
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(
      text.trim()
        ? `The server returned invalid JSON (HTTP ${response.status}).`
        : `The server returned an empty response (HTTP ${response.status}).`,
    );
  }

  return data;
}

async function getCsrfToken() {
  if (!csrfRequest) {
    csrfRequest = fetch(getApiUrl("/api/auth/csrf"), {
      credentials: "include",
    })
      .then(readApiResponse)
      .then((data) => {
        if (typeof data.csrfToken !== "string" || !data.csrfToken) {
          throw new Error(
            "The authentication API did not return a valid CSRF token.",
          );
        }
        return data.csrfToken;
      })
      .catch((error) => {
        csrfRequest = null;

        if (error instanceof TypeError) {
          throw new Error(
            "Unable to reach the SignBridge API while requesting a CSRF token.",
          );
        }

        throw error;
      });
  }

  return csrfRequest;
}

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers["X-CSRF-Token"] = await getCsrfToken();
  }

  let response;

  try {
    response = await fetch(getApiUrl(path), {
      ...options,
      credentials: "include",
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to reach the SignBridge API. Check that the backend is running.",
      );
    }
    throw error;
  }

  return readApiResponse(response);
}
