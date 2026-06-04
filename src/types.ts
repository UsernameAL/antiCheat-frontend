export type UserRole = "student" | "educator" | "admin";
export type ActiveRole = UserRole | "reviewer";

export type AuthProvider =
  | "email_password"
  | "passwordless_email"
  | "google_workspace"
  | "microsoft"
  | "oidc"
  | "saml";

export type AuthSessionState = "active" | "expired" | "revoked";

export type AuthScopeType =
  | "institution"
  | "class"
  | "assignment"
  | "draft"
  | "submission"
  | "report";

export type AssignmentState = "draft" | "published" | "active" | "closed" | "archived";

export type StudentAssignmentState =
  | "new"
  | "not_started"
  | "in_progress"
  | "submitted"
  | "reopened"
  | "under_review"
  | "finalized";

export type SessionState = "active" | "idle" | "paused" | "reconnecting" | "closed";

export type EventType =
  | "insert"
  | "delete"
  | "replace"
  | "paste"
  | "cut"
  | "cursor_move"
  | "focus_blur"
  | "focus_restore"
  | "save"
  | "submit"
  | "reflection_checkin"
  | "tool_use_disclosure";

export type EvidenceProvenance =
  | "observed"
  | "derived"
  | "student_reported"
  | "reviewer_authored"
  | "generated_summary";

export type ExportType =
  | "paper_pdf"
  | "report_pdf"
  | "combined_pdf"
  | "event_log_csv"
  | "review_history_csv";

export type FilePurpose =
  | "assignment_attachment"
  | "student_source"
  | "student_supporting_file"
  | "report_export"
  | "institution_asset";

export type FileScanStatus = "pending" | "clean" | "blocked" | "failed";
export type UploadStatus = "created" | "uploaded" | "processing" | "ready" | "failed" | "canceled";
export type AiUsePolicy = "allowed" | "disclose_if_used" | "restricted_with_approval" | "prohibited";
export type PastePolicy = "allowed_with_tracking" | "blocked" | "allow_small_pastes_only";

export interface PageInfo {
  next_cursor: string | null;
  has_more: boolean;
}

export interface Paginated<T> {
  items: T[];
  page: PageInfo;
}

export interface ApiErrorShape {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    request_id?: string;
  };
}

export interface AuthTokenPair {
  access_token: string;
  expires_in_seconds: number;
  refresh_token: string | null;
  token_type: "Bearer";
}

export interface AuthSession {
  id: string;
  user_id: string;
  state: AuthSessionState;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  device: {
    label: string;
    ip_hint: string;
  };
}

export interface RoleAssignment {
  role: UserRole;
  scope_type: AuthScopeType;
  scope_id: string;
  institution_id: string;
}

export interface PermissionSet {
  scope_type: AuthScopeType;
  scope_id: string;
  permissions: string[];
}

export interface UserSummary {
  id: string;
  display_name: string;
  email: string;
  role: UserRole;
  institution_id: string;
}

export interface AuthPrincipal {
  user: UserSummary;
  roles: UserRole[];
  permissions: PermissionSet[];
  active_session: AuthSession;
}

export interface UserSettings {
  locale: "en" | "zh-CN";
  timezone: string;
  accessibility?: {
    high_contrast: boolean;
    reduced_motion: boolean;
  };
}

export interface Institution {
  id: string;
  name: string;
}

export interface MeResponse extends AuthPrincipal {
  role_assignments: RoleAssignment[];
  institution: Institution;
  settings: UserSettings;
}

export interface AssignmentPolicy {
  autosave_interval_seconds: number;
  paste_policy: PastePolicy;
  ai_use_policy: AiUsePolicy;
  allow_reopen: boolean;
  reflection_prompts_enabled: boolean;
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  requirements: string;
  requirements_summary: string;
  teacher_contact: string;
  state: AssignmentState;
  published_at: string | null;
  deadline_at: string;
  policy: AssignmentPolicy;
  summary: {
    received_count: number;
    unreceived_count: number;
    active_session_count: number;
    review_queue_count: number;
  };
}

export interface FileObject {
  id: string;
  purpose: FilePurpose;
  owner_user_id: string;
  institution_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  sha256: string;
  scan_status: FileScanStatus;
  status: UploadStatus;
  created_at: string;
  download: {
    url: string;
    expires_at: string;
  };
  processing_steps?: {
    virus_scan: UploadStatus;
    ocr: UploadStatus;
    text_extraction: UploadStatus;
  };
}

export interface UploadSession {
  id: string;
  file_id: string;
  purpose: FilePurpose;
  status: UploadStatus;
  max_size_bytes: number;
  allowed_content_types: string[];
  upload: {
    method: "PUT";
    url: string;
    headers: Record<string, string>;
    expires_at: string;
  };
}

export interface AssignmentAttachment {
  id: string;
  assignment_id: string;
  file: FileObject;
  label: string;
}

export interface StudentAssignment {
  assignment: Assignment;
  state: StudentAssignmentState;
  is_new: boolean;
  teacher: Pick<UserSummary, "id" | "display_name">;
  draft: {
    id: string;
    version: number;
    word_count: number;
    last_saved_at: string;
  } | null;
  writing_summary: {
    editing_time_seconds: number;
    editing_cycle_days: number;
    total_word_count: number;
  };
}

export interface ProseMirrorContent {
  format: "prosemirror_json";
  body: Record<string, unknown>;
}

export interface Draft {
  id: string;
  assignment_id: string;
  student_id: string;
  content: ProseMirrorContent;
  version: number;
  status: StudentAssignmentState;
  word_count: number;
  last_saved_at: string;
  title: string;
}

export interface WritingSession {
  id: string;
  draft_id: string;
  assignment_id: string;
  student_id: string;
  state: SessionState;
  started_at: string;
  last_event_at: string;
  client_sequence_next: number;
}

export interface SessionEvent {
  event_id?: string;
  client_event_id: string;
  session_id?: string;
  draft_id?: string;
  event_type: EventType;
  client_ts: string;
  server_ts?: string;
  seq_no: number;
  position_start: number;
  position_end: number;
  char_count: number;
  content_excerpt: string;
  source?: string;
  metadata: Record<string, unknown>;
}

export interface LiveSessionSummary {
  session_id: string;
  student: UserSummary;
  state: SessionState;
  started_at: string;
  last_event_at: string;
  word_count: number;
  editing_time_seconds: number;
  alert_markers: Array<{
    type: string;
    severity: "low" | "medium" | "high";
    occurred_at: string;
  }>;
}

export interface EvidenceReport {
  id: string;
  submission_id: string;
  assignment_id: string;
  student_id: string;
  status: "generating" | "ready" | "failed";
  generated_at: string;
  analysis_version: string;
  review_priority: "routine" | "needs_context" | "support_first";
  viewed_at: string | null;
  resolved_at: string | null;
}

export interface ReportSection {
  id: string;
  title: string;
  provenance: EvidenceProvenance;
  summary: string;
  data: Record<string, unknown>;
  evidence_refs?: Array<Record<string, unknown>>;
}

export interface ReportSignal {
  id: string;
  type: string;
  severity: "low" | "medium" | "high";
  provenance: EvidenceProvenance;
  title: string;
  explanation: string;
  evidence_refs: Array<Record<string, unknown>>;
  review_guidance: string;
}

export interface StruggleIndicator {
  type: string;
  severity: "low" | "medium" | "high";
  section_hint: string;
  explanation: string;
  support_guidance: string;
}

export interface AiUseContext {
  assignment_policy: AiUsePolicy;
  student_disclosures: Array<{
    id: string;
    tool_type: string;
    tool_name: string;
    used_for: string[];
    created_at: string;
    free_text?: string;
  }>;
  related_segments: Array<{
    kind: string;
    event_id: string;
    occurred_at: string;
    summary: string;
  }>;
  guidance: string;
}

export interface ReviewerNote {
  id: string;
  report_id: string;
  author: UserSummary;
  body: string;
  visibility: "private_reviewers";
  evidence_refs: Array<Record<string, unknown>>;
  created_at: string;
}

export interface Submission {
  id: string;
  draft_id: string;
  submitted_at: string;
  content_hash: string;
  supporting_file_count: number;
  state: "submitted" | "under_review" | "finalized" | "reopened";
}

export interface ExportJob {
  id: string;
  type: ExportType;
  status: "queued" | "running" | "ready" | "failed";
  created_at: string;
  download_url?: string;
  expires_at?: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface AuditLog {
  id: string;
  actor: UserSummary;
  action: string;
  resource_type: string;
  resource_id: string;
  created_at: string;
  metadata: Record<string, unknown>;
}

export interface InstitutionPolicy {
  default_locale: "en" | "zh-CN";
  allowed_locales: Array<"en" | "zh-CN">;
  default_ai_use_policy: AiUsePolicy;
  retention_days: number;
  student_reflection_enabled: boolean;
}

export interface DraftSupportingFile {
  id: string;
  draft_id: string;
  file: FileObject;
  label: string;
  declared_purpose: string;
}

export interface AssignmentRosterRow {
  student: UserSummary;
  state: StudentAssignmentState;
  editing_time_seconds: number;
  word_count: number;
  editing_cycle_days: number;
  review_available: boolean;
  progress_available: boolean;
  last_activity_at: string;
  report_id?: string;
}

