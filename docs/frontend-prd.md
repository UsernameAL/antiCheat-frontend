# Frontend PRD

# Product Name

DraftTrace

## Document Purpose

Define the frontend product requirements for an original writing-process review platform that helps educators assign writing, helps students compose in a monitored workspace, and helps reviewers inspect evidence of how a document was produced.

This frontend PRD is intentionally aligned to the backend PRD through shared capability IDs `CAP-01` through `CAP-10`.

## Product Vision

DraftTrace helps educators evaluate writing process quality without pretending to be a magical AI detector. The frontend should make authorship evidence understandable, reviewable, and fair.

## Design Direction

This product must be original in look and feel.

Design principles:

- calm, evidence-first academic interface
- minimal alarmism
- timeline-led review instead of score-led accusation
- split-pane, research-tool feel rather than dashboard cliche
- clear distinction between observed evidence and system interpretation

Visual direction:

- warm neutrals with one disciplined accent color
- editorial typography instead of forensic/techno styling
- charts and logs presented like a research notebook
- reviewer workspace designed around narrative evidence review, not "red alert" widgets

## Goals

- let educators create and manage writing assignments
- let students write in a dedicated browser workspace
- capture and present session evidence in understandable ways
- support fair, human-centered review of suspicious patterns
- make active writing sessions visible without overwhelming instructors

## Non-Goals

- automatic cheating judgments
- public student ranking
- invasive device surveillance outside the writing workspace
- plagiarism similarity checking as the core frontend value

## Primary Users

### Educators

- create assignments
- monitor ongoing work
- review writing evidence
- make fair decisions with institutional policy in mind

### Students

- receive assignments
- compose within the workspace
- save, resume, submit, and review their own writing history where permitted

### Program Administrators

- manage policy settings, access controls, and institutional reporting

## Shared Capabilities

These capability IDs must correspond to the backend PRD.

- `CAP-01` Assignment authoring and distribution
- `CAP-02` Student writing workspace and draft persistence
- `CAP-03` Trusted writing-session capture
- `CAP-04` Live monitoring and session awareness
- `CAP-05` Evidence review and replay
- `CAP-06` Risk signals and reviewer guidance
- `CAP-07` Submission, locking, and report generation
- `CAP-08` Notifications and collaboration
- `CAP-09` Accessibility, localization, and settings
- `CAP-10` Audit history, exports, and admin oversight

## Product Surfaces

## 1. Marketing and Entry Surface

Purpose:

- explain the product clearly
- route users into teacher, student, or admin sign-in
- route invited students through assignment access links or QR-backed join flows

Requirements:

- concise value proposition focused on writing journey evidence
- separate entry points for student and educator roles
- no exaggerated promise of AI certainty

## 1.5 Authentication And Onboarding Surface

Purpose:

- let users sign in securely
- let invited students join the correct assignment with minimal friction
- let users with multiple roles choose the correct workspace

Requirements:

- support educator, student, and admin sign-in
- support invite-link and QR-link onboarding for students
- show institution context during sign-in where available
- support session-expired and permission-denied states
- allow role/workspace switching for users with multiple roles
- never expose assignment or report content before access is verified

## 2. Educator App

Major sections:

- Assignment Studio
- Assignment List
- Assignment Detail
- Class Queue
- Live Monitor
- Review Workspace
- Help Center
- Sample Reports
- Reports Library
- Settings

## 3. Student App

Major sections:

- My Assignments
- Assignment Detail
- Writing Workspace
- Writing Summary
- Submission Status
- Session History summary where allowed
- Settings and accessibility controls

## 4. Admin App

Major sections:

- Policy configuration
- Retention controls
- Role management
- Audit access
- Institution analytics

## Functional Requirements

## Authentication And Authorization Design

Authentication and authorization are cross-cutting requirements for every product surface.

### Frontend auth flows

The frontend must support:

- educator sign-in
- student sign-in
- admin sign-in
- invite-link assignment join
- QR-backed assignment join
- session refresh
- sign-out
- expired-session recovery

### Frontend role model

The frontend must understand these roles:

- student
- educator
- admin

Users may have multiple roles. When that happens, the frontend must show a role or workspace switcher after authentication.

### Permission-driven UI

The frontend must render actions from backend-provided permissions rather than hard-coding role assumptions.

Examples:

- assignment edit buttons appear only when `can_edit_assignment` is true
- report export appears only when `can_export_report` is true
- student writing entry appears only when `can_write_assignment` is true

### Auth state UX

The frontend must include dedicated states for:

- unauthenticated
- loading current user
- authenticated
- session expired
- forbidden access
- invite expired
- invite already accepted

### Session security UX

The frontend should:

- warn before losing unsaved draft changes during sign-out or session expiry
- preserve safe return paths after re-authentication
- avoid storing sensitive report or draft content in long-lived browser storage

## Normalized Product Structure

The whiteboard structure should be assimilated into the product as normalized surfaces and states rather than copied as separate branches for every status.

### Educator-side normalized structure

- Landing and sign-in
- authentication and workspace selection
- Assignment list
- Assignment creation and distribution
- Assignment detail and class queue
- Submission review workspace
- Help and sample reports

### Student-side normalized structure

- authentication or invited assignment join
- Assignment inbox
- Assignment detail
- Writing workspace
- Submission summary

### State model

The following assignment and submission states should drive screen behavior without creating separate duplicated pages:

- not started
- new
- in progress
- submitted
- reopened
- under review

## `CAP-01` Assignment Authoring And Distribution

### FE-01.1 Assignment creation flow

Educators must be able to:

- create a writing assignment
- set title, course, instructions, allowed duration, deadline, and optional rubric
- choose session policies such as autosave interval, paste policy, submission rules, and revision window

### FE-01.2 Distribution management

Educators must be able to:

- assign to a class, subgroup, or individual students
- duplicate an assignment
- archive or reopen an assignment
- distribute via direct invite, share link, or institution-approved join flow

### FE-01.3 Assignment detail view

The educator detail page must show:

- assignment metadata
- roster completion states
- active sessions
- submission totals
- review queue counts

### FE-01.4 Assignment builder flow

Assignment creation should be a guided flow rather than a long undifferentiated form.

Minimum steps:

- step 1: assignment details
- step 2: distribution and publishing

Assignment details should include:

- assignment title
- subject or course
- requirements
- due date
- teacher contact

Distribution should support:

- invite by student email
- multiple email input with validation
- copyable assignment link
- downloadable QR code when useful for classroom onboarding

### FE-01.5 Assignment list behavior

The educator assignment list must support:

- sorting by publish date
- sorting by deadline
- filtering by completion state
- quick visibility into received and unreceived counts

Each assignment card should show:

- title
- requirements summary
- deadline
- received count
- unreceived count
- quick actions where appropriate

## `CAP-02` Student Writing Workspace And Draft Persistence

### FE-02.1 Assignment inbox

Students must see assignments grouped by:

- upcoming
- in progress
- submitted
- returned or reopened

The student inbox must also support:

- sorting by publish date
- sorting by deadline
- clear "new" marking for newly received assignments

Each student assignment card should show:

- assignment title
- requirements summary
- subject
- teacher name
- deadline
- current status

### FE-02.2 Writing workspace

The writing workspace must include:

- rich text editor with a restrained set of academic writing tools
- autosave indicator
- session timer when applicable
- assignment brief panel
- connectivity state
- save and submit actions
- optional reflection prompts and AI-use disclosure prompts when enabled by the institution or assignment policy

### FE-02.3 Editor toolset

The initial editor toolset should include:

- headings
- bold and italic
- ordered and unordered lists
- blockquote
- citation note block
- link
- equation support

The editor should avoid feature creep that encourages design-heavy formatting over writing.

### FE-02.4 Resume behavior

Students must be able to:

- resume incomplete drafts
- see last-saved state
- recover gracefully after refresh or temporary connection loss

### FE-02.5 Reflection and process check-ins

When enabled, students must be able to complete lightweight check-ins during or after writing, such as:

- confidence level
- where they feel stuck
- what part was hardest to write
- what sources or tools they used, including AI tools if any

These prompts must be brief, optional or policy-controlled, and clearly separated from the main writing flow.

### FE-02.6 Assignment detail by state

The student assignment detail view should adapt by state while preserving a shared layout.

For `not started` and `new`:

- show assignment brief
- show writing workspace entry
- allow save, submit, and download only where policy allows

For `in progress`:

- show assignment brief
- show active rich text workspace
- show current writing summary such as elapsed editing time, editing cycle, and total word count

For `submitted`:

- show assignment brief
- show read-only submission summary
- show allowed follow-up actions such as download or archive view

## `CAP-03` Trusted Writing-Session Capture

### FE-03.1 Visible session-state indicators

The frontend must clearly show:

- session active
- autosave state
- reconnection state
- submission lock state

### FE-03.2 Transparency notice

Before and during writing, the UI must explain:

- what process events are being captured
- what is not being captured
- how the data will be used

### FE-03.3 Event-safe UX

The UI must not encourage hidden capture. Monitoring must be visible and understandable.

## `CAP-04` Live Monitoring And Session Awareness

### FE-04.1 Live monitor for educators

Educators must be able to see:

- who is currently writing
- who has gone idle
- who has submitted
- high-level session health indicators

### FE-04.2 Session drill-down

Educators must be able to open a live session summary with:

- time active
- current word count
- last activity timestamp
- current alert markers

This view should be observational, not intrusive.

### FE-04.3 Assignment detail and class queue

From an educator assignment detail page, instructors must be able to inspect a queue of students showing:

- student name
- current status
- average or current editing time
- word count
- editing cycle length
- quick action to open review or progress view

## `CAP-05` Evidence Review And Replay

### FE-05.1 Review workspace

Each submitted draft must have a dedicated evidence review page with:

- document snapshot
- timeline scrubber
- event table
- version milestones
- paste review panel
- revision density visualization
- editing time summaries
- student reflection and tool-use disclosure panels when available

The review workspace should be organized into stable report sections such as:

- overview
- writing process summary
- process playback
- editing time and logs
- editing and rest chart
- copy-paste events
- daily editing activity
- additions and deletions
- typing speed curve
- vocabulary analysis
- version comparison

### FE-05.2 Session replay

Reviewers must be able to:

- scrub through the writing timeline
- filter by event types
- jump to paste events, long pauses, or burst-edit segments
- inspect editing-time patterns across the session

### FE-05.3 Evidence labeling

Every visualization must distinguish:

- observed events
- computed metrics
- reviewer notes

## `CAP-06` Risk Signals And Reviewer Guidance

### FE-06.1 Signal cards

The review page must surface signals such as:

- unusually large paste events
- abrupt structural jumps
- long inactivity followed by rapid expansion
- inconsistent revision rhythm
- possible struggle indicators such as repeated resets, stalled sections, or unusually long pauses around the same passage

### FE-06.2 Reviewer guidance

The frontend must include guidance text:

- signals are review prompts, not verdicts
- conclusions require context
- instructors should document rationale for adverse actions

### FE-06.3 Evidence summary

The UI must generate a readable summary that combines:

- signal overview
- reviewer notes
- recommended next steps

### FE-06.4 Struggle and support interpretation

Where evidence suggests difficulty rather than misconduct, the UI should help educators distinguish struggle from integrity risk by surfacing:

- likely friction points in the writing process
- relevant student reflections where available
- guidance toward instructional follow-up instead of punitive escalation

### FE-06.5 AI-use exploration

The review experience must support exploration of how students used AI, when disclosed or inferable from process evidence, by showing:

- student-declared AI use and purpose
- related paste or revision segments
- whether AI use appears aligned with assignment policy

The UI must frame this as contextual review, not automatic violation detection.

## `CAP-07` Submission, Locking, And Report Generation

### FE-07.1 Submission flow

Students must be able to:

- submit intentionally
- confirm final submission
- receive a submission receipt

### FE-07.2 Locking states

The educator UI must show whether a submission is:

- draft
- submitted
- reopened
- under review
- finalized

### FE-07.3 Report view

The final report should include:

- assignment context
- student context
- evidence summary
- event timeline
- version comparison
- reviewer notes
- export options
- editing time and paste-event summaries
- reflection and AI-use disclosure summaries where available

The report surface should also support:

- separate download of paper PDF
- separate download of report PDF
- combined download when institutionally useful
- viewed versus unviewed status for educator follow-up workflows

## `CAP-08` Notifications And Collaboration

### FE-08.1 Notifications

Users should receive clear notices for:

- assignment published
- deadline changes
- submission confirmation
- review completed
- assignment reopened

Educators should also be able to trigger follow-up communication for:

- non-submitters
- newly invited students
- assignment link resharing

### FE-08.2 Reviewer collaboration

Where enabled, educators and designated reviewers must be able to:

- add private notes
- assign a second review
- mark a report as resolved

## `CAP-09` Accessibility, Localization, And Settings

### FE-09.1 Accessibility

The app must support:

- keyboard-first operation
- screen reader labeling
- high contrast mode
- zoom-friendly layouts
- clear focus states

### FE-09.2 Localization

The UI must support localization-ready strings and language preferences from day one.

### FE-09.3 Student accommodations

The workspace must support accommodation-aware states such as:

- extended time
- reopened session
- reduced-alert policies where institutionally appropriate

## `CAP-10` Audit History, Exports, And Admin Oversight

### FE-10.1 Export surfaces

Educators and admins must be able to export:

- evidence summary PDF
- event log CSV
- reviewer note history

### FE-10.2 Audit screens

Admins must be able to inspect:

- who viewed a report
- who edited a reviewer conclusion
- when policy settings changed
- sign-in history and active session history where institution policy allows

## Information Architecture Requirements

The frontend must prioritize these navigation patterns:

- class-oriented navigation for teachers
- assignment-oriented navigation for students
- evidence-oriented navigation for reviewers

The review workspace should default to a three-column model:

- left: report sections and filters
- center: timeline and document evidence
- right: summary, flags, and reviewer notes

## UX Principles

- show uncertainty honestly
- never hide monitoring state from students
- favor timelines, provenance, and annotations over flashy scores
- use calm language such as "review signals" and "evidence summary"
- avoid criminal or investigative metaphors
- support academic integrity through transparency, reflection, and teachable review moments

## Success Metrics

- assignment creation completion rate
- student submission completion rate
- median time for educator review
- percent of reports reviewed beyond the headline summary
- false-escalation rate from high-risk flags
- accessibility task completion rate

## Edge Cases

- network interruption during writing
- browser refresh during session
- reopened assignments after submission
- multiple reviewers on one report
- student with approved accommodation
- very short or very long essays
- copy-paste for legitimate citation material
- expired invite link
- user with both educator and student roles
- session expiry during active writing
- educator tries to access a report outside their class scope

## Release Priorities

## Phase 1

- basic authentication and role-aware workspace routing
- assignment creation
- student workspace
- autosave and submission
- event timeline
- basic educator review page

## Phase 2

- live monitor
- replay and advanced filters
- reviewer notes
- export flows

## Phase 3

- second review workflow
- institution admin surfaces
- localization expansion
- advanced accessibility and accommodation controls
