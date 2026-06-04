import { BookOpenText, Clock3, Download, FileClock, History, PenLine, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { EditorWorkspace } from "../components/EditorWorkspace";
import { Button, EmptyState, Field, Metric, MiniChart, StatusPill } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { routes } from "../routes";
import type { Draft, EvidenceReport, SessionEvent, StudentAssignment, Submission } from "../types";
import { formatDate, formatDuration } from "../utils";

export function StudentAssignmentsPage() {
  const { t } = useI18n();
  const { me } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<StudentAssignment[]>([]);
  const [sort, setSort] = useState("deadline:asc");
  const [joinCode, setJoinCode] = useState("");
  const [joinStatus, setJoinStatus] = useState("");

  async function refreshAssignments() {
    const result = await api.student.listAssignments({ sort });
    setItems(result.items);
  }

  useEffect(() => {
    void refreshAssignments();
  }, [sort]);

  function tokenFromJoinInput(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return "";
    try {
      const parsed = new URL(trimmed);
      const parts = parsed.pathname.split("/").filter(Boolean);
      return parts[parts.length - 1] ?? trimmed;
    } catch {
      return trimmed;
    }
  }

  async function joinAssignment(event: FormEvent) {
    event.preventDefault();
    if (!me) return;
    const token = tokenFromJoinInput(joinCode);
    if (!token) return;
    setJoinStatus("Checking assignment access...");
    try {
      const result = await api.auth.acceptInvite(token, me.user.id);
      setJoinStatus("Assignment added.");
      await refreshAssignments();
      navigate(result.redirect_to);
    } catch (error) {
      setJoinStatus(error instanceof Error ? error.message : "Could not join assignment.");
    }
  }

  const groups = {
    upcoming: items.filter((item) => item.state === "new" || item.state === "not_started"),
    inProgress: items.filter((item) => item.state === "in_progress" || item.state === "reopened"),
    submitted: items.filter((item) => item.state === "submitted" || item.state === "under_review" || item.state === "finalized")
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("student.assignmentNav")}</p>
          <h1>{t("nav.studentAssignments")}</h1>
          <p>{t("student.myAssignmentsBody")}</p>
        </div>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort assignments">
          <option value="deadline:asc">Deadline ascending</option>
          <option value="published_at:desc">Recently published</option>
        </select>
      </header>
      <form className="join-assignment-band" onSubmit={joinAssignment}>
        <Field label="Join with link or passcode" hint="Paste the assignment link or enter the passcode your teacher shared.">
          <input
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value)}
            placeholder="ABCD2345 or http://127.0.0.1:5173/auth/invite/ABCD2345"
          />
        </Field>
        <Button variant="primary" type="submit">Join assignment</Button>
        {joinStatus ? <StatusPill tone={joinStatus.includes("added") ? "green" : "amber"}>{joinStatus}</StatusPill> : null}
      </form>
      {Object.entries(groups).map(([group, groupItems]) => (
        <section key={group} className="student-group">
          <h2>{group.replace(/([A-Z])/g, " $1")}</h2>
          <div className="assignment-grid">
            {group === "upcoming" && items.length === 0 ? (
              <EmptyState
                title={t("student.noAssignedWork")}
                body={t("student.noAssignedWorkBody")}
              />
            ) : null}
            {groupItems.map((item) => (
              <article className="assignment-card" key={item.assignment.id}>
                <div className="card-meta-row">
                  <StatusPill tone={item.is_new ? "blue" : item.state === "submitted" ? "green" : "amber"}>
                    {item.is_new ? "new" : item.state}
                  </StatusPill>
                  <span>{item.assignment.subject}</span>
                </div>
                <h3>{item.assignment.title}</h3>
                <p>{item.assignment.requirements_summary}</p>
                <div className="metric-row">
                  <Metric label="Teacher" value={item.teacher.display_name} />
                  <Metric label="Deadline" value={formatDate(item.assignment.deadline_at)} />
                </div>
                <div className="card-actions">
                  <Link className="button button-primary button-standard" to={routes.student.assignmentDetail(item.assignment.id)}>
                    <BookOpenText size={18} /> {t("common.open")}
                  </Link>
                  {item.draft ? (
                    <Link className="button button-secondary button-standard" to={routes.student.history(item.assignment.id)}>
                      <History size={18} /> {t("review.timeline")}
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function StudentAssignmentDetailPage() {
  const { t } = useI18n();
  const { assignmentId = "asg_climate" } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<StudentAssignment | null>(null);

  useEffect(() => {
    api.student.getAssignment(assignmentId).then((result) => setItem(result.student_assignment));
  }, [assignmentId]);

  async function startWriting() {
    const draft = await api.student.getOrCreateDraft(assignmentId);
    navigate(routes.student.workspace(draft.draft.assignment_id));
  }

  if (!item) return null;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("educator.assignmentDetail")}</p>
          <h1>{item.assignment.title}</h1>
          <p>{item.assignment.requirements}</p>
        </div>
        <StatusPill tone={item.state === "submitted" ? "green" : "blue"}>{item.state}</StatusPill>
      </header>
      <section className="transparency-panel">
        <ShieldCheck size={24} />
        <div>
          <h2>{t("student.transparency")}</h2>
          <p>{t("student.sessionTransparencyBody")}</p>
        </div>
      </section>
      <section className="metric-row">
        <Metric label="Elapsed editing" value={formatDuration(item.writing_summary.editing_time_seconds)} />
        <Metric label="Editing cycle" value={`${item.writing_summary.editing_cycle_days} days`} />
        <Metric label="Words" value={item.writing_summary.total_word_count} />
      </section>
      <div className="card-actions">
        {item.state === "submitted" || item.state === "under_review" ? (
          <>
            <Link className="button button-secondary button-standard" to={routes.student.history(item.assignment.id)}>
              <FileClock size={18} /> {t("student.viewHistory")}
            </Link>
            <Button variant="secondary">
              <Download size={18} /> {t("student.downloadPaper")}
            </Button>
          </>
        ) : (
          <Button variant="primary" onClick={startWriting}>
            <PenLine size={18} /> {t("student.enterWorkspace")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function WritingWorkspacePage() {
  const { assignmentId = "asg_climate" } = useParams();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState<StudentAssignment | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const detail = await api.student.getAssignment(assignmentId);
      const draftResponse = await api.student.getOrCreateDraft(assignmentId);
      if (cancelled) return;
      setAssignment(detail.student_assignment);
      setDraft(draftResponse.draft);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [assignmentId]);

  if (!assignment || !draft) return null;

  return (
    <EditorWorkspace
      assignment={assignment.assignment}
      draft={draft}
      onSubmitted={(submissionId) => navigate(routes.student.submission(submissionId))}
    />
  );
}

export function StudentHistoryPage() {
  const { assignmentId = "asg_climate" } = useParams();
  const [events, setEvents] = useState<SessionEvent[]>([]);
  const [snapshot, setSnapshot] = useState("");

  useEffect(() => {
    Promise.all([api.reports.timeline("rpt_jamie"), api.reports.snapshot("rpt_jamie", 321)])
      .then(([timeline, snapshotData]) => {
        setEvents(timeline.items);
        setSnapshot(snapshotData.content.body);
      })
      .catch(() => {
        setEvents([]);
        setSnapshot("No replay report is available for this assignment yet.");
      });
  }, [assignmentId]);

  return (
    <div className="review-layout student-history">
      <aside>
        <h1>Writing history</h1>
        <p>Student-visible replay is enabled for this build.</p>
        <MiniChart values={[12, 18, 7, 21, 5]} label="Student editing activity" />
      </aside>
      <section>
        <h2>Timeline</h2>
        <div className="event-list">
          {events.map((event) => (
            <button key={event.event_id ?? event.client_event_id} className="event-row">
              <Clock3 size={16} />
              <span>{event.event_type}</span>
              <strong>{event.char_count} chars</strong>
              <small>{event.content_excerpt}</small>
            </button>
          ))}
        </div>
      </section>
      <aside>
        <h2>Snapshot</h2>
        <p className="document-snapshot">{snapshot}</p>
      </aside>
    </div>
  );
}

export function SubmissionStatusPage() {
  const { t } = useI18n();
  const { submissionId = "" } = useParams();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [report, setReport] = useState<EvidenceReport | null>(null);
  const [reflection, setReflection] = useState("");
  const [disclosure, setDisclosure] = useState("");
  const [savedReflection, setSavedReflection] = useState("");
  const [savedDisclosure, setSavedDisclosure] = useState("");
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!submissionId) return;
      setStatus("Loading submission receipt...");
      setError("");
      try {
        const [submissionDetail, reportDetail] = await Promise.all([
          api.student.getSubmission(submissionId),
          api.reports.bySubmission(submissionId).catch(() => null)
        ]);
        if (cancelled) return;
        setSubmission(submissionDetail.submission);
        setReport(reportDetail?.report ?? null);
        setStatus("");
      } catch (loadError) {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : "Could not load this submission.");
        setStatus("");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [submissionId]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!submission) {
      setError("Submission details are still loading.");
      return;
    }
    setStatus("Saving reflection...");
    setError("");
    try {
      if (reflection.trim()) {
        await api.student.submitReflection(submission.draft_id, "post_submission", {
          free_text: reflection.trim(),
          confidence_level: 4
        });
      }
      if (disclosure.trim()) {
        await api.student.submitToolUse(submission.draft_id, {
          tool_type: "ai_assistant",
          tool_name: "Student-disclosed tool",
          used_for: ["student_disclosed"],
          free_text: disclosure.trim()
        });
      }
      const reportDetail = await api.reports.bySubmission(submission.id).catch(() => null);
      setReport(reportDetail?.report ?? report);
      setSavedReflection(reflection.trim());
      setSavedDisclosure(disclosure.trim());
      setSent(true);
      setStatus("");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save reflection.");
      setStatus("");
    }
  }

  return (
    <div className="page-narrow">
      <section className="notice-panel">
        <StatusPill tone="green">Receipt</StatusPill>
        <h1>{t("student.submissionReceived")}</h1>
        <p>Submission `{submissionId}` is locked and report generation has started.</p>
        <div className="metric-row">
          <Metric label="Draft" value={submission?.draft_id ?? "loading"} />
          <Metric label="Report" value={report?.status ?? "generating"} />
        </div>
      </section>
      <form className="studio-form" onSubmit={onSubmit}>
        <Field label={t("student.reflection")}>
          <textarea value={reflection} onChange={(event) => setReflection(event.target.value)} rows={4} />
        </Field>
        <Field label={t("student.toolDisclosure")}>
          <textarea value={disclosure} onChange={(event) => setDisclosure(event.target.value)} rows={4} />
        </Field>
        <Button variant="primary" disabled={!submission || Boolean(status)}>{t("student.saveReflection")}</Button>
        {status ? <StatusPill tone="blue">{status}</StatusPill> : null}
        {sent ? <StatusPill tone="green">Reflection and disclosure saved</StatusPill> : null}
        {error ? <StatusPill tone="red">{error}</StatusPill> : null}
      </form>
      {savedReflection || savedDisclosure ? (
        <section className="summary-band">
          <div>
            <h2>Saved student context</h2>
            {savedReflection ? <p>{savedReflection}</p> : null}
            {savedDisclosure ? <p>{savedDisclosure}</p> : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
