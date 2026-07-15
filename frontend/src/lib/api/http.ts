import { useAuth } from "@/lib/store/auth";

/* ============================================================
   Shared transport for the real-backend branch of every api module.

   This is the piece the api client was waiting on (see the
   "JWT header attaches here once auth module lands" TODO that used
   to live in client.ts): it attaches the access token from the auth
   store as a Bearer header on every request, and on a 401 from an
   authenticated call it clears the session so the route guards send
   the user back to login.

   Only the USE_MOCKS=false branches call into here — mock mode never
   touches the network, so the frontend still runs fully standalone.
   ============================================================ */

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(path: string): string {
  return `${API_BASE}/api/v1${path}`;
}

/** fetch() with the Bearer token attached and 401 → sign-out handling. */
export async function authedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = useAuth.getState().session?.accessToken;
  const headers = new Headers(init.headers);
  if (init.body != null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(apiUrl(path), { ...init, headers });

  // Only bounce to login when a token was actually presented and rejected —
  // public endpoints (login/register/forgot/reset) legitimately have no token.
  if (res.status === 401 && token) {
    useAuth.getState().signOut();
  }
  return res;
}

/**
 * authedFetch + JSON body + uniform error handling. Surfaces the backend's
 * own {@code ErrorResponse.message} (the shape every endpoint returns) so the
 * UI shows a real reason instead of a generic string.
 */
export async function authedJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await authedFetch(path, init);
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
  return (await res.json()) as T;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data === "object") {
      const msg = (data as { message?: unknown; error?: unknown }).message;
      if (typeof msg === "string" && msg) return msg;
      const err = (data as { error?: unknown }).error;
      if (typeof err === "string" && err) return err;
    }
  } catch {
    /* response body wasn't JSON — fall through to the status text */
  }
  return res.statusText || `Request failed (${res.status})`;
}
