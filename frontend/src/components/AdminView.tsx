import { useEffect, useMemo, useRef, useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  GitBranch,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  deleteAdminDocument,
  fetchAdminDocuments,
  loginAdmin,
  uploadAdminDocument,
} from "@/lib/api";
import { cn, formatDisplayDate } from "@/lib/utils";
import type { AdminDocument, AmendmentRelation } from "@/types/api";

interface AdminViewProps {
  onNavigateAsk: () => void;
}

type StatusFilter = "all" | "active" | "superseded";

const TOKEN_STORAGE_KEY = "cv-admin-token";

export function AdminView({ onNavigateAsk }: AdminViewProps) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Documents list state
  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Upload form state
  const [title, setTitle] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("2026-04-01");
  const [dateOpen, setDateOpen] = useState(false);
  const [relationType, setRelationType] = useState<AmendmentRelation>("none");
  const [targetDocId, setTargetDocId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState<number>(-1);
  const [confirmSupersedeOpen, setConfirmSupersedeOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDeleteDocument = async (docId: number) => {
    if (!token) return;
    setDeletingId(docId);
    setDocsError(null);
    try {
      const res = await deleteAdminDocument(token, docId);
      setConfirmDeleteId(null);
      setUploadSuccess(
        res.restored_doc_id
          ? `${res.message} Restored prior circular #${res.restored_doc_id} to active.`
          : res.message,
      );
      await loadDocuments(token);
    } catch (err) {
      setDocsError(err instanceof Error ? err.message : "Could not delete circular.");
    } finally {
      setDeletingId(null);
    }
  };

  const targetDocument = useMemo(
    () => documents.find((d) => String(d.id) === targetDocId) ?? null,
    [documents, targetDocId],
  );

  const amendmentChains = useMemo(() => {
    const byId = new Map(documents.map((d) => [d.id, d]));
    return documents
      .filter((d) => d.amendment_relation !== "none" && d.supersedes_id != null)
      .map((d) => ({
        id: d.id,
        fromTitle: d.title,
        fromDate: d.effective_date,
        relation: d.amendment_relation,
        targetTitle: byId.get(d.supersedes_id!)?.title ?? `Circular #${d.supersedes_id}`,
        targetStatus: byId.get(d.supersedes_id!)?.status ?? "superseded",
      }));
  }, [documents]);

  const loadDocuments = async (activeToken: string) => {
    setDocsLoading(true);
    setDocsError(null);
    try {
      const list = await fetchAdminDocuments(activeToken);
      setDocuments(list);
    } catch (err) {
      setDocsError(
        err instanceof Error ? err.message : "Could not load circulars.",
      );
    } finally {
      setDocsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      void loadDocuments(token);
    }
  }, [token]);

  const stats = useMemo(() => {
    const active = documents.filter((d) => d.status === "active").length;
    const superseded = documents.filter((d) => d.status === "superseded").length;
    const clauses = documents.reduce((acc, d) => acc + d.clause_count, 0);
    return { total: documents.length, active, superseded, clauses };
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchesStatus =
        statusFilter === "all" || doc.status === statusFilter;
      const matchesSearch =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.effective_date.includes(q) ||
        doc.amendment_relation.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [documents, searchTerm, statusFilter]);

  const handleFillDemo = () => {
    setEmail("admin@civicverify.gov");
    setPassword("admin123");
    setAuthError(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await loginAdmin(email.trim(), password);
      setToken(res.access_token);
      try {
        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
      } catch {
        // Ignore storage restrictions
      }
      setPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setDocuments([]);
    setSearchTerm("");
    setStatusFilter("all");
    try {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Only PDF circular files are supported.");
      return;
    }
    setUploadError(null);
    setSelectedFile(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const performUpload = async () => {
    if (!token || !selectedFile) return;

    setConfirmSupersedeOpen(false);
    setUploading(true);
    setUploadStep(0);
    setUploadError(null);
    setUploadSuccess(null);

    const stepTimers = [
      window.setTimeout(() => setUploadStep(1), 220),
      window.setTimeout(() => setUploadStep(2), 480),
      window.setTimeout(() => setUploadStep(3), 760),
    ];

    try {
      const created = await uploadAdminDocument(token, {
        file: selectedFile,
        title: title.trim(),
        effective_date: effectiveDate,
        relation_type: relationType,
        target_doc_id: relationType !== "none" ? targetDocId : undefined,
      });

      setUploadStep(4);
      setUploadSuccess(`Indexed "${created.title}" (${created.clause_count} clauses).`);
      setTitle("");
      setRelationType("none");
      setTargetDocId("");
      handleRemoveFile();
      await loadDocuments(token);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Upload failed. Please try again.",
      );
      setUploadStep(-1);
    } finally {
      stepTimers.forEach((id) => window.clearTimeout(id));
      setUploading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!title.trim()) {
      setUploadError("Enter the circular title.");
      return;
    }
    if (!selectedFile) {
      setUploadError("Select a PDF file to upload.");
      return;
    }
    if (relationType !== "none" && !targetDocId) {
      setUploadError("Select the prior circular that this document modifies.");
      return;
    }
    if (relationType === "replaces" || relationType === "repeals") {
      setConfirmSupersedeOpen(true);
      return;
    }
    await performUpload();
  };

  if (!token) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4 px-3 py-8 sm:px-0 sm:py-14">
        <button
          type="button"
          onClick={onNavigateAsk}
          className={cn(
            "inline-flex w-fit items-center gap-1 rounded-md text-xs font-medium text-muted-foreground",
            "transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Ask</span>
        </button>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Admin Console
              </h1>
              <p className="text-xs text-muted-foreground">
                Upload and manage municipal circulars
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-5 flex flex-col gap-3.5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cv-admin-email"
                className="text-xs font-medium text-foreground"
              >
                Email
              </label>
              <input
                id="cv-admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@civicverify.gov"
                className={cn(
                  "min-h-[40px] rounded-lg border border-input bg-background px-3 text-sm text-foreground",
                  "placeholder:text-muted-foreground focus:border-ring focus:outline-none",
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cv-admin-password"
                className="text-xs font-medium text-foreground"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="cv-admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className={cn(
                    "min-h-[40px] w-full rounded-lg border border-input bg-background pl-3 pr-10 text-sm text-foreground",
                    "placeholder:text-muted-foreground focus:border-ring focus:outline-none",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={cn(
                    "absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground",
                    "transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-status-superseded-border bg-status-superseded-bg px-3 py-2 text-xs text-status-superseded"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className={cn(
                "mt-1 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground",
                "transition-transform duration-150 hover:opacity-90 active:scale-[0.98]",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              {authLoading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {import.meta.env.DEV && (
            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-3.5">
              <button
                type="button"
                onClick={handleFillDemo}
                className={cn(
                  "inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 text-xs font-medium text-foreground",
                  "transition-colors hover:bg-muted active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <KeyRound className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                <span>Fill Demo Credentials</span>
              </button>
              <p className="text-center text-[11px] text-muted-foreground">
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                  admin@civicverify.gov
                </code>{" "}
                /{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                  admin123
                </code>
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-3 py-6 sm:px-6 sm:py-8">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onNavigateAsk}
            className={cn(
              "inline-flex w-fit items-center gap-1 rounded-md text-xs font-medium text-muted-foreground",
              "transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Ask</span>
          </button>
          <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            Circular Registry
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Upload official PDFs and track active vs. superseded amendments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            "inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground",
            "transition-colors hover:bg-muted active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Compact top stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Circulars", value: stats.total, tone: "text-foreground" },
          { label: "Active", value: stats.active, tone: "text-status-verified" },
          { label: "Superseded", value: stats.superseded, tone: "text-status-superseded" },
          { label: "Indexed Clauses", value: stats.clauses, tone: "text-foreground" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-card px-4 py-3"
          >
            <div className="text-[11px] font-medium text-muted-foreground">
              {stat.label}
            </div>
            <div
              className={cn(
                "mt-1 text-2xl font-semibold tracking-tight tabular-nums",
                stat.tone,
              )}
            >
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Upload PDF circular card */}
      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
          <Upload className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span>Upload New Circular</span>
        </h2>

        <form onSubmit={handleUpload} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="cv-doc-title"
              className="text-xs font-medium text-foreground"
            >
              Circular Title
            </label>
            <input
              id="cv-doc-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Trade License Fee Revision Circular No. 12/2026"
              className={cn(
                "min-h-[40px] rounded-lg border border-input bg-background px-3 text-sm text-foreground",
                "placeholder:text-muted-foreground focus:border-ring focus:outline-none",
              )}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cv-doc-date"
              className="text-xs font-medium text-foreground"
            >
              Effective Date
            </label>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <button
                  id="cv-doc-date"
                  type="button"
                  aria-label="Choose effective date"
                  className={cn(
                    "flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm tabular-nums text-foreground",
                    "transition-colors hover:border-ring/60",
                    "focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25",
                  )}
                >
                  <span>
                    {(() => {
                      const parsed = parseISO(effectiveDate);
                      return isValid(parsed)
                        ? format(parsed, "dd MMM yyyy")
                        : "Pick a date";
                    })()}
                  </span>
                  <CalendarIcon
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start">
                <Calendar
                  mode="single"
                  selected={
                    isValid(parseISO(effectiveDate))
                      ? parseISO(effectiveDate)
                      : undefined
                  }
                  defaultMonth={
                    isValid(parseISO(effectiveDate))
                      ? parseISO(effectiveDate)
                      : new Date(2026, 3, 1)
                  }
                  onSelect={(day) => {
                    if (!day) return;
                    setEffectiveDate(format(day, "yyyy-MM-dd"));
                    setDateOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="cv-doc-relation"
              className="text-xs font-medium text-foreground"
            >
              Amendment Relation
            </label>
            <Select
              value={relationType}
              onValueChange={(val) => {
                const next = val as AmendmentRelation;
                setRelationType(next);
                if (next === "none") setTargetDocId("");
              }}
            >
              <SelectTrigger id="cv-doc-relation" aria-label="Amendment Relation">
                <SelectValue placeholder="Select relation..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (New circular)</SelectItem>
                <SelectItem value="amends">Amends existing circular</SelectItem>
                <SelectItem value="replaces">Replaces existing circular</SelectItem>
                <SelectItem value="repeals">Repeals existing circular</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="cv-doc-target"
              className={cn(
                "text-xs font-medium",
                relationType === "none" ? "text-muted-foreground" : "text-foreground",
              )}
            >
              Target Circular
            </label>
            <Select
              disabled={relationType === "none"}
              value={targetDocId || undefined}
              onValueChange={(val) => setTargetDocId(val)}
            >
              <SelectTrigger id="cv-doc-target" aria-label="Target Circular">
                <SelectValue
                  placeholder={
                    relationType === "none"
                      ? "Not applicable for a new circular"
                      : "Select the prior circular..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {documents.map((doc) => (
                  <SelectItem key={doc.id} value={String(doc.id)}>
                    {doc.title} ({formatDisplayDate(doc.effective_date)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Drag-and-drop PDF zone with file preview & remove button */}
          <div className="sm:col-span-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
              className="sr-only"
              id="cv-doc-file"
            />
            {selectedFile ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-status-verified-border bg-status-verified-bg/40 px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-status-verified" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground">
                      {selectedFile.name}
                    </p>
                    <p className="text-[11px] tabular-nums text-muted-foreground">
                      {Math.max(1, Math.round(selectedFile.size / 1024))} KB · PDF document
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  aria-label="Remove selected file"
                  className={cn(
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground",
                    "transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="cv-doc-file"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFilePick(e.dataTransfer.files?.[0] ?? null);
                }}
                className={cn(
                  "flex min-h-[100px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-5 text-center transition-colors",
                  dragging
                    ? "border-ring bg-muted/70"
                    : "border-border bg-muted/30 hover:bg-muted/50",
                )}
              >
                <FileUp className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                <span className="text-xs font-medium text-foreground">
                  Drop a PDF circular here, or click to browse
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Text-based PDFs indexed automatically by clause
                </span>
              </label>
            )}
          </div>

          {uploadStep >= 0 && (
            <div
              aria-label="Upload progress"
              className="grid grid-cols-2 gap-2 rounded-[var(--radius-control)] border border-border bg-muted/35 p-3 text-[12px] sm:col-span-2 sm:grid-cols-4"
            >
              {["Upload", "Read", "Split into clauses", "Index"].map((label, idx) => {
                const done = uploadStep > idx;
                const active = uploadStep === idx;
                return (
                  <div
                    key={label}
                    className={cn(
                      "flex items-center gap-1.5 font-medium",
                      done
                        ? "text-status-verified"
                        : active
                          ? "text-brand"
                          : "text-muted-foreground",
                    )}
                  >
                    <CheckCircle2
                      className={cn("h-3.5 w-3.5 shrink-0", !done && !active && "opacity-40")}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>
          )}

          {(uploadError || uploadSuccess) && (
            <div className="sm:col-span-2">
              {uploadError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-status-superseded-border bg-status-superseded-bg px-3 py-2 text-xs text-status-superseded"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{uploadError}</span>
                </div>
              )}
              {uploadSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-status-verified-border bg-status-verified-bg px-3 py-2 text-xs text-status-verified"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{uploadSuccess}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={uploading}
              className={cn(
                "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground",
                "transition-transform duration-150 hover:opacity-90 active:scale-[0.98]",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploading ? "Indexing PDF..." : "Upload & Index"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Circulars table with Search, Status Filter Pills & Refresh */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Indexed Circulars
            </h2>
            <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
              {filteredDocuments.length}/{documents.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-52 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search circulars..."
                aria-label="Search circulars"
                className={cn(
                  "min-h-[34px] w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs text-foreground",
                  "placeholder:text-muted-foreground focus:border-ring focus:outline-none",
                )}
              />
            </div>

            <div
              className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5"
              role="group"
              aria-label="Filter by status"
            >
              {(["all", "active", "superseded"] as StatusFilter[]).map((key) => {
                const active = statusFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(key)}
                    className={cn(
                      "min-h-[28px] rounded-md px-2.5 text-[11px] font-medium capitalize transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {key}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void loadDocuments(token)}
              disabled={docsLoading}
              aria-label="Refresh circulars"
              title="Refresh circulars"
              className={cn(
                "inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-border bg-background text-muted-foreground",
                "transition-colors hover:bg-muted hover:text-foreground active:scale-[0.96]",
                "disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", docsLoading && "animate-spin")}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {docsError && (
          <div className="m-4 rounded-lg border border-status-superseded-border bg-status-superseded-bg px-3 py-2 text-xs text-status-superseded">
            {docsError}
          </div>
        )}

        {/* Mobile card view */}
        <div className="flex flex-col gap-2.5 p-3 md:hidden">
          {docsLoading && documents.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              Loading circulars...
            </p>
          ) : filteredDocuments.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">
              No circulars match your current filter.
            </p>
          ) : (
            filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-border bg-background/60 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-foreground">{doc.title}</p>
                    {doc.is_demo && (
                      <span className="mt-1 inline-block rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Demo document, not an official circular
                      </span>
                    )}
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
                      doc.status === "active"
                        ? "border-status-verified-border bg-status-verified-bg text-status-verified"
                        : "border-status-superseded-border bg-status-superseded-bg text-status-superseded",
                    )}
                  >
                    {doc.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="tabular-nums">{formatDisplayDate(doc.effective_date)}</span>
                    <span className="capitalize">
                      {doc.amendment_relation === "none" ? "Original" : doc.amendment_relation}
                    </span>
                    <span className="tabular-nums">{doc.clause_count} clauses</span>
                  </div>
                  {confirmDeleteId === doc.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === doc.id}
                        onClick={() => void handleDeleteDocument(doc.id)}
                        className="rounded border border-status-superseded-border bg-status-superseded-bg px-2 py-0.5 text-[11px] font-medium text-status-superseded disabled:opacity-50"
                      >
                        {deletingId === doc.id ? "Deleting..." : "Confirm"}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === doc.id}
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(doc.id)}
                      aria-label={`Delete ${doc.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:border-status-superseded-border hover:bg-status-superseded-bg hover:text-status-superseded"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop table view */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2.5 sm:px-5">Title</th>
                <th className="px-4 py-2.5">Effective</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Relation</th>
                <th className="px-4 py-2.5 text-right">Clauses</th>
                <th className="px-4 py-2.5 text-right sm:px-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {docsLoading && documents.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground sm:px-5"
                  >
                    Loading circulars...
                  </td>
                </tr>
              ) : filteredDocuments.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-muted-foreground sm:px-5"
                  >
                    No circulars match your current filter.
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((doc) => (
                  <tr
                    key={doc.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium text-foreground sm:px-5">
                      <div>{doc.title}</div>
                      {doc.is_demo && (
                        <span className="mt-1 inline-block rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Demo document, not an official circular
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-muted-foreground">
                      {formatDisplayDate(doc.effective_date)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize",
                          doc.status === "active"
                            ? "border-status-verified-border bg-status-verified-bg text-status-verified"
                            : "border-status-superseded-border bg-status-superseded-bg text-status-superseded",
                        )}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {doc.amendment_relation === "none" ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span className="inline-flex items-center rounded-md border border-status-amended-border bg-status-amended-bg px-1.5 py-0.5 text-[11px] font-medium capitalize text-status-amended">
                          {doc.amendment_relation}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-foreground">
                      {doc.clause_count}
                    </td>
                    <td className="px-4 py-3 text-right sm:px-5">
                      {confirmDeleteId === doc.id ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === doc.id}
                            onClick={() => void handleDeleteDocument(doc.id)}
                            className="rounded border border-status-superseded-border bg-status-superseded-bg px-2 py-1 text-[11px] font-medium text-status-superseded transition-colors hover:bg-status-superseded/20 disabled:opacity-50"
                          >
                            {deletingId === doc.id ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === doc.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(doc.id)}
                          aria-label={`Delete ${doc.title}`}
                          title="Delete circular"
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-transparent text-muted-foreground transition-colors hover:border-status-superseded-border hover:bg-status-superseded-bg hover:text-status-superseded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Amendment chain view */}
      {amendmentChains.length > 0 && (
        <section className="rounded-[var(--radius-card)] border border-border bg-card p-4 sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-foreground">
            <GitBranch className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Amendment Chain</span>
          </h2>
          <div className="flex flex-col gap-2.5">
            {amendmentChains.map((edge) => (
              <div
                key={edge.id}
                className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-border bg-muted/30 p-3 text-[13px] sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="font-medium text-foreground">
                  {edge.fromTitle}{" "}
                  <span className="text-[12px] tabular-nums text-muted-foreground">
                    ({formatDisplayDate(edge.fromDate)})
                  </span>
                </span>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-status-amended-border bg-status-amended-bg px-2 py-0.5 text-[11px] font-semibold capitalize text-status-amended">
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  {edge.relation}
                </span>
                <span className="text-muted-foreground">
                  {edge.targetTitle}{" "}
                  <span className="text-[11px] capitalize">({edge.targetStatus})</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Confirmation dialog before replaces / repeals */}
      <Dialog.Root open={confirmSupersedeOpen} onOpenChange={setConfirmSupersedeOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-background/60 backdrop-blur-[2px]" />
          <Dialog.Content
            aria-label="Confirm superseding circular"
            className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-card)] border border-border bg-card p-5 text-card-foreground shadow-[var(--shadow-floating)] focus:outline-none"
          >
            <Dialog.Title className="text-[17px] font-semibold text-foreground">
              Confirm circular replacement
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
              This upload will mark{" "}
              <strong className="font-semibold text-foreground">
                {targetDocument?.title ?? `Circular #${targetDocId}`}
              </strong>{" "}
              as <strong className="font-semibold text-status-superseded">Superseded</strong> because
              the relation is set to{" "}
              <strong className="font-semibold text-foreground capitalize">{relationType}</strong>.
            </Dialog.Description>
            <div className="mt-5 flex justify-end gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="inline-flex min-h-[40px] items-center rounded-[var(--radius-control)] border border-border bg-background px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={() => void performUpload()}
                className="inline-flex min-h-[40px] items-center rounded-[var(--radius-control)] bg-destructive px-4 text-[13px] font-semibold text-destructive-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Confirm &amp; Supersede
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
