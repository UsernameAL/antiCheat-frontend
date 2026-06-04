import { Activity, DatabaseZap, ShieldCheck, UsersRound } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { api } from "../api/client";
import { Button, Field, Metric, MiniChart, StatusPill } from "../components/ui";
import { useI18n } from "../i18n";
import type { AuditLog, InstitutionPolicy } from "../types";
import { formatDate } from "../utils";

export function AdminPolicyPage() {
  const { t } = useI18n();
  const [policy, setPolicy] = useState<InstitutionPolicy | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.admin.policy().then((result) => setPolicy(result.policy));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!policy) return;
    const result = await api.admin.updatePolicy(policy);
    setPolicy(result.policy);
    setSaved(true);
  }

  if (!policy) return null;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("admin.oversight")}</p>
          <h1>{t("admin.policy")}</h1>
          <p>{t("admin.policyBody")}</p>
        </div>
        {saved ? <StatusPill tone="green">{t("admin.saved")}</StatusPill> : null}
      </header>
      <form className="studio-form" onSubmit={onSubmit}>
        <Field label={t("admin.defaultLocale")}>
          <select
            value={policy.default_locale}
            onChange={(event) => setPolicy({ ...policy, default_locale: event.target.value as InstitutionPolicy["default_locale"] })}
          >
            <option value="en">English</option>
            <option value="zh-CN">Simplified Chinese</option>
          </select>
        </Field>
        <Field label={t("admin.defaultAiPolicy")}>
          <select
            value={policy.default_ai_use_policy}
            onChange={(event) =>
              setPolicy({ ...policy, default_ai_use_policy: event.target.value as InstitutionPolicy["default_ai_use_policy"] })
            }
          >
            <option value="allowed">Allowed</option>
            <option value="disclose_if_used">Disclose if used</option>
            <option value="restricted_with_approval">Restricted with approval</option>
            <option value="prohibited">Prohibited</option>
          </select>
        </Field>
        <Field label={t("admin.retentionDays")} hint="Shorter values should trigger institutional review before enforcement.">
          <input
            type="number"
            min={30}
            value={policy.retention_days}
            onChange={(event) => setPolicy({ ...policy, retention_days: Number(event.target.value) })}
          />
        </Field>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={policy.student_reflection_enabled}
            onChange={(event) => setPolicy({ ...policy, student_reflection_enabled: event.target.checked })}
          />
          {t("admin.studentReflectionEnabled")}
        </label>
        <Button variant="primary">{t("admin.savePolicy")}</Button>
      </form>
    </div>
  );
}

export function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    api.admin.auditLogs().then((result) => setLogs(result.items));
  }, []);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Audit access</p>
          <h1>Audit history</h1>
        </div>
      </header>
      <table className="data-table">
        <thead>
          <tr>
            <th>Actor</th>
            <th>Action</th>
            <th>Resource</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td data-label="Actor">{log.actor.display_name}</td>
              <td data-label="Action">{log.action}</td>
              <td data-label="Resource">
                {log.resource_type}/{log.resource_id}
              </td>
              <td data-label="Time">{formatDate(log.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RolesPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Access controls</p>
          <h1>Role management</h1>
        </div>
      </header>
      <section className="assignment-grid">
        {[
          ["Educators", "Assignment and review access", 18],
          ["Students", "Workspace and own-history access", 312],
          ["Admins", "Policy, retention, audit oversight", 4]
        ].map(([title, body, count]) => (
          <article className="assignment-card" key={String(title)}>
            <UsersRound size={22} />
            <h2>{title}</h2>
            <p>{body}</p>
            <Metric label="Members" value={count} />
          </article>
        ))}
      </section>
    </div>
  );
}

export function AnalyticsPage() {
  const [health, setHealth] = useState({ queued: 0, running: 0, failed_last_24h: 0, p95_duration_seconds: 0 });

  useEffect(() => {
    api.admin.analysisHealth().then(setHealth);
  }, []);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Institution analytics</p>
          <h1>Operational health</h1>
        </div>
      </header>
      <section className="metric-row">
        <Metric label="Queued jobs" value={health.queued} />
        <Metric label="Running" value={health.running} />
        <Metric label="Failed 24h" value={health.failed_last_24h} />
        <Metric label="P95 duration" value={`${health.p95_duration_seconds}s`} />
      </section>
      <section className="summary-band">
        <DatabaseZap size={26} />
        <div>
          <h2>Analysis job health</h2>
          <p>Admin-facing health is intentionally operational, not student ranking.</p>
        </div>
        <MiniChart values={[3, 1, 0, 18, 12]} label="Analysis health chart" />
      </section>
    </div>
  );
}

export function SettingsPage() {
  const { t } = useI18n();
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.contrast = highContrast ? "high" : "normal";
    document.documentElement.dataset.motion = reducedMotion ? "reduced" : "normal";
  }, [highContrast, reducedMotion]);

  return (
    <div className="page-narrow">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("nav.settings")}</p>
          <h1>{t("settings.title")}</h1>
        </div>
      </header>
      <section className="studio-form">
        <label className="checkbox-field">
          <input type="checkbox" checked={highContrast} onChange={(event) => setHighContrast(event.target.checked)} />
          <ShieldCheck size={18} /> {t("settings.highContrastMode")}
        </label>
        <label className="checkbox-field">
          <input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} />
          <Activity size={18} /> {t("settings.reducedMotionMode")}
        </label>
      </section>
    </div>
  );
}
