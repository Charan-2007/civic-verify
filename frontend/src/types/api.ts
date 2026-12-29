export type LangCode = "EN" | "TE" | "HI" | "TA" | "KN";

export type QueryStatus = "verified" | "amended" | "insufficient_evidence";

export type DocStatus = "active" | "superseded";

export type AmendmentRelation = "none" | "amends" | "replaces" | "repeals";

export interface Citation {
  id: string;
  document_title: string;
  clause_ref: string;
  page: number;
  effective_date: string;
  doc_status: DocStatus;
  verbatim_quote: string;
}

export interface QueryRequest {
  question: string;
  lang: LangCode;
}

export interface QueryResponse {
  answer: string;
  status: QueryStatus;
  action_step: string;
  follow_ups: string[];
  citations: Citation[];
  cached: boolean;
  remaining_quota: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface AdminDocument {
  id: string;
  title: string;
  effective_date: string;
  status: DocStatus;
  amendment_relation: AmendmentRelation;
  supersedes_id: string | null;
  clause_count: number;
}

export interface UploadDocumentPayload {
  file: File;
  title: string;
  effective_date: string;
  relation_type: AmendmentRelation;
  target_doc_id?: string;
}

export interface EvalMetrics {
  top3_retrieval: number;
  claim_faithfulness: number;
  exact_quote_match: number;
  total_questions: number;
  updated_at: string;
}

export interface HealthStatus {
  db: string;
  chroma: string;
  redis: string;
  gemini_configured: boolean;
}
