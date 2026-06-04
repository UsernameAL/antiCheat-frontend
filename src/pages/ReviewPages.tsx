import {
  Download,
  Eye,
  FileClock,
  MessageSquarePlus,
  PauseCircle,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
  UserCheck
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import { Button, Field, Metric, MiniChart, StatusPill } from "../components/ui";
import { useI18n } from "../i18n";
import type {
  AiUseContext,
  Assignment,
  EvidenceReport,
  ReportSection,
  ReportSignal,
  ReviewerNote,
  SessionEvent,
  StruggleIndicator,
  Submission,
  UserSummary
} from "../types";
import { formatDate } from "../utils";

export function ReviewWorkspacePage() {
  const { reportId = "rpt_jamie" } = useParams();
  const { t } = useI18n();
  const [report, setReport] = useState<EvidenceReport | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [student, setStudent] = useState<UserSummary | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [sections, setSections] = useState<ReportSection[]>([]);
  const [events, setEvents] = useState<SessionEvent[]>([]);
  const [signals, setSignals] = useState<ReportSignal[]>([]);
  const [struggles, setStruggles] = useState<StruggleIndicator[]>([]);
  const [aiContext, setAiContext] = useState<AiUseContext | null>(null);
  const [notes, setNotes] = useState<ReviewerNote[]>([]);
  const [activeSection, setActiveSection] = useState("overview");
  const [eventType, setEventType] = useState("");
  const [snapshotSeq, setSnapshotSeq] = useState(0);
  const [snapshot, setSnapshot] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [playing, setPlaying] = useState(false);
  const [actionStatus, setActionStatus] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [detail, timeline, reportSignals, struggleData, context, reportNotes, snapshotData] = await Promise.all([
        api.reports.get(reportId),
        api.reports.timeline(reportId, eventType || undefined),
        api.reports.signals(reportId),
        api.reports.struggles(reportId),
        api.reports.aiUseContext(reportId),
        api.reports.notes(reportId),
        api.reports.snapshot(reportId, snapshotSeq)
      ]);
      if (cancelled) return;
      setReport(detail.report);
      setAssignment(detail.assignment);
      setStudent(detail.student);
      setSubmission(detail.submission);
      setSections(detail.sections);
      setEvents(timeline.items);
      setSignals(reportSignals.items);
      setStruggles(struggleData.items);
      setAiContext(context);
      setNotes(reportNotes.items);
      setSnapshot(snapshotData.content.body);
      const viewed = await api.reports.markViewed(reportId) as { viewed_at?: string };
      setReport((current) => current ? { ...current, viewed_at: viewed.viewed_at ?? current.viewed_at } : current);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [eventType, reportId, snapshotSeq]);

  useEffect(() => {
    if (!playing) return;
    if (events.length === 0) {
      setPlaying(false);
      return;
    }
    const interval = window.setInterval(() => {
      setSnapshotSeq((value) => {
        const next = events.find((event) => event.seq_no > value)?.seq_no;
        return next ?? events[0]?.seq_no ?? value;
      });
    }, 1200);
    return () => window.clearInterval(interval);
  }, [events, playing]);

  useEffect(() => {
    if (events.length === 0) {
      setSnapshotSeq(0);
      return;
    }
    if (!events.some((event) => event.seq_no === snapshotSeq)) {
      setSnapshotSeq(events[events.length - 1].seq_no);
    }
  }, [events, snapshotSeq]);

  const active = useMemo(() => sections.find((section) => section.id === activeSection) ?? sections[0], [activeSection, sections]);
  const reflectionSection = useMemo(() => sections.find((section) => section.id === "reflection_summary"), [sections]);
  const reflectionItems = useMemo(() => {
    const raw = reflectionSection?.data.reflections;
    return Array.isArray(raw) ? raw.map((item) => item as Record<string, unknown>) : [];
  }, [reflectionSection]);
  const currentEvent = useMemo(() => events.find((event) => event.seq_no === snapshotSeq), [events, snapshotSeq]);
  const timelineMin = events[0]?.seq_no ?? 0;
  const timelineMax = events[events.length - 1]?.seq_no ?? 0;

  async function addNote(event: FormEvent) {
    event.preventDefault();
    if (!noteBody.trim()) return;
    const created = await api.reports.createNote(reportId, noteBody, [{ kind: "event_range", start_seq_no: 1, end_seq_no: snapshotSeq }]);
    setNotes((items) => [created.note, ...items]);
    setNoteBody("");
  }

  async function exportReport(type: "report_pdf" | "event_log_csv" | "combined_pdf") {
    setActionStatus(`Preparing ${type.replace(/_/g, " ")}...`);
    const created = await api.reports.createExport(reportId, type);
    if (created.export_job.download_url) {
      const anchor = document.createElement("a");
      anchor.href = created.export_job.download_url;
      anchor.download = `${reportId}-${type}.txt`;
      anchor.click();
      setActionStatus(`${type.replace(/_/g, " ")} export is ready.`);
    } else {
      setActionStatus(`${type.replace(/_/g, " ")} export was queued.`);
    }
  }

  async function resolveReport() {
    setActionStatus("Resolving report...");
    await api.reports.resolve(reportId, "no_action", "Signals explained by source-note workflow and student disclosure.");
    const detail = await api.reports.get(reportId);
    setReport(detail.report);
    setActionStatus("Report resolved as no action.");
  }

  async function assignSecondReview() {
    setActionStatus("Assigning second review...");
    await api.reports.assignSecondReview(reportId, "usr_educator", "Policy review");
    setActionStatus("Second review assigned.");
  }

  if (!report || !assignment || !student || !submission) return null;

  return (
    <div className="review-layout">
      <aside className="review-left">
        <div className="review-title">
          <p className="eyebrow">Report sections</p>
          <h1>{t("review.workspace")}</h1>
          <StatusPill tone={report.review_priority === "needs_context" ? "amber" : "green"}>{report.review_priority}</StatusPill>
        </div>
        <nav className="section-nav" aria-label="Report sections">
          {sections.map((section) => (
            <button
              key={section.id}
              className={activeSection === section.id ? "active" : ""}
              onClick={() => setActiveSection(section.id)}
            >
              <span>{section.provenance}</span>
              {section.title}
            </button>
          ))}
        </nav>
        <div className="filter-panel">
          <label>
            <Search size={16} />
            <select value={eventType} onChange={(event) => setEventType(event.target.value)} aria-label="Event filter">
              <option value="">All events</option>
              <option value="paste">Paste</option>
              <option value="insert">Insert</option>
              <option value="reflection_checkin">Reflection</option>
              <option value="tool_use_disclosure">AI disclosure</option>
            </select>
          </label>
        </div>
      </aside>

      <section className="review-center" aria-label="Report evidence">
        <header className="report-header">
          <div>
            <p className="eyebrow">{assignment.subject}</p>
            <h1>{assignment.title}</h1>
            <p>
              {student.display_name} - submitted {formatDate(submission.submitted_at)} - report generated{" "}
              {formatDate(report.generated_at)}
            </p>
          </div>
          <div className="header-actions">
            <Button onClick={() => setPlaying((value) => !value)} disabled={events.length === 0}>{playing ? <PauseCircle size={18} /> : <Play size={18} />} Replay</Button>
            <Button variant="secondary" onClick={() => void exportReport("report_pdf")}>
              <Download size={18} /> PDF
            </Button>
            <Button variant="secondary" onClick={() => void exportReport("event_log_csv")}>
              <Download size={18} /> CSV
            </Button>
          </div>
        </header>
        {actionStatus ? <StatusPill tone="blue">{actionStatus}</StatusPill> : null}

        <section className="report-section-focus">
          <div className="card-meta-row">
            <StatusPill tone={active?.provenance === "observed" ? "green" : "blue"}>{active?.provenance}</StatusPill>
            <span>{active?.id}</span>
          </div>
          <h2>{active?.title}</h2>
          <p>{active?.summary}</p>
          <MiniChart values={[12, 18, 7, 21, 5, 26, 14]} label="Section visualization" />
        </section>

        <section className="timeline-scrubber">
          <h2>{t("review.timeline")}</h2>
          {events.length > 0 ? (
            <>
              <input
                type="range"
                min={timelineMin}
                max={timelineMax}
                value={snapshotSeq}
                onChange={(event) => setSnapshotSeq(Number(event.target.value))}
              />
              <div className="timeline-dots">
                {events.map((event) => (
                  <button
                    key={event.event_id ?? event.client_event_id}
                    className={snapshotSeq === event.seq_no ? "active" : ""}
                    onClick={() => setSnapshotSeq(event.seq_no)}
                    title={`${event.seq_no} ${event.event_type}`}
                  />
                ))}
              </div>
              <p className="muted-text">
                {currentEvent ? `${currentEvent.event_type} at seq ${currentEvent.seq_no}: ${currentEvent.content_excerpt || "No excerpt captured."}` : "Choose an event to inspect."}
              </p>
            </>
          ) : (
            <p className="muted-text">No writing events match this filter.</p>
          )}
        </section>

        <section className="document-review">
          <h2>Document snapshot at seq {snapshotSeq}</h2>
          <p>{snapshot}</p>
        </section>

        <section className="report-section-focus">
          <div className="card-meta-row">
            <StatusPill tone={reflectionItems.length > 0 ? "green" : "amber"}>student reported</StatusPill>
            <span>reflection_summary</span>
          </div>
          <h2>Student reflection</h2>
          {reflectionItems.length > 0 ? reflectionItems.map((item) => (
            <article className="evidence-note" key={String(item.id)}>
              <strong>{String(item.prompt_id ?? "post_submission")}</strong>
              <p>{displayReportText(item.free_text ?? item.response)}</p>
              <small>{formatDate(String(item.created_at ?? ""))}</small>
            </article>
          )) : <p className="muted-text">No post-submission reflection has been saved for this submission.</p>}
        </section>

        <section className="event-table-section">
          <h2>Event table</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Seq</th>
                <th>Type</th>
                <th>Chars</th>
                <th>Excerpt</th>
              </tr>
            </thead>
            <tbody>
              {events.length > 0 ? events.map((event) => (
                <tr key={event.event_id ?? event.client_event_id}>
                  <td data-label="Seq">{event.seq_no}</td>
                  <td data-label="Type">{event.event_type}</td>
                  <td data-label="Chars">{event.char_count}</td>
                  <td data-label="Excerpt">{event.content_excerpt}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4}>No events to display.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </section>

      <aside className="review-right">
        <section className="side-panel">
          <h2>{t("review.signals")}</h2>
          {signals.map((signal) => (
            <article className="signal-card" key={signal.id}>
              <ShieldAlert size={18} />
              <div>
                <strong>{signal.title}</strong>
                <p>{signal.explanation}</p>
                <small>{signal.review_guidance}</small>
              </div>
            </article>
          ))}
        </section>
        <section className="side-panel">
          <h2>Support interpretation</h2>
          {struggles.map((item) => (
            <article className="signal-card" key={item.type}>
              <UserCheck size={18} />
              <div>
                <strong>{item.section_hint}</strong>
                <p>{item.explanation}</p>
                <small>{item.support_guidance}</small>
              </div>
            </article>
          ))}
        </section>
        <section className="side-panel">
          <h2>AI-use context</h2>
          <Sparkles size={18} />
          <p>{aiContext?.guidance}</p>
          {aiContext?.student_disclosures.map((item) => (
            <article className="evidence-note" key={item.id}>
              <strong>{item.tool_name}: {item.used_for.join(", ") || "disclosed"}</strong>
              {item.free_text ? <p>{item.free_text}</p> : null}
              <small>{formatDate(item.created_at)}</small>
            </article>
          ))}
          {aiContext && aiContext.student_disclosures.length === 0 ? <p className="muted-text">No tool-use disclosures have been saved for this submission.</p> : null}
        </section>
        <section className="side-panel">
          <h2>{t("review.notes")}</h2>
          <form onSubmit={addNote} className="note-form">
            <Field label="Private reviewer note">
              <textarea value={noteBody} onChange={(event) => setNoteBody(event.target.value)} rows={3} />
            </Field>
            <Button variant="primary">
              <MessageSquarePlus size={18} /> Add note
            </Button>
          </form>
          {notes.map((note) => (
            <article className="note-card" key={note.id}>
              <strong>{note.author.display_name}</strong>
              <p>{note.body}</p>
              <small>{formatDate(note.created_at)}</small>
            </article>
          ))}
        </section>
        <section className="side-panel">
          <h2>Resolution</h2>
          <Metric label="Viewed" value={report.viewed_at ? "yes" : "no"} />
          <Metric label="Resolved" value={report.resolved_at ? "yes" : "no"} />
          <Button variant="secondary" onClick={() => void assignSecondReview()}>
            <Eye size={18} /> Assign second review
          </Button>
          <Button variant="primary" onClick={() => void resolveReport()}>
            Resolve as no action
          </Button>
        </section>
      </aside>
    </div>
  );
}

function displayReportText(value: unknown): string {
  if (typeof value === "string") return value || "No text provided.";
  if (!value || typeof value !== "object") return "No text provided.";
  const record = value as Record<string, unknown>;
  if (typeof record.free_text === "string" && record.free_text) return record.free_text;
  return JSON.stringify(record);
}
