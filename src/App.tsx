import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell, RequireRole } from "./components/Shell";
import { routes } from "./routes";
import {
  InvitePage,
  LandingPage,
  PasswordlessPage,
  SignInPage,
  VerifyPasswordlessPage
} from "./pages/AuthPages";
import {
  AssignmentDetailPage,
  AssignmentListPage,
  AssignmentStudioPage,
  HelpPage,
  LiveMonitorPage,
  ReportsLibraryPage,
  SampleReportsPage
} from "./pages/EducatorPages";
import {
  StudentAssignmentDetailPage,
  StudentAssignmentsPage,
  StudentHistoryPage,
  SubmissionStatusPage,
  WritingWorkspacePage
} from "./pages/StudentPages";
import { ReviewWorkspacePage } from "./pages/ReviewPages";
import { AdminPolicyPage, AnalyticsPage, AuditPage, RolesPage, SettingsPage } from "./pages/AdminPages";

export function App() {
  return (
    <Routes>
      <Route path={routes.home} element={<LandingPage />} />
      <Route path={routes.auth.signIn} element={<SignInPage />} />
      <Route path={routes.auth.passwordless} element={<PasswordlessPage />} />
      <Route path={routes.auth.verify} element={<VerifyPasswordlessPage />} />
      <Route path={routes.auth.invite()} element={<InvitePage />} />

      <Route element={<AppShell />}>
        <Route
          path={routes.educator.assignments}
          element={
            <RequireRole roles={["educator"]}>
              <AssignmentListPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.educator.assignmentNew}
          element={
            <RequireRole roles={["educator"]}>
              <AssignmentStudioPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.educator.assignmentDetail()}
          element={
            <RequireRole roles={["educator"]}>
              <AssignmentDetailPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.educator.live}
          element={
            <RequireRole roles={["educator"]}>
              <LiveMonitorPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.educator.reports}
          element={
            <RequireRole roles={["educator", "reviewer"]}>
              <ReportsLibraryPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.educator.samples}
          element={
            <RequireRole roles={["educator"]}>
              <SampleReportsPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.educator.help}
          element={
            <RequireRole roles={["educator"]}>
              <HelpPage />
            </RequireRole>
          }
        />
        <Route path={routes.educator.settings} element={<SettingsPage />} />

        <Route
          path={routes.student.assignments}
          element={
            <RequireRole roles={["student"]}>
              <StudentAssignmentsPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.student.assignmentDetail()}
          element={
            <RequireRole roles={["student"]}>
              <StudentAssignmentDetailPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.student.workspace()}
          element={
            <RequireRole roles={["student"]}>
              <WritingWorkspacePage />
            </RequireRole>
          }
        />
        <Route
          path={routes.student.history()}
          element={
            <RequireRole roles={["student"]}>
              <StudentHistoryPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.student.submission()}
          element={
            <RequireRole roles={["student"]}>
              <SubmissionStatusPage />
            </RequireRole>
          }
        />

        <Route
          path={routes.review.report()}
          element={
            <RequireRole roles={["educator", "reviewer"]}>
              <ReviewWorkspacePage />
            </RequireRole>
          }
        />

        <Route
          path={routes.admin.policy}
          element={
            <RequireRole roles={["admin"]}>
              <AdminPolicyPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.admin.audit}
          element={
            <RequireRole roles={["admin"]}>
              <AuditPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.admin.roles}
          element={
            <RequireRole roles={["admin"]}>
              <RolesPage />
            </RequireRole>
          }
        />
        <Route
          path={routes.admin.analytics}
          element={
            <RequireRole roles={["admin"]}>
              <AnalyticsPage />
            </RequireRole>
          }
        />
        <Route path={routes.admin.settings} element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to={routes.home} replace />} />
    </Routes>
  );
}

