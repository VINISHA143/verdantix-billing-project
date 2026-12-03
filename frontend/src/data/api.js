const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api")
  .replace(/\/$/, "");
const ACCESS_TOKEN_KEY = "verdantix-access-token";
const USER_ID_KEY = "verdantix-user-id";

export function getAccessToken() {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function saveAccessToken(token) {
  try {
    if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token);
    else {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(USER_ID_KEY);
    }
  } catch {
    // The current browser session can continue even when storage is blocked.
  }
}

export function getWorkspaceCacheKey(key) {
  try {
    const userId = localStorage.getItem(USER_ID_KEY);
    return userId ? `${key}::${userId}` : key;
  } catch {
    return key;
  }
}

export async function apiRequest(path, options = {}) {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.detail || `The server returned ${response.status}.`);
  }
  return body;
}

export async function signIn(credentials) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
  saveAccessToken(result.access_token);
  try {
    localStorage.setItem(USER_ID_KEY, String(result.user.id));
  } catch {
    // Authentication remains usable for the current browser session.
  }
  return result.user;
}

export async function signUp(account) {
  const result = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(account),
  });
  saveAccessToken(result.access_token);
  try {
    localStorage.setItem(USER_ID_KEY, String(result.user.id));
  } catch {
    // Authentication remains usable for the current browser session.
  }
  return result.user;
}
