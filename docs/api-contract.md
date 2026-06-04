# DraftTrace API Contract

## Purpose

This contract defines the API boundary between the DraftTrace frontend and backend PRDs.

It translates the shared capabilities `CAP-01` through `CAP-10` into frontend-usable backend endpoints, shared data models, realtime channels, event schemas, and report output contracts.

## Contract Status

- Version: `v0.1`
- API prefix: `/api/v1`
- Format: JSON over HTTPS
- Realtime: WebSocket or Server-Sent Events, depending on implementation constraints
- Primary clients: educator web app, student web app, admin web app

## Global Conventions

### Authentication

All authenticated endpoints require:

```http
Authorization: Bearer <access_token>
```

The backend must enforce role and scope checks for:

- institution
- class
- assignment
- draft
- submission
- report

Unauthenticated endpoints are limited to:

- sign-in
- passwordless start and verify
- token refresh when a valid refresh credential is present
- public invite resolution
- invite acceptance after authentication or account creation

### Request Headers

```http
Content-Type: application/json
Accept: application/json
X-Request-Id: <client_generated_uuid>
Idempotency-Key: <uuid_for_mutating_retries>
```

`Idempotency-Key` is required for:

- assignment creation
- publishing
- invite creation
- upload session creation
- autosave writes
- event batch ingest
- submission
- export generation

### Time And IDs

- All timestamps are ISO 8601 UTC strings.
- All IDs are opaque strings.
- Clients must not infer meaning from ID format.

### Pagination

List endpoints use cursor pagination:

```json
{
  "items": [],
  "page": {
    "next_cursor": "string-or-null",
    "has_more": true
  }
}
```

### Sorting And Filtering

Sorting format:

```text
?sort=deadline:asc
?sort=published_at:desc
```

Filtering format:

```text
?state=in_progress
?status=submitted
?q=climate
```

### Error Shape

All errors must use this shape:

```json
{
  "error": {
    "code": "assignment_not_found",
    "message": "Assignment not found.",
    "details": {},
    "request_id": "req_123"
  }
}
```

Common status codes:

- `400` invalid request
- `401` unauthenticated
- `403` unauthorized
- `404` not found
- `409` version or state conflict
- `422` validation failed
- `429` rate limited
- `500` server error

## Shared Enums

```ts
type UserRole = "student" | "educator" | "admin";

type AuthProvider =
  | "email_password"
  | "passwordless_email"
  | "google_workspace"
  | "microsoft"
  | "oidc"
  | "saml";

type AuthSessionState =
  | "active"
  | "expired"
  | "revoked";

type AuthScopeType =
  | "institution"
  | "class"
  | "assignment"
  | "draft"
  | "submission"
  | "report";

type AssignmentState =
  | "draft"
  | "published"
  | "active"
  | "closed"
  | "archived";

type StudentAssignmentState =
  | "new"
  | "not_started"
  | "in_progress"
  | "submitted"
  | "reopened"
  | "under_review"
  | "finalized";

type SessionState =
  | "active"
  | "idle"
  | "paused"
  | "reconnecting"
  | "closed";

type EventType =
  | "insert"
  | "delete"
  | "replace"
  | "paste"
  | "cut"
  | "cursor_move"
  | "focus_blur"
  | "focus_restore"
  | "save"
  | "submit"
  | "reflection_checkin"
  | "tool_use_disclosure";

type EvidenceProvenance =
  | "observed"
  | "derived"
  | "student_reported"
  | "reviewer_authored"
  | "generated_summary";

type ExportType =
  | "paper_pdf"
  | "report_pdf"
  | "combined_pdf"
  | "event_log_csv"
  | "review_history_csv";

type FilePurpose =
  | "assignment_attachment"
  | "student_source"
  | "student_supporting_file"
  | "report_export"
  | "institution_asset";

type FileScanStatus =
  | "pending"
  | "clean"
  | "blocked"
  | "failed";

type UploadStatus =
  | "created"
  | "uploaded"
  | "processing"
  | "ready"
  | "failed"
  | "canceled";
```

## Core Models

### AuthTokenPair

```json
{
  "access_token": "jwt_or_opaque_token",
  "expires_in_seconds": 900,
  "refresh_token": "refresh_token_or_null",
  "token_type": "Bearer"
}
```

### AuthSession

```json
{
  "id": "auth_ses_123",
  "user_id": "usr_123",
  "state": "active",
  "created_at": "2026-04-28T02:00:00Z",
  "last_seen_at": "2026-04-28T03:00:00Z",
  "expires_at": "2026-05-12T02:00:00Z",
  "device": {
    "label": "Chrome on Windows",
    "ip_hint": "203.0.113.x"
  }
}
```

### RoleAssignment

```json
{
  "role": "educator",
  "scope_type": "class",
  "scope_id": "cls_123",
  "institution_id": "inst_123"
}
```

### PermissionSet

```json
{
  "scope_type": "assignment",
  "scope_id": "asg_123",
  "permissions": [
    "can_edit_assignment",
    "can_publish_assignment",
    "can_view_live_session"
  ]
}
```

### AuthPrincipal

```json
{
  "user": {},
  "roles": [],
  "permissions": [],
  "active_session": {}
}
```

### UserSummary

```json
{
  "id": "usr_123",
  "display_name": "Jamie Smith",
  "email": "jamie@example.edu",
  "role": "student",
  "institution_id": "inst_123"
}
```

### Assignment

```json
{
  "id": "asg_123",
  "title": "Climate Change: Policy vs. Action",
  "subject": "Environmental Science",
  "requirements": "Analyze the gap between agreements and implementation.",
  "teacher_contact": "prof@example.edu",
  "state": "published",
  "published_at": "2026-04-28T02:00:00Z",
  "deadline_at": "2026-05-20T15:59:59Z",
  "policy": {
    "autosave_interval_seconds": 10,
    "paste_policy": "allowed_with_tracking",
    "ai_use_policy": "disclose_if_used",
    "allow_reopen": true,
    "reflection_prompts_enabled": true
  },
  "summary": {
    "received_count": 18,
    "unreceived_count": 12,
    "active_session_count": 3,
    "review_queue_count": 5
  }
}
```

### StudentAssignment

```json
{
  "assignment": {},
  "state": "in_progress",
  "teacher": {
    "id": "usr_teacher",
    "display_name": "Prof. Anderson"
  },
  "draft": {
    "id": "drf_123",
    "version": 14,
    "word_count": 642,
    "last_saved_at": "2026-04-28T03:20:00Z"
  },
  "writing_summary": {
    "editing_time_seconds": 2420,
    "editing_cycle_days": 2,
    "total_word_count": 642
  }
}
```

### Draft

```json
{
  "id": "drf_123",
  "assignment_id": "asg_123",
  "student_id": "usr_123",
  "content": {
    "format": "prosemirror_json",
    "body": {}
  },
  "version": 14,
  "status": "in_progress",
  "word_count": 642,
  "last_saved_at": "2026-04-28T03:20:00Z"
}
```

### WritingSession

```json
{
  "id": "ses_123",
  "draft_id": "drf_123",
  "assignment_id": "asg_123",
  "student_id": "usr_123",
  "state": "active",
  "started_at": "2026-04-28T02:40:00Z",
  "last_event_at": "2026-04-28T03:20:00Z",
  "client_sequence_next": 381
}
```

### SessionEvent

```json
{
  "client_event_id": "evt_client_381",
  "event_type": "paste",
  "client_ts": "2026-04-28T03:10:12.221Z",
  "seq_no": 381,
  "position_start": 225,
  "position_end": 225,
  "char_count": 80,
  "content_excerpt": "Academic integrity is...",
  "source": "clipboard",
  "metadata": {
    "selection_length": 0
  }
}
```

Server-enriched event:

```json
{
  "event_id": "evt_123",
  "session_id": "ses_123",
  "draft_id": "drf_123",
  "server_ts": "2026-04-28T03:10:12.480Z",
  "accepted": true
}
```

### EvidenceReport

```json
{
  "id": "rpt_123",
  "submission_id": "sub_123",
  "assignment_id": "asg_123",
  "student_id": "usr_123",
  "status": "ready",
  "generated_at": "2026-04-28T04:00:00Z",
  "analysis_version": "analysis_2026_04_01",
  "review_priority": "needs_context",
  "sections": []
}
```

### FileObject

```json
{
  "id": "file_123",
  "purpose": "assignment_attachment",
  "owner_user_id": "usr_123",
  "institution_id": "inst_123",
  "filename": "assignment-brief.pdf",
  "content_type": "application/pdf",
  "size_bytes": 248991,
  "sha256": "abc123",
  "scan_status": "clean",
  "status": "ready",
  "created_at": "2026-04-28T03:00:00Z",
  "download": {
    "url": "https://cdn.example.com/files/file_123",
    "expires_at": "2026-04-28T04:00:00Z"
  }
}
```

### UploadSession

```json
{
  "id": "upl_123",
  "file_id": "file_123",
  "purpose": "assignment_attachment",
  "status": "created",
  "max_size_bytes": 10485760,
  "allowed_content_types": [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "text/plain"
  ],
  "upload": {
    "method": "PUT",
    "url": "https://storage.example.com/direct-upload/upl_123",
    "headers": {
      "Content-Type": "application/pdf"
    },
    "expires_at": "2026-04-28T03:15:00Z"
  }
}
```

## Capability Endpoint Map

| Capability | Frontend surfaces | Backend endpoint groups |
| --- | --- | --- |
| Auth | Sign-in, role switcher, invite join, session recovery | Auth, sessions, current-user, permissions |
| `CAP-01` | Assignment Studio, Assignment List, Assignment Detail | Assignments, distribution, roster aggregates |
| `CAP-02` | Student inbox, Assignment Detail, Writing Workspace | Student assignments, drafts, autosave, reflections, uploads |
| `CAP-03` | Session indicators, monitored editor | Sessions, heartbeat, event batch ingest |
| `CAP-04` | Live Monitor, class queue | Live session summaries and realtime updates |
| `CAP-05` | Review Workspace, replay, logs | Reports, evidence sections, event replay |
| `CAP-06` | Signals, support guidance, AI-use review | Analysis signals and interpretation data |
| `CAP-07` | Submit, locked state, report view, exports | Submissions, report generation, export jobs |
| `CAP-08` | Notifications, reminders, reviewer notes | Notifications, reminders, collaboration |
| `CAP-09` | Language, accessibility, accommodations | Settings and policy metadata |
| `CAP-10` | Admin audit, exports, oversight | Audit logs, access history, admin reporting |

## Auth APIs

### Password Sign-In

```http
POST /api/v1/auth/login
```

Request:

```json
{
  "email": "prof@example.edu",
  "password": "password",
  "institution_hint": "example.edu"
}
```

Response:

```json
{
  "tokens": {},
  "principal": {}
}
```

### Start Passwordless Sign-In

```http
POST /api/v1/auth/passwordless/start
```

Request:

```json
{
  "email": "jamie@example.edu",
  "return_to": "/student/assignments/asg_123"
}
```

Response:

```json
{
  "challenge_id": "chl_123",
  "delivery": "email",
  "expires_at": "2026-04-28T03:10:00Z"
}
```

### Verify Passwordless Sign-In

```http
POST /api/v1/auth/passwordless/verify
```

Request:

```json
{
  "challenge_id": "chl_123",
  "code": "123456"
}
```

Response:

```json
{
  "tokens": {},
  "principal": {}
}
```

### Refresh Session

```http
POST /api/v1/auth/refresh
```

Request:

```json
{
  "refresh_token": "refresh_token"
}
```

Response:

```json
{
  "tokens": {},
  "principal": {}
}
```

### Logout Current Session

```http
POST /api/v1/auth/logout
```

Request:

```json
{
  "refresh_token": "refresh_token"
}
```

### List Auth Sessions

```http
GET /api/v1/auth/sessions
```

Response:

```json
{
  "items": [
    {}
  ]
}
```

### Revoke Auth Session

```http
DELETE /api/v1/auth/sessions/{auth_session_id}
```

### Resolve Invite

```http
GET /api/v1/auth/invites/{invite_token}
```

Response:

```json
{
  "invite": {
    "token_id": "inv_123",
    "assignment_id": "asg_123",
    "institution_name": "Example University",
    "assignment_title": "Climate Change: Policy vs. Action",
    "recipient_email": "jamie@example.edu",
    "state": "valid",
    "expires_at": "2026-05-20T15:59:59Z"
  }
}
```

### Accept Invite

```http
POST /api/v1/auth/invites/{invite_token}/accept
```

Request:

```json
{
  "user_id": "usr_123"
}
```

Response:

```json
{
  "assignment_id": "asg_123",
  "student_assignment_state": "new",
  "redirect_to": "/student/assignments/asg_123"
}
```

### Get Permissions For Scope

```http
GET /api/v1/auth/permissions?scope_type=assignment&scope_id=asg_123
```

Response:

```json
{
  "permission_set": {}
}
```

## Identity And Settings

### Get Current User

```http
GET /api/v1/me
```

Response:

```json
{
  "user": {},
  "roles": ["educator"],
  "role_assignments": [
    {}
  ],
  "permissions": [
    {}
  ],
  "active_session": {},
  "institution": {
    "id": "inst_123",
    "name": "Example University"
  },
  "settings": {
    "locale": "en",
    "timezone": "Asia/Shanghai"
  }
}
```

### Update User Settings

```http
PATCH /api/v1/me/settings
```

Request:

```json
{
  "locale": "zh-CN",
  "timezone": "Asia/Shanghai",
  "accessibility": {
    "high_contrast": false,
    "reduced_motion": true
  }
}
```

## File Upload APIs

Uploads use a three-step flow:

1. Frontend creates an upload session through the API.
2. Frontend uploads bytes directly to the returned signed upload URL.
3. Frontend completes the upload session so the backend can scan, process, and attach the file.

The backend remains the source of truth for file ownership, purpose, authorization, scan status, and attachment to assignments or drafts.

### Create Upload Session

```http
POST /api/v1/uploads
```

Request:

```json
{
  "purpose": "assignment_attachment",
  "filename": "assignment-brief.pdf",
  "content_type": "application/pdf",
  "size_bytes": 248991,
  "sha256": "abc123",
  "scope": {
    "type": "assignment",
    "id": "asg_123"
  }
}
```

Response:

```json
{
  "upload_session": {}
}
```

Validation rules:

- backend must reject unsupported `purpose` values for the authenticated user
- backend must reject content types not allowed by institution or assignment policy
- backend must enforce per-purpose file size limits
- backend must authorize the requested scope before returning an upload URL

### Complete Upload Session

```http
POST /api/v1/uploads/{upload_session_id}/complete
```

Request:

```json
{
  "size_bytes": 248991,
  "sha256": "abc123"
}
```

Response:

```json
{
  "file": {}
}
```

The backend should move the file into `processing` or `ready` depending on whether virus scanning, OCR, text extraction, or metadata extraction is required.

### Cancel Upload Session

```http
POST /api/v1/uploads/{upload_session_id}/cancel
```

Response:

```json
{
  "upload_session": {
    "id": "upl_123",
    "status": "canceled"
  }
}
```

### Get File Metadata

```http
GET /api/v1/files/{file_id}
```

Response:

```json
{
  "file": {}
}
```

### Create File Download URL

```http
POST /api/v1/files/{file_id}/download-url
```

Response:

```json
{
  "url": "https://cdn.example.com/files/file_123",
  "expires_at": "2026-04-28T04:00:00Z"
}
```

### Delete File

```http
DELETE /api/v1/files/{file_id}
```

Only files that are not locked into submitted evidence or report snapshots may be deleted. If a file is part of a submitted record, the backend should return `409`.

## `CAP-01` Assignment APIs

### List Educator Assignments

```http
GET /api/v1/educator/assignments?sort=deadline:asc&state=published&q=climate
```

Response:

```json
{
  "items": [
    {
      "id": "asg_123",
      "title": "Climate Change: Policy vs. Action",
      "subject": "Environmental Science",
      "requirements_summary": "Analyze policy gaps...",
      "state": "published",
      "published_at": "2026-04-28T02:00:00Z",
      "deadline_at": "2026-05-20T15:59:59Z",
      "received_count": 18,
      "unreceived_count": 12,
      "review_queue_count": 5
    }
  ],
  "page": {
    "next_cursor": null,
    "has_more": false
  }
}
```

### Create Assignment

```http
POST /api/v1/assignments
```

Request:

```json
{
  "title": "Climate Change: Policy vs. Action",
  "subject": "Environmental Science",
  "requirements": "Analyze the gap between agreements and implementation.",
  "deadline_at": "2026-05-20T15:59:59Z",
  "teacher_contact": "prof@example.edu",
  "attachment_file_ids": [
    "file_123"
  ],
  "policy": {
    "autosave_interval_seconds": 10,
    "paste_policy": "allowed_with_tracking",
    "ai_use_policy": "disclose_if_used",
    "reflection_prompts_enabled": true
  }
}
```

Response:

```json
{
  "assignment": {}
}
```

### Get Assignment Detail

```http
GET /api/v1/assignments/{assignment_id}
```

Response:

```json
{
  "assignment": {},
  "attachments": [
    {}
  ],
  "permissions": {
    "can_edit": true,
    "can_publish": true,
    "can_archive": true
  }
}
```

### Add Assignment Attachment

```http
POST /api/v1/assignments/{assignment_id}/attachments
```

Request:

```json
{
  "file_id": "file_123",
  "label": "Assignment brief"
}
```

Response:

```json
{
  "attachment": {
    "id": "att_123",
    "assignment_id": "asg_123",
    "file": {},
    "label": "Assignment brief"
  }
}
```

### Remove Assignment Attachment

```http
DELETE /api/v1/assignments/{assignment_id}/attachments/{attachment_id}
```

### Update Assignment

```http
PATCH /api/v1/assignments/{assignment_id}
```

Request:

```json
{
  "title": "Updated title",
  "deadline_at": "2026-05-22T15:59:59Z",
  "requirements": "Updated requirements"
}
```

### Publish Assignment

```http
POST /api/v1/assignments/{assignment_id}/publish
```

Response:

```json
{
  "assignment": {},
  "published_at": "2026-04-28T02:00:00Z"
}
```

### Duplicate Assignment

```http
POST /api/v1/assignments/{assignment_id}/duplicate
```

Request:

```json
{
  "title": "Copy of Climate Change: Policy vs. Action"
}
```

### Archive Assignment

```http
POST /api/v1/assignments/{assignment_id}/archive
```

### Reopen Assignment For Student

```http
POST /api/v1/assignments/{assignment_id}/reopen
```

Request:

```json
{
  "student_id": "usr_123",
  "reason": "Approved revision window",
  "deadline_at": "2026-05-25T15:59:59Z"
}
```

### Create Student Invites

```http
POST /api/v1/assignments/{assignment_id}/distribution/invites
```

Request:

```json
{
  "emails": [
    "jamie@example.edu",
    "casey@example.edu"
  ],
  "send_email": true
}
```

Response:

```json
{
  "invites": [
    {
      "id": "inv_123",
      "email": "jamie@example.edu",
      "status": "sent"
    }
  ],
  "invalid_emails": []
}
```

### Create Share Link

```http
POST /api/v1/assignments/{assignment_id}/distribution/link
```

Request:

```json
{
  "expires_at": "2026-05-20T15:59:59Z",
  "restricted_to_domain": "example.edu"
}
```

Response:

```json
{
  "access_token_id": "aat_123",
  "url": "https://app.example.com/join/aat_123",
  "expires_at": "2026-05-20T15:59:59Z"
}
```

### Get Assignment QR Code

```http
GET /api/v1/assignments/{assignment_id}/distribution/qr
```

Response:

```json
{
  "image_url": "https://cdn.example.com/qr/asg_123.png",
  "expires_at": "2026-05-20T15:59:59Z"
}
```

### Get Assignment Roster Summary

```http
GET /api/v1/assignments/{assignment_id}/roster-summary?status=in_progress
```

Response:

```json
{
  "items": [
    {
      "student": {},
      "state": "in_progress",
      "editing_time_seconds": 2420,
      "word_count": 642,
      "editing_cycle_days": 2,
      "review_available": false,
      "progress_available": true,
      "last_activity_at": "2026-04-28T03:20:00Z"
    }
  ],
  "totals": {
    "new": 4,
    "not_started": 2,
    "in_progress": 3,
    "submitted": 18,
    "under_review": 5
  }
}
```

## `CAP-02` Student Assignment And Draft APIs

### List Student Assignments

```http
GET /api/v1/student/assignments?state=in_progress&sort=deadline:asc
```

Response:

```json
{
  "items": [
    {
      "assignment": {},
      "state": "in_progress",
      "is_new": false,
      "teacher": {},
      "draft": {
        "id": "drf_123",
        "version": 14,
        "word_count": 642,
        "last_saved_at": "2026-04-28T03:20:00Z"
      }
    }
  ],
  "page": {
    "next_cursor": null,
    "has_more": false
  }
}
```

### Get Student Assignment Detail

```http
GET /api/v1/student/assignments/{assignment_id}
```

Response:

```json
{
  "student_assignment": {},
  "attachments": [
    {}
  ],
  "available_actions": {
    "can_start": true,
    "can_edit": true,
    "can_submit": true,
    "can_download": true
  }
}
```

### Get Or Create Draft

```http
POST /api/v1/assignments/{assignment_id}/drafts
```

Response:

```json
{
  "draft": {},
  "created": false
}
```

### Get Draft

```http
GET /api/v1/drafts/{draft_id}
```

Response:

```json
{
  "draft": {},
  "active_session": {}
}
```

### Autosave Draft

```http
PATCH /api/v1/drafts/{draft_id}/autosave
```

Request:

```json
{
  "base_version": 14,
  "content": {
    "format": "prosemirror_json",
    "body": {}
  },
  "word_count": 642
}
```

Response:

```json
{
  "draft_id": "drf_123",
  "version": 15,
  "saved_at": "2026-04-28T03:21:00Z",
  "conflict": false
}
```

Conflict response:

```json
{
  "error": {
    "code": "draft_version_conflict",
    "message": "Draft version conflict.",
    "details": {
      "server_version": 16
    },
    "request_id": "req_123"
  }
}
```

### Submit Reflection Check-In

```http
POST /api/v1/drafts/{draft_id}/reflection-checkins
```

Request:

```json
{
  "session_id": "ses_123",
  "prompt_id": "confidence",
  "response": {
    "confidence_level": 3,
    "stuck_on": "finding evidence",
    "free_text": "I know my argument but need better sources."
  }
}
```

### Submit Tool-Use Disclosure

```http
POST /api/v1/drafts/{draft_id}/tool-use-disclosures
```

Request:

```json
{
  "session_id": "ses_123",
  "tool_type": "ai_assistant",
  "tool_name": "ChatGPT",
  "used_for": [
    "brainstorming",
    "grammar_feedback"
  ],
  "free_text": "Used for outline ideas, not final wording."
}
```

### Add Draft Supporting File

```http
POST /api/v1/drafts/{draft_id}/supporting-files
```

Request:

```json
{
  "file_id": "file_456",
  "label": "Source notes",
  "declared_purpose": "research_notes"
}
```

Response:

```json
{
  "supporting_file": {
    "id": "dsf_123",
    "draft_id": "drf_123",
    "file": {},
    "label": "Source notes",
    "declared_purpose": "research_notes"
  }
}
```

### List Draft Supporting Files

```http
GET /api/v1/drafts/{draft_id}/supporting-files
```

Response:

```json
{
  "items": [
    {
      "id": "dsf_123",
      "file": {},
      "label": "Source notes",
      "declared_purpose": "research_notes"
    }
  ]
}
```

### Remove Draft Supporting File

```http
DELETE /api/v1/drafts/{draft_id}/supporting-files/{supporting_file_id}
```

Submitted or locked draft evidence should return `409` if removal would alter the evidence record.

## `CAP-03` Writing Session And Event APIs

### Start Writing Session

```http
POST /api/v1/drafts/{draft_id}/sessions
```

Request:

```json
{
  "client_instance_id": "browser_tab_abc",
  "editor_version": "web-0.1.0",
  "timezone": "Asia/Shanghai"
}
```

Response:

```json
{
  "session": {},
  "event_ingest": {
    "batch_max_events": 100,
    "batch_max_interval_seconds": 5,
    "next_seq_no": 1
  }
}
```

### Heartbeat

```http
POST /api/v1/sessions/{session_id}/heartbeat
```

Request:

```json
{
  "client_ts": "2026-04-28T03:20:00Z",
  "draft_version": 15,
  "word_count": 642,
  "visibility": "visible"
}
```

### Batch Ingest Events

```http
POST /api/v1/sessions/{session_id}/events:batch
```

Request:

```json
{
  "events": [
    {
      "client_event_id": "evt_client_381",
      "event_type": "paste",
      "client_ts": "2026-04-28T03:10:12.221Z",
      "seq_no": 381,
      "position_start": 225,
      "position_end": 225,
      "char_count": 80,
      "content_excerpt": "Academic integrity is...",
      "source": "clipboard",
      "metadata": {}
    }
  ]
}
```

Response:

```json
{
  "accepted": [
    {
      "client_event_id": "evt_client_381",
      "event_id": "evt_123",
      "server_ts": "2026-04-28T03:10:12.480Z"
    }
  ],
  "rejected": [],
  "next_seq_no": 382
}
```

### Pause Session

```http
POST /api/v1/sessions/{session_id}/pause
```

### Resume Session

```http
POST /api/v1/sessions/{session_id}/resume
```

### Close Session

```http
POST /api/v1/sessions/{session_id}/close
```

Request:

```json
{
  "reason": "submit"
}
```

## `CAP-04` Live Monitoring APIs

### Get Live Sessions For Assignment

```http
GET /api/v1/assignments/{assignment_id}/live-sessions
```

Response:

```json
{
  "items": [
    {
      "session_id": "ses_123",
      "student": {},
      "state": "active",
      "started_at": "2026-04-28T02:40:00Z",
      "last_event_at": "2026-04-28T03:20:00Z",
      "word_count": 642,
      "editing_time_seconds": 2420,
      "alert_markers": [
        {
          "type": "large_paste",
          "severity": "medium",
          "occurred_at": "2026-04-28T03:10:12Z"
        }
      ]
    }
  ]
}
```

### Subscribe To Assignment Updates

WebSocket:

```http
GET /api/v1/realtime/assignments/{assignment_id}
```

Server event:

```json
{
  "type": "session.updated",
  "assignment_id": "asg_123",
  "session_id": "ses_123",
  "payload": {
    "state": "active",
    "word_count": 650,
    "last_event_at": "2026-04-28T03:22:00Z"
  }
}
```

Supported realtime event types:

- `session.started`
- `session.updated`
- `session.idle`
- `session.closed`
- `submission.created`
- `report.ready`
- `notification.created`

## `CAP-05` Evidence Review APIs

### Get Evidence Report

```http
GET /api/v1/reports/{report_id}
```

Response:

```json
{
  "report": {},
  "assignment": {},
  "student": {},
  "submission": {},
  "sections": [
    {
      "id": "overview",
      "title": "Overview",
      "provenance": "derived",
      "data": {}
    },
    {
      "id": "copy_paste_events",
      "title": "Copy-Paste Events",
      "provenance": "observed",
      "data": {}
    }
  ]
}
```

### Get Report By Submission

```http
GET /api/v1/submissions/{submission_id}/report
```

### Get Replay Timeline

```http
GET /api/v1/reports/{report_id}/timeline?event_type=paste&cursor=abc
```

Response:

```json
{
  "items": [
    {
      "event_id": "evt_123",
      "event_type": "paste",
      "server_ts": "2026-04-28T03:10:12.480Z",
      "client_ts": "2026-04-28T03:10:12.221Z",
      "seq_no": 381,
      "position_start": 225,
      "position_end": 225,
      "char_count": 80,
      "content_excerpt": "Academic integrity is..."
    }
  ],
  "page": {
    "next_cursor": null,
    "has_more": false
  }
}
```

### Get Document Snapshot At Time

```http
GET /api/v1/reports/{report_id}/snapshots?at_seq_no=381
```

Response:

```json
{
  "seq_no": 381,
  "content": {
    "format": "plain_text",
    "body": "Current reconstructed document..."
  },
  "generated_from_events_through": 381
}
```

### Get Paste Events

```http
GET /api/v1/reports/{report_id}/paste-events
```

Response:

```json
{
  "items": [
    {
      "event_id": "evt_123",
      "occurred_at": "2026-04-28T03:10:12Z",
      "char_count": 80,
      "position_start": 225,
      "content_excerpt": "Academic integrity is...",
      "related_signal_ids": ["sig_123"]
    }
  ]
}
```

## `CAP-06` Signals, Struggle, And AI-Use APIs

### Get Report Signals

```http
GET /api/v1/reports/{report_id}/signals
```

Response:

```json
{
  "items": [
    {
      "id": "sig_123",
      "type": "large_paste",
      "severity": "medium",
      "provenance": "derived",
      "title": "Large paste event",
      "explanation": "A paste event added 80 characters at once.",
      "evidence_refs": [
        {
          "kind": "event",
          "id": "evt_123"
        }
      ],
      "review_guidance": "Review the paste context before drawing conclusions."
    }
  ]
}
```

### Get Struggle Indicators

```http
GET /api/v1/reports/{report_id}/struggle-indicators
```

Response:

```json
{
  "items": [
    {
      "type": "prolonged_stall",
      "severity": "low",
      "section_hint": "introduction",
      "explanation": "Long pause followed by repeated revisions in the same passage.",
      "support_guidance": "Consider asking whether the student needs help narrowing the thesis."
    }
  ]
}
```

### Get AI-Use Review Context

```http
GET /api/v1/reports/{report_id}/ai-use-context
```

Response:

```json
{
  "assignment_policy": "disclose_if_used",
  "student_disclosures": [
    {
      "id": "tud_123",
      "tool_type": "ai_assistant",
      "tool_name": "ChatGPT",
      "used_for": ["brainstorming"],
      "created_at": "2026-04-28T03:00:00Z"
    }
  ],
  "related_segments": [
    {
      "kind": "paste_event",
      "event_id": "evt_123",
      "occurred_at": "2026-04-28T03:10:12Z",
      "summary": "Paste event near disclosed brainstorming window."
    }
  ],
  "guidance": "Use this context to compare disclosed use with assignment policy."
}
```

## `CAP-07` Submission And Export APIs

### Submit Draft

```http
POST /api/v1/drafts/{draft_id}/submit
```

Request:

```json
{
  "draft_version": 15,
  "confirm_final": true,
  "supporting_file_ids": [
    "file_456"
  ]
}
```

Response:

```json
{
  "submission": {
    "id": "sub_123",
    "draft_id": "drf_123",
    "submitted_at": "2026-04-28T03:30:00Z",
    "content_hash": "sha256:abc",
    "supporting_file_count": 1,
    "state": "submitted"
  },
  "report": {
    "id": "rpt_123",
    "status": "generating"
  }
}
```

### Get Submission

```http
GET /api/v1/submissions/{submission_id}
```

Response:

```json
{
  "submission": {},
  "paper_file": {},
  "supporting_files": [
    {}
  ]
}
```

### Create Export

```http
POST /api/v1/reports/{report_id}/exports
```

Request:

```json
{
  "type": "report_pdf"
}
```

Response:

```json
{
  "export_job": {
    "id": "exp_123",
    "type": "report_pdf",
    "status": "queued",
    "created_at": "2026-04-28T04:00:00Z"
  }
}
```

### Get Export

```http
GET /api/v1/exports/{export_id}
```

Response:

```json
{
  "export_job": {
    "id": "exp_123",
    "type": "report_pdf",
    "status": "ready",
    "download_url": "https://cdn.example.com/exports/exp_123.pdf",
    "expires_at": "2026-04-29T04:00:00Z"
  }
}
```

## `CAP-08` Notification And Collaboration APIs

### List Notifications

```http
GET /api/v1/notifications?unread=true
```

Response:

```json
{
  "items": [
    {
      "id": "ntf_123",
      "type": "assignment_published",
      "title": "New assignment",
      "body": "Climate Change: Policy vs. Action was published.",
      "created_at": "2026-04-28T02:00:00Z",
      "read_at": null
    }
  ]
}
```

### Send Assignment Reminder

```http
POST /api/v1/assignments/{assignment_id}/reminders
```

Request:

```json
{
  "target": "non_submitters",
  "message": "Reminder: this assignment is due soon."
}
```

### List Reviewer Notes

```http
GET /api/v1/reports/{report_id}/reviewer-notes
```

### Create Reviewer Note

```http
POST /api/v1/reports/{report_id}/reviewer-notes
```

Request:

```json
{
  "body": "Ask student to clarify source workflow.",
  "visibility": "private_reviewers",
  "evidence_refs": [
    {
      "kind": "event",
      "id": "evt_123"
    }
  ]
}
```

### Assign Second Review

```http
POST /api/v1/reports/{report_id}/review-assignments
```

Request:

```json
{
  "reviewer_id": "usr_456",
  "reason": "Policy requires second review before escalation."
}
```

### Resolve Report Review

```http
POST /api/v1/reports/{report_id}/resolve
```

Request:

```json
{
  "resolution": "no_action",
  "rationale": "Signals are explained by disclosed research workflow."
}
```

## `CAP-09` Settings And Policy APIs

### Get Institution Policy

```http
GET /api/v1/institutions/{institution_id}/policy
```

Response:

```json
{
  "policy": {
    "default_locale": "en",
    "allowed_locales": ["en", "zh-CN", "es", "ja", "ko"],
    "default_ai_use_policy": "disclose_if_used",
    "retention_days": 365,
    "student_reflection_enabled": true
  }
}
```

### Update Institution Policy

```http
PATCH /api/v1/institutions/{institution_id}/policy
```

Admin-only.

### Get Student Accommodations

```http
GET /api/v1/assignments/{assignment_id}/accommodations?student_id=usr_123
```

### Update Student Accommodation

```http
PUT /api/v1/assignments/{assignment_id}/accommodations/{student_id}
```

Request:

```json
{
  "extended_deadline_at": "2026-05-25T15:59:59Z",
  "reduced_alert_policies": ["long_pause"],
  "notes": "Approved writing-time accommodation."
}
```

## `CAP-10` Audit And Admin APIs

### List Audit Logs

```http
GET /api/v1/admin/audit-logs?actor_id=usr_123&resource_type=report
```

Response:

```json
{
  "items": [
    {
      "id": "aud_123",
      "actor": {},
      "action": "report.viewed",
      "resource_type": "report",
      "resource_id": "rpt_123",
      "created_at": "2026-04-28T04:12:00Z",
      "metadata": {}
    }
  ],
  "page": {
    "next_cursor": null,
    "has_more": false
  }
}
```

### Mark Report Viewed

```http
POST /api/v1/reports/{report_id}/viewed
```

Response:

```json
{
  "report_id": "rpt_123",
  "viewed_at": "2026-04-28T04:12:00Z"
}
```

### Get Admin Analysis Job Health

```http
GET /api/v1/admin/analysis-jobs/health
```

Response:

```json
{
  "queued": 3,
  "running": 1,
  "failed_last_24h": 0,
  "p95_duration_seconds": 18
}
```

## Report Section Contract

A report response must provide section data that the frontend can render without recomputing analytics.

```json
{
  "id": "typing_speed_curve",
  "title": "Typing Speed Curve",
  "provenance": "derived",
  "summary": "Typing speed remained mostly consistent with one burst segment.",
  "data": {
    "series": [
      {
        "ts": "2026-04-28T03:00:00Z",
        "characters_per_minute": 180
      }
    ]
  },
  "evidence_refs": [
    {
      "kind": "event_range",
      "start_seq_no": 100,
      "end_seq_no": 160
    }
  ]
}
```

Required report section IDs:

- `overview`
- `writing_process_summary`
- `process_playback`
- `editing_time_and_logs`
- `editing_and_rest_chart`
- `copy_paste_events`
- `daily_editing_activity`
- `additions_and_deletions`
- `typing_speed_curve`
- `vocabulary_analysis`
- `vocabulary_first_appearance`
- `version_comparison`
- `reflection_summary`
- `ai_use_context`

## State Transitions

### Assignment

```text
draft -> published -> active -> closed -> archived
```

Allowed exceptions:

- `closed -> active` when an assignment is reopened
- `published -> archived` before student work begins

### Student Assignment

```text
new -> not_started -> in_progress -> submitted -> under_review -> finalized
```

Allowed exceptions:

- `submitted -> reopened`
- `reopened -> in_progress`
- `under_review -> reopened`

### Writing Session

```text
active -> idle -> active
active -> paused -> active
active -> reconnecting -> active
active -> closed
```

## Data Integrity Requirements

The backend must preserve:

- raw accepted event batches
- server receipt timestamps
- client sequence numbers
- draft version history
- submission content hash
- analysis run version
- report snapshot ID

The frontend must:

- send monotonically increasing `seq_no` values per session
- retry event batches idempotently
- surface degraded session state when event ingest or autosave fails
- avoid mutating submitted content after lock without a reopen flow

## Auth Integrity Requirements

The backend must:

- issue short-lived access tokens
- support revocable refresh sessions
- audit sign-in, logout, token refresh failure, invite acceptance, and session revocation
- bind invite acceptance to authenticated users before exposing protected assignment content
- evaluate permissions server-side on every protected endpoint

The frontend must:

- treat backend permissions as the source of truth for available actions
- clear sensitive local state on logout
- route expired sessions through re-authentication with a safe return path
- show forbidden and expired-invite states without exposing protected content

## Upload Integrity Requirements

The backend must:

- authorize upload purpose and scope before issuing upload URLs
- enforce allowed content types and file size limits
- verify completed upload size and checksum where possible
- scan uploaded files before exposing them to other users
- preserve files attached to submitted evidence unless a formal retention or deletion policy applies
- audit upload creation, completion, deletion, and download URL generation

The frontend must:

- create upload sessions before uploading bytes
- complete or cancel upload sessions explicitly
- show scan or processing status before files become usable
- avoid attaching files to assignments or drafts until the backend returns a ready file object

## Open Decisions

These items require product or engineering decisions before implementation:

- whether MVP auth uses passwordless email, email/password, or both
- when institutional SSO becomes required
- whether realtime uses WebSocket or Server-Sent Events
- exact rich text document format, though `prosemirror_json` is assumed in examples
- retention periods by institution type
- whether report export URLs are signed CDN URLs or streamed through the API
- whether uploaded files use direct-to-storage signed URLs or backend-streamed uploads for MVP
- file size and content-type limits for assignment attachments and student supporting files
- whether uploaded PDFs/images receive OCR or text extraction for later review
- exact AI-use policy enum set
- whether student-visible writing history is enabled by default
