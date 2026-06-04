import { mockApi } from "./mockApi";
import type {
  Assignment,
  AssignmentPolicy,
  AssignmentRosterRow,
  AuditLog,
  AiUseContext,
  Draft,
  DraftSupportingFile,
  EvidenceReport,
  ExportJob,
  FileObject,
  NotificationItem,
  Paginated,
  ProseMirrorContent,
  ReportSection,
  ReportSignal,
  ReviewerNote,
  SessionEvent,
  StruggleIndicator,
  StudentAssignment,
  Submission,
  UserRole,
  UserSummary
} from "../types";
import { plainTextFromProseMirror } from "../utils";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";
const INSTITUTION_ID = import.meta.env.VITE_INSTITUTION_ID || "inst_demo";
const USE_MOCK = import.meta.env.VITE_USE_MOCK_API === "true";
const pendingUploads = new Map<string, { size_bytes: number; sha256: string }>();

const defaultPolicy: AssignmentPolicy = {
  autosave_interval_seconds: 10,
  paste_policy: "allowed_with_tracking",
  ai_use_policy: "disclose_if_used",
  allow_reopen: true,
  reflection_prompts_enabled: true
};

const emptyDoc: ProseMirrorContent = {
  format: "prosemirror_json",
  body: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "" }] }]
  }
};

function query(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

function maybeJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  return fallback;
}

function summarizeRequirements(requirements: string) {
  const trimmed = requirements.trim();
  if (!trimmed) return "No requirements have been added yet.";
  return trimmed.length > 150 ? `${trimmed.slice(0, 147)}...` : trimmed;
}

function parsePgComposite(value: string): string[] | null {
  const trimmed = value.trim();
  if (!trimmed.startsWith("(") || !trimmed.endsWith(")")) return null;
  const body = trimmed.slice(1, -1);
  const fields: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < body.length; index += 1) {
    const char = body[index];
    if (quoted) {
      if (char === "\"" && body[index + 1] === "\"") {
        current += "\"";
        index += 1;
      } else if (char === "\"") {
        quoted = false;
      } else {
        current += char;
      }
      continue;
    }
    if (char === "\"") quoted = true;
    else if (char === ",") {
      fields.push(current);
      current = "";
    } else current += char;
  }
  fields.push(current);
  return fields;
}

function parseAssignmentComposite(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "string") return null;
  const fields = parsePgComposite(value);
  if (!fields || fields.length < 13) return null;
  const [
    id,
    institution_id,
    educator_id,
    title,
    subject,
    requirements,
    teacher_contact,
    state,
    deadline_at,
    published_at,
    policy,
    created_at,
    updated_at
  ] = fields;
  return {
    id,
    institution_id,
    educator_id,
    title,
    subject,
    requirements,
    teacher_contact,
    state,
    deadline_at,
    published_at: published_at || null,
    policy: maybeJson(policy),
    created_at,
    updated_at
  };
}

function normalizePolicy(value: unknown): AssignmentPolicy {
  const policy = asRecord(maybeJson(value));
  return {
    autosave_interval_seconds: asNumber(policy.autosave_interval_seconds, defaultPolicy.autosave_interval_seconds),
    paste_policy: asString(policy.paste_policy, defaultPolicy.paste_policy) as AssignmentPolicy["paste_policy"],
    ai_use_policy: asString(policy.ai_use_policy, defaultPolicy.ai_use_policy) as AssignmentPolicy["ai_use_policy"],
    allow_reopen: asBoolean(policy.allow_reopen, defaultPolicy.allow_reopen),
    reflection_prompts_enabled: asBoolean(
      policy.reflection_prompts_enabled,
      defaultPolicy.reflection_prompts_enabled
    )
  };
}

function normalizeAssignment(value: unknown): Assignment {
  const raw = asRecord(parseAssignmentComposite(value) ?? asRecord(value).assignment ?? value);
  const requirements = asString(raw.requirements);
  const summary = asRecord(raw.summary ?? raw);
  return {
    id: asString(raw.id),
    title: asString(raw.title, "Untitled assignment"),
    subject: asString(raw.subject, "Writing"),
    requirements,
    requirements_summary: asString(raw.requirements_summary, summarizeRequirements(requirements)),
    teacher_contact: asString(raw.teacher_contact, "educator@example.edu"),
    state: asString(raw.state, raw.published_at ? "active" : "draft") as Assignment["state"],
    published_at: typeof raw.published_at === "string" ? raw.published_at : null,
    deadline_at: asString(raw.deadline_at, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()),
    policy: normalizePolicy(raw.policy),
    summary: {
      received_count: asNumber(summary.received_count),
      unreceived_count: asNumber(summary.unreceived_count),
      active_session_count: asNumber(summary.active_session_count ?? summary.live_session_count),
      review_queue_count: asNumber(summary.review_queue_count)
    }
  };
}

function normalizeUser(value: unknown, role: UserRole = "student"): UserSummary {
  const raw = asRecord(value);
  return {
    id: asString(raw.id ?? raw.user_id ?? raw.student_id),
    display_name: asString(raw.display_name ?? raw.name ?? raw.email, "Unknown user"),
    email: asString(raw.email, "unknown@example.edu"),
    role: asString(raw.role, role) as UserRole,
    institution_id: asString(raw.institution_id, INSTITUTION_ID)
  };
}

function normalizeFile(value: unknown): FileObject {
  const raw = asRecord(asRecord(value).file ?? value);
  const download = asRecord(raw.download);
  return {
    id: asString(raw.file_id ?? raw.id),
    purpose: asString(raw.purpose, "student_supporting_file") as FileObject["purpose"],
    owner_user_id: asString(raw.owner_user_id ?? raw.created_by_user_id),
    institution_id: asString(raw.institution_id, INSTITUTION_ID),
    filename: asString(raw.filename, "uploaded-file"),
    content_type: asString(raw.content_type, "application/octet-stream"),
    size_bytes: asNumber(raw.size_bytes),
    sha256: asString(raw.sha256),
    scan_status: asString(raw.scan_status, "pending") as FileObject["scan_status"],
    status: asString(raw.status, "processing") as FileObject["status"],
    created_at: asString(raw.created_at, new Date().toISOString()),
    download: {
      url: asString(download.url),
      expires_at: asString(download.expires_at)
    },
    processing_steps: raw.processing_steps as FileObject["processing_steps"]
  };
}

function normalizeAttachment(value: unknown) {
  const raw = asRecord(value);
  return {
    id: asString(raw.id),
    assignment_id: asString(raw.assignment_id),
    label: asString(raw.label, asString(raw.filename, "Attachment")),
    file: normalizeFile(raw.file ?? { ...raw, id: raw.file_id ?? raw.id })
  };
}

function normalizeRosterRow(value: unknown): AssignmentRosterRow {
  const raw = asRecord(value);
  const student = normalizeUser(raw.student ?? {
    id: raw.student_id,
    display_name: raw.display_name,
    email: raw.email,
    institution_id: raw.institution_id
  });
  return {
    student,
    state: asString(raw.state, "not_started") as AssignmentRosterRow["state"],
    editing_time_seconds: asNumber(raw.editing_time_seconds),
    word_count: asNumber(raw.word_count),
    editing_cycle_days: asNumber(raw.editing_cycle_days),
    review_available: asBoolean(raw.review_available),
    progress_available: asBoolean(raw.progress_available),
    last_activity_at: asString(raw.last_activity_at, asString(raw.submitted_at, new Date().toISOString())),
    report_id: typeof raw.report_id === "string" ? raw.report_id : undefined
  };
}

function normalizeStudentAssignment(value: unknown): StudentAssignment {
  const raw = asRecord(asRecord(value).student_assignment ?? value);
  const assignment = normalizeAssignment(raw.assignment ?? raw);
  const state = asString(raw.state, "not_started") as StudentAssignment["state"];
  const draft = asRecord(raw.draft);
  const hasDraft = Boolean(raw.draft_id || draft.id);
  const summary = asRecord(raw.writing_summary);
  return {
    assignment,
    state,
    is_new: asBoolean(raw.is_new, state === "new" || state === "not_started"),
    teacher: {
      id: asString(raw.teacher_id ?? asRecord(raw.teacher).id, "teacher"),
      display_name: asString(raw.teacher_display_name ?? asRecord(raw.teacher).display_name, assignment.teacher_contact)
    },
    draft: hasDraft
      ? {
          id: asString(raw.draft_id ?? draft.id),
          version: asNumber(raw.draft_version ?? draft.version),
          word_count: asNumber(raw.word_count ?? draft.word_count),
          last_saved_at: asString(raw.last_saved_at ?? draft.last_saved_at, new Date().toISOString())
        }
      : null,
    writing_summary: {
      editing_time_seconds: asNumber(summary.editing_time_seconds ?? raw.editing_time_seconds),
      editing_cycle_days: asNumber(summary.editing_cycle_days ?? raw.editing_cycle_days),
      total_word_count: asNumber(summary.total_word_count ?? raw.word_count ?? draft.word_count)
    }
  };
}

function contentFromPlainText(text: string): ProseMirrorContent {
  return {
    format: "prosemirror_json",
    body: {
      type: "doc",
      content: text.split(/\n+/).map((line) => ({
        type: "paragraph",
        content: line ? [{ type: "text", text: line }] : []
      }))
    }
  };
}

function normalizeContent(value: unknown): ProseMirrorContent {
  const parsed = maybeJson(value);
  if (typeof parsed === "string") return contentFromPlainText(parsed);
  const raw = asRecord(parsed);
  if (raw.format === "prosemirror_json" && raw.body && typeof raw.body === "object") {
    return raw as unknown as ProseMirrorContent;
  }
  if (raw.type === "doc") {
    return { format: "prosemirror_json", body: raw };
  }
  return emptyDoc;
}

function normalizeDraft(value: unknown): { draft: Draft } {
  const raw = asRecord(asRecord(value).draft ?? value);
  return {
    draft: {
      id: asString(raw.id ?? raw.draft_id),
      assignment_id: asString(raw.assignment_id),
      student_id: asString(raw.student_id),
      content: normalizeContent(raw.content),
      version: asNumber(raw.version),
      status: asString(raw.status, "in_progress") as Draft["status"],
      word_count: asNumber(raw.word_count),
      last_saved_at: asString(raw.last_saved_at ?? raw.updated_at, new Date().toISOString()),
      title: asString(raw.title, "Working draft")
    }
  };
}

function normalizeSupportingFile(value: unknown): DraftSupportingFile {
  const raw = asRecord(value);
  return {
    id: asString(raw.id),
    draft_id: asString(raw.draft_id),
    label: asString(raw.label, asString(raw.filename, "Supporting file")),
    declared_purpose: asString(raw.declared_purpose, "Source or supporting material"),
    file: normalizeFile(raw.file ?? { ...raw, id: raw.file_id ?? raw.id })
  };
}

function normalizeSubmission(value: unknown): Submission {
  const raw = asRecord(value);
  return {
    id: asString(raw.id),
    draft_id: asString(raw.draft_id),
    submitted_at: asString(raw.submitted_at, new Date().toISOString()),
    content_hash: asString(raw.content_hash),
    supporting_file_count: asNumber(raw.supporting_file_count),
    state: asString(raw.state, "submitted") as Submission["state"]
  };
}

function normalizeReviewPriority(value: unknown): EvidenceReport["review_priority"] {
  const priority = asString(value, "routine");
  if (priority === "normal") return "routine";
  if (priority === "routine" || priority === "needs_context" || priority === "support_first") return priority;
  return "routine";
}

function normalizeReport(value: unknown): EvidenceReport {
  const raw = asRecord(asRecord(value).report ?? value);
  return {
    id: asString(raw.id ?? raw.report_id),
    submission_id: asString(raw.submission_id),
    assignment_id: asString(raw.assignment_id),
    student_id: asString(raw.student_id),
    status: asString(raw.status, "ready") as EvidenceReport["status"],
    generated_at: asString(raw.generated_at ?? raw.created_at, new Date().toISOString()),
    analysis_version: asString(raw.analysis_version, "analysis_2026_04_01"),
    review_priority: normalizeReviewPriority(raw.review_priority),
    viewed_at: typeof raw.viewed_at === "string" ? raw.viewed_at : null,
    resolved_at: typeof raw.resolved_at === "string" ? raw.resolved_at : null
  };
}

function normalizeReportSection(value: unknown): ReportSection {
  const raw = asRecord(value);
  return {
    id: asString(raw.id ?? raw.section_key),
    title: asString(raw.title, "Report section"),
    provenance: asString(raw.provenance, "derived") as ReportSection["provenance"],
    summary: asString(raw.summary),
    data: asRecord(maybeJson(raw.data)),
    evidence_refs: Array.isArray(raw.evidence_refs) ? raw.evidence_refs as Array<Record<string, unknown>> : []
  };
}

function normalizeReportSignal(value: unknown): ReportSignal {
  const raw = asRecord(value);
  return {
    id: asString(raw.id),
    type: asString(raw.type, "review_signal"),
    severity: asString(raw.severity, "low") as ReportSignal["severity"],
    provenance: asString(raw.provenance, "derived") as ReportSignal["provenance"],
    title: asString(raw.title, "Review signal"),
    explanation: asString(raw.explanation),
    evidence_refs: Array.isArray(raw.evidence_refs) ? raw.evidence_refs as Array<Record<string, unknown>> : [],
    review_guidance: asString(raw.review_guidance, "Use this as a review prompt, not a verdict.")
  };
}

function normalizeStruggleIndicator(value: unknown): StruggleIndicator {
  const raw = asRecord(value);
  return {
    type: asString(raw.type, "support_context"),
    severity: asString(raw.severity, "low") as StruggleIndicator["severity"],
    section_hint: asString(raw.section_hint, "writing process"),
    explanation: asString(raw.explanation),
    support_guidance: asString(raw.support_guidance, "Use this as support context.")
  };
}

function normalizeAiUseContext(value: unknown): AiUseContext {
  const raw = asRecord(value);
  const disclosures = Array.isArray(raw.student_disclosures) ? raw.student_disclosures.map((item) => {
    const disclosure = asRecord(item);
    return {
      id: asString(disclosure.id),
      tool_type: asString(disclosure.tool_type, "ai_assistant"),
      tool_name: asString(disclosure.tool_name, "AI tool"),
      used_for: Array.isArray(disclosure.used_for) ? disclosure.used_for.map(String) : [],
      created_at: asString(disclosure.created_at, new Date().toISOString()),
      free_text: typeof disclosure.free_text === "string" ? disclosure.free_text : undefined
    };
  }) : [];
  return {
    assignment_policy: asString(raw.assignment_policy, "disclose_if_used") as AiUseContext["assignment_policy"],
    student_disclosures: disclosures,
    related_segments: Array.isArray(raw.related_segments) ? raw.related_segments as AiUseContext["related_segments"] : [],
    guidance: asString(raw.guidance, "Use this context to compare disclosed use with assignment policy.")
  };
}

function normalizeReviewerNote(value: unknown): ReviewerNote {
  const raw = asRecord(asRecord(value).reviewer_note ?? asRecord(value).note ?? value);
  return {
    id: asString(raw.id),
    report_id: asString(raw.report_id),
    author: normalizeUser(raw.author ?? {
      id: raw.author_user_id,
      display_name: raw.author_display_name,
      email: raw.author_email,
      role: "educator",
      institution_id: raw.institution_id
    }, "educator"),
    body: asString(raw.body),
    visibility: "private_reviewers",
    evidence_refs: Array.isArray(raw.evidence_refs) ? raw.evidence_refs as Array<Record<string, unknown>> : [],
    created_at: asString(raw.created_at, new Date().toISOString())
  };
}

function normalizeExportJob(value: unknown): ExportJob {
  const raw = asRecord(asRecord(value).export_job ?? value);
  return {
    id: asString(raw.id),
    type: asString(raw.type, "report_pdf") as ExportJob["type"],
    status: asString(raw.status, "queued") as ExportJob["status"],
    created_at: asString(raw.created_at, new Date().toISOString()),
    download_url: typeof raw.download_url === "string" ? raw.download_url : undefined,
    expires_at: typeof raw.expires_at === "string" ? raw.expires_at : undefined
  };
}

function normalizeNotification(value: unknown): NotificationItem {
  const raw = asRecord(value);
  return {
    id: asString(raw.id),
    type: asString(raw.type),
    title: asString(raw.title, "Notification"),
    body: asString(raw.body),
    created_at: asString(raw.created_at, new Date().toISOString()),
    read_at: typeof raw.read_at === "string" ? raw.read_at : null
  };
}

function normalizeAuditLog(value: unknown): AuditLog {
  const raw = asRecord(value);
  return {
    id: asString(raw.id),
    actor: normalizeUser(raw.actor ?? {
      id: raw.actor_user_id,
      display_name: raw.actor_display_name,
      email: raw.actor_email,
      role: "admin",
      institution_id: raw.institution_id
    }, "admin"),
    action: asString(raw.action),
    resource_type: asString(raw.resource_type),
    resource_id: asString(raw.resource_id),
    created_at: asString(raw.created_at, new Date().toISOString()),
    metadata: asRecord(maybeJson(raw.metadata))
  };
}

function normalizePaginated<T>(payload: unknown, mapItem: (value: unknown) => T): Paginated<T> {
  const raw = asRecord(payload);
  const items = Array.isArray(payload) ? payload : Array.isArray(raw.items) ? raw.items : [];
  const page = asRecord(raw.page);
  return {
    items: items.map(mapItem),
    page: {
      next_cursor: typeof page.next_cursor === "string" ? page.next_cursor : null,
      has_more: asBoolean(page.has_more)
    }
  };
}

function normalizeTimelineEvent(value: unknown): SessionEvent {
  const raw = asRecord(value);
  const metadata = asRecord(maybeJson(raw.metadata));
  return {
    event_id: asString(raw.event_id ?? raw.id),
    client_event_id: asString(raw.client_event_id ?? raw.event_id ?? raw.id),
    session_id: typeof raw.session_id === "string" ? raw.session_id : undefined,
    draft_id: typeof raw.draft_id === "string" ? raw.draft_id : undefined,
    event_type: asString(raw.event_type, "save") as SessionEvent["event_type"],
    client_ts: asString(raw.client_ts ?? raw.occurred_at, new Date().toISOString()),
    server_ts: typeof raw.server_ts === "string" ? raw.server_ts : undefined,
    seq_no: asNumber(raw.seq_no),
    position_start: asNumber(raw.position_start),
    position_end: asNumber(raw.position_end),
    char_count: asNumber(raw.char_count),
    content_excerpt: asString(raw.content_excerpt ?? metadata.excerpt),
    source: typeof raw.source === "string" ? raw.source : undefined,
    metadata
  };
}

function sameOriginUploadUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      return `${parsed.pathname}${parsed.search}`;
    }
    return url;
  } catch {
    return url;
  }
}

async function sha256File(file: File) {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return `sha256:${Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("drafttrace.accessToken");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  headers.set("X-Request-Id", crypto.randomUUID());
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message ?? `Request failed: ${response.status}`);
  }
  if (response.status === 204) return {} as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : {}) as T;
}

const realApi = {
  auth: {
    login: (email: string, password: string, institution_hint?: string) =>
      request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, institution_hint })
      }),
    startPasswordless: (email: string, return_to: string) =>
      request("/auth/passwordless/start", {
        method: "POST",
        body: JSON.stringify({ email, return_to })
      }),
    verifyPasswordless: (challenge_id: string, code: string) =>
      request("/auth/passwordless/verify", {
        method: "POST",
        body: JSON.stringify({ challenge_id, code })
      }),
    refresh: (refresh_token: string) =>
      request("/auth/refresh", { method: "POST", body: JSON.stringify({ refresh_token }) }),
    logout: (refresh_token?: string) =>
      request("/auth/logout", { method: "POST", body: JSON.stringify({ refresh_token }) }),
    resolveInvite: (token: string) => request(`/auth/invites/${token}`),
    acceptInvite: (token: string, user_id: string) =>
      request(`/auth/invites/${token}/accept`, { method: "POST", body: JSON.stringify({ user_id }) })
  },
  me: {
    get: () => request("/me"),
    updateSettings: (settings: unknown) =>
      request("/me/settings", { method: "PATCH", body: JSON.stringify(settings) })
  },
  assignments: {
    listEducator: async (params: { sort?: string; state?: string; q?: string } = {}) =>
      normalizePaginated(await request(`/educator/assignments${query(params)}`), normalizeAssignment),
    create: async (payload: unknown) => {
      const created = await request("/assignments", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(payload)
      });
      return { ...asRecord(created), assignment: normalizeAssignment(asRecord(created).assignment ?? created) };
    },
    get: async (id: string) => {
      const detail = await request(`/assignments/${id}`);
      const raw = asRecord(detail);
      return {
        ...raw,
        assignment: normalizeAssignment(raw.assignment ?? raw),
        attachments: Array.isArray(raw.attachments) ? raw.attachments.map(normalizeAttachment) : []
      };
    },
    update: async (id: string, payload: unknown) => {
      const updated = await request(`/assignments/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
      return { ...asRecord(updated), assignment: normalizeAssignment(asRecord(updated).assignment ?? updated) };
    },
    publish: async (id: string) => {
      const published = await request(`/assignments/${id}/publish`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() }
      });
      return { ...asRecord(published), assignment: normalizeAssignment(asRecord(published).assignment ?? published) };
    },
    duplicate: async (id: string, title: string) => {
      const duplicated = await request(`/assignments/${id}/duplicate`, {
        method: "POST",
        body: JSON.stringify({ title })
      });
      return { ...asRecord(duplicated), assignment: normalizeAssignment(asRecord(duplicated).assignment ?? duplicated) };
    },
    archive: (id: string) => request(`/assignments/${id}/archive`, { method: "POST" }),
    reopen: (id: string, student_id: string, reason: string, deadline_at: string) =>
      request(`/assignments/${id}/reopen`, {
        method: "POST",
        body: JSON.stringify({ student_id, reason, deadline_at })
      }),
    createInvites: (id: string, emails: string[]) =>
      request(`/assignments/${id}/distribution/invites`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ emails, send_email: true })
      }),
    createShareLink: (id: string, expires_at: string, restricted_to_domain: string) =>
      request(`/assignments/${id}/distribution/link`, {
        method: "POST",
        body: JSON.stringify({ expires_at, restricted_to_domain })
      }),
    getQrCode: (id: string) => request(`/assignments/${id}/distribution/qr`),
    rosterSummary: async (id: string) =>
      normalizePaginated(await request(`/assignments/${id}/roster-summary`), normalizeRosterRow),
    liveSessions: (id: string) => request(`/assignments/${id}/live-sessions`)
  },
  uploads: {
    create: async (file: File, purpose: string, scope: { type: string; id: string }) => {
      const sha256 = await sha256File(file);
      const response = await request<{
        upload_session: {
          id: string;
          file_id: string;
          upload: { method: "PUT"; url: string; headers: Record<string, string> };
        };
      }>("/uploads", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          purpose,
          filename: file.name,
          content_type: file.type || "application/octet-stream",
          size_bytes: file.size,
          sha256,
          scope
        })
      });
      await fetch(sameOriginUploadUrl(response.upload_session.upload.url), {
        method: response.upload_session.upload.method,
        headers: response.upload_session.upload.headers,
        body: file
      });
      pendingUploads.set(response.upload_session.id, { size_bytes: file.size, sha256 });
      return response;
    },
    complete: async (upload_session_id: string) => {
      const upload = pendingUploads.get(upload_session_id);
      const completed = await request(`/uploads/${upload_session_id}/complete`, {
        method: "POST",
        body: JSON.stringify(upload ?? { size_bytes: 0, sha256: "" })
      });
      return { ...asRecord(completed), file: normalizeFile(asRecord(completed).file ?? completed) };
    },
    cancel: (upload_session_id: string) => request(`/uploads/${upload_session_id}/cancel`, { method: "POST" }),
    get: async (file_id: string) => ({ file: normalizeFile((await request(`/files/${file_id}`)) as unknown) }),
    downloadUrl: (file_id: string) => request(`/files/${file_id}/download-url`, { method: "POST" })
  },
  student: {
    listAssignments: async (params: { state?: string; sort?: string } = {}) =>
      normalizePaginated(await request(`/student/assignments${query(params)}`), normalizeStudentAssignment),
    getAssignment: async (assignment_id: string) => ({
      student_assignment: normalizeStudentAssignment(
        asRecord(await request(`/student/assignments/${assignment_id}`)).student_assignment
      )
    }),
    getOrCreateDraft: async (assignment_id: string) =>
      normalizeDraft(await request(`/assignments/${assignment_id}/drafts`, { method: "POST" })),
    getDraft: async (draft_id: string) => normalizeDraft(await request(`/drafts/${draft_id}`)),
    autosave: (draft_id: string, base_version: number, content: unknown, word_count: number) =>
      request(`/drafts/${draft_id}/autosave`, {
        method: "PATCH",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ base_version, content, word_count })
      }),
    startSession: (draft_id: string) =>
      request(`/drafts/${draft_id}/sessions`, {
        method: "POST",
        body: JSON.stringify({
          client_instance_id: crypto.randomUUID(),
          editor_version: "web-0.1.0",
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        })
      }),
    heartbeat: (session_id: string, word_count: number, draft_version: number, visibility: "visible" | "hidden") =>
      request(`/sessions/${session_id}/heartbeat`, {
        method: "POST",
        body: JSON.stringify({ client_ts: new Date().toISOString(), draft_version, word_count, visibility })
      }),
    batchEvents: (session_id: string, events: unknown[]) =>
      request(`/sessions/${session_id}/events:batch`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ events })
      }),
    submitReflection: (draft_id: string, prompt_id: string, response: unknown) =>
      request(`/drafts/${draft_id}/reflection-checkins`, {
        method: "POST",
        body: JSON.stringify({ prompt_id, response })
      }),
    submitToolUse: (draft_id: string, payload: unknown) =>
      request(`/drafts/${draft_id}/tool-use-disclosures`, {
        method: "POST",
        body: JSON.stringify(payload)
      }),
    addSupportingFile: async (draft_id: string, file_id: string, label: string, declared_purpose: string) => {
      const created = await request(`/drafts/${draft_id}/supporting-files`, {
        method: "POST",
        body: JSON.stringify({ file_id, label, declared_purpose })
      });
      return { supporting_file: normalizeSupportingFile(asRecord(created).supporting_file ?? created) };
    },
    listSupportingFiles: async (draft_id: string) =>
      normalizePaginated(await request(`/drafts/${draft_id}/supporting-files`), normalizeSupportingFile),
    getSubmission: async (submission_id: string) => {
      const detail = asRecord(await request(`/submissions/${submission_id}`));
      return { ...detail, submission: normalizeSubmission(detail.submission) };
    },
    submitDraft: (draft_id: string, draft_version: number, supporting_file_ids: string[]) =>
      request(`/drafts/${draft_id}/submit`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ draft_version, confirm_final: true, supporting_file_ids })
      })
  },
  reports: {
    list: async () => {
      const result = await request(`/reports`);
      return normalizePaginated(result, (item) => {
        const raw = asRecord(item);
        return {
          report: normalizeReport(raw.report ?? raw),
          assignment: normalizeAssignment(raw.assignment),
          student: normalizeUser(raw.student)
        };
      }).items;
    },
    get: async (report_id: string) => {
      const detail = asRecord(await request(`/reports/${report_id}`));
      return {
        ...detail,
        report: normalizeReport(detail.report),
        assignment: normalizeAssignment(detail.assignment),
        student: normalizeUser(detail.student),
        submission: normalizeSubmission(detail.submission),
        sections: Array.isArray(detail.sections) ? detail.sections.map(normalizeReportSection) : []
      };
    },
    bySubmission: async (submission_id: string) => {
      const detail = asRecord(await request(`/submissions/${submission_id}/report`));
      return {
        ...detail,
        report: normalizeReport(detail.report),
        assignment: normalizeAssignment(detail.assignment),
        student: normalizeUser(detail.student),
        submission: normalizeSubmission(detail.submission),
        sections: Array.isArray(detail.sections) ? detail.sections.map(normalizeReportSection) : []
      };
    },
    timeline: async (report_id: string, event_type?: string) =>
      normalizePaginated(await request(`/reports/${report_id}/timeline${query({ event_type })}`), normalizeTimelineEvent),
    snapshot: async (report_id: string, at_seq_no: number) => {
      const snapshot = asRecord(await request(`/reports/${report_id}/snapshots${query({ at_seq_no: String(at_seq_no) })}`));
      const content = normalizeContent(snapshot.content);
      return {
        ...snapshot,
        content: {
          format: "plain_text",
          body: plainTextFromProseMirror(content) || "No snapshot content is available yet."
        }
      };
    },
    pasteEvents: (report_id: string) => request(`/reports/${report_id}/paste-events`),
    signals: async (report_id: string) =>
      normalizePaginated(await request(`/reports/${report_id}/signals`), normalizeReportSignal),
    struggles: async (report_id: string) =>
      normalizePaginated(await request(`/reports/${report_id}/struggle-indicators`), normalizeStruggleIndicator),
    aiUseContext: async (report_id: string) => normalizeAiUseContext(await request(`/reports/${report_id}/ai-use-context`)),
    notes: async (report_id: string) =>
      normalizePaginated(await request(`/reports/${report_id}/reviewer-notes`), normalizeReviewerNote),
    createNote: async (report_id: string, body: string, evidence_refs: unknown[]) => {
      const created = await request(`/reports/${report_id}/reviewer-notes`, {
        method: "POST",
        body: JSON.stringify({ body, visibility: "private_reviewers", evidence_refs })
      });
      return { note: normalizeReviewerNote(created) };
    },
    assignSecondReview: (report_id: string, reviewer_id: string, reason: string) =>
      request(`/reports/${report_id}/review-assignments`, {
        method: "POST",
        body: JSON.stringify({ reviewer_id, reason })
      }),
    resolve: (report_id: string, resolution: string, rationale: string) =>
      request(`/reports/${report_id}/resolve`, {
        method: "POST",
        body: JSON.stringify({ resolution, rationale })
      }),
    createExport: async (report_id: string, type: string) => {
      const created = await request(`/reports/${report_id}/exports`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ type })
      });
      return { export_job: normalizeExportJob(created) };
    },
    getExport: async (export_id: string) => ({ export_job: normalizeExportJob(await request(`/exports/${export_id}`)) }),
    markViewed: (report_id: string) => request(`/reports/${report_id}/viewed`, { method: "POST" })
  },
  notifications: {
    list: async (unread = false) =>
      normalizePaginated(await request(`/notifications${query({ unread: unread ? "true" : undefined })}`), normalizeNotification),
    sendReminder: (assignment_id: string, target: string, message: string) =>
      request(`/assignments/${assignment_id}/reminders`, {
        method: "POST",
        body: JSON.stringify({ target, message })
      })
  },
  admin: {
    policy: () => request(`/institutions/${INSTITUTION_ID}/policy`),
    updatePolicy: (policy: unknown) =>
      request(`/institutions/${INSTITUTION_ID}/policy`, { method: "PATCH", body: JSON.stringify(policy) }),
    auditLogs: async (params: { actor_id?: string; resource_type?: string } = {}) =>
      normalizePaginated(await request(`/admin/audit-logs${query(params)}`), normalizeAuditLog),
    analysisHealth: () => request("/admin/analysis-jobs/health")
  },
  helpers: mockApi.helpers
};

export const api: typeof mockApi = USE_MOCK ? mockApi : (realApi as unknown as typeof mockApi);

export type ApiClient = typeof api;
