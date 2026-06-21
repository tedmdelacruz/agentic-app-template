const BASE = import.meta.env.API_BASE_URL.replace(/\/$/, "");

// --- Token storage ---

const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

export const auth = {
  getAccessToken: (): string | null =>
    typeof window !== "undefined" ? localStorage.getItem(ACCESS_KEY) : null,
  getRefreshToken: (): string | null =>
    typeof window !== "undefined" ? localStorage.getItem(REFRESH_KEY) : null,
  setTokens: (access: string, refresh: string): void => {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clearTokens: (): void => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
  isAuthenticated: (): boolean =>
    typeof window !== "undefined" && !!localStorage.getItem(ACCESS_KEY),
};

// --- Auth API ---

export interface TokenPair {
  access: string;
  refresh: string;
}

export async function login(
  username: string,
  password: string
): Promise<TokenPair> {
  const res = await fetch(`${BASE}/api/token/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error("Invalid credentials");
  return res.json() as Promise<TokenPair>;
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = auth.getRefreshToken();
  if (!refresh) return null;
  const res = await fetch(`${BASE}/api/token/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { access: string };
  localStorage.setItem("access_token", data.access);
  return data.access;
}

// --- Authenticated fetch ---

async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  let token = auth.getAccessToken();

  const makeRequest = (t: string | null) =>
    fetch(input, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
      },
    });

  let res = await makeRequest(token);

  if (res.status === 401) {
    const newToken = await refreshAccessToken();
    if (!newToken) {
      auth.clearTokens();
      window.location.href = "/login";
      return res;
    }
    res = await makeRequest(newToken);
    if (res.status === 401) {
      auth.clearTokens();
      window.location.href = "/login";
    }
  }

  return res;
}

// --- Job API ---

export interface JobStatus {
  task_id: string;
  state: string;
  meta: { current: number; total: number } | null;
}

export async function startJob(): Promise<{ task_id: string }> {
  const res = await apiFetch(`${BASE}/api/jobs`, { method: "POST" });
  if (!res.ok) throw new Error(`Failed to start job: ${res.status}`);
  return res.json() as Promise<{ task_id: string }>;
}

export async function getJobStatus(taskId: string): Promise<JobStatus> {
  const res = await apiFetch(`${BASE}/api/jobs/${taskId}`);
  if (!res.ok) throw new Error(`Failed to get status: ${res.status}`);
  return res.json() as Promise<JobStatus>;
}

/** EventSource can't set headers — passes the JWT as ?token= query param. */
export function createJobStream(taskId: string): EventSource {
  const token = auth.getAccessToken();
  const url = new URL(`${BASE}/api/jobs/${taskId}/stream`);
  if (token) url.searchParams.set("token", token);
  return new EventSource(url.toString());
}
