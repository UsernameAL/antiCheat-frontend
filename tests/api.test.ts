import { beforeEach, describe, expect, it } from "vitest";
import { mockApi, resetMockState } from "../src/api/mockApi";
import { initialDoc } from "../src/api/mockData";

describe("mock API contract behavior", () => {
  beforeEach(() => {
    localStorage.clear();
    resetMockState();
  });

  it("authenticates educator, student, and admin demo users", async () => {
    const educator = await mockApi.auth.login("prof@example.edu", "password");
    expect(educator.principal.user.role).toBe("educator");

    const student = await mockApi.auth.login("jamie@example.edu", "password");
    expect(student.principal.user.role).toBe("student");

    const admin = await mockApi.auth.login("admin@example.edu", "password");
    expect(admin.principal.user.role).toBe("admin");
  });

  it("creates, invites, links, and publishes an assignment", async () => {
    const created = await mockApi.assignments.create({
      title: "New paper",
      subject: "Composition",
      requirements: "Write a process-aware essay.",
      deadline_at: "2026-05-30T15:59:59Z",
      teacher_contact: "prof@example.edu",
      attachment_file_ids: [],
      policy: {
        autosave_interval_seconds: 10,
        paste_policy: "allowed_with_tracking",
        ai_use_policy: "disclose_if_used",
        allow_reopen: true,
        reflection_prompts_enabled: true
      }
    });
    const invite = await mockApi.assignments.createInvites(created.assignment.id, ["jamie@example.edu", "student@example.edu", "bad"]);
    const link = await mockApi.assignments.createShareLink(created.assignment.id, "2026-05-30T15:59:59Z", "example.edu");
    const published = await mockApi.assignments.publish(created.assignment.id);

    expect(invite.enrolled).toHaveLength(1);
    expect(invite.invites).toHaveLength(1);
    expect(invite.invites[0].passcode).toBeTruthy();
    expect(invite.invalid_emails).toEqual(["bad"]);
    expect(link.url).toContain("/auth/invite/");
    expect(link.passcode).toBeTruthy();
    expect(published.assignment.state).toBe("published");
  });

  it("autosaves drafts, versions content, and reports stale conflicts", async () => {
    const first = await mockApi.student.autosave(
      "drf_jamie",
      14,
      { format: "prosemirror_json", body: initialDoc },
      90,
      "Updated title"
    );
    const stale = await mockApi.student.autosave(
      "drf_jamie",
      1,
      { format: "prosemirror_json", body: initialDoc },
      90,
      "Updated title"
    );

    expect(first.conflict).toBe(false);
    expect(first.version).toBeGreaterThan(14);
    expect(stale.conflict).toBe(true);
  });

  it("creates report export jobs with signed-download semantics", async () => {
    const created = await mockApi.reports.createExport("rpt_jamie", "report_pdf");
    const fetched = await mockApi.reports.getExport(created.export_job.id);
    expect(fetched.export_job?.status).toBe("ready");
    expect(fetched.export_job?.download_url).toContain("data:text/plain");
  });
});
