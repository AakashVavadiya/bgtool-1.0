const STORAGE_KEY = "bg_desktop_handoff";

export interface DesktopHandoffParams {
  desktop_callback: string;
  state?: string | undefined;
  app?: string | undefined;
}

export interface DesktopHandoffInput {
  desktop_callback?: string | undefined;
  state?: string | undefined;
  app?: string | undefined;
}

export function isSafeDesktopCallback(cb?: string | null): cb is string {
  if (!cb) return false;
  try {
    const u = new URL(cb);
    return (
      u.protocol === "http:" &&
      (u.hostname === "127.0.0.1" || u.hostname === "localhost") &&
      u.pathname === "/auth/callback"
    );
  } catch {
    return false;
  }
}

export function rememberDesktopHandoff(params: DesktopHandoffInput): DesktopHandoffParams | null {
  if (typeof window === "undefined") return null;
  if (isSafeDesktopCallback(params.desktop_callback)) {
    const payload: DesktopHandoffParams = {
      desktop_callback: params.desktop_callback,
      state: params.state,
      app: params.app,
    };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    return payload;
  }
  return getPendingDesktopHandoff();
}

export function getPendingDesktopHandoff(): DesktopHandoffParams | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DesktopHandoffParams>;
    if (!isSafeDesktopCallback(parsed.desktop_callback)) return null;
    return {
      desktop_callback: parsed.desktop_callback,
      state: typeof parsed.state === "string" ? parsed.state : undefined,
      app: typeof parsed.app === "string" ? parsed.app : undefined,
    };
  } catch {
    return null;
  }
}

export function clearPendingDesktopHandoff(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export async function completeDesktopHandoff(explicit?: DesktopHandoffInput): Promise<boolean> {
  const params =
    explicit && isSafeDesktopCallback(explicit.desktop_callback)
      ? {
          desktop_callback: explicit.desktop_callback,
          state: explicit.state,
          app: explicit.app,
        }
      : getPendingDesktopHandoff();

  if (!params) return false;

  try {
    const res = await fetch("/api/auth/desktop-handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ app: params.app || "BG. Desktop App" }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data.success || !data.token) return false;

    clearPendingDesktopHandoff();
    const cbUrl = new URL(params.desktop_callback);
    cbUrl.searchParams.set("token", data.token);
    if (params.state) cbUrl.searchParams.set("state", params.state);
    window.location.href = cbUrl.toString();
    return true;
  } catch {
    return false;
  }
}
