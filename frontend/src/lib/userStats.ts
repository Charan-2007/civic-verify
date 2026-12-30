import type { QueryResponse } from "@/types/api";

export const USER_STATS_STORAGE_KEY = "cv-user-stats";

export interface UserSessionStats {
  totalQuestions: number;
  verifiedCount: number;
  amendedCount: number;
  refusedCount: number;
  totalCitations: number;
  totalResponseMs: number;
  liveCount: number;
  offlineCount: number;
}

export const EMPTY_USER_STATS: UserSessionStats = {
  totalQuestions: 0,
  verifiedCount: 0,
  amendedCount: 0,
  refusedCount: 0,
  totalCitations: 0,
  totalResponseMs: 0,
  liveCount: 0,
  offlineCount: 0,
};

export function loadUserStats(): UserSessionStats {
  try {
    const raw = window.localStorage.getItem(USER_STATS_STORAGE_KEY);
    if (!raw) return { ...EMPTY_USER_STATS };
    const parsed = JSON.parse(raw) as Partial<UserSessionStats>;
    return {
      totalQuestions: typeof parsed.totalQuestions === "number" ? parsed.totalQuestions : 0,
      verifiedCount: typeof parsed.verifiedCount === "number" ? parsed.verifiedCount : 0,
      amendedCount: typeof parsed.amendedCount === "number" ? parsed.amendedCount : 0,
      refusedCount: typeof parsed.refusedCount === "number" ? parsed.refusedCount : 0,
      totalCitations: typeof parsed.totalCitations === "number" ? parsed.totalCitations : 0,
      totalResponseMs: typeof parsed.totalResponseMs === "number" ? parsed.totalResponseMs : 0,
      liveCount: typeof parsed.liveCount === "number" ? parsed.liveCount : 0,
      offlineCount: typeof parsed.offlineCount === "number" ? parsed.offlineCount : 0,
    };
  } catch {
    return { ...EMPTY_USER_STATS };
  }
}

export function recordUserQueryStat(response: QueryResponse, elapsedMs: number): UserSessionStats {
  const prev = loadUserStats();
  const next: UserSessionStats = {
    totalQuestions: prev.totalQuestions + 1,
    verifiedCount: prev.verifiedCount + (response.status === "verified" ? 1 : 0),
    amendedCount: prev.amendedCount + (response.status === "amended" ? 1 : 0),
    refusedCount: prev.refusedCount + (response.status === "insufficient_evidence" ? 1 : 0),
    totalCitations: prev.totalCitations + response.citations.length,
    totalResponseMs: prev.totalResponseMs + Math.max(0, Math.round(elapsedMs)),
    liveCount: prev.liveCount + (response.offline_mode ? 0 : 1),
    offlineCount: prev.offlineCount + (response.offline_mode ? 1 : 0),
  };
  try {
    window.localStorage.setItem(USER_STATS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function resetUserStats(): void {
  try {
    window.localStorage.removeItem(USER_STATS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
