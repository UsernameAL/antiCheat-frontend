import {
  Bell,
  BookOpenText,
  FileText,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  MonitorDot,
  Settings,
  ShieldCheck,
  UserRoundCog
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useI18n, type Locale } from "../i18n";
import { routes } from "../routes";
import { Button, Menu, MenuItem, StatusPill } from "./ui";
import { useEffect, useState, type ReactNode } from "react";
import type { ActiveRole, NotificationItem } from "../types";

function navForRole(role: ReturnType<typeof useAuth>["activeRole"]) {
  if (role === "student") {
    return [{ to: routes.student.assignments, label: "nav.studentAssignments", icon: BookOpenText }];
  }
  if (role === "admin") {
    return [
      { to: routes.admin.policy, label: "nav.adminPolicy", icon: ShieldCheck },
      { to: routes.admin.audit, label: "nav.audit", icon: ListChecks },
      { to: routes.admin.analytics, label: "nav.analytics", icon: LayoutDashboard }
    ];
  }
  if (role === "reviewer") {
    return [
      { to: routes.educator.reports, label: "nav.reports", icon: ListChecks }
    ];
  }
  return [
    { to: routes.educator.assignments, label: "nav.assignments", icon: BookOpenText },
    { to: routes.educator.live, label: "nav.live", icon: MonitorDot },
    { to: routes.educator.reports, label: "nav.reports", icon: FileText },
    { to: routes.educator.samples, label: "nav.samples", icon: ListChecks },
    { to: routes.educator.help, label: "nav.help", icon: LifeBuoy }
  ];
}

export function AppShell() {
  const { activeRole, setActiveRole, me, signOut, homePath } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const roleOptions: ActiveRole[] = me
    ? Array.from(new Set<ActiveRole>([...me.roles, ...(me.roles.includes("educator") ? ["reviewer" as const] : [])]))
    : [activeRole];

  useEffect(() => {
    api.notifications.list(true).then((result) => setNotifications(result.items)).catch(() => setNotifications([]));
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <button className="brand" onClick={() => navigate(homePath)} aria-label="DraftTrace home">
              <span className="brand-mark">D</span>
              <span>
                <strong>{t("app.name")}</strong>
                <small>{t("app.tagline")}</small>
              </span>
            </button>
          </div>
          <nav className="topbar-center" aria-label="Primary navigation">
            {navForRole(activeRole).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "active" : "")}>
                  <Icon size={18} aria-hidden="true" />
                  <span>{t(item.label as Parameters<typeof t>[0])}</span>
                </NavLink>
              );
            })}
          </nav>
          <div className="topbar-right">
            <Menu label={locale === "en" ? "EN" : "ZH"} icon={<Languages size={18} />}>
              {(close) => (
                <>
                  {(["en", "zh-CN"] as Locale[]).map((item) => (
                    <MenuItem
                      key={item}
                      active={locale === item}
                      onSelect={() => {
                        setLocale(item);
                        close();
                      }}
                    >
                      {item === "en" ? "English" : "Simplified Chinese"}
                    </MenuItem>
                  ))}
                </>
              )}
            </Menu>
            <Menu label={String(notifications.length)} icon={<Bell size={18} />}>
              {(close) => (
                <div className="notification-menu">
                  {notifications.length === 0 ? <p>No unread notifications.</p> : null}
                  {notifications.map((item) => (
                    <button key={item.id} className="notification-item" onClick={close}>
                      <strong>{item.title}</strong>
                      <span>{item.body}</span>
                    </button>
                  ))}
                </div>
              )}
            </Menu>
            <Menu label={me?.user.display_name.split(" ")[0] ?? "User"} icon={<UserRoundCog size={18} />}>
              {(close) => (
                <>
                  {roleOptions.map((role) => (
                    <MenuItem
                      key={role}
                      active={activeRole === role}
                      onSelect={() => {
                        setActiveRole(role);
                        navigate(
                          role === "student"
                            ? routes.student.assignments
                            : role === "admin"
                              ? routes.admin.policy
                              : role === "reviewer"
                                ? routes.educator.reports
                                : routes.educator.assignments
                        );
                        close();
                      }}
                    >
                      {role[0].toUpperCase() + role.slice(1)}
                    </MenuItem>
                  ))}
                  <MenuItem
                    onSelect={() => {
                      navigate(routes.educator.settings);
                      close();
                    }}
                  >
                    <Settings size={16} /> {t("nav.settings")}
                  </MenuItem>
                  <MenuItem
                    onSelect={() => {
                      void signOut();
                      close();
                    }}
                  >
                    <LogOut size={16} /> {t("auth.signOut")}
                  </MenuItem>
                </>
              )}
            </Menu>
          </div>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        <span>{t("review.guidance")}</span>
        <StatusPill tone="blue">Real `/api/v1` backend</StatusPill>
      </footer>
    </div>
  );
}

export function RequireRole({
  roles,
  children
}: {
  roles: Array<ReturnType<typeof useAuth>["activeRole"]>;
  children: ReactNode;
}) {
  const { activeRole, loading, me } = useAuth();
  const navigate = useNavigate();
  const currentLocation = useLocation();

  if (loading) {
    return (
      <div className="page-narrow">
        <section className="notice-panel">
          <h1>Checking session</h1>
          <p>Verifying your account before opening this workspace.</p>
        </section>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="page-narrow">
        <section className="notice-panel">
          <h1>Sign in required</h1>
          <p>This workspace needs an active DraftTrace account session.</p>
          <Button onClick={() => navigate(`${routes.auth.signIn}?return_to=${encodeURIComponent(currentLocation.pathname)}`)}>
            Go to sign in
          </Button>
        </section>
      </div>
    );
  }

  if (!roles.includes(activeRole)) {
    return (
      <div className="page-narrow">
        <section className="notice-panel">
          <h1>Permission needed</h1>
          <p>This route is gated by role. Switch role or sign in with an account that has access.</p>
          <Button onClick={() => navigate(routes.auth.signIn)}>Go to sign in</Button>
        </section>
      </div>
    );
  }

  return <>{children}</>;
}
