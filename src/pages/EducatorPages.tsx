import {
  Archive,
  BellRing,
  CalendarClock,
  Copy,
  Eye,
  FilePlus2,
  FileText,
  Link as LinkIcon,
  QrCode,
  Search,
  Send,
  UsersRound
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Field, Button, Metric, MiniChart, StatusPill, EmptyState } from "../components/ui";
import { useI18n } from "../i18n";
import { routes } from "../routes";
import type { Assignment, AssignmentRosterRow, FileObject, LiveSessionSummary } from "../types";
import { formatDate, formatDuration } from "../utils";

const defaultPolicy: Assignment["policy"] = {
  autosave_interval_seconds: 10,
  paste_policy: "allowed_with_tracking",
  ai_use_policy: "disclose_if_used",
  allow_reopen: true,
  reflection_prompts_enabled: true
};

export function AssignmentListPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<Assignment[]>([]);
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [sort, setSort] = useState("deadline:asc");

  useEffect(() => {
    api.assignments.listEducator({ q: query, state, sort }).then((result) => setItems(result.items));
  }, [query, sort, state]);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("educator.assignmentList")}</p>
          <h1>{t("educator.manageAssignments")}</h1>
          <p>{t("educator.manageAssignmentsBody")}</p>
        </div>
        <Link className="button button-primary button-standard" to={routes.educator.assignmentNew}>
          <FilePlus2 size={18} /> {t("educator.newAssignment")}
        </Link>
      </header>

      <section className="toolbar-band">
        <label className="search-field">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("common.search")} />
        </label>
        <select value={state} onChange={(event) => setState(event.target.value)} aria-label="Assignment state filter">
          <option value="">All states</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="active">Active</option>
          <option value="closed">Closed</option>
          <option value="archived">Archived</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Assignment sorting">
          <option value="deadline:asc">Deadline ascending</option>
          <option value="published_at:desc">Recently published</option>
        </select>
      </section>

      <section className="assignment-grid">
        {items.length === 0 ? (
          <EmptyState
            title={t("educator.noAssignments")}
            body={t("educator.noAssignmentsBody")}
            action={
              <Link className="button button-primary button-standard" to={routes.educator.assignmentNew}>
                <FilePlus2 size={18} /> {t("educator.newAssignment")}
              </Link>
            }
          />
        ) : null}
        {items.map((assignment) => (
          <article className="assignment-card" key={assignment.id}>
            <div className="card-meta-row">
              <StatusPill tone={assignment.state === "active" ? "green" : assignment.state === "draft" ? "amber" : "blue"}>
                {assignment.state}
              </StatusPill>
              <span>{assignment.subject}</span>
            </div>
            <h2>{assignment.title}</h2>
            <p>{assignment.requirements_summary}</p>
            <div className="metric-row">
              <Metric label="Received" value={assignment.summary.received_count} />
              <Metric label="Unreceived" value={assignment.summary.unreceived_count} />
              <Metric label="Queue" value={assignment.summary.review_queue_count} />
            </div>
            <div className="card-actions">
              <Link className="button button-secondary button-standard" to={routes.educator.assignmentDetail(assignment.id)}>
                <Eye size={18} /> Open
              </Link>
              <Button
                variant="ghost"
                onClick={() => void api.assignments.duplicate(assignment.id, `Copy of ${assignment.title}`)}
              >
                <Copy size={18} /> Duplicate
              </Button>
            </div>
            <small>Deadline {formatDate(assignment.deadline_at)}</small>
          </article>
        ))}
      </section>
    </div>
  );
}

export function AssignmentStudioPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [uploadedFiles, setUploadedFiles] = useState<FileObject[]>([]);
  const [form, setForm] = useState({
    title: "Climate Change: Policy vs. Action",
    subject: "Environmental Science",
    requirements: "Analyze the gap between international climate agreements and domestic implementation.",
    deadline_at: "2026-05-20T15:59:59Z",
    teacher_contact: "prof@example.edu",
    emails: "jamie@example.edu, casey@example.edu",
    restricted_domain: "example.edu",
    ...defaultPolicy
  });

  async function uploadAttachment(file: File) {
    const created = await api.uploads.create(file, "assignment_attachment", { type: "assignment", id: "new" });
    const completed = await api.uploads.complete(created.upload_session.id, created.upload_session.file_id);
    if (completed.file) setUploadedFiles((items) => [completed.file, ...items]);
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    const created = await api.assignments.create({
      title: form.title,
      subject: form.subject,
      requirements: form.requirements,
      deadline_at: form.deadline_at,
      teacher_contact: form.teacher_contact,
      attachment_file_ids: uploadedFiles.map((file) => file.id),
      policy: {
        autosave_interval_seconds: form.autosave_interval_seconds,
        paste_policy: form.paste_policy,
        ai_use_policy: form.ai_use_policy,
        allow_reopen: form.allow_reopen,
        reflection_prompts_enabled: form.reflection_prompts_enabled
      }
    });
    await api.assignments.createInvites(
      created.assignment.id,
      form.emails.split(",").map((email) => email.trim())
    );
    await api.assignments.createShareLink(created.assignment.id, form.deadline_at, form.restricted_domain);
    await api.assignments.publish(created.assignment.id);
    navigate(routes.educator.assignmentDetail(created.assignment.id));
  }

  return (
    <div className="page-narrow">
      <header className="page-header">
        <div>
          <p className="eyebrow">Guided flow</p>
          <h1>Assignment Studio</h1>
          <p>Step {step} of 2 keeps assignment details separate from distribution and publishing.</p>
        </div>
      </header>
      <form className="studio-form" onSubmit={publish}>
        <div className="stepper">
          <button className={step === 1 ? "active" : ""} type="button" onClick={() => setStep(1)}>
            1. Details
          </button>
          <button className={step === 2 ? "active" : ""} type="button" onClick={() => setStep(2)}>
            2. Distribution
          </button>
        </div>
        {step === 1 ? (
          <section className="form-grid">
            <Field label="Assignment title">
              <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </Field>
            <Field label="Subject or course">
              <input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} />
            </Field>
            <Field label="Requirements">
              <textarea
                value={form.requirements}
                onChange={(event) => setForm({ ...form, requirements: event.target.value })}
                rows={7}
              />
            </Field>
            <Field label="Due date">
              <input
                value={form.deadline_at}
                onChange={(event) => setForm({ ...form, deadline_at: event.target.value })}
              />
            </Field>
            <Field label="Teacher contact">
              <input
                value={form.teacher_contact}
                onChange={(event) => setForm({ ...form, teacher_contact: event.target.value })}
              />
            </Field>
            <Field label="AI-use policy">
              <select
                value={form.ai_use_policy}
                onChange={(event) => setForm({ ...form, ai_use_policy: event.target.value as Assignment["policy"]["ai_use_policy"] })}
              >
                <option value="allowed">Allowed</option>
                <option value="disclose_if_used">Disclose if used</option>
                <option value="restricted_with_approval">Restricted with approval</option>
                <option value="prohibited">Prohibited</option>
              </select>
            </Field>
            <div className="file-drop">
              <input
                type="file"
                accept="application/pdf,image/png,image/jpeg,text/plain"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadAttachment(file);
                }}
              />
              <p>Upload assignment attachment. Scan/OCR status appears after upload.</p>
              {uploadedFiles.map((file) => (
                <StatusPill key={file.id} tone={file.status === "ready" ? "green" : "amber"}>
                  {file.filename} · {file.status}
                </StatusPill>
              ))}
            </div>
            <div className="form-actions">
              <Button type="button" onClick={() => setStep(2)}>
                Continue
              </Button>
            </div>
          </section>
        ) : (
          <section className="form-grid">
            <Field label="Invite students by email" hint="Comma-separated input validates addresses before sending.">
              <textarea value={form.emails} onChange={(event) => setForm({ ...form, emails: event.target.value })} rows={5} />
            </Field>
            <Field label="Share-link domain restriction">
              <input
                value={form.restricted_domain}
                onChange={(event) => setForm({ ...form, restricted_domain: event.target.value })}
              />
            </Field>
            <div className="share-preview">
              <LinkIcon size={18} />
              <span>Share link and QR code will be generated after publish.</span>
              <QrCode size={42} />
            </div>
            <div className="form-actions">
              <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button variant="primary" type="submit">
                Publish and invite
              </Button>
            </div>
          </section>
        )}
      </form>
    </div>
  );
}

export function AssignmentDetailPage() {
  const { t } = useI18n();
  const { assignmentId = "asg_climate" } = useParams();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [roster, setRoster] = useState<AssignmentRosterRow[]>([]);
  const [qr, setQr] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [passcode, setPasscode] = useState("");
  const [inviteEmails, setInviteEmails] = useState("jamie@example.edu");
  const [inviteStatus, setInviteStatus] = useState("");
  const [copyState, setCopyState] = useState(t("educator.copyAssignmentLink"));

  useEffect(() => {
    api.assignments.get(assignmentId).then((result) => setAssignment(result.assignment));
    api.assignments.rosterSummary(assignmentId).then((result) => setRoster(result.items));
    api.assignments.getQrCode(assignmentId).then((result) => {
      const distribution = result as { image_url: string; join_url?: string; url?: string; passcode?: string };
      setQr(distribution.image_url);
      setShareLink(distribution.join_url ?? distribution.url ?? "");
      setPasscode(distribution.passcode ?? "");
    });
  }, [assignmentId]);

  async function refreshRoster() {
    const result = await api.assignments.rosterSummary(assignmentId);
    setRoster(result.items);
  }

  async function inviteStudents(event: FormEvent) {
    event.preventDefault();
    const emails = inviteEmails.split(",").map((email) => email.trim()).filter(Boolean);
    const result = await api.assignments.createInvites(assignmentId, emails) as {
      enrolled?: unknown[];
      invites?: unknown[];
    };
    const enrolledCount = Array.isArray(result.enrolled) ? result.enrolled.length : 0;
    const pendingCount = Array.isArray(result.invites) ? result.invites.length : 0;
    setInviteStatus(`${enrolledCount} added directly, ${pendingCount} pending passcode invite`);
    await refreshRoster();
  }

  async function copyAssignmentLink() {
    let nextLink = shareLink;
    if (!nextLink) {
      const response = await api.assignments.createShareLink(
        assignmentId,
        assignment?.deadline_at ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        ""
      );
      nextLink = response.url;
      setShareLink(nextLink);
      setPasscode((response as { passcode?: string }).passcode ?? passcode);
    }
    await navigator.clipboard.writeText(nextLink);
    setCopyState(t("educator.copied"));
    window.setTimeout(() => setCopyState(t("educator.copyAssignmentLink")), 1600);
  }

  if (!assignment) return <EmptyState title="Assignment not found" body="The assignment could not be loaded." />;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("educator.assignmentDetail")}</p>
          <h1>{assignment.title}</h1>
          <p>{assignment.requirements}</p>
        </div>
        <div className="header-actions">
          <Button onClick={() => void api.notifications.sendReminder(assignment.id, "non_submitters", "Reminder: due soon.")}>
            <BellRing size={18} /> Remind
          </Button>
          <Button variant="ghost" onClick={() => void api.assignments.archive(assignment.id)}>
            <Archive size={18} /> Archive
          </Button>
        </div>
      </header>
      <section className="metric-row">
        <Metric label="Received" value={assignment.summary.received_count} />
        <Metric label="Unreceived" value={assignment.summary.unreceived_count} />
        <Metric label="Active sessions" value={assignment.summary.active_session_count} />
        <Metric label="Review queue" value={assignment.summary.review_queue_count} />
      </section>
      <section className="split-layout">
        <div>
          <h2>Class queue</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Status</th>
                <th>Editing time</th>
                <th>Words</th>
                <th>Cycle</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((row) => (
                <tr key={row.student.id}>
                  <td data-label="Student">{row.student.display_name}</td>
                  <td data-label="Status">
                    <StatusPill tone={row.state === "submitted" ? "green" : "blue"}>{row.state}</StatusPill>
                  </td>
                  <td data-label="Editing time">{formatDuration(row.editing_time_seconds)}</td>
                  <td data-label="Words">{row.word_count}</td>
                  <td data-label="Cycle">{row.editing_cycle_days} days</td>
                  <td data-label="Action">
                    {row.report_id ? (
                      <Link className="button button-secondary button-nav" to={routes.review.report(row.report_id)}>
                        Review
                      </Link>
                    ) : (
                      <StatusPill tone="neutral">No report</StatusPill>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="side-panel">
          <h2>{t("educator.distribution")}</h2>
          {qr ? <img className="qr-image" src={qr} alt="Assignment QR code" /> : null}
          {shareLink ? <p className="muted break-word">{shareLink}</p> : null}
          {passcode ? (
            <div className="passcode-box">
              <span>Student passcode</span>
              <strong>{passcode}</strong>
            </div>
          ) : null}
          <Button variant="secondary" onClick={() => void copyAssignmentLink()}>
            <Copy size={18} /> {copyState}
          </Button>
          <form className="inline-invite-form" onSubmit={inviteStudents}>
            <Field label="Add student accounts" hint="Existing student emails are added to the assignment immediately.">
              <textarea value={inviteEmails} onChange={(event) => setInviteEmails(event.target.value)} rows={3} />
            </Field>
            <Button variant="primary" type="submit">
              <Send size={18} /> Add students
            </Button>
            {inviteStatus ? <StatusPill tone="green">{inviteStatus}</StatusPill> : null}
          </form>
        </aside>
      </section>
    </div>
  );
}

export function LiveMonitorPage() {
  const { t } = useI18n();
  const [sessions, setSessions] = useState<LiveSessionSummary[]>([]);
  const [transport, setTransport] = useState<"websocket" | "polling">("websocket");

  useEffect(() => {
    let alive = true;
    let interval: number | undefined;
    const sockets: WebSocket[] = [];

    async function refreshLiveSessions() {
      const assignments = await api.assignments.listEducator({ state: "" });
      const results = await Promise.all(assignments.items.map((assignment) => api.assignments.liveSessions(assignment.id)));
      if (!alive) return;
      setSessions(results.flatMap((result) => result.items));
    }

    async function connect() {
      const assignments = await api.assignments.listEducator({ state: "" });
      if (!alive) return;
      assignments.items.forEach((assignment) => {
        try {
          const socket = new WebSocket(
            `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/api/v1/realtime/assignments/${assignment.id}`
          );
          sockets.push(socket);
          socket.onopen = () => setTransport("websocket");
          socket.onerror = () => {
            setTransport("polling");
            socket.close();
          };
          socket.onmessage = () => void refreshLiveSessions();
        } catch {
          setTransport("polling");
        }
      });
      void refreshLiveSessions();
      interval = window.setInterval(() => {
        if (sockets.length === 0 || sockets.every((socket) => socket.readyState !== WebSocket.OPEN)) {
          setTransport("polling");
        }
        void refreshLiveSessions();
      }, 3500);
    }

    connect().catch(() => {
      setTransport("polling");
      interval = window.setInterval(() => {
        void refreshLiveSessions();
      }, 3500);
    });

    return () => {
      alive = false;
      if (interval) window.clearInterval(interval);
      sockets.forEach((socket) => socket.close());
    };
  }, []);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">WebSocket primary · polling fallback</p>
          <h1>Live Monitor</h1>
          <p>Observational session awareness without intrusive workspace viewing.</p>
        </div>
        <StatusPill tone={transport === "websocket" ? "green" : "amber"}>{transport}</StatusPill>
      </header>
      <section className="monitor-grid">
        {sessions.length === 0 ? (
          <EmptyState
            title={t("educator.noActiveSessions")}
            body={t("educator.noActiveSessionsBody")}
          />
        ) : null}
        {sessions.map((session) => (
          <article className="monitor-card" key={session.session_id}>
            <div className="card-meta-row">
              <StatusPill tone={session.state === "active" ? "green" : "amber"}>{session.state}</StatusPill>
              <span>{formatDate(session.last_event_at)}</span>
            </div>
            <h2>{session.student.display_name}</h2>
            <div className="metric-row">
              <Metric label="Words" value={session.word_count} />
              <Metric label="Active" value={formatDuration(session.editing_time_seconds)} />
            </div>
            <div className="signal-list">
              {session.alert_markers.map((marker) => (
                <StatusPill key={`${session.session_id}-${marker.type}`} tone={marker.severity === "medium" ? "amber" : "blue"}>
                  {marker.type}
                </StatusPill>
              ))}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

export function ReportsLibraryPage() {
  const [reports, setReports] = useState<Awaited<ReturnType<typeof api.reports.list>>>([]);

  useEffect(() => {
    api.reports.list().then(setReports);
  }, []);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Evidence-oriented navigation</p>
          <h1>Reports Library</h1>
        </div>
      </header>
      <section className="assignment-grid">
        {reports.length === 0 ? (
          <EmptyState
            title="No reports yet"
            body="Reports will appear here after students submit drafts and the backend analysis job creates evidence reports."
          />
        ) : null}
        {reports.map((item) => (
          <article className="assignment-card" key={item.report.id}>
            <StatusPill tone={item.report.review_priority === "needs_context" ? "amber" : "green"}>
              {item.report.review_priority}
            </StatusPill>
            <h2>{item.assignment?.title}</h2>
            <p>{item.student?.display_name}</p>
            <Link className="button button-primary button-standard" to={routes.review.report(item.report.id)}>
              <FileText size={18} /> Open report
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="page-narrow">
      <header className="page-header">
        <div>
          <p className="eyebrow">Help Center</p>
          <h1>Fair evidence review</h1>
          <p>Guidance favors context, transparency, and documented rationale for adverse actions.</p>
        </div>
      </header>
      <section className="text-block">
        <h2>Reviewer reminders</h2>
        <p>Signals are prompts. They may indicate integrity risk, legitimate citation workflows, or writing struggle.</p>
        <p>Before escalating, compare observed evidence, student reflection, assignment policy, and institutional context.</p>
      </section>
    </div>
  );
}

export function SampleReportsPage() {
  const examples = useMemo(
    () => [
      { title: "Routine revision arc", signal: "low", values: [4, 9, 12, 18, 11] },
      { title: "Large paste with disclosure", signal: "needs context", values: [2, 6, 35, 18, 15] },
      { title: "Support-first writing struggle", signal: "support", values: [10, 1, 2, 12, 3] }
    ],
    []
  );

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Sample Reports</p>
          <h1>Review patterns without accusation language</h1>
        </div>
      </header>
      <section className="assignment-grid">
        {examples.map((item) => (
          <article className="assignment-card" key={item.title}>
            <StatusPill tone={item.signal === "low" ? "green" : "amber"}>{item.signal}</StatusPill>
            <h2>{item.title}</h2>
            <MiniChart values={item.values} label={item.title} />
          </article>
        ))}
      </section>
    </div>
  );
}
