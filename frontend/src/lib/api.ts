import {
  getMockQueryResponse,
  MOCK_ADMIN_DOCUMENTS,
  MOCK_EVAL_METRICS,
  MOCK_HEALTH_STATUS,
} from "@/lib/mockData";
import type {
  AdminDocument,
  EvalMetrics,
  HealthStatus,
  LangCode,
  LoginResponse,
  QueryResponse,
  QuotaStatus,
  UploadDocumentPayload,
} from "@/types/api";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class RateLimitError extends Error {
  public readonly remainingQuota: number;
  public readonly resetAt: string | null;

  constructor(message: string, remainingQuota = 0, resetAt: string | null = null) {
    super(message);
    this.name = "RateLimitError";
    this.remainingQuota = remainingQuota;
    this.resetAt = resetAt;
  }
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function parseErrorDetail(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (typeof data?.message === "string") return data.message;
  } catch {
    // Ignore non-JSON error body
  }
  return fallback;
}

export async function queryCivic(question: string, lang: LangCode): Promise<QueryResponse> {
  if (USE_MOCK) {
    await delay(900);
    return getMockQueryResponse(question, lang);
  }

  const res = await fetch(`${API_BASE}/api/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: question, lang }),
  });

  if (res.status === 429) {
    let detail = "Daily query limit reached. Repeat questions from cache still work.";
    let resetAt: string | null = null;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") detail = data.detail;
      if (typeof data?.reset_at === "string") resetAt = data.reset_at;
    } catch {
      // Ignore non-JSON error body
    }
    throw new RateLimitError(detail, 0, resetAt);
  }

  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Unable to verify question right now.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as QueryResponse;
}

export async function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  if (USE_MOCK) {
    await delay(450);
    if (email.trim() === "admin@civicverify.gov" && password === "admin123") {
      return { access_token: "mock-jwt-token", token_type: "bearer" };
    }
    throw new ApiError("Invalid email or password.", 401);
  }

  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Invalid email or password.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as LoginResponse;
}

export async function fetchAdminDocuments(token: string): Promise<AdminDocument[]> {
  if (USE_MOCK) {
    await delay(300);
    return [...MOCK_ADMIN_DOCUMENTS];
  }

  const res = await fetch(`${API_BASE}/api/admin/documents`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Failed to load municipal circulars.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as AdminDocument[];
}

export async function uploadAdminDocument(
  token: string,
  payload: UploadDocumentPayload,
): Promise<AdminDocument> {
  if (USE_MOCK) {
    await delay(800);
    return {
      id: Date.now(),
      title: payload.title,
      effective_date: payload.effective_date,
      status: "active",
      amendment_relation: payload.relation_type,
      supersedes_id:
        payload.relation_type !== "none" && payload.target_doc_id != null
          ? Number(payload.target_doc_id)
          : null,
      clause_count: Math.max(4, Math.floor(Math.random() * 14) + 6),
    };
  }

  const form = new FormData();
  form.append("file", payload.file);
  form.append("title", payload.title);
  form.append("effective_date", payload.effective_date);
  form.append("relation_type", payload.relation_type);
  if (payload.relation_type !== "none" && payload.target_doc_id != null && payload.target_doc_id !== "") {
    form.append("target_doc_id", String(payload.target_doc_id));
  }

  const res = await fetch(`${API_BASE}/api/admin/documents`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Failed to upload and index PDF circular.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as AdminDocument;
}

export async function deleteAdminDocument(
  token: string,
  documentId: number,
): Promise<{ deleted_id: number; title: string; restored_doc_id: number | null; message: string }> {
  if (USE_MOCK) {
    await delay(300);
    return {
      deleted_id: documentId,
      title: `Circular #${documentId}`,
      restored_doc_id: null,
      message: "Deleted mock circular.",
    };
  }

  const res = await fetch(`${API_BASE}/api/documents/${documentId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Failed to delete circular.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as {
    deleted_id: number;
    title: string;
    restored_doc_id: number | null;
    message: string;
  };
}

export async function fetchEvalMetrics(): Promise<EvalMetrics> {
  if (USE_MOCK) {
    await delay(250);
    return MOCK_EVAL_METRICS;
  }

  const res = await fetch(`${API_BASE}/api/eval`);
  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Failed to load benchmark metrics.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as EvalMetrics;
}

export async function fetchQuota(): Promise<QuotaStatus> {
  if (USE_MOCK) {
    return {
      limit: 50,
      used: 0,
      remaining: 50,
      reset_at: new Date(Date.now() + 86_400_000).toISOString(),
    };
  }

  const res = await fetch(`${API_BASE}/api/quota`);
  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Quota check failed.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as QuotaStatus;
}

export async function fetchHealth(): Promise<HealthStatus> {
  if (USE_MOCK) {
    return MOCK_HEALTH_STATUS;
  }

  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) {
    const detail = await parseErrorDetail(res, "Health check failed.");
    throw new ApiError(detail, res.status);
  }

  return (await res.json()) as HealthStatus;
}
