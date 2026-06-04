import type {
  AiUseContext,
  Assignment,
  AssignmentAttachment,
  AssignmentRosterRow,
  AuditLog,
  Draft,
  DraftSupportingFile,
  EvidenceReport,
  ExportJob,
  FileObject,
  InstitutionPolicy,
  LiveSessionSummary,
  MeResponse,
  NotificationItem,
  ReportSection,
  ReportSignal,
  ReviewerNote,
  SessionEvent,
  StudentAssignment,
  StruggleIndicator,
  Submission,
  UserSummary,
  WritingSession
} from "../types";
import { addMinutes, nowIso } from "../utils";

const today = new Date("2026-04-28T09:00:00.000Z");

export const users: Record<string, UserSummary> = {
  educator: {
    id: "usr_educator",
    display_name: "Prof. Mara Anderson",
    email: "prof@example.edu",
    role: "educator",
    institution_id: "inst_123"
  },
  student: {
    id: "usr_student",
    display_name: "Jamie Smith",
    email: "jamie@example.edu",
    role: "student",
    institution_id: "inst_123"
  },
  student2: {
    id: "usr_casey",
    display_name: "Casey Nguyen",
    email: "casey@example.edu",
    role: "student",
    institution_id: "inst_123"
  },
  admin: {
    id: "usr_admin",
    display_name: "Avery Chen",
    email: "admin@example.edu",
    role: "admin",
    institution_id: "inst_123"
  }
};

export const meByRole: Record<"educator" | "student" | "admin", MeResponse> = {
  educator: {
    user: users.educator,
    roles: ["educator"],
    role_assignments: [
      { role: "educator", scope_type: "class", scope_id: "cls_101", institution_id: "inst_123" }
    ],
    permissions: [
      {
        scope_type: "assignment",
        scope_id: "asg_climate",
        permissions: ["can_edit_assignment", "can_publish_assignment", "can_view_live_session"]
      },
      {
        scope_type: "report",
        scope_id: "rpt_jamie",
        permissions: ["can_view_report", "can_create_reviewer_note", "can_resolve_report"]
      }
    ],
    active_session: {
      id: "auth_ses_educator",
      user_id: "usr_educator",
      state: "active",
      created_at: today.toISOString(),
      last_seen_at: today.toISOString(),
      expires_at: addMinutes(today, 60 * 24 * 14),
      device: { label: "Chrome on Windows", ip_hint: "203.0.113.x" }
    },
    institution: { id: "inst_123", name: "Example University" },
    settings: {
      locale: "en",
      timezone: "Asia/Shanghai",
      accessibility: { high_contrast: false, reduced_motion: false }
    }
  },
  student: {
    user: users.student,
    roles: ["student"],
    role_assignments: [
      { role: "student", scope_type: "assignment", scope_id: "asg_climate", institution_id: "inst_123" }
    ],
    permissions: [
      {
        scope_type: "draft",
        scope_id: "drf_jamie",
        permissions: ["can_edit_draft", "can_submit_draft", "can_view_own_history"]
      }
    ],
    active_session: {
      id: "auth_ses_student",
      user_id: "usr_student",
      state: "active",
      created_at: today.toISOString(),
      last_seen_at: today.toISOString(),
      expires_at: addMinutes(today, 60 * 24 * 14),
      device: { label: "Safari on iPad", ip_hint: "203.0.113.x" }
    },
    institution: { id: "inst_123", name: "Example University" },
    settings: {
      locale: "en",
      timezone: "Asia/Shanghai",
      accessibility: { high_contrast: false, reduced_motion: false }
    }
  },
  admin: {
    user: users.admin,
    roles: ["admin"],
    role_assignments: [
      { role: "admin", scope_type: "institution", scope_id: "inst_123", institution_id: "inst_123" }
    ],
    permissions: [
      {
        scope_type: "institution",
        scope_id: "inst_123",
        permissions: ["can_manage_policy", "can_view_audit", "can_manage_roles"]
      }
    ],
    active_session: {
      id: "auth_ses_admin",
      user_id: "usr_admin",
      state: "active",
      created_at: today.toISOString(),
      last_seen_at: today.toISOString(),
      expires_at: addMinutes(today, 60 * 24 * 14),
      device: { label: "Edge on Windows", ip_hint: "203.0.113.x" }
    },
    institution: { id: "inst_123", name: "Example University" },
    settings: {
      locale: "en",
      timezone: "Asia/Shanghai",
      accessibility: { high_contrast: false, reduced_motion: false }
    }
  }
};

export const assignments: Assignment[] = [
  {
    id: "asg_climate",
    title: "Climate Change: Policy vs. Action",
    subject: "Environmental Science",
    requirements:
      "Analyze the gap between international climate agreements and domestic implementation. Use at least three credible sources and explain your revision choices.",
    requirements_summary: "Analyze climate policy gaps with at least three credible sources.",
    teacher_contact: "prof@example.edu",
    state: "active",
    published_at: "2026-04-28T02:00:00Z",
    deadline_at: "2026-05-20T15:59:59Z",
    policy: {
      autosave_interval_seconds: 10,
      paste_policy: "allowed_with_tracking",
      ai_use_policy: "disclose_if_used",
      allow_reopen: true,
      reflection_prompts_enabled: true
    },
    summary: {
      received_count: 18,
      unreceived_count: 12,
      active_session_count: 3,
      review_queue_count: 5
    }
  },
  {
    id: "asg_archives",
    title: "Primary Sources and Historical Memory",
    subject: "History",
    requirements:
      "Compare two primary sources from the same decade and describe how source context changes interpretation.",
    requirements_summary: "Compare two primary sources and their historical contexts.",
    teacher_contact: "prof@example.edu",
    state: "published",
    published_at: "2026-04-22T02:00:00Z",
    deadline_at: "2026-05-12T15:59:59Z",
    policy: {
      autosave_interval_seconds: 12,
      paste_policy: "allowed_with_tracking",
      ai_use_policy: "restricted_with_approval",
      allow_reopen: true,
      reflection_prompts_enabled: true
    },
    summary: {
      received_count: 9,
      unreceived_count: 21,
      active_session_count: 1,
      review_queue_count: 2
    }
  },
  {
    id: "asg_ethics",
    title: "Technology Ethics Position Paper",
    subject: "Composition",
    requirements: "Take a position on biometric surveillance and support it with policy and ethical analysis.",
    requirements_summary: "Position paper on biometric surveillance ethics.",
    teacher_contact: "prof@example.edu",
    state: "draft",
    published_at: null,
    deadline_at: "2026-06-01T15:59:59Z",
    policy: {
      autosave_interval_seconds: 10,
      paste_policy: "allow_small_pastes_only",
      ai_use_policy: "prohibited",
      allow_reopen: false,
      reflection_prompts_enabled: false
    },
    summary: {
      received_count: 0,
      unreceived_count: 0,
      active_session_count: 0,
      review_queue_count: 0
    }
  }
];

export const files: FileObject[] = [
  {
    id: "file_brief",
    purpose: "assignment_attachment",
    owner_user_id: users.educator.id,
    institution_id: "inst_123",
    filename: "climate-assignment-brief.pdf",
    content_type: "application/pdf",
    size_bytes: 248_991,
    sha256: "sha256:brief",
    scan_status: "clean",
    status: "ready",
    created_at: "2026-04-28T02:01:00Z",
    download: { url: "#download-brief", expires_at: addMinutes(today, 60) },
    processing_steps: { virus_scan: "ready", ocr: "ready", text_extraction: "ready" }
  },
  {
    id: "file_sources",
    purpose: "student_supporting_file",
    owner_user_id: users.student.id,
    institution_id: "inst_123",
    filename: "source-notes.txt",
    content_type: "text/plain",
    size_bytes: 9_401,
    sha256: "sha256:sources",
    scan_status: "clean",
    status: "ready",
    created_at: "2026-04-28T03:00:00Z",
    download: { url: "#download-sources", expires_at: addMinutes(today, 60) },
    processing_steps: { virus_scan: "ready", ocr: "ready", text_extraction: "ready" }
  }
];

export const attachments: AssignmentAttachment[] = [
  { id: "att_brief", assignment_id: "asg_climate", file: files[0], label: "Assignment brief" }
];

export const initialDoc = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Policy ambition and implementation gaps" }]
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text:
            "International agreements often describe climate ambition more clearly than the domestic systems that make those goals durable."
        }
      ]
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Where the draft is still weak" }]
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text:
            "I still need stronger evidence for the claim about implementation delays, especially around energy transition funding."
        }
      ]
    },
    {
      type: "blockquote",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Citation note: compare treaty commitments with domestic budget cycles." }]
        }
      ]
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Possible conclusion" }]
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text:
            "A fair evaluation should separate policy language from measurable implementation, then ask who had the authority to close the gap."
        }
      ]
    }
  ]
};

export const drafts: Draft[] = [
  {
    id: "drf_jamie",
    assignment_id: "asg_climate",
    student_id: users.student.id,
    title: "Climate Change: Policy vs. Action",
    content: { format: "prosemirror_json", body: initialDoc },
    version: 14,
    status: "in_progress",
    word_count: 88,
    last_saved_at: "2026-04-28T03:20:00Z"
  }
];

export const studentAssignments: StudentAssignment[] = [
  {
    assignment: assignments[0],
    state: "in_progress",
    is_new: false,
    teacher: { id: users.educator.id, display_name: users.educator.display_name },
    draft: { id: "drf_jamie", version: 14, word_count: 88, last_saved_at: "2026-04-28T03:20:00Z" },
    writing_summary: { editing_time_seconds: 2420, editing_cycle_days: 2, total_word_count: 88 }
  },
  {
    assignment: assignments[1],
    state: "new",
    is_new: true,
    teacher: { id: users.educator.id, display_name: users.educator.display_name },
    draft: null,
    writing_summary: { editing_time_seconds: 0, editing_cycle_days: 0, total_word_count: 0 }
  }
];

export const sessions: WritingSession[] = [
  {
    id: "ses_jamie",
    draft_id: "drf_jamie",
    assignment_id: "asg_climate",
    student_id: users.student.id,
    state: "active",
    started_at: "2026-04-28T02:40:00Z",
    last_event_at: "2026-04-28T03:20:00Z",
    client_sequence_next: 382
  }
];

export const events: SessionEvent[] = [
  {
    event_id: "evt_101",
    client_event_id: "evt_client_101",
    session_id: "ses_jamie",
    draft_id: "drf_jamie",
    event_type: "insert",
    client_ts: "2026-04-28T02:43:00.000Z",
    server_ts: "2026-04-28T02:43:00.100Z",
    seq_no: 101,
    position_start: 0,
    position_end: 0,
    char_count: 142,
    content_excerpt: "International agreements often describe climate ambition...",
    source: "keyboard",
    metadata: { burst_seconds: 48 }
  },
  {
    event_id: "evt_187",
    client_event_id: "evt_client_187",
    session_id: "ses_jamie",
    draft_id: "drf_jamie",
    event_type: "focus_blur",
    client_ts: "2026-04-28T02:58:12.000Z",
    server_ts: "2026-04-28T02:58:12.200Z",
    seq_no: 187,
    position_start: 225,
    position_end: 225,
    char_count: 0,
    content_excerpt: "Window inactive for 7m",
    source: "browser",
    metadata: { visibility: "hidden", duration_seconds: 420 }
  },
  {
    event_id: "evt_253",
    client_event_id: "evt_client_253",
    session_id: "ses_jamie",
    draft_id: "drf_jamie",
    event_type: "paste",
    client_ts: "2026-04-28T03:10:12.221Z",
    server_ts: "2026-04-28T03:10:12.480Z",
    seq_no: 253,
    position_start: 225,
    position_end: 225,
    char_count: 312,
    content_excerpt: "Domestic implementation depends on budget timing and agency authority...",
    source: "clipboard",
    metadata: { selection_length: 0 }
  },
  {
    event_id: "evt_321",
    client_event_id: "evt_client_321",
    session_id: "ses_jamie",
    draft_id: "drf_jamie",
    event_type: "reflection_checkin",
    client_ts: "2026-04-28T03:17:00.000Z",
    server_ts: "2026-04-28T03:17:00.200Z",
    seq_no: 321,
    position_start: 412,
    position_end: 412,
    char_count: 0,
    content_excerpt: "I need better evidence for implementation delays.",
    source: "student_reported",
    metadata: { confidence_level: 3, stuck_on: "finding evidence" }
  }
];

export const liveSessions: LiveSessionSummary[] = [
  {
    session_id: "ses_jamie",
    student: users.student,
    state: "active",
    started_at: "2026-04-28T02:40:00Z",
    last_event_at: "2026-04-28T03:20:00Z",
    word_count: 88,
    editing_time_seconds: 2420,
    alert_markers: [{ type: "large_paste", severity: "medium", occurred_at: "2026-04-28T03:10:12Z" }]
  },
  {
    session_id: "ses_casey",
    student: users.student2,
    state: "idle",
    started_at: "2026-04-28T02:49:00Z",
    last_event_at: "2026-04-28T03:06:00Z",
    word_count: 418,
    editing_time_seconds: 1980,
    alert_markers: [{ type: "long_pause", severity: "low", occurred_at: "2026-04-28T03:06:00Z" }]
  }
];

export const roster: AssignmentRosterRow[] = [
  {
    student: users.student,
    state: "in_progress",
    editing_time_seconds: 2420,
    word_count: 88,
    editing_cycle_days: 2,
    review_available: true,
    progress_available: true,
    last_activity_at: "2026-04-28T03:20:00Z",
    report_id: "rpt_jamie"
  },
  {
    student: users.student2,
    state: "submitted",
    editing_time_seconds: 4100,
    word_count: 932,
    editing_cycle_days: 4,
    review_available: true,
    progress_available: true,
    last_activity_at: "2026-04-27T11:18:00Z",
    report_id: "rpt_casey"
  }
];

export const submissions: Submission[] = [
  {
    id: "sub_jamie",
    draft_id: "drf_jamie",
    submitted_at: "2026-04-28T03:30:00Z",
    content_hash: "sha256:jamie-draft",
    supporting_file_count: 1,
    state: "under_review"
  }
];

export const reports: EvidenceReport[] = [
  {
    id: "rpt_jamie",
    submission_id: "sub_jamie",
    assignment_id: "asg_climate",
    student_id: users.student.id,
    status: "ready",
    generated_at: "2026-04-28T04:00:00Z",
    analysis_version: "analysis_2026_04_01",
    review_priority: "needs_context",
    viewed_at: null,
    resolved_at: null
  }
];

export const reportSections: ReportSection[] = [
  {
    id: "overview",
    title: "Overview",
    provenance: "derived",
    summary: "The draft shows a normal planning arc with one paste event worth contextual review.",
    data: { editing_time_seconds: 2420, word_count: 88, paste_events: 1, review_priority: "needs_context" }
  },
  {
    id: "writing_process_summary",
    title: "Writing Process Summary",
    provenance: "derived",
    summary: "Writing unfolded across two sessions with a mid-session pause and later revision pass.",
    data: { sessions: 2, active_minutes: 40, revision_minutes: 13 }
  },
  {
    id: "process_playback",
    title: "Process Playback",
    provenance: "observed",
    summary: "Playback reconstructs major additions, pauses, and paste events from accepted event batches.",
    data: { checkpoints: [101, 187, 253, 321] }
  },
  {
    id: "editing_time_and_logs",
    title: "Editing Time and Logs",
    provenance: "observed",
    summary: "Keyboard activity is steady except for a seven-minute inactive window.",
    data: { active: 2420, idle: 420, reconnecting: 0 }
  },
  {
    id: "editing_and_rest_chart",
    title: "Editing and Rest Chart",
    provenance: "derived",
    summary: "Rest periods are short and clustered around source review.",
    data: { series: [12, 18, 7, 21, 5] }
  },
  {
    id: "copy_paste_events",
    title: "Copy-Paste Events",
    provenance: "observed",
    summary: "One paste event added 312 characters near a disclosed research note.",
    data: { count: 1, max_char_count: 312 }
  },
  {
    id: "daily_editing_activity",
    title: "Daily Editing Activity",
    provenance: "derived",
    summary: "Most editing occurred on the due-week morning.",
    data: { days: [{ day: "Apr 28", minutes: 40 }] }
  },
  {
    id: "additions_and_deletions",
    title: "Additions and Deletions",
    provenance: "derived",
    summary: "Additions outweigh deletions; revision density is moderate.",
    data: { additions: 740, deletions: 116 }
  },
  {
    id: "typing_speed_curve",
    title: "Typing Speed Curve",
    provenance: "derived",
    summary: "Typing speed remained mostly consistent with one burst segment after the pause.",
    data: {
      series: [
        { ts: "2026-04-28T02:45:00Z", characters_per_minute: 180 },
        { ts: "2026-04-28T03:02:00Z", characters_per_minute: 95 },
        { ts: "2026-04-28T03:12:00Z", characters_per_minute: 260 }
      ]
    }
  },
  {
    id: "vocabulary_analysis",
    title: "Vocabulary Analysis",
    provenance: "derived",
    summary: "Vocabulary is consistent with the student reflection and assignment topic.",
    data: { repeated_terms: ["policy", "implementation", "authority"] }
  },
  {
    id: "vocabulary_first_appearance",
    title: "Vocabulary First Appearance",
    provenance: "derived",
    summary: "Key policy terms appear early and are revised later rather than arriving all at once.",
    data: { implementation: 101, authority: 253, budget: 253 }
  },
  {
    id: "version_comparison",
    title: "Version Comparison",
    provenance: "observed",
    summary: "The latest version expands the implementation paragraph and tightens the conclusion.",
    data: { before_words: 63, after_words: 88, changed_sections: ["Where the draft is still weak"] }
  },
  {
    id: "reflection_summary",
    title: "Reflection Summary",
    provenance: "student_reported",
    summary: "Student reported needing stronger evidence and source confidence.",
    data: { confidence_level: 3, stuck_on: "finding evidence" }
  },
  {
    id: "ai_use_context",
    title: "AI-Use Context",
    provenance: "student_reported",
    summary: "Student disclosed brainstorming support and no final wording generation.",
    data: { policy: "disclose_if_used", disclosed: true }
  }
];

export const signals: ReportSignal[] = [
  {
    id: "sig_large_paste",
    type: "large_paste",
    severity: "medium",
    provenance: "derived",
    title: "Large paste event",
    explanation: "A paste event added 312 characters during the evidence paragraph.",
    evidence_refs: [{ kind: "event", id: "evt_253" }],
    review_guidance: "Review the paste context and source notes before drawing conclusions."
  },
  {
    id: "sig_pause",
    type: "long_pause",
    severity: "low",
    provenance: "derived",
    title: "Pause before expansion",
    explanation: "The student was inactive for seven minutes before a new paragraph expansion.",
    evidence_refs: [{ kind: "event", id: "evt_187" }],
    review_guidance: "This can indicate source checking, planning, distraction, or tool use; document context."
  }
];

export const struggles: StruggleIndicator[] = [
  {
    type: "prolonged_stall",
    severity: "low",
    section_hint: "evidence paragraph",
    explanation: "Long pause followed by repeated revisions around a single evidence claim.",
    support_guidance: "Consider asking whether the student needs help narrowing the source evidence."
  }
];

export const aiUseContext: AiUseContext = {
  assignment_policy: "disclose_if_used",
  student_disclosures: [
    {
      id: "tud_123",
      tool_type: "ai_assistant",
      tool_name: "ChatGPT",
      used_for: ["brainstorming", "grammar_feedback"],
      created_at: "2026-04-28T03:00:00Z",
      free_text: "Used for outline ideas, not final wording."
    }
  ],
  related_segments: [
    {
      kind: "paste_event",
      event_id: "evt_253",
      occurred_at: "2026-04-28T03:10:12Z",
      summary: "Paste event occurred near disclosed brainstorming window and source-note upload."
    }
  ],
  guidance: "Use this context to compare disclosed use with assignment policy."
};

export const notes: ReviewerNote[] = [
  {
    id: "note_1",
    report_id: "rpt_jamie",
    author: users.educator,
    body: "Ask Jamie to identify the source note used for the implementation paragraph.",
    visibility: "private_reviewers",
    evidence_refs: [{ kind: "event", id: "evt_253" }],
    created_at: "2026-04-28T04:12:00Z"
  }
];

export const supportingFiles: DraftSupportingFile[] = [
  {
    id: "dsf_sources",
    draft_id: "drf_jamie",
    file: files[1],
    label: "Source notes",
    declared_purpose: "research_notes"
  }
];

export const exportJobs: ExportJob[] = [];

export const notifications: NotificationItem[] = [
  {
    id: "ntf_assignment",
    type: "assignment_published",
    title: "New assignment",
    body: "Climate Change: Policy vs. Action was published.",
    created_at: "2026-04-28T02:00:00Z",
    read_at: null
  },
  {
    id: "ntf_report",
    type: "report_ready",
    title: "Report ready",
    body: "Jamie Smith's evidence report is ready for review.",
    created_at: "2026-04-28T04:00:00Z",
    read_at: null
  }
];

export const institutionPolicy: InstitutionPolicy = {
  default_locale: "en",
  allowed_locales: ["en", "zh-CN"],
  default_ai_use_policy: "disclose_if_used",
  retention_days: 365,
  student_reflection_enabled: true
};

export const auditLogs: AuditLog[] = [
  {
    id: "aud_1",
    actor: users.educator,
    action: "report.viewed",
    resource_type: "report",
    resource_id: "rpt_jamie",
    created_at: "2026-04-28T04:12:00Z",
    metadata: { section: "copy_paste_events" }
  },
  {
    id: "aud_2",
    actor: users.admin,
    action: "policy.updated",
    resource_type: "institution",
    resource_id: "inst_123",
    created_at: "2026-04-27T07:22:00Z",
    metadata: { retention_days: 365 }
  }
];

export interface MockState {
  activeRole: "educator" | "student" | "admin";
  me: MeResponse;
  assignments: Assignment[];
  studentAssignments: StudentAssignment[];
  files: FileObject[];
  attachments: AssignmentAttachment[];
  drafts: Draft[];
  sessions: WritingSession[];
  events: SessionEvent[];
  liveSessions: LiveSessionSummary[];
  roster: AssignmentRosterRow[];
  submissions: Submission[];
  reports: EvidenceReport[];
  reportSections: ReportSection[];
  signals: ReportSignal[];
  struggles: StruggleIndicator[];
  aiUseContext: AiUseContext;
  notes: ReviewerNote[];
  supportingFiles: DraftSupportingFile[];
  exportJobs: ExportJob[];
  notifications: NotificationItem[];
  policy: InstitutionPolicy;
  auditLogs: AuditLog[];
  lastPasswordlessChallenge?: string;
}

export function createInitialState(): MockState {
  return {
    activeRole: "educator",
    me: meByRole.educator,
    assignments: structuredClone(assignments),
    studentAssignments: structuredClone(studentAssignments),
    files: structuredClone(files),
    attachments: structuredClone(attachments),
    drafts: structuredClone(drafts),
    sessions: structuredClone(sessions),
    events: structuredClone(events),
    liveSessions: structuredClone(liveSessions),
    roster: structuredClone(roster),
    submissions: structuredClone(submissions),
    reports: structuredClone(reports),
    reportSections: structuredClone(reportSections),
    signals: structuredClone(signals),
    struggles: structuredClone(struggles),
    aiUseContext: structuredClone(aiUseContext),
    notes: structuredClone(notes),
    supportingFiles: structuredClone(supportingFiles),
    exportJobs: structuredClone(exportJobs),
    notifications: structuredClone(notifications),
    policy: structuredClone(institutionPolicy),
    auditLogs: structuredClone(auditLogs)
  };
}

export function mockToken(role: "educator" | "student" | "admin") {
  return {
    access_token: `mock_access_${role}_${Date.now()}`,
    expires_in_seconds: 900,
    refresh_token: `mock_refresh_${role}_${Date.now()}`,
    token_type: "Bearer" as const
  };
}

export function digestForFile(file: File): string {
  return `sha256:mock-${file.name.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${file.size}`;
}

export function mockNow() {
  return nowIso();
}

