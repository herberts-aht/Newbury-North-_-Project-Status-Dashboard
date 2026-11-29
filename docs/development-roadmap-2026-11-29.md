# AHT Project Control — Development Roadmap
Checkpoint: November 29, 2026
Application baseline: v0.14.87 (main, commit 1e0fd01281ec6b3a424a592322ede5907224b7bb).

This is the running development list, not a list of construction project tasks. Distinguish proposed, developed, committed, deployed, tested and accepted. Code presence alone is not proof of production operation. Priorities are working recommendations.

## Resume next session
1. Validate internal Field Reporting voice-to-text and AI review end to end.
2. Correct outdated transcription guidance after validation; decide on automatic transcription.
3. Design project-scoped communications and a shared notification/reminder service using the existing recording/transcription infrastructure.
4. Build an administrator-only Development Roadmap view backed by SharePoint, independently of construction projects. Import this list; retain priority, status, version, testing evidence, owner and notes.

## Internal Field Reporting — high priority
- Developed: audio recording, typed updates, mobile Field Update, SharePoint audio storage, PM playback.
- PM-initiated transcription implemented in js/field-reporting.js, api/src/functions/transcribe-report.js and api/src/lib/transcribe.js. Azure configuration and live operation not yet verified.
- Editable transcript review and explicit save implemented for eligible audio-only reports (requires empty OriginalText).
- AI findings, candidate record matching and PM-approved project record updates developed; live validation required. Preserve preview, explicit approval and audit history.
- Pending: automatic transcription on submission, automated Teams/email alerts, updated help copy (currently says transcription not connected).
- Test audio-only and mixed audio/text reports, mobile browsers, failure/retry and authorization. Existing recording limit is 15 MB. Preserve original audio.

## Project Communications / Contact AHT — high priority
Status: design/pilot discussion; finished message delivery not verified on main. Recover earlier pilot if available.
- Simple project-specific external and internal communication entry point, mobile and desktop.
- Select only authorized projects and eligible recipients associated with that project (PM/site lead, senior PM, engineering, other assigned users or team). Define external recipient visibility.
- Type or record voice; retain original audio and transcript, allow preview/review; optional photos, documents and categories.
- Proposed response targets: normal/low priority 3 days, high 1 day, immediate 1 hour. Define calendar vs business time and urgent coverage.
- Initial alert and recurring reminders until response; urgent alerts repeat until addressed. Define acknowledgment vs response, escalation and reassignment.
- SharePoint-backed messages and threads, server-side project permissions; no extra internal SharePoint/Teams access for guests.
- AI summary and suggested actions; PM can create project work items after review.
- Shared email/Teams/dashboard notifications with audit trail. Avoid duplicate alerts.

## Full dashboard backlog
High:
- Complete internal voice-to-text and AI reporting; improve matching and multi-item review.
- External Project Communications and central notification system.
- External permissions audit, including Project Plan and Site Operations visibility.
- Mobile and Teams sign-in reliability, guest authentication.

Medium:
- Approval-driven scheduling: actual received/approved dates, dependencies, turnaround forecasts.
- Project Plan/Gantt: dependencies, unscheduled tasks, milestones, blocked subtasks.
- Site Operations: room/device/task/subtask progress accuracy and percentage reconciliation.
- Integrate Project Plan and Site Operations; avoid duplicate tracking.
- Daily executive brief: project health, accomplishments, decisions, risks and deadlines.
- Engineering Handoff and Revision Verification processes.

Later:
- Repeatable new-project onboarding and templates.
- Global dashboard visual consistency.
- Code cleanup, release documentation, backups and local development reliability.

## Drawing tools — developed / recent progress
Six discipline editors; local and SharePoint PDF selection; named revision save/find/reopen; PDF and editable JSON; layered PDF and selectable layers with restricted access; per-page customizable drawing key; bulk selection and adjustment; copy/paste; pinned selection/undo/redo; X/Y alignment; drawing alignment/design comparison; CCTV-to-Wi-Fi pole transfer; Wi-Fi coverage shapes and obstructions; PDF compatibility improvements (Mac Preview successful on tested exports); standardized workflow cards, headings and compact navigation (v0.14.84–87). Latest v0.14.87 browser appearance still needs confirmation.

## Drawing tools backlog
High: verify feature parity, SharePoint revision save/reopen across all disciplines, permissions and controlled access.
Medium: PDF compatibility regression tests; revision comparison/change identification; automated device counts/equipment schedules; connect drawing data to Site Operations; link revisions to deliverables; shared manufacturer/model library; project presets; revision history/notes.
Later: controlled wider rollout; potential D-Tools equipment integration.

Drawing-to-Site-Operations concept: prepare proposed room/device records from placed markers (including actual/future/rough-in distinctions), reviewed and approved before updating project data. Extend to other disciplines after validating a pilot.

## Development order
1. Internal transcription and AI reporting.
2. Project Communications and notifications.
3. Project Plan and Site Operations.
4. Drawing-tool integration with project data.
5. Executive reporting and controlled rollout.

This checkpoint consolidates discussion and source review, not an exhaustive historical branch or live environment audit.
