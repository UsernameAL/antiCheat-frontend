import type {
  AiUsePolicy,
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
  Paginated,
  ReportSection,
  ReportSignal,
  ReviewerNote,
  SessionEvent,
  StudentAssignment,
  StruggleIndicator,
  Submission,
  UploadSession,
  UserSettings,
  WritingSession
} from "../types";
import { addMinutes, countWords, createId, nowIso, plainTextFromProseMirror } from "../utils";
import { createInitialState, digestForFile, meByRole, mockToken, type MockState } from "./mockData";

const STORAGE_KEY = "drafttrace.mock.state.v2";

function readState(): MockState {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = createInitialState();
    writeState(initial);
    return initial;
  }

  try {
    return JSON.parse(raw) as MockState;
  } catch {
    const initial = createInitialState();
    writeState(initial);
    return initial;
  }
}

function writeState(state: MockState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function delay<T>(value: T, ms = 120): Promise<T> {
  return new Promise((resolve) => window.setTimeout(() => resolve(value), ms));
}

function withState<T>(mutator: (state: MockState) => T): Promise<T> {
  const state = readState();
  const value = mutator(state);
  writeState(state);
  return delay(value);
}

function page<T>(items: T[]): Paginated<T> {
  return { items, page: { next_cursor: null, has_more: false } };
}

function roleFromEmail(email: string): "educator" | "student" | "admin" {
  if (email.toLowerCase().includes("admin")) return "admin";
  if (email.toLowerCase().includes("jamie") || email.toLowerCase().includes("student")) return "student";
  return "educator";
}

export function resetMockState() {
  const initial = createInitialState();
  writeState(initial);
  return initial;
}

export const mockApi = {
  auth: {
    login(email: string, _password: string, _institutionHint?: string) {
      return withState((state) => {
        const role = roleFromEmail(email);
        state.activeRole = role;
        state.me = structuredClone(meByRole[role]);
        return { tokens: mockToken(role), principal: state.me };
      });
    },

    startPasswordless(email: string, _returnTo: string) {
      return withState((state) => {
        const challengeId = createId("chl");
        state.lastPasswordlessChallenge = challengeId;
        state.activeRole = roleFromEmail(email);
        return {
          challenge_id: challengeId,
          delivery: "email" as const,
          expires_at: addMinutes(new Date(), 10)
        };
      });
    },

    verifyPasswordless(challengeId: string, _code: string) {
      return withState((state) => {
        const role = state.lastPasswordlessChallenge === challengeId ? state.activeRole : "student";
        state.activeRole = role;
        state.me = structuredClone(meByRole[role]);
        return { tokens: mockToken(role), principal: state.me };
      });
    },

    refresh(refreshToken: string) {
      return withState((state) => ({
        tokens: {
          access_token: `mock_access_refresh_${Date.now()}`,
          expires_in_seconds: 900,
          refresh_token: refreshToken,
          token_type: "Bearer" as const
        },
        principal: state.me
      }));
    },

    logout(_refreshToken?: string) {
      return withState((state) => {
        state.activeRole = "educator";
        state.me = structuredClone(meByRole.educator);
        return { ok: true };
      });
    },

    resolveInvite(token: string) {
      return delay({
        invite: {
          token_id: token,
          assignment_id: "asg_climate",
          institution_name: "Example University",
          assignment_title: "Climate Change: Policy vs. Action",
          recipient_email: "jamie@example.edu",
          state: "valid",
          expires_at: "2026-05-20T15:59:59Z"
        }
      });
    },

    acceptInvite(token: string, _userId: string) {
      return withState((state) => {
        const assignment = state.assignments.find((item) => item.id === "asg_climate") ?? state.assignments[0];
        if (assignment && !state.studentAssignments.some((item) => item.assignment.id === assignment.id)) {
          state.studentAssignments.unshift({
            assignment,
            state: "new",
            is_new: true,
            teacher: { id: "usr_educator", display_name: "Prof. Morgan Lee" },
            draft: null,
            writing_summary: { editing_time_seconds: 0, editing_cycle_days: 0, total_word_count: 0 }
          });
        }
        return {
          assignment_id: assignment?.id ?? token,
          student_assignment_state: "new" as const,
          redirect_to: `/student/assignments/${assignment?.id ?? "asg_climate"}`
        };
      });
    }
  },

  me: {
    get(): Promise<MeResponse> {
      return delay(readState().me);
    },

    updateSettings(settings: Partial<UserSettings>) {
      return withState((state) => {
        state.me.settings = { ...state.me.settings, ...settings };
        return state.me.settings;
      });
    }
  },

  assignments: {
    listEducator(params: { sort?: string; state?: string; q?: string } = {}) {
      return delay(
        page(
          readState().assignments
            .filter((assignment) => (params.state ? assignment.state === params.state : true))
            .filter((assignment) => {
              if (!params.q) return true;
              const haystack = `${assignment.title} ${assignment.subject} ${assignment.requirements}`.toLowerCase();
              return haystack.includes(params.q.toLowerCase());
            })
            .sort((a, b) => {
              if (params.sort === "deadline:asc") return a.deadline_at.localeCompare(b.deadline_at);
              if (params.sort === "published_at:desc") {
                return String(b.published_at ?? "").localeCompare(String(a.published_at ?? ""));
              }
              return 0;
            })
        )
      );
    },

    create(input: {
      title: string;
      subject: string;
      requirements: string;
      deadline_at: string;
      teacher_contact: string;
      attachment_file_ids: string[];
      policy: Assignment["policy"];
    }) {
      return withState((state) => {
        const assignment: Assignment = {
          id: createId("asg"),
          title: input.title,
          subject: input.subject,
          requirements: input.requirements,
          requirements_summary: input.requirements.slice(0, 120),
          teacher_contact: input.teacher_contact,
          state: "draft",
          published_at: null,
          deadline_at: input.deadline_at,
          policy: input.policy,
          summary: {
            received_count: 0,
            unreceived_count: 0,
            active_session_count: 0,
            review_queue_count: 0
          }
        };
        state.assignments.unshift(assignment);
        input.attachment_file_ids.forEach((fileId) => {
          const file = state.files.find((item) => item.id === fileId);
          if (file) {
            state.attachments.push({
              id: createId("att"),
              assignment_id: assignment.id,
              file,
              label: file.filename
            });
          }
        });
        return { assignment };
      });
    },

    get(assignmentId: string) {
      return delay({
        assignment: readState().assignments.find((item) => item.id === assignmentId) ?? null,
        attachments: readState().attachments.filter((item) => item.assignment_id === assignmentId),
        permissions: { can_edit: true, can_publish: true, can_archive: true }
      });
    },

    update(assignmentId: string, patch: Partial<Assignment>) {
      return withState((state) => {
        const assignment = state.assignments.find((item) => item.id === assignmentId);
        if (!assignment) throw new Error("assignment_not_found");
        Object.assign(assignment, patch);
        return { assignment };
      });
    },

    publish(assignmentId: string) {
      return withState((state) => {
        const assignment = state.assignments.find((item) => item.id === assignmentId);
        if (!assignment) throw new Error("assignment_not_found");
        assignment.state = "published";
        assignment.published_at = nowIso();
        return { assignment, published_at: assignment.published_at };
      });
    },

    duplicate(assignmentId: string, title: string) {
      return withState((state) => {
        const source = state.assignments.find((item) => item.id === assignmentId);
        if (!source) throw new Error("assignment_not_found");
        const assignment: Assignment = {
          ...structuredClone(source),
          id: createId("asg"),
          title,
          state: "draft",
          published_at: null,
          summary: { received_count: 0, unreceived_count: 0, active_session_count: 0, review_queue_count: 0 }
        };
        state.assignments.unshift(assignment);
        return { assignment };
      });
    },

    archive(assignmentId: string) {
      return withState((state) => {
        const assignment = state.assignments.find((item) => item.id === assignmentId);
        if (assignment) assignment.state = "archived";
        return { assignment };
      });
    },

    reopen(assignmentId: string, studentId: string, reason: string, deadlineAt: string) {
      return withState((state) => {
        const row = state.studentAssignments.find(
          (item) => item.assignment.id === assignmentId && item.draft?.id && item.assignment.id
        );
        if (row && studentId) row.state = "reopened";
        state.auditLogs.unshift({
          id: createId("aud"),
          actor: state.me.user,
          action: "assignment.reopened",
          resource_type: "assignment",
          resource_id: assignmentId,
          created_at: nowIso(),
          metadata: { reason, deadline_at: deadlineAt, student_id: studentId }
        });
        return { ok: true };
      });
    },

    createInvites(_assignmentId: string, emails: string[]) {
      return withState((state) => {
        const validEmails = emails.filter((email) => email.includes("@"));
        const enrolled = validEmails
          .filter((email) => email.toLowerCase() === "jamie@example.edu")
          .map((email) => {
            const assignment = state.assignments.find((item) => item.id === _assignmentId);
            if (assignment && !state.studentAssignments.some((item) => item.assignment.id === assignment.id)) {
              state.studentAssignments.unshift({
                assignment,
                state: "new",
                is_new: true,
                teacher: { id: state.me.user.id, display_name: state.me.user.display_name },
                draft: null,
                writing_summary: { editing_time_seconds: 0, editing_cycle_days: 0, total_word_count: 0 }
              });
            }
            return { email, student_id: "usr_student_jamie", display_name: "Jamie Rivera", status: "enrolled" };
          });
        const invites = validEmails
          .filter((email) => email.toLowerCase() !== "jamie@example.edu")
          .map((email) => {
            const passcode = createId("JOIN").replace(/_/g, "").slice(0, 8).toUpperCase();
            return {
              id: createId("inv"),
              email,
              status: "pending_account",
              url: `http://127.0.0.1:5173/auth/invite/${passcode}`,
              passcode
            };
          });
        return {
          enrolled,
          invites,
          invalid_emails: emails.filter((email) => !email.includes("@"))
        };
      });
    },

    createShareLink(assignmentId: string, expiresAt: string, restrictedToDomain: string) {
      const passcode = assignmentId === "asg_climate" ? "CLIMATE1" : createId("JOIN").replace(/_/g, "").slice(0, 8).toUpperCase();
      const joinUrl = `http://127.0.0.1:5173/auth/invite/${passcode}?domain=${encodeURIComponent(restrictedToDomain)}`;
      return delay({
        access_token_id: createId("aat"),
        url: joinUrl,
        passcode,
        expires_at: expiresAt
      });
    },

    getQrCode(assignmentId: string) {
      const passcode = assignmentId === "asg_climate" ? "CLIMATE1" : createId("JOIN").replace(/_/g, "").slice(0, 8).toUpperCase();
      const joinUrl = `http://127.0.0.1:5173/auth/invite/${passcode}`;
      return delay({
        image_url: `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
          joinUrl
        )}`,
        join_url: joinUrl,
        passcode,
        expires_at: "2026-05-20T15:59:59Z"
      });
    },

    rosterSummary(_assignmentId: string) {
      return delay({
        items: readState().roster,
        totals: { new: 4, not_started: 2, in_progress: 3, submitted: 18, under_review: 5 }
      });
    },

    liveSessions(_assignmentId: string): Promise<{ items: LiveSessionSummary[] }> {
      const state = readState();
      const ticked = state.liveSessions.map((session, index) => ({
        ...session,
        word_count: session.state === "active" ? session.word_count + index + 1 : session.word_count,
        last_event_at: session.state === "active" ? nowIso() : session.last_event_at
      }));
      return delay({ items: ticked });
    }
  },

  uploads: {
    create(file: File, purpose: FileObject["purpose"], scope: { type: string; id: string }) {
      return withState((state) => {
        const maxSize = purpose === "student_supporting_file" ? 25 * 1024 * 1024 : 10 * 1024 * 1024;
        const fileId = createId("file");
        const session: UploadSession = {
          id: createId("upl"),
          file_id: fileId,
          purpose,
          status: "created",
          max_size_bytes: maxSize,
          allowed_content_types: ["application/pdf", "image/png", "image/jpeg", "text/plain"],
          upload: {
            method: "PUT",
            url: `mock://uploads/${fileId}`,
            headers: { "Content-Type": file.type || "application/octet-stream" },
            expires_at: addMinutes(new Date(), 15)
          }
        };
        const fileObject: FileObject = {
          id: fileId,
          purpose,
          owner_user_id: state.me.user.id,
          institution_id: state.me.user.institution_id,
          filename: file.name,
          content_type: file.type || "application/octet-stream",
          size_bytes: file.size,
          sha256: digestForFile(file),
          scan_status: "pending",
          status: "created",
          created_at: nowIso(),
          download: { url: URL.createObjectURL(file), expires_at: addMinutes(new Date(), 60) },
          processing_steps: { virus_scan: "processing", ocr: "processing", text_extraction: "processing" }
        };
        state.files.push(fileObject);
        state.auditLogs.unshift({
          id: createId("aud"),
          actor: state.me.user,
          action: "upload.created",
          resource_type: "file",
          resource_id: fileObject.id,
          created_at: nowIso(),
          metadata: { scope, purpose }
        });
        return { upload_session: session };
      });
    },

    complete(uploadSessionId: string, fileId: string) {
      return withState((state) => {
        const file = state.files.find((item) => item.id === fileId || uploadSessionId.includes(item.id));
        if (!file) throw new Error("file_not_found");
        file.status = "ready";
        file.scan_status = "clean";
        file.processing_steps = { virus_scan: "ready", ocr: "ready", text_extraction: "ready" };
        return { file };
      });
    },

    cancel(uploadSessionId: string) {
      return delay({ upload_session: { id: uploadSessionId, status: "canceled" as const } });
    },

    get(fileId: string) {
      return delay({ file: readState().files.find((item) => item.id === fileId) ?? null });
    },

    downloadUrl(fileId: string) {
      const file = readState().files.find((item) => item.id === fileId);
      return delay({ url: file?.download.url ?? "#", expires_at: addMinutes(new Date(), 60) });
    }
  },

  student: {
    listAssignments(params: { state?: string; sort?: string } = {}) {
      return delay(
        page(
          readState().studentAssignments
            .filter((item) => (params.state ? item.state === params.state : true))
            .sort((a, b) =>
              params.sort === "deadline:asc"
                ? a.assignment.deadline_at.localeCompare(b.assignment.deadline_at)
                : 0
            )
        )
      );
    },

    getAssignment(assignmentId: string) {
      const state = readState();
      return delay({
        student_assignment: state.studentAssignments.find((item) => item.assignment.id === assignmentId) ?? null,
        attachments: state.attachments.filter((item) => item.assignment_id === assignmentId),
        available_actions: { can_start: true, can_edit: true, can_submit: true, can_download: true }
      });
    },

    getOrCreateDraft(assignmentId: string) {
      return withState((state) => {
        let draft = state.drafts.find((item) => item.assignment_id === assignmentId && item.student_id === state.me.user.id);
        let created = false;
        if (!draft) {
          const assignment = state.assignments.find((item) => item.id === assignmentId);
          draft = {
            id: createId("drf"),
            assignment_id: assignmentId,
            student_id: state.me.user.id,
            title: assignment?.title ?? "Untitled draft",
            content: { format: "prosemirror_json", body: { type: "doc", content: [{ type: "paragraph" }] } },
            version: 1,
            status: "in_progress",
            word_count: 0,
            last_saved_at: nowIso()
          };
          state.drafts.push(draft);
          created = true;
        }
        return { draft, created };
      });
    },

    getDraft(draftId: string) {
      const state = readState();
      return delay({
        draft: state.drafts.find((item) => item.id === draftId) ?? null,
        active_session: state.sessions.find((item) => item.draft_id === draftId) ?? null
      });
    },

    autosave(draftId: string, baseVersion: number, content: Draft["content"], wordCount: number, title?: string) {
      return withState((state) => {
        const draft = state.drafts.find((item) => item.id === draftId);
        if (!draft) throw new Error("draft_not_found");
        if (baseVersion < draft.version - 2) {
          return { draft_id: draftId, version: draft.version, saved_at: draft.last_saved_at, conflict: true };
        }
        draft.version += 1;
        draft.content = content;
        draft.word_count = wordCount;
        draft.last_saved_at = nowIso();
        if (title) draft.title = title;
        const session = state.sessions.find((item) => item.draft_id === draftId);
        if (session) {
          session.last_event_at = draft.last_saved_at;
          session.client_sequence_next += 1;
        }
        return { draft_id: draftId, version: draft.version, saved_at: draft.last_saved_at, conflict: false };
      });
    },

    startSession(draftId: string) {
      return withState((state) => {
        const draft = state.drafts.find((item) => item.id === draftId);
        if (!draft) throw new Error("draft_not_found");
        let session = state.sessions.find((item) => item.draft_id === draftId && item.state !== "closed");
        if (!session) {
          session = {
            id: createId("ses"),
            draft_id: draft.id,
            assignment_id: draft.assignment_id,
            student_id: draft.student_id,
            state: "active",
            started_at: nowIso(),
            last_event_at: nowIso(),
            client_sequence_next: 1
          };
          state.sessions.push(session);
        }
        return {
          session,
          event_ingest: { batch_max_events: 100, batch_max_interval_seconds: 5, next_seq_no: session.client_sequence_next }
        };
      });
    },

    heartbeat(sessionId: string, wordCount: number, draftVersion: number, visibility: "visible" | "hidden") {
      return withState((state) => {
        const session = state.sessions.find((item) => item.id === sessionId);
        if (session) {
          session.last_event_at = nowIso();
          session.state = visibility === "hidden" ? "idle" : "active";
        }
        return { ok: true, draft_version: draftVersion, word_count: wordCount };
      });
    },

    batchEvents(sessionId: string, inputEvents: SessionEvent[]) {
      return withState((state) => {
        const accepted = inputEvents.map((event) => {
          const acceptedEvent: SessionEvent = {
            ...event,
            event_id: createId("evt"),
            session_id: sessionId,
            server_ts: nowIso()
          };
          state.events.push(acceptedEvent);
          return {
            client_event_id: event.client_event_id,
            event_id: acceptedEvent.event_id,
            server_ts: acceptedEvent.server_ts
          };
        });
        const session = state.sessions.find((item) => item.id === sessionId);
        if (session) session.client_sequence_next += inputEvents.length;
        return { accepted, rejected: [], next_seq_no: session?.client_sequence_next ?? 1 };
      });
    },

    submitReflection(draftId: string, promptId: string, response: Record<string, unknown>) {
      return withState((state) => {
        const session = state.sessions.find((item) => item.draft_id === draftId);
        const event: SessionEvent = {
          client_event_id: createId("evt_client"),
          event_id: createId("evt"),
          session_id: session?.id,
          draft_id: draftId,
          event_type: "reflection_checkin",
          client_ts: nowIso(),
          server_ts: nowIso(),
          seq_no: session?.client_sequence_next ?? state.events.length + 1,
          position_start: 0,
          position_end: 0,
          char_count: 0,
          content_excerpt: String(response.free_text ?? promptId),
          source: "student_reported",
          metadata: { prompt_id: promptId, ...response }
        };
        state.events.push(event);
        return { event };
      });
    },

    submitToolUse(draftId: string, payload: Record<string, unknown>) {
      return withState((state) => {
        const session = state.sessions.find((item) => item.draft_id === draftId);
        const event: SessionEvent = {
          client_event_id: createId("evt_client"),
          event_id: createId("evt"),
          session_id: session?.id,
          draft_id: draftId,
          event_type: "tool_use_disclosure",
          client_ts: nowIso(),
          server_ts: nowIso(),
          seq_no: session?.client_sequence_next ?? state.events.length + 1,
          position_start: 0,
          position_end: 0,
          char_count: 0,
          content_excerpt: String(payload.free_text ?? payload.tool_name ?? "Tool use disclosed"),
          source: "student_reported",
          metadata: payload
        };
        state.events.push(event);
        return { event };
      });
    },

    addSupportingFile(draftId: string, fileId: string, label: string, declaredPurpose: string) {
      return withState((state) => {
        const file = state.files.find((item) => item.id === fileId);
        if (!file) throw new Error("file_not_found");
        const supportingFile: DraftSupportingFile = {
          id: createId("dsf"),
          draft_id: draftId,
          file,
          label,
          declared_purpose: declaredPurpose
        };
        state.supportingFiles.push(supportingFile);
        return { supporting_file: supportingFile };
      });
    },

    listSupportingFiles(draftId: string) {
      return delay({ items: readState().supportingFiles.filter((item) => item.draft_id === draftId) });
    },

    getSubmission(submissionId: string) {
      const submission = readState().submissions.find((item) => item.id === submissionId);
      if (!submission) throw new Error("submission_not_found");
      return delay({ submission, paper_file: null, supporting_files: [] });
    },

    submitDraft(draftId: string, draftVersion: number, supportingFileIds: string[]) {
      return withState((state) => {
        const draft = state.drafts.find((item) => item.id === draftId);
        if (!draft) throw new Error("draft_not_found");
        draft.status = "submitted";
        const submission: Submission = {
          id: createId("sub"),
          draft_id: draftId,
          submitted_at: nowIso(),
          content_hash: `sha256:${draftId}-${draftVersion}`,
          supporting_file_count: supportingFileIds.length,
          state: "submitted"
        };
        const report: EvidenceReport = {
          id: createId("rpt"),
          submission_id: submission.id,
          assignment_id: draft.assignment_id,
          student_id: draft.student_id,
          status: "generating",
          generated_at: nowIso(),
          analysis_version: "analysis_2026_04_01",
          review_priority: "routine",
          viewed_at: null,
          resolved_at: null
        };
        state.submissions.push(submission);
        state.reports.push(report);
        return { submission, report };
      });
    }
  },

  reports: {
    list() {
      const state = readState();
      return delay(
        state.reports.map((report) => ({
          report,
          assignment: state.assignments.find((item) => item.id === report.assignment_id),
          student: Object.values(meByRole).map((item) => item.user).find((user) => user.id === report.student_id)
        }))
      );
    },

    get(reportId: string) {
      const state = readState();
      const report = state.reports.find((item) => item.id === reportId) ?? state.reports[0];
      return delay({
        report,
        assignment: state.assignments.find((item) => item.id === report.assignment_id) ?? state.assignments[0],
        student: Object.values(meByRole).map((item) => item.user).find((user) => user.id === report.student_id) ?? state.me.user,
        submission: state.submissions.find((item) => item.id === report.submission_id) ?? state.submissions[0],
        sections: state.reportSections
      });
    },

    bySubmission(submissionId: string) {
      const report = readState().reports.find((item) => item.submission_id === submissionId);
      return delay({ report });
    },

    timeline(reportId: string, eventType?: string) {
      const state = readState();
      const report = state.reports.find((item) => item.id === reportId) ?? state.reports[0];
      const submission = state.submissions.find((item) => item.id === report.submission_id);
      const draftEvents = state.events.filter((event) => !submission || event.draft_id === submission.draft_id);
      return delay(page(eventType ? draftEvents.filter((event) => event.event_type === eventType) : draftEvents));
    },

    snapshot(reportId: string, seqNo: number) {
      const state = readState();
      const report = state.reports.find((item) => item.id === reportId) ?? state.reports[0];
      const submission = state.submissions.find((item) => item.id === report.submission_id);
      const draft = state.drafts.find((item) => item.id === submission?.draft_id) ?? state.drafts[0];
      return delay({
        seq_no: seqNo,
        content: { format: "plain_text" as const, body: plainTextFromProseMirror(draft.content) },
        generated_from_events_through: seqNo
      });
    },

    pasteEvents(reportId: string) {
      return mockApi.reports.timeline(reportId, "paste").then((result) => ({
        items: result.items.map((event) => ({
          event_id: event.event_id,
          occurred_at: event.server_ts ?? event.client_ts,
          char_count: event.char_count,
          position_start: event.position_start,
          content_excerpt: event.content_excerpt,
          related_signal_ids: ["sig_large_paste"]
        }))
      }));
    },

    signals(reportId: string): Promise<{ items: ReportSignal[] }> {
      void reportId;
      return delay({ items: readState().signals });
    },

    struggles(reportId: string): Promise<{ items: StruggleIndicator[] }> {
      void reportId;
      return delay({ items: readState().struggles });
    },

    aiUseContext(reportId: string) {
      void reportId;
      return delay(readState().aiUseContext);
    },

    notes(reportId: string) {
      return delay({ items: readState().notes.filter((note) => note.report_id === reportId) });
    },

    createNote(reportId: string, body: string, evidenceRefs: Array<Record<string, unknown>>) {
      return withState((state) => {
        const note: ReviewerNote = {
          id: createId("note"),
          report_id: reportId,
          author: state.me.user,
          body,
          visibility: "private_reviewers",
          evidence_refs: evidenceRefs,
          created_at: nowIso()
        };
        state.notes.unshift(note);
        return { note };
      });
    },

    assignSecondReview(reportId: string, reviewerId: string, reason: string) {
      return withState((state) => {
        state.auditLogs.unshift({
          id: createId("aud"),
          actor: state.me.user,
          action: "report.second_review_assigned",
          resource_type: "report",
          resource_id: reportId,
          created_at: nowIso(),
          metadata: { reviewer_id: reviewerId, reason }
        });
        return { ok: true };
      });
    },

    resolve(reportId: string, resolution: string, rationale: string) {
      return withState((state) => {
        const report = state.reports.find((item) => item.id === reportId);
        if (report) report.resolved_at = nowIso();
        state.auditLogs.unshift({
          id: createId("aud"),
          actor: state.me.user,
          action: "report.resolved",
          resource_type: "report",
          resource_id: reportId,
          created_at: nowIso(),
          metadata: { resolution, rationale }
        });
        return { report };
      });
    },

    createExport(reportId: string, type: ExportJob["type"]) {
      return withState((state) => {
        const job: ExportJob = {
          id: createId("exp"),
          type,
          status: "ready",
          created_at: nowIso(),
          download_url: `data:text/plain;charset=utf-8,${encodeURIComponent(
            `DraftTrace export ${type} for ${reportId}\nGenerated ${nowIso()}`
          )}`,
          expires_at: addMinutes(new Date(), 60 * 24)
        };
        state.exportJobs.unshift(job);
        return { export_job: job };
      });
    },

    getExport(exportId: string) {
      return delay({ export_job: readState().exportJobs.find((item) => item.id === exportId) ?? null });
    },

    markViewed(reportId: string) {
      return withState((state) => {
        const report = state.reports.find((item) => item.id === reportId);
        if (report) report.viewed_at = nowIso();
        return { report_id: reportId, viewed_at: report?.viewed_at ?? nowIso() };
      });
    }
  },

  notifications: {
    list(unread = false): Promise<Paginated<NotificationItem>> {
      const items = readState().notifications.filter((item) => (unread ? !item.read_at : true));
      return delay(page(items));
    },

    sendReminder(assignmentId: string, target: string, message: string) {
      return withState((state) => {
        const item: NotificationItem = {
          id: createId("ntf"),
          type: "assignment_reminder",
          title: "Reminder sent",
          body: `${target}: ${message}`,
          created_at: nowIso(),
          read_at: null
        };
        state.notifications.unshift(item);
        state.auditLogs.unshift({
          id: createId("aud"),
          actor: state.me.user,
          action: "assignment.reminder_sent",
          resource_type: "assignment",
          resource_id: assignmentId,
          created_at: nowIso(),
          metadata: { target }
        });
        return { notification: item };
      });
    }
  },

  admin: {
    policy() {
      return delay({ policy: readState().policy });
    },

    updatePolicy(patch: Partial<InstitutionPolicy> & { default_ai_use_policy?: AiUsePolicy }) {
      return withState((state) => {
        state.policy = { ...state.policy, ...patch };
        return { policy: state.policy };
      });
    },

    auditLogs(params: { actor_id?: string; resource_type?: string } = {}): Promise<Paginated<AuditLog>> {
      return delay(
        page(
          readState().auditLogs.filter((log) => {
            if (params.actor_id && log.actor.id !== params.actor_id) return false;
            if (params.resource_type && log.resource_type !== params.resource_type) return false;
            return true;
          })
        )
      );
    },

    analysisHealth() {
      return delay({ queued: 3, running: 1, failed_last_24h: 0, p95_duration_seconds: 18 });
    }
  },

  helpers: {
    reset: resetMockState,
    state: readState,
    countWords
  }
};
