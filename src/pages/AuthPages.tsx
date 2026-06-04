import { Mail, Shield, Sparkles } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n";
import { routes } from "../routes";
import { Button, Field, StatusPill } from "../components/ui";

export function LandingPage() {
  const { t } = useI18n();
  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero-copy">
          <StatusPill tone="blue">Evidence-first writing review</StatusPill>
          <h1>{t("home.heroTitle")}</h1>
          <p>{t("home.heroBody")}</p>
          <div className="hero-actions">
            <Link className="button button-primary button-hero" to={routes.auth.signIn}>
              {t("home.educatorEntry")}
            </Link>
            <Link className="button button-secondary button-hero" to={routes.auth.signIn}>
              {t("home.studentEntry")}
            </Link>
            <Link className="button button-secondary button-hero" to={routes.auth.signIn}>
              {t("home.adminEntry")}
            </Link>
          </div>
        </div>
        <div className="hero-evidence" aria-label="Example evidence notebook">
          <div className="evidence-strip">
            <span>02:43</span>
            <strong>Observed insert</strong>
            <em>142 chars</em>
          </div>
          <div className="evidence-strip">
            <span>02:58</span>
            <strong>Inactive window</strong>
            <em>7m</em>
          </div>
          <div className="evidence-strip">
            <span>03:10</span>
            <strong>Paste event</strong>
            <em>needs context</em>
          </div>
        </div>
      </section>
      <section className="feature-band" aria-label="Product principles">
        <article>
          <h2>Timeline-led review</h2>
          <p>Writing process is presented as evidence over time, not as a score-led accusation.</p>
        </article>
        <article>
          <h2>Visible monitoring</h2>
          <p>Students can see what is captured, what is not captured, and why it matters.</p>
        </article>
        <article>
          <h2>Human decisions</h2>
          <p>Review signals are prompts for careful inquiry, never automatic cheating judgments.</p>
        </article>
      </section>
    </div>
  );
}

export function SignInPage() {
  const { signIn } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("prof@example.edu");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState("");
  const returnTo = params.get("return_to");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await signIn(email, password, email.split("@")[1]);
      if (returnTo?.startsWith("/")) navigate(returnTo);
      else if (email.includes("admin")) navigate(routes.admin.policy);
      else if (email.includes("jamie") || email.includes("student")) navigate(routes.student.assignments);
      else navigate(routes.educator.assignments);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-panel">
        <div className="auth-heading">
          <Shield size={22} />
          <h1>{t("auth.signIn")}</h1>
          <p>Use `prof@example.edu`, `jamie@example.edu`, or `admin@example.edu` with password `Password123!`.</p>
        </div>
        <form onSubmit={onSubmit} className="form-grid">
          <Field label={t("auth.email")}>
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </Field>
          <Field label={t("auth.password")}>
            <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
          </Field>
          {error ? <p className="form-error">{error}</p> : null}
          <Button variant="primary" type="submit">
            {t("auth.continue")}
          </Button>
        </form>
        <div className="auth-divider">or</div>
        <Link
          className="button button-secondary button-standard"
          to={`${routes.auth.passwordless}${returnTo ? `?return_to=${encodeURIComponent(returnTo)}` : ""}`}
        >
          <Mail size={18} /> {t("auth.passwordless")}
        </Link>
        <button className="sso-card" disabled>
          <Sparkles size={18} />
          <span>{t("auth.ssoUnavailable")}</span>
        </button>
      </section>
    </div>
  );
}

export function PasswordlessPage() {
  const { startPasswordless } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("jamie@example.edu");
  const [challenge, setChallenge] = useState("");
  const returnTo = params.get("return_to");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const challengeId = await startPasswordless(email, returnTo ?? routes.student.assignments);
    setChallenge(challengeId);
    navigate(
      `${routes.auth.verify}?challenge=${challengeId}${returnTo ? `&return_to=${encodeURIComponent(returnTo)}` : ""}`
    );
  }

  return (
    <div className="auth-page">
      <section className="auth-panel">
        <h1>Email code sign-in</h1>
        <p>In local backend dev mode, use the displayed challenge with code `123456`.</p>
        <form className="form-grid" onSubmit={onSubmit}>
          <Field label="Email">
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" />
          </Field>
          <Button variant="primary">Send code</Button>
        </form>
        {challenge ? <StatusPill tone="green">Challenge {challenge}</StatusPill> : null}
      </section>
    </div>
  );
}

export function VerifyPasswordlessPage() {
  const { verifyPasswordless } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState("123456");
  const challenge = params.get("challenge") ?? "";
  const returnTo = params.get("return_to");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await verifyPasswordless(challenge, code);
    navigate(returnTo?.startsWith("/") ? returnTo : routes.student.assignments);
  }

  return (
    <div className="auth-page">
      <section className="auth-panel">
        <h1>Verify email code</h1>
        <form className="form-grid" onSubmit={onSubmit}>
          <Field label="Code">
            <input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" />
          </Field>
          <Button variant="primary">Verify and continue</Button>
        </form>
      </section>
    </div>
  );
}

export function InvitePage() {
  const { token = "" } = useParams();
  const { me } = useAuth();
  const navigate = useNavigate();
  const [invite, setInvite] = useState<Awaited<ReturnType<typeof api.auth.resolveInvite>>["invite"] | null>(null);

  useEffect(() => {
    api.auth.resolveInvite(token).then((result) => setInvite(result.invite));
  }, [token]);

  async function acceptInvite() {
    if (!me) {
      navigate(`${routes.auth.signIn}?return_to=${encodeURIComponent(routes.auth.invite(token))}`);
      return;
    }
    const response = await api.auth.acceptInvite(token, me.user.id);
    navigate(response.redirect_to);
  }

  return (
    <div className="page-narrow">
      <section className="notice-panel">
        <h1>{invite?.assignment_title ?? "Resolving invite"}</h1>
        <p>
          {invite
            ? `${invite.institution_name} invited ${invite.recipient_email} to join this assignment.`
            : "Checking invite status..."}
        </p>
        <Button variant="primary" onClick={acceptInvite}>
          Accept invite
        </Button>
      </section>
    </div>
  );
}
