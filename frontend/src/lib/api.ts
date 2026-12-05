import type {
  AuditSample,
  EvalReport,
  HealthStatus,
  ProbeResult,
  Product,
  SessionState,
} from "./types";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchHealth(): Promise<HealthStatus> {
  return requestJson<HealthStatus>("/api/health");
}

export async function fetchProducts(params?: {
  q?: string;
  category?: string;
  inStock?: boolean;
}): Promise<{ products: Product[]; categories: string[]; total: number }> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set("q", params.q);
  if (params?.category) sp.set("category", params.category);
  if (params?.inStock) sp.set("in_stock", "true");
  const qs = sp.toString();
  return requestJson(`/api/products${qs ? `?${qs}` : ""}`);
}

export async function createSession(): Promise<SessionState> {
  return requestJson<SessionState>("/api/sessions", { method: "POST" });
}

export async function sendChatMessage(
  sessionId: string,
  message: string
): Promise<
  SessionState & {
    reply: string;
    new_audit_entries: SessionState["audit_entries"];
  }
> {
  return requestJson(`/api/sessions/${sessionId}/chat`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export async function runSessionDebug(
  sessionId: string,
  action: "breakpayment" | "clear_breakpayment" | "export"
): Promise<Record<string, unknown>> {
  return requestJson(`/api/sessions/${sessionId}/debug`, {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export async function fetchAuditSamples(): Promise<{ samples: AuditSample[] }> {
  return requestJson("/api/audit-samples");
}

export async function fetchEvalReport(): Promise<EvalReport> {
  return requestJson("/api/evals");
}

export async function runEvalSuiteApi(): Promise<EvalReport> {
  return requestJson("/api/evals/run", { method: "POST" });
}

export async function probeGatePayload(
  payload: string,
  stage: "standard" | "value_cap_stage2"
): Promise<ProbeResult> {
  return requestJson("/api/evals/probe", {
    method: "POST",
    body: JSON.stringify({ payload, stage }),
  });
}
