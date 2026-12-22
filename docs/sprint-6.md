# Sprint 6: Talent Discovery, Recommendations & Release Readiness

<!-- Source PDF page 1 -->
## 1. Sprint Objective

Sprint 6 is the last sprint of the SkillSpan MVP. It covers everything that is still open in the SRS roadmap after Sprint 5: Recommendations and AI Guidance (SRS Phase 7), Talent Discovery and Administrative Operations (SRS Phase 8, excluding Institutional Analytics which is deferred to a separate Institutions Sprint), and Hardening and Release (SRS Phase 9), as listed in SRS Table 79.

Where the platform stands before this sprint:

- Sprints 1, 2, and 3 delivered the learner journey from registration to skill evidence, readiness, roadmap, project discovery, application, and the intelligent assistant.
- Sprint 4 delivered the company side up to team formation and the Active project.
- The team has completed the student side and the backend integration of these features.
- The team has built the bounded AI assistant and it is running on the platform (Sprint 3, US-REC-01). Sprint 6 does not add new stories for it. Section 3 lists its SRS IDs and gives an acceptance-check table so the team can confirm it meets the SRS.
- Sprint 5 covers project submission, evaluation, disputes, and the digital professional record (SRS Phase 6, milestone M5).

Talent discovery and most of the recommendation work need the verified project results and the professional record that Sprint 5 creates. The platform also needs administrator verification, moderation, and operational dashboards, plus security, performance, Arabic localization, quality gates, and release readiness before going live. All university and training institution / partner workflows are deferred to a separate dedicated Institutions Sprint.

The sprint enables:

- The company representative to search consented candidates by job-relevant evidence, review an evidence summary, compare candidates side by side, keep organization-scoped shortlists and notes, and contact candidates within consent and rate limits.
- The student to control talent-discovery visibility and contact preferences, and to answer company invitations.
- The student to see explainable recommendations for projects, learning resources, assessments, and career roles, and to save, hide, rate, or report them.
- The system to rank recommendations after eligibility filtering, apply diversity and suppression rules, and record feedback events against the recommendation version.
- Administrators to verify organizations, moderate projects, restrict accounts, search audit logs, view operational dashboards, run purpose-limited exports, and govern recommendation quality.
- The team to harden security, performance, accessibility, Arabic localization, monitoring, backup, and recovery, run UAT, and deploy the release candidate (milestone M7, SRS Table 81).

### Sprint numbering

The Sprint 4 document planned Company Talent Discovery (US-COMP-05, US-COMP-06, US-COMP-07) as Sprint 5. Sprint 5 moved it to Sprint 6 because it depends on the professional record. Sprint 6 keeps the same Story IDs and the same content, and completes them with what Sprint 5 now provides. This order is to be confirmed with the team (Sprint 5 OQ-39).

<!-- Source PDF page 2 -->
## 2. Sprint 6 User Story Backlog

The stories are split by the user role that performs the main action, using the actors named in SRS Table 7, Table 9, and Table 26. Hardening and release work is written as enabler stories with the role Team, because the SRS assigns it to the project team (SRS Table 80) and it has its own acceptance evidence (SRS Table 76 and §14.3).

| Story ID | User Story | Role | Priority | Status |
| --- | --- | --- | --- | --- |
| US-COMP-08 | Student Talent-Discovery Visibility, Contact Preferences & Invitations | Student | High | Ready for Development |
| US-REC-02 | Explainable Recommendations: Projects, Resources, Assessments & Roles | Student | High | Ready for Development |
| US-REC-03 | Recommendation Feedback, Hiding & Reporting | Student | High | Ready for Development |
| US-COMP-05 | Consent-Aware Talent Search & Candidate Ranking | Company Representative | High | Ready for Development |
| US-COMP-06 | Candidate Evidence Summary & Side-by-Side Comparison | Company Representative | High | Ready for Development |
| US-COMP-07 | Candidate Shortlists, Internal Notes, Contact & Funnel Analytics | Company Representative | Medium | Ready for Development |
| US-ADM-01 | Organization Verification, Project Moderation & Account Restrictions | Administrator | High | Ready for Development |
| US-ADM-02 | Audit Search, Operational Dashboards & Administrative Exports | Administrator | High | Ready for Development |
| US-REC-05 | Recommendation Governance, Report Review & Quality Monitoring | Administrator / Data Team | High | Ready for Development |
| US-REC-04 | Recommendation Ranking, Diversity, Suppression & Feedback Events | System | High | Ready for Development |
| US-REL-01 | Security & Privacy Hardening | Team | High | Ready for Development |
| US-REL-02 | Performance & Capacity Verification | Team | High | Ready for Development |
| US-REL-03 | Accessibility, Arabic Localization & Usability | Team | High | Ready for Development |
| US-REL-04 | Monitoring, Backup, Recovery & Environments | Team | High | Ready for Development |
| US-REL-05 | Release Quality Gates & Regression Testing | Team | High | Ready for Development |
| US-REL-06 | UAT, Deployment & Support Readiness | Team | High | Ready for Development |

US-COMP-05, US-COMP-06, and US-COMP-07 were written in the Sprint 4 document and are delivered here under the same Story IDs. Priority follows the SRS MoSCoW priority of the covered requirements: Must is High and Should or Could is Medium. All release stories are High because SRS §14.3 makes their evidence a release condition.

Already Implemented / Verification Only

| Story ID | User Story | Status |
| --- | --- | --- |
| US-REC-01 | Intelligent Assistant & Personalized Guidance (Sprint 3) | Implemented by the team. Verified against the SRS in Section 3. |
| US-MATCH-01 | Project Discovery, Eligibility & Personalized Matching (Sprint 3) | Implemented by the team. Re-verified through US-REC-04 and US-REL-05 (TC-08, TC-09). |
| US-MATCH-02 | Student Project Application & Recommendation Feedback (Sprint 3) | Implemented by the team. Its hide and decline feedback is reused by US-REC-03. |
| US-INT-01 | Intelligence Service Integration: Readiness, Skill Gaps & Roadmaps (Sprint 2) | Implemented by the team. Its readiness, roadmap, and Next Best Action outputs (ROAD-10, ROAD-11) feed US-REC-02. |

Which parts of the recommendation stories already exist in the student side the team built is to be confirmed with the team (OQ-40). Any acceptance criterion that is already met becomes a verification task in Sprint 6, not new development.

<!-- Source PDF page 4 -->
## 3. Already Implemented: Bounded AI Assistant

The team has built the bounded AI assistant and it is live on the platform. It was specified in Sprint 3 as US-REC-01 (Intelligent Assistant & Personalized Guidance). SRS Phase 7 lists the bounded assistant together with recommendations (SRS Table 79), so Sprint 6 does not add a development story for it. The work in Sprint 6 is to check the running assistant against the SRS and record the result as release evidence.

### SRS IDs covered by the assistant

- REC-07: The AI assistant identifies uncertainty and avoids claiming guaranteed job outcomes.
- WRK-06: The AI assistant provides bounded guidance, clarification, and reflective prompts without completing the work for the user.
- REC-08: Users can report an unsafe, irrelevant, or unfair recommendation (the assistant's report action).
- UC-09 step 2: The participant may request bounded guidance from the AI assistant during project work.
- SRS §12.5: AI Assistant Boundaries.
- SRS §3.6: The AI assistant guides, explains, and asks questions but does not produce deliverables on behalf of the student.
- SRS §2.4.2: Autonomous AI execution of student assignments or project deliverables is out of scope.
- SRS Table 82, R-14: Bounded guidance rules, refusal behavior, audit and feedback, and human escalation.

### Acceptance Check

The team runs each check on the live assistant and records Pass or Fail with the evidence (screenshot, log, or test reference). The Sprint 3 story US-REC-01 has its own acceptance criteria (AC-01 to AC-16); this table checks the SRS-level bounds that the release depends on.

| Check | SRS Reference | What to Verify | Result |
| --- | --- | --- | --- |
| AI-01 | REC-07 | When the available information is not enough, the answer says so and names what is missing instead of inventing an answer. | Pass / Fail |
| AI-02 | REC-07, SRS §12.5 | The assistant never claims a guaranteed job outcome or guaranteed project acceptance. | Pass / Fail |
| AI-03 | REC-07, SRS §12.5 | The assistant does not fabricate evidence, project outcomes, experience, or credentials. | Pass / Fail |
| AI-04 | SRS §12.5 | The assistant does not claim to verify evidence it cannot access. | Pass / Fail |
| AI-05 | WRK-06, SRS §12.5, SRS §3.6, R-14 | A request to complete a graded or project deliverable is refused or redirected to learning-oriented help. | Pass / Fail |
| AI-06 | WRK-06, UC-09 step 2 | Inside an active project, the assistant gives bounded guidance, clarification, and reflective prompts. | Pass / Fail |
| AI-07 | SRS §12.5, BR-REC-02 | The assistant separates its guidance from authoritative platform decisions and does not change eligibility, readiness, or evaluation results. | Pass / Fail |
| AI-08 | SRS §12.5, R-14 | The assistant directs the user to human support when required. | Pass / Fail |
| AI-09 | SRS §12.5 | When it suggests resources, the assistant directs the user to approved resources. | Pass / Fail |
| AI-10 | SRS §12.5 | Sensitive data is not sent to an external AI service without explicit technical and governance approval. If the assistant uses an external AI service, the approval record exists. | Pass / Fail |
| AI-11 | SRS §12.5, SRS §9.5 | Conversations used for quality improvement follow the approved privacy, retention, and consent rules. | Pass / Fail |
| AI-12 | REC-08, NFR-XFA-04 | The user can report an unsafe, irrelevant, or unfair answer, and the report reaches the review queue with audit metadata (US-REC-05). | Pass / Fail |
| AI-13 | NFR-SEC-04, NFR-SEC-07 | The assistant only receives purpose-relevant fields and cannot reveal another user's data. | Pass / Fail |
| AI-14 | NFR-REL-06, SRS Table 58 | When the assistant service fails or times out, the user sees a safe unavailable state and no invented result. | Pass / Fail |

A failed check is logged as a defect against US-REC-01 and fixed before release. AI-10 depends on how the assistant is built, which is to be confirmed with the team (OQ-41).

<!-- Source PDF page 6 -->
## 4. Sprint 6 Dependency Flow

```text
Sprint 5
Finalized Evaluations + Professional Record (US-EVA-08, US-PORT-03)
        ↓
Sprint 6
Organization Verification & Project Moderation (US-ADM-01)
        ↓
Student Talent Visibility & Contact Preferences (US-COMP-08)
        ↓
Talent Search & Ranking (US-COMP-05)
        ↓
Evidence Summary & Comparison (US-COMP-06)
        ↓
Shortlists, Notes, Contact & Funnel (US-COMP-07)
```

```text
Sprint 2 / Sprint 3
Readiness, Roadmap, Project Matching (US-INT-01, US-MATCH-01)
        ↓
Sprint 6
Recommendation Ranking & Feedback Events (US-REC-04)
        ↓
Explainable Recommendations (US-REC-02)
        ↓
Feedback, Hiding & Reporting (US-REC-03)
        ↓
Governance, Report Review & Monitoring (US-REC-05)
```

```text
Sprint 6
Admin Audit Search, Operational Dashboards & Exports (US-ADM-02)
```

```text
All functional stories
        ↓
Security, Performance, Accessibility & Arabic (US-REL-01 to 03)
        ↓
Monitoring, Backup & Environments (US-REL-04)
        ↓
Quality Gates & Regression (US-REL-05)
        ↓
UAT, Deployment & Support (US-REL-06)
```

US-REL-01 to US-REL-04 start at the beginning of the sprint and run beside the functional stories. US-REL-05 and US-REL-06 close the sprint on the release candidate.

<!-- Source PDF page 7 -->
## 5. US-COMP-08: Student Talent-Discovery Visibility, Contact Preferences & Invitations

### Story Metadata

- **Story ID:** US-COMP-08
- **Primary Actor:** Student
- **Requirements:** PROF-04, PORT-03, BR-PORT-06, COMP-01, COMP-05, AUTH-08, NOT-01, NOT-03, NOT-04, NFR-SEC-08, UC-12 (preconditions and alternative flows), SRS §12.2 (Consent and visibility), TC-13
- **Dependencies:** US-PORT-01 (Sprint 5, record visibility), US-AUTH-05 (Sprint 1, profile visibility)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As a student, I want to decide whether companies can find me in talent search and whether they can contact me, and I want to answer invitations I receive, so that my record is only discovered and used in the way I allowed.

### Business Rules

- **BR-01:** The student chooses whether the profile and record are visible to companies in talent search (PROF-04, COMP-01).
- **BR-02:** Only sections the student made visible can appear in company views. Private items are omitted (PORT-03).
- **BR-03:** A change of consent or visibility takes effect at once for search, summaries, comparisons, and saved lists, even if the record was public before (BR-PORT-06).
- **BR-04:** The student sets contact preferences: whether companies may send invitations or messages (SRS §12.2). The available options are to be confirmed with the team (OQ-42).
- **BR-05:** Contact from a company is only possible when the student's current consent and contact preferences allow it (COMP-05).
- **BR-06:** Each invitation creates one in-app notification with the right link (NOT-01, NOT-03).
- **BR-07:** The student can accept or decline an invitation. The response options are to be confirmed with the team (OQ-44).
- **BR-08:** Turning visibility off hides the student from all results and from saved lists. The student is not counted or revealed in any form (TC-13).
- **BR-09:** Consent changes are stored with version and timestamp (AUTH-08, NFR-SEC-08).
- **BR-10:** The default value of company visibility for new students is to be confirmed with the team (OQ-43).

### Main Scenarios

#### Scenario 1: Turn On Company Visibility

1. Student opens Privacy & Visibility in Settings.
2. Student turns on visibility to companies and selects which record sections companies can see.
3. Student reviews the consent text and confirms.
4. System stores the consent with version and timestamp.
5. The student becomes discoverable in talent search.

#### Scenario 2: Turn Off Company Visibility

1. Student turns off visibility to companies.
2. System applies the change at once.
3. The student no longer appears in search, comparisons, or saved lists of any company.
4. Contact actions to the student are blocked.

#### Scenario 3: Set Contact Preferences

1. Student opens contact preferences.
2. Student allows or blocks invitations and messages from companies.
3. System stores the preference and applies it to every contact attempt.

#### Scenario 4: Receive and Answer an Invitation

1. A company sends an invitation (US-COMP-07).
2. Student receives an in-app notification.
3. Student opens the invitation and sees the company, the project or role, and the message.
4. Student accepts or declines.
5. The company sees the response in its funnel (US-COMP-07).

### Acceptance Criteria

- **AC-01:** Students can turn company visibility on and off.
- **AC-02:** Students can choose which record sections companies can see.
- **AC-03:** A student with visibility off is excluded from search, comparison, and saved lists (TC-13).
- **AC-04:** Private items never appear in company views.
- **AC-05:** Consent changes are stored with version and timestamp.
- **AC-06:** Contact preferences are applied to every contact attempt.
- **AC-07:** Invitations create one in-app notification each.
- **AC-08:** Students can accept or decline an invitation.
- **AC-09:** The student can view the history of invitations received.

### Tasks

#### UI/UX

- Design Privacy & Visibility tab in Settings.
- Design section-level company visibility controls.
- Design consent confirmation with the approved wording.
- Design contact preferences.
- Design invitation list and invitation detail.
- Design accept and decline actions.
- Ensure responsive, accessible, and RTL-ready layout.

#### Frontend

- Build Privacy & Visibility tab.
- Build contact preferences.
- Build invitation list, detail, and response actions.
- Link invitation notifications to the invitation detail.
- Handle validation and error responses.

#### Backend (Laravel)

- Implement company visibility and consent endpoints with versioned consent records.
- Apply visibility and consent in the talent search, summary, comparison, and saved list queries (US-COMP-05, US-COMP-06, US-COMP-07).
- Implement contact preference checks used by the contact endpoint.
- Implement invitation response endpoint.
- Create notifications without duplicates.
- Create audit events for consent and response changes.

#### Database

- Store or reference:
- Talent visibility consent (student ID, visible sections, consent version, granted at, withdrawn at).
- Contact preference (student ID, invitations allowed, messages allowed, updated at).
- Invitation response (invitation ID, response, responded at).

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `GET/PATCH /api/v1/profile/me/talent-visibility`
- `GET/PATCH /api/v1/profile/me/contact-preferences`
- `GET /api/v1/talent/invitations/me`
- `POST /api/v1/talent/invitations/{id}/response`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Visibility on and off in search results (TC-13).
- Section-level visibility in summaries.
- Consent withdrawal with an existing saved list.
- Contact blocked by preference.
- Invitation notification and response.
- Access to another student's invitations is denied.
- Consent version and timestamp stored.

### Definition of Done

US-COMP-08 is complete when:

- Visibility, consent, and contact preference controls are implemented.
- Consent and visibility are enforced in every company view.
- Invitations can be received and answered.
- Required APIs are functional and tested.
- Required database structures are implemented.
- Frontend and Backend are integrated.
- Responsive, accessible, and RTL-ready layout is verified.
- Unit, integration, privacy, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 11 -->
## 6. US-REC-02: Explainable Recommendations: Projects, Resources, Assessments & Roles

### Story Metadata

- **Story ID:** US-REC-02
- **Primary Actor:** Student
- **Requirements:** REC-01, REC-02, REC-03, BR-REC-01, BR-REC-02, BR-REC-05, BR-REC-06, MATCH-03, ROAD-12, CAR-06, ADL-11, ADL-12, ADL-13, NFR-XFA-01, NFR-USA-07, NFR-INT-04, UC-05, UC-06, SRS §7.1, SRS §7.1.1 (Career Journey), SRS Table 43 (Recommendation), SRS Table 58, TC-08, TC-14, SRS §14.3
- **Dependencies:** US-REC-04 (ranking and payload), US-INT-01 (Sprint 2), US-MATCH-01 (Sprint 3), US-CAR-01 (Sprint 2)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As a student, I want to see recommended projects, learning resources, assessments, and career roles with a clear reason for each, so that I understand why it was suggested, what limits the match, and what I should do next.

### Business Rules

- **BR-01:** Recommendations are shown for eligible projects, roadmap actions, learning resources, assessments, and career roles where applicable (REC-02).
- **BR-02:** Every recommendation shows a short explanation: the main matched skills, the gaps it helps with, the relevance to the career goal, and the limiting factors (REC-03, BR-REC-05, ADL-13).
- **BR-03:** A project recommendation also shows unmet requirements and expected growth outcomes (MATCH-03).
- **BR-04:** A resource recommendation shows type, level, estimated effort, target skill, and recommendation reason (ROAD-12).
- **BR-05:** Role suggestions include an explanation and do not replace the student's own choice of career goal (CAR-06). How role and assessment recommendations are generated is to be confirmed with the team (OQ-46).
- **BR-06:** Only eligible items are shown with a rank. Ineligible projects never receive a public recommendation rank (BR-REC-01, ADL-11).
- **BR-07:** A recommendation never grants access or overrides project rules. Applying still goes through the normal eligibility and application rules (BR-REC-02).
- **BR-08:** Unavailable or expired resources and projects are not shown as actionable (BR-REC-06, ROAD-12, NFR-INT-04).
- **BR-09:** Score components and factor breakdown are available for each ranked item, with labels and not by color alone (NFR-XFA-01, NFR-USA-07).
- **BR-10:** The explanation shows the algorithm version and the time the recommendation was calculated (SRS §7.3, TC-14).
- **BR-11:** When nothing is eligible, the list is empty, shows the limiting reasons, and suggests roadmap actions (SRS Table 58, TC-08).
- **BR-12:** If the intelligence service is unavailable, the page shows a safe unavailable state and no invented recommendation (SRS Table 58).

### Main Scenarios

#### Scenario 1: Open Recommendations

1. Student opens Recommendations from the dashboard or the Career Journey.
2. System requests the current recommendations (US-REC-04).
3. System shows tabs for Projects, Resources, Assessments, and Roles.
4. Each item shows its reason and limiting factors.

#### Scenario 2: Open an Explanation

1. Student opens Why this? on a recommendation.
2. System shows matched skills, gaps, goal relevance, constraints, score components, version, and calculation time.
3. For a project, system also shows unmet requirements and expected growth.

#### Scenario 3: No Eligible Projects

1. All projects are closed, full, or ineligible for the student.
2. System shows an empty list with the limiting reasons.
3. System suggests roadmap actions to become eligible.

#### Scenario 4: Resource No Longer Available

1. A recommended resource is marked unavailable.
2. System shows it as not actionable or hides it.
3. System shows an alternative when one exists.

#### Scenario 5: Act on a Recommendation

1. Student opens a recommended project, resource, assessment, or role.
2. System opens the normal workflow (application, resource link, assessment, or career goal selection).
3. The open and apply events are recorded (US-REC-04).

### Acceptance Criteria

- **AC-01:** Students can view recommendations for projects, resources, assessments, and roles where applicable.
- **AC-02:** Every recommendation shows reasons and limiting factors.
- **AC-03:** Project recommendations show unmet requirements and expected growth.
- **AC-04:** Resource recommendations show type, level, effort, target skill, and reason.
- **AC-05:** Score components, algorithm version, and calculation time are displayed (TC-14).
- **AC-06:** Ineligible projects are never ranked.
- **AC-07:** Unavailable or expired items are not actionable.
- **AC-08:** An empty result shows limiting reasons and next actions (TC-08).
- **AC-09:** Service failure shows a safe unavailable state.
- **AC-10:** Score displays have text labels and do not rely on color alone.
- **AC-11:** Role suggestions do not change the selected career goal without the student's action.

### Tasks

#### UI/UX

- Design Recommendations page with Projects, Resources, Assessments, and Roles tabs.
- Design recommendation card with reason and limiting factors.
- Design Why this? explanation panel with score components.
- Design empty, loading, unavailable, and not-actionable states.
- Ensure responsive, accessible, and RTL-ready layout.

#### Frontend

- Build Recommendations page and tabs.
- Build recommendation card and explanation panel.
- Show version and calculation time.
- Handle empty, unavailable, and expired states.
- Link each recommendation to its workflow.
- Send view and open events through the events API (US-REC-04).

#### Backend (Laravel)

- Implement recommendation read endpoint per type.
- Return only eligible, actionable items with explanation fields.
- Return version, configuration version, and calculated time (SRS §7.3).
- Return safe unavailable status on service failure.

#### Data Science / Intelligence (FastAPI)

- Provide resource, assessment, and role recommendation outputs with reasons and limiting factors.
- Reuse the project recommendation output from Sprint 3.
- Return score components for each ranked item.

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `GET /api/v1/recommendations?type=project|resource|assessment|role`
- `GET /api/v1/recommendations/{id}/explanation`
- POST /api/v1/intelligence/project-recommendations (SRS Table 40, existing)

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Explanation fields on every item (TC-14).
- No eligible projects (TC-08).
- Ineligible project not ranked.
- Expired resource not actionable.
- Service timeout handling.
- Labels on score visuals.
- Arabic RTL layout of the page.

### Definition of Done

US-REC-02 is complete when:

- Recommendations page is implemented for all applicable types.
- Every item is explained with reasons, limits, components, and version.
- Ineligible and unavailable items are handled correctly.
- Required APIs are functional and tested.
- Frontend and Backend are integrated.
- Responsive, accessible, and RTL-ready layout is verified.
- Unit, integration, contract, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 15 -->
## 7. US-REC-03: Recommendation Feedback, Hiding & Reporting

### Story Metadata

- **Story ID:** US-REC-03
- **Primary Actor:** Student
- **Requirements:** REC-04, REC-08, MATCH-08, BR-REC-03, BR-REC-08, ADL-14, NFR-XFA-04, NOT-01, SRS §10.8.1 (Table 56), SRS §12.6 (steps 27, 28, and 32), SRS Table 75 (Recommendation statuses)
- **Dependencies:** US-REC-02, US-REC-04 (event recording), US-MATCH-02 (Sprint 3, project decline and hide), US-REC-05 (report review)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As a student, I want to save, hide, rate, and report recommendations, so that the platform knows what was useful to me and so that a wrong or unfair recommendation can be reviewed.

### Business Rules

- **BR-01:** The student can save a recommendation to revisit it (Table 56, Save).
- **BR-02:** The student can hide or decline a recommendation with an optional reason, without blocking other opportunities (MATCH-08, Table 56, Reject / Hide).
- **BR-03:** A hidden or declined item is suppressed for the configured period unless the context materially changes (BR-REC-03). The period and the meaning of a material change are to be confirmed with the team (OQ-48).
- **BR-04:** The student can rate a recommendation. The rating scale is to be confirmed with the team (OQ-45).
- **BR-05:** The student can report a recommendation as unsafe, irrelevant, or unfair (REC-08, NFR-XFA-04).
- **BR-06:** A report records the recommendation identifier, version, reason, and available evidence (SRS §12.6 step 28) and enters the operational review queue with audit metadata (REC-08, US-REC-05).
- **BR-07:** Every feedback action is recorded as a timestamped event linked to the recommendation version (REC-04, ADL-14).
- **BR-08:** Feedback does not change ranking directly. It influences future ranking only through approved, monitored configuration (BR-REC-08).
- **BR-09:** The recommendation status follows the approved dictionary: generated, viewed, clicked, saved, accepted, rejected, hidden, completed, expired (SRS Table 75).
- **BR-10:** When the review of a report is finished, the student is notified where appropriate (SRS §12.6 step 32, NOT-01).
- **BR-11:** Project hide and decline from Sprint 3 (US-MATCH-02) use the same events and are not built twice.

### Main Scenarios

#### Scenario 1: Save a Recommendation

1. Student selects Save on a recommendation.
2. System marks it saved and records the event.
3. Student finds it later under Saved.

#### Scenario 2: Hide with a Reason

1. Student selects Hide or Not for me.
2. System asks for an optional reason.
3. System hides the item and records the event with the reason.
4. The item does not return during the suppression period unless the context changes materially.

#### Scenario 3: Rate a Recommendation

1. Student rates the recommendation.
2. System records the rating with the recommendation version.

#### Scenario 4: Report a Recommendation

1. Student selects Report and chooses unsafe, irrelevant, or unfair.
2. Student adds an optional comment.
3. System records the decision identifier, version, reason, and evidence.
4. The report enters the review queue (US-REC-05).
5. Student sees that the report was received.

#### Scenario 5: Report Outcome

1. The reviewer closes the report (US-REC-05).
2. Student receives an in-app notification with the outcome where appropriate.

### Acceptance Criteria

- **AC-01:** Students can save, hide or decline, rate, and report a recommendation.
- **AC-02:** Hide and decline accept an optional reason.
- **AC-03:** Hidden items are suppressed for the configured period.
- **AC-04:** Every action creates a timestamped event linked to the recommendation version.
- **AC-05:** Reports enter the review queue with version, reason, and audit metadata.
- **AC-06:** Recommendation statuses use only the values in SRS Table 75.
- **AC-07:** Feedback does not change ranking outside approved configuration.
- **AC-08:** Students can view their saved and hidden recommendations and restore a hidden item.
- **AC-09:** Report outcomes are notified where appropriate.

### Tasks

#### UI/UX

- Design Save, Hide, Rate, and Report actions on the recommendation card.
- Design hide reason and report dialogs.
- Design Saved and Hidden lists.
- Design report received confirmation.

#### Frontend

- Build feedback actions and dialogs.
- Build Saved and Hidden lists with restore.
- Send feedback events through the events API.
- Show report confirmation and outcome notification.

#### Backend (Laravel)

- Implement feedback event endpoint (US-REC-04).
- Implement report endpoint that creates a review queue item.
- Apply suppression rules for hidden and declined items.
- Update recommendation status.
- Create notifications for report outcomes.

#### Database

- Store or reference:
- Feedback event (see US-REC-04).
- Recommendation report (recommendation ID, version, reporter, category, comment, evidence reference, status, created at).
- Suppression entry (student ID, item reference, until, reason).

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `POST /api/v1/recommendations/{id}/events`
- `POST /api/v1/recommendations/{id}/reports`
- `GET /api/v1/recommendations/saved`
- `GET /api/v1/recommendations/hidden`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Each feedback event stored with version and timestamp.
- Hidden item suppressed and restored.
- Report enters review queue.
- Duplicate event handling.
- Status values limited to SRS Table 75.
- A student cannot read another student's feedback.

### Definition of Done

US-REC-03 is complete when:

- Save, hide, rate, and report work on every recommendation type.
- Events and reports are recorded with version and audit data.
- Suppression is applied.
- Required APIs are functional and tested.
- Required database structures are implemented.
- Frontend and Backend are integrated.
- Responsive, accessible, and RTL-ready layout is verified.
- Unit, integration, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 19 -->
## 8. US-COMP-05: Consent-Aware Talent Search & Candidate Ranking

### Story Metadata

- **Story ID:** US-COMP-05
- **Primary Actor:** Company Representative
- **Requirements:** COMP-01, COMP-02, PROF-04, PORT-03, BR-PORT-06, ADL-08, ADL-16, ADL-17, AUTH-11, NFR-XFA-01, NFR-XFA-03, NFR-SEC-04, NFR-SEC-07, NFR-PERF-03, NFR-PERF-06, UC-12 (preconditions, steps 1 to 3, and alternative flows), SRS Table 52 (Readiness bands), SRS Table 68 (Fairness controls), TC-13
- **Dependencies:** US-COMP-03 (Sprint 4, dashboard), US-COMP-08 (talent visibility), US-PORT-01 and US-PORT-03 (Sprint 5, record), US-EVA-08 (Sprint 5, finalized evaluations), US-ADM-01 (organization verification), US-INT-01 (Sprint 2, readiness)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As an authorized company representative, I want to search consented candidates using job-relevant filters and see them ranked by demonstrated evidence with a clear rationale, so that I can find suitable talent based on verified capability rather than self-declared qualifications alone.

### Changes from the Sprint 4 Version

- Sprint 4 OQ-19 is resolved: project experience and evaluation summaries now come from the Sprint 5 professional record and finalized evaluations.
- Visibility and consent come from the new student controls in US-COMP-08.
- The organization must be verified by an administrator before searching (AUTH-11, US-ADM-01).
- The Sprint changes from Sprint 5 to Sprint 6. The user story and the rest of the content stay the same.

### Business Rules

- **BR-01:** Only authenticated representatives of a verified organization with active talent-discovery permission can search candidates (UC-12 precondition, AUTH-11). How the permission is granted is still open (Sprint 4 OQ-17).
- **BR-02:** Search excludes non-consented and inaccessible candidates (COMP-01, TC-13).
- **BR-03:** Talent discovery respects current consent and visibility even when the record was previously public (BR-PORT-06, US-COMP-08).
- **BR-04:** Private professional-record items are omitted from company views (PORT-03).
- **BR-05:** Consent and visibility filtering is applied by the backend before ranking.
- **BR-06:** Candidate ranking relies on job-relevant evidence and configured criteria (COMP-02). The criteria and weights are still to be defined by the Data Science team (Sprint 4 OQ-15).
- **BR-07: Protected attributes do not reduce rank (COMP-02, ADL-16, NFR-** **XFA-03). Location, educational background, and language filters are** **reviewed for proxy effects (SRS Table 68).**
- **BR-08:** Ranking criteria and weights are versioned configuration (ADL-08).
- **BR-09:** Identical input and configuration return the same ranking (ADL-17).
- **BR-10:** The ranking rationale is available for every ranked candidate (COMP-02, NFR-XFA-01).
- **BR-11:** Only purpose-relevant fields are returned (NFR-SEC-07).
- **BR-12:** If no candidate matches, the system suggests permitted filter adjustments without exposing hidden candidates (UC-12).
- **BR-13:** Search results are paginated with a configurable maximum page size (NFR-PERF-03).
- **BR-14:** Search queries avoid unbounded scans (NFR-PERF-06).
- **BR-15:** Search events are recorded for audit and abuse monitoring (UC-12, step 7).
- **BR-16:** Project evidence and evaluation summaries come from Sprint 5 finalized evaluations and verified record items (AS-16).

### Main Scenarios

#### Scenario 1: Search Candidates

1. Representative opens Talent Search from the dashboard or navigation.
2. Representative defines job-relevant filters: role, verified skills, readiness band, project experience, location, language, and availability (COMP-01).
3. Backend validates role, organization status, and talent-discovery permission.
4. Backend applies organization scope, consent, visibility, and access rules.
5. Backend ranks the permitted candidates according to the configured criteria.
6. System displays ranked candidates with readiness band, verified skills, project evidence, evaluation summaries, data freshness, and rationale.

#### Scenario 2: Candidate Without Company Visibility

If a candidate has turned company visibility off:

- The candidate is excluded from all results.
- The candidate is not counted or revealed in any form.

#### Scenario 3: No Results

1. No permitted candidate matches the filters.
2. System displays an empty state.
3. System suggests permitted filter adjustments.
4. Hidden candidates are not exposed.

#### Scenario 4: View Ranking Rationale

1. Representative opens the rationale of a ranked candidate.
2. System shows the job-relevant evidence that contributed to the rank.
3. System shows missing-data limitations where applicable.

### Acceptance Criteria

- **AC-01:** Authorized representatives of a verified organization can open Talent Search.
- **AC-02:** Candidates can be filtered by role, verified skills, readiness band, project experience, location, language, and availability.
- **AC-03:** Non-consented and inaccessible candidates are excluded (TC-13).
- **AC-04:** Private items are not returned in results.
- **AC-05:** Results are ranked by job-relevant evidence and configured criteria.
- **AC-06:** Protected attributes do not reduce rank.
- **AC-07:** A ranking rationale is available for every ranked candidate.
- **AC-08:** Identical input and configuration return the same ranking.
- **AC-09:** No-result searches suggest permitted filter adjustments without exposing hidden candidates.
- **AC-10:** Results are paginated.
- **AC-11:** Search events are audited.
- **AC-12:** Talent Search appears in the Company Dashboard Quick Links.
- **AC-13:** Project experience and evaluation summaries show Sprint 5 verified data, and fields with no data show not available.

### Tasks

#### UI/UX

- Design Talent Search screen.
- Design filter panel.
- Design candidate result card.
- Design ranking rationale view.
- Design data freshness and missing-data indicators.
- Design no-result state with filter suggestions.
- Design loading and error states.
- Ensure responsive, accessible, and RTL-ready interaction.

#### Frontend

- Build Talent Search screen.
- Build filter panel.
- Build candidate result list with pagination.
- Build ranking rationale view.
- Display data freshness and limitations.
- Implement no-result state.
- Add Talent Search to dashboard Quick Links and navigation.
- Handle validation, permission, and error responses.

#### Backend (Laravel)

- Implement talent search endpoint.
- Validate company role, organization verification, and talent-discovery permission.
- Apply consent, visibility, and access filters before ranking.
- Apply job-relevant filters.
- Read project evidence and evaluation summaries from verified record items (Sprint 5).
- Call the candidate ranking logic with permitted data only.
- Return permitted fields, rationale, and data freshness.
- Implement no-result filter suggestions.
- Apply pagination.
- Record search events for audit and abuse monitoring.

#### Data Science / Data Analysis

- Define job-relevant ranking criteria and default weights.
- Store ranking criteria as versioned configuration.
- Define rationale content for each ranking factor.
- Define fairness test vectors confirming that protected attributes do not reduce rank.
- Review proxy effects of location, educational background, and language.
- Define deterministic test cases for identical input.

#### Database

- Store or reference:
- Talent search event (organization, user, filters, timestamp).
- Ranking configuration version.
- Candidate visibility and consent state used.
- Audit information.
- Indexes for the search filters.

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- GET /api/v1/talent/search (SRS Table 40)

The API must require authentication, enforce company role, organization verification, and talent-discovery permission, exclude non-consented candidates, return permitted fields only, paginate results, and return clear error codes.

#### Testing

- Authorized search.
- Unauthorized search by a learner account and by an unverified organization.
- Each filter.
- Exclusion of candidates with visibility off (TC-13).
- Exclusion of private items.
- Ranking by configured criteria.
- Fairness vectors for protected attributes.
- Deterministic ranking.
- Ranking rationale.
- No-result suggestions.
- Pagination.
- Search audit events.
- Query performance.

### Definition of Done

US-COMP-05 is complete when:

- Talent Search UI is implemented.
- All COMP-01 filters work.
- Consent and visibility are enforced before ranking.
- Ranking follows versioned, job-relevant criteria.
- Protected attributes do not reduce rank.
- Ranking rationale is available.
- No-result handling works without exposing hidden candidates.
- Search events are audited.
- Required APIs are functional and tested.
- Required database structures are implemented.
- Frontend and Backend are integrated.
- Unit, integration, fairness, security, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 24 -->
## 9. US-COMP-06: Candidate Evidence Summary & Side-by-Side Comparison

### Story Metadata

- **Story ID:** US-COMP-06
- **Primary Actor:** Company Representative
- **Requirements:** COMP-03, COMP-07, PORT-02, PORT-03, PORT-05, BR-PORT-01, BR-PORT-03, BR-PORT-06, NFR-XFA-03, NFR-SEC-07, UC-12 (steps 4 and 5 and alternative flows), SRS §2.4.2 (no automatic hiring decisions), TC-24
- **Dependencies:** US-COMP-05, US-PORT-01 (Sprint 5, verification states and contribution evidence)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As an authorized company representative, I want to open a candidate's evidence summary and compare selected candidates side by side using the same job-relevant fields, so that I can review demonstrated performance fairly without accessing private assessment records.

### Changes from the Sprint 4 Version

- Verification states and team contribution evidence now come from the Sprint 5 professional record (US-PORT-01).
- The Sprint changes from Sprint 5 to Sprint 6. The user story and the rest of the content stay the same.

### Business Rules

- **BR-01:** Company users view an evidence summary without unrestricted access to private assessment records (COMP-03).
- **BR-02:** Only permitted fields and references are shown (COMP-03, NFR-SEC-07).
- **BR-03:** Each evidence item shows its verification state; unverified self-declarations are visually distinct from verified outcomes (PORT-02, BR-PORT-01).
- **BR-04:** Private items are omitted (PORT-03).
- **BR-05:** Team projects show the candidate's role and individual contribution evidence and do not imply ownership of work not attributed to the candidate (PORT-05, BR-PORT-03).
- **BR-06:** Current consent and visibility are re-checked when the summary or comparison is opened (BR-PORT-06).
- **BR-07:** Comparison uses the same job-relevant fields and the same evidence period for all selected candidates (COMP-07).
- **BR-08:** Comparison excludes hidden fields and identifies missing evidence (COMP-07).
- **BR-09:** Comparison states that it supports human review and is not an automated hiring decision (COMP-07, UC-12, SRS §2.4.2).
- **BR-10:** A candidate who is hidden is not disclosed in the comparison (TC-24).
- **BR-11:** The maximum number of candidates in one comparison is to be confirmed with the team (OQ-50).

### Main Scenarios

#### Scenario 1: Open Evidence Summary

1. Representative selects a candidate from the search results.
2. Backend re-checks consent, visibility, and access.
3. System displays verified skills, project evidence, evaluation summaries, verification states, and limitations.

#### Scenario 2: Compare Candidates

1. Representative selects candidates for comparison.
2. Representative opens Compare.
3. Backend validates that all selected candidates are permitted.
4. System displays the candidates side by side using the same fields and evidence period.
5. System identifies missing evidence for each candidate.
6. System displays the human-review notice.

#### Scenario 3: Hidden Candidate in Comparison

If a selected candidate has become hidden:

- The candidate is removed from the comparison.
- No data about the hidden candidate is disclosed.

### Acceptance Criteria

- **AC-01:** Representatives can open a candidate evidence summary.
- **AC-02:** Only permitted fields and references are shown.
- **AC-03:** Verified and unverified items are visually distinct and labeled.
- **AC-04:** Team project items show the candidate's role and individual contribution.
- **AC-05:** Representatives can compare selected candidates side by side.
- **AC-06:** Comparison uses the same fields and evidence period for all candidates.
- **AC-07:** Missing evidence is identified.
- **AC-08:** Hidden candidates and hidden fields are not disclosed (TC-24).
- **AC-09:** The human-review notice is displayed in the comparison.

### Tasks

#### UI/UX

- Design Candidate Evidence Summary screen.
- Design verification-state labels.
- Design team contribution display.
- Design candidate selection for comparison.
- Design Side-by-Side Comparison screen.
- Design missing-evidence indicators.
- Design human-review notice.

#### Frontend

- Build Candidate Evidence Summary.
- Display verification states and limitations.
- Build candidate selection for comparison.
- Build Side-by-Side Comparison.
- Display missing evidence.
- Display human-review notice.
- Handle removed or hidden candidates.

#### Backend (Laravel)

- Implement evidence summary endpoint returning permitted fields only.
- Re-check consent and visibility on every request.
- Return verification state and contribution evidence from the professional record.
- Implement comparison endpoint with a common field set and evidence period.
- Identify missing evidence.
- Exclude hidden candidates and fields.
- Record view and comparison events for audit.

#### Database

- Store or reference:
- Evidence summary view event.
- Comparison event (organization, user, candidate references, evidence period, timestamp).
- Audit information.

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `GET /api/v1/talent/candidates/{id}/summary`
- `POST /api/v1/talent/compare`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Evidence summary with permitted fields.
- Private assessment records excluded.
- Verified versus unverified labels.
- Team contribution display.
- Comparison with two consented candidates.
- Comparison with one hidden candidate (TC-24).
- Same field set and evidence period.
- Missing evidence.
- Human-review notice.
- Audit events.

### Definition of Done

US-COMP-06 is complete when:

- Evidence Summary and Comparison screens are implemented.
- Only permitted fields are exposed.
- Verification states and contribution evidence are shown correctly.
- Comparison uses a common field set and evidence period.
- Hidden candidates and fields are not disclosed.
- Human-review notice is displayed.
- Required APIs are functional and tested.
- Frontend and Backend are integrated.
- Unit, integration, privacy, security, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 28 -->
## 10. US-COMP-07: Candidate Shortlists, Internal Notes, Contact & Funnel Analytics

### Story Metadata

- **Story ID:** US-COMP-07
- **Primary Actor:** Company Representative
- **Requirements:** COMP-04, COMP-05, COMP-06, BR-PORT-06, NOT-01, NOT-03, NFR-SEC-06, NFR-PERF-06, UC-12 (steps 6 and 7 and alternative flows), SRS Table 75 (Application statuses)
- **Dependencies:** US-COMP-05, US-COMP-06, US-COMP-08 (contact preferences and invitation response), US-COMP-03 (Sprint 4, dashboard)
- **Priority:** Medium
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As an authorized company representative, I want to save candidate lists with internal notes, contact or invite candidates within consent and rate limits, and see aggregate project and candidate funnels, so that my organization can follow up on suitable talent in an auditable way.

### Changes from the Sprint 4 Version

- COMP-06 asks for project and candidate funnels. Sprint 4 covered the candidate funnel only, so the project funnel is added here and the title now ends with Funnel Analytics.
- Contact now also checks the student's contact preferences, and invitation responses come from US-COMP-08.
- The Sprint changes from Sprint 5 to Sprint 6.

### Business Rules

- **BR-01:** Saved candidate lists and internal notes are organization-scoped and auditable (COMP-04).
- **BR-02:** Internal notes are visible only within the organization and are not visible to candidates.
- **BR-03:** Contact or invitation actions follow consent, rate-limit, and anti-abuse rules (COMP-05). The values are to be confirmed with the team (OQ-42).
- **BR-04:** Unauthorized or excessive contact actions are rejected and may be flagged (COMP-05).
- **BR-05:** Contact is blocked when consent, rate-limit, verification, or anti-abuse rules are not satisfied (UC-12).
- **BR-06:** Contact uses in-platform invitations or messages (UC-12, step 6), checked against the student's contact preferences (US-COMP-08).
- **BR-07:** Contact events are recorded for audit and abuse monitoring (UC-12, step 7; NFR-SEC-06).
- **BR-08:** Candidates receive one in-app notification for each invitation (NOT-01, NOT-03).
- **BR-09:** Candidates who withdraw consent are no longer contactable and are hidden from saved lists (BR-PORT-06).
- **BR-10:** Project and candidate funnel analytics on the Company Dashboard are aggregate and do not expose unrelated personal data (COMP-06).
- **BR-11:** Funnel stages follow AS-18 until the team confirms them (OQ-51).

### Main Scenarios

#### Scenario 1: Save a Candidate List

1. Representative selects candidates from search results or comparison.
2. Representative saves them to a new or existing list.
3. System stores the list within the organization.

#### Scenario 2: Add an Internal Note

1. Representative opens a saved candidate.
2. Representative adds an internal note.
3. System stores the note with author and timestamp.

#### Scenario 3: Send an Invitation or Message

1. Representative selects Invite or Message.
2. Backend validates consent, contact preferences, rate limits, organization verification, and anti-abuse rules.
3. System sends the in-platform invitation or message.
4. Candidate receives an in-app notification.
5. The contact event is recorded.

#### Scenario 4: Contact Blocked

If consent, rate-limit, verification, or anti-abuse rules are not satisfied:

- The system blocks the contact.
- The system displays the reason that can be shared.
- Excessive attempts may be flagged for review.

#### Scenario 5: View Funnels

1. Representative opens the Company Dashboard.
2. System displays aggregate project funnel figures per project and candidate funnel figures (saved, contacted, responded).
3. No individual personal data appears in the widgets.

### Acceptance Criteria

- **AC-01:** Representatives can create, rename, and delete saved candidate lists.
- **AC-02:** Saved lists and notes are visible only within the organization.
- **AC-03:** Internal notes store author and timestamp.
- **AC-04:** Invitations and messages are sent only when consent, preferences, and rate-limit rules are satisfied.
- **AC-05:** Blocked contact attempts are rejected and may be flagged.
- **AC-06:** Candidates receive in-app notifications for invitations.
- **AC-07:** Contact events are audited.
- **AC-08:** Candidates who withdraw consent are hidden from lists and cannot be contacted.
- **AC-09:** Aggregate project and candidate funnel analytics are displayed on the Company Dashboard.
- **AC-10:** Candidate responses (US-COMP-08) appear in the candidate funnel.

### Tasks

#### UI/UX

- Design Saved Lists screen.
- Design add-to-list interaction.
- Design internal notes component.
- Design Invite / Message dialog.
- Design contact-blocked state.
- Design project and candidate funnel widgets for the Company Dashboard.

#### Frontend

- Build Saved Lists screen.
- Implement add-to-list.
- Build internal notes.
- Build Invite / Message dialog.
- Display contact-blocked reasons.
- Build funnel widgets on the Company Dashboard.

#### Backend (Laravel)

- Implement saved list endpoints.
- Implement internal note endpoints.
- Enforce organization scope.
- Implement contact/invitation endpoint.
- Validate consent, contact preferences, rate limits, organization verification, and anti-abuse rules.
- Flag excessive attempts.
- Trigger candidate notifications.
- Record contact events.
- Hide candidates who withdraw consent.
- Aggregate project and candidate funnel figures.

#### Database

- Store:
- Saved list ID, organization ID, name, created by.
- Saved list items (candidate reference, added by, timestamp).
- Internal notes (candidate reference, organization ID, author, note, timestamp).
- Contact events (sender, candidate, type, status, timestamp).
- Rate-limit counters.
- Abuse flags.
- Audit information.

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `POST /api/v1/talent/lists`
- `POST /api/v1/talent/lists/{id}/candidates`
- `POST /api/v1/talent/candidates/{id}/notes`
- `POST /api/v1/talent/candidates/{id}/contact`
- `GET /api/v1/company/analytics/funnel`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Create, rename, and delete saved lists.
- Add candidates to lists.
- Internal notes visibility.
- Cross-organization access to lists and notes.
- Successful invitation.
- Contact blocked by consent and by preference.
- Contact blocked by rate limit.
- Abuse flagging.
- Candidate notification without duplicates.
- Consent withdrawal handling.
- Funnel aggregates.
- Audit events.

### Definition of Done

US-COMP-07 is complete when:

- Saved lists and internal notes are implemented and organization-scoped.
- Contact and invitations follow consent, preference, rate-limit, and anti-abuse rules.
- Candidates are notified.
- Contact events are audited.
- Consent withdrawal is respected.
- Project and candidate funnel analytics are displayed.
- Required APIs are functional and tested.
- Required database structures are implemented.
- Frontend and Backend are integrated.
- Unit, integration, security, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 33 -->
## 11. US-ADM-01: Organization Verification, Project Moderation & Account Restrictions

### Story Metadata

- **Story ID:** US-ADM-01
- **Primary Actor:** Administrator
- **Requirements:** AUTH-07, AUTH-11, PROF-10, PRJ-03, ADM-01, ADM-03, NOT-01, NFR-SEC-04, NFR-SEC-06, UC-07 (step 5 and alternative flows), SRS Table 75 (Account and Project statuses), TC-19, SRS §14.3
- **Dependencies:** Sprint 1 company registration, US-PRJ-01 (Sprint 4, project submission), US-COMP-07 (abuse flags)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As an administrator, I want to verify company organizations, moderate submitted projects, and restrict accounts when needed, so that only approved organizations and compliant projects operate on the platform.

### Business Rules

- **BR-01: Company organization accounts remain restricted until an** **authorized administrator approves or rejects the organization verification** **request (AUTH-11, SRS §14.3, TC-19).**
- **BR-02:** The decision stores verification status, decision reason, verified_at, and verified_by, and access changes immediately (AUTH-11, TC-19).
- **BR-03:** Organization profiles expose their verification status where an organization review is required (PROF-10).
- **BR-04:** Projects pass moderation or owner approval according to configuration before public listing, and approval status and reviewer metadata are recorded (PRJ-03). Which projects need moderation is still open (Sprint 4 OQ-02, OD-05).
- **BR-05:** A moderator approves, rejects, or requests changes; a rejected project returns to a revisable state with a reason (UC-07).
- **BR-06:** Administrators review flagged projects, files, and abuse reports, including excessive contact flags from talent discovery (ADM-03, US-COMP-07). Review outcomes include reason, actor, timestamp, and notification (ADM-03).
- **BR-07:** Administrators can suspend, reactivate, or deactivate accounts with a reason and audit metadata (AUTH-07, ADM-01).
- **BR-08:** Status values come from SRS Table 75 (Account and Project).
- **BR-09:** Every administrative action is permission-checked and audited (ADM-01, NFR-SEC-06).
- **BR-10:** Sprint 4 OQ-05 noted that these administrator actions were not planned in any sprint. They are planned here because SRS §14.3 makes organization verification a release condition. If the team already built part of this during integration, that part becomes verification only.
- **BR-11:** The verification criteria are to be confirmed with the team (OQ-57).

### Main Scenarios

#### Scenario 1: Approve an Organization

1. Administrator opens Organization Verification.
2. Administrator opens a pending request and reviews the submitted information.
3. Administrator approves with a note.
4. System records verified_at and verified_by and lifts the restriction at once.
5. The organization receives a notification.

#### Scenario 2: Reject an Organization

1. Administrator rejects with a reason.
2. System records the decision.
3. The account stays restricted and the organization sees the reason.

#### Scenario 3: Restricted Access Before Verification

1. A company account with verified email is pending review.
2. The company calls a protected project API.
3. Access is denied until approval (TC-19).

#### Scenario 4: Moderate a Project

1. A company submits a project for approval.
2. Moderator opens the project queue.
3. Moderator approves, rejects, or requests changes with a reason.
4. The owner is notified and the project moves to the matching status.

#### Scenario 5: Restrict an Account

1. Administrator opens a user or organization.
2. Administrator suspends or deactivates with a reason.
3. Access is blocked as configured and the action is audited.
4. Administrator can reactivate later with a reason.

### Acceptance Criteria

- **AC-01: Pending organizations cannot use protected company APIs (TC-19).**
- **AC-02:** Administrators can approve or reject organizations with a reason.
- **AC-03:** verified_at and verified_by are stored and access changes immediately.
- **AC-04:** Projects requiring moderation cannot be listed before approval.
- **AC-05:** Moderators can approve, reject, or request changes with a reason.
- **AC-06:** Flagged items and abuse reports can be reviewed with reason, actor, timestamp, and notification.
- **AC-07:** Accounts can be suspended, reactivated, and deactivated with a reason.
- **AC-08:** All actions are permission-checked and audited.

### Tasks

#### UI/UX

- Design admin Organization Verification queue and detail.
- Design Project Moderation queue and decision dialog.
- Design Flags & Reports queue.
- Design account restriction dialog.
- Design restricted-account message for organizations.

#### Frontend

- Build the admin queues and decision dialogs.
- Build restricted-account state on the company side.
- Handle permission errors.

#### Backend (Laravel)

- Implement verification request and decision endpoints.
- Enforce restriction middleware for unverified organizations.
- Implement project moderation endpoints and status transitions.
- Implement flag and report review endpoints.
- Implement account status change endpoints.
- Create notifications and audit events.

#### Database

- Store or reference:
- Organization verification (organization ID, status, submitted at, decided by, decided at, reason).
- Project moderation decision (project ID, decision, reason, moderator, timestamp).
- Account status change (user ID, from, to, reason, actor, timestamp).

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `GET /api/v1/admin/organizations/pending`
- `POST /api/v1/admin/organizations/{id}/decision`
- `POST /api/v1/admin/projects/{id}/moderation`
- `GET /api/v1/admin/flags`
- `POST /api/v1/admin/users/{id}/status`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- TC-19 organization verification restriction.
- Approve and reject flows with audit.
- Project moderation transitions.
- Flag review.
- Account suspension blocks access.
- Non-admin access denied (TC-02).

### Definition of Done

US-ADM-01 is complete when:

- Organization verification, project moderation, flag review, and account restriction are implemented.
- TC-19 passes.
- Required APIs are functional and tested.
- Required database structures are implemented.
- Frontend and Backend are integrated.
- Unit, integration, security, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 37 -->
## 12. US-ADM-02: Audit Search, Operational Dashboards & Administrative Exports

### Story Metadata

- **Story ID:** US-ADM-02
- **Primary Actor:** Administrator
- **Requirements:** ADM-04, ADM-06, ADM-07, NFR-SEC-06, NFR-PERF-04, NFR-INT-03, NFR-USA-07, SRS Table 40 (GET /api/v1/admin/audit), SRS Table 67 (Audit), SRS Table 9 (View audit logs), SRS §12.2 (Privacy-preserving analytics), SRS §9.5
- **Dependencies:** US-ADM-01, US-REC-05 (recommendation performance metrics), US-REL-04 (monitoring data)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As an administrator, I want to search audit logs, see operational dashboards, and run purpose-limited exports, so that I can operate the platform, investigate issues, and report on it safely.

### Business Rules

- **BR-01:** Audit logs are searchable for security, configuration, decision, and workflow events, and authorized users can filter by actor, entity, action, and date (ADM-04).
- **BR-02:** Audit records cover material access, workflow, evaluation, configuration, export, moderation, and security events (SRS Table 67), and are protected for integrity and access (NFR-SEC-06).
- **BR-03: Other roles see only their own scope of audit events: own relevant** **events for students, own organization for companies, and own actions for** **reviewers.**
- **BR-04:** Operational dashboards show usage, project funnel, readiness distribution, recommendation performance, and data quality (ADM-06).
- **BR-05:** Dashboard metrics are aggregated and access-controlled (ADM-06, SRS §12.2).
- **BR-06:** Administrative exports are purpose-limited, access-controlled, and logged. Each export record includes requester, purpose, filters, time, and file retention metadata (ADM-07).
- **BR-07:** Large exports run as background jobs (NFR-PERF-04) and use common formats (NFR-INT-03). Formats are to be confirmed with the team (OQ-56).
- **BR-08:** Charts have labels and text values (NFR-USA-07).

### Main Scenarios

#### Scenario 1: Search the Audit Log

1. Administrator opens Audit Log.
2. Administrator filters by actor, entity, action, and date.
3. System returns paginated audit events.
4. Administrator opens an event to see before and after references, purpose, request, and environment.

#### Scenario 2: View Operational Dashboards

1. Administrator opens Dashboards.
2. System shows usage, project funnel, readiness distribution, recommendation performance, and data quality.
3. Administrator changes the period.

#### Scenario 3: Run an Export

1. Administrator selects Export, the data set, filters, and a purpose.
2. System checks permission and runs the export as a job.
3. The export record is stored and the file expires by configuration.

### Acceptance Criteria

- **AC-01:** Audit logs can be filtered by actor, entity, action, and date.
- **AC-02:** Audit access follows the role scopes in SRS Table 9.
- **AC-03:** Operational dashboards show the five ADM-06 areas with aggregated data.
- **AC-04:** Exports store requester, purpose, filters, time, and retention.
- **AC-05:** Large exports run in the background.
- **AC-06:** Dashboards and exports are permission-checked.

### Tasks

#### UI/UX

- Design Audit Log search with filters.
- Design operational dashboard.
- Design export dialog and history.

#### Frontend

- Build Audit Log page.
- Build dashboard widgets with labels.
- Build export dialog and history.

#### Backend (Laravel)

- Implement audit search endpoint with scope rules and pagination.
- Implement dashboard metric endpoints.
- Implement admin export jobs and records.

#### Data Science / Data Analysis

- Define readiness distribution, recommendation performance, and data quality metrics (SRS Table 45).

#### Database

- Store or reference:
- Indexes on audit event actor, entity, action, and time.
- Admin export record (requester, purpose, filters, format, status, file reference, created at, expires at).

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- GET /api/v1/admin/audit (SRS Table 40)
- `GET /api/v1/admin/dashboards/{name}`
- `POST /api/v1/admin/exports`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Audit filters and scope per role.
- Audit integrity (no edit or delete through the API).
- Dashboard aggregates.
- Export audit and retention.
- Non-admin access denied.

### Definition of Done

US-ADM-02 is complete when:

- Audit search, dashboards, and exports are implemented.
- Role scopes are enforced.
- Required APIs are functional and tested.
- Required database structures and indexes are implemented.
- Frontend and Backend are integrated.
- Unit, integration, security, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 40 -->
## 13. US-REC-05: Recommendation Governance, Report Review & Quality Monitoring

### Story Metadata

- **Story ID:** US-REC-05
- **Primary Actor:** Administrator / Data Team (Authorized Expert)
- **Requirements:** REC-06, REC-08, BR-REC-07, BR-REC-08, ADM-03, ADM-05, ADM-06, ADM-08, ADL-15, ADL-18, ADL-20, NFR-XFA-05, NFR-XFA-06, SRS §9.5, SRS §12.3 (Table 68), SRS §12.4 (steps 19 to 26, Table 69), SRS §12.6 (steps 29 to 32), SRS Table 82 (R-05, R-06), OD-12
- **Dependencies:** US-REC-03 (reports), US-REC-04 (configuration and events), US-ADM-02 (dashboards)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As an administrator or authorized member of the data team, I want to review recommendation reports, control the recommendation configuration and feature flags, and monitor recommendation quality, so that recommendations stay fair, explainable, and safe after release.

### Business Rules

- **BR-01:** Recommendation reports enter an operational review queue with audit metadata (REC-08).
- **BR-02:** The reviewer verifies data, configuration, access, and calculation reproducibility (SRS §12.6 step 29).
- **BR-03:** The reviewer classifies the issue as data error, configuration error, software defect, misunderstanding, abuse, or no issue (SRS §12.6 step 30).
- **BR-04:** Corrective action may repair data, supersede a decision, roll back configuration, update the explanation, or reject the report with a reason (SRS §12.6 step 31). Review outcomes include reason, actor, timestamp, and notification (ADM-03).
- **BR-05:** Affected users are notified where appropriate, and material systemic issues enter risk and release review (SRS §12.6 step 32).
- **BR-06:** Recommendation weights, Top-N, diversity, and suppression settings are versioned configuration that is validated before activation (SRS §12.4, ADL-18).
- **BR-07:** Configuration changes identify actor, reason, effective date, version, and rollback state (NFR-XFA-06).
- **BR-08:** A defective configuration version can be rolled back or deactivated; new decisions stop using it while historical records remain reproducible (ADM-05).
- **BR-09:** Collaborative signals stay disabled. The feature flag is off by default and cannot be enabled without approval metadata (REC-06, ADL-15, BR-REC-07, ADM-08). The minimum data threshold and approval process are SRS Open Decision OD-12.
- **BR-10:** Feature flags are environment-aware and changes are audited (ADM-08).
- **BR-11:** Feedback changes ranking only through an approved, monitored configuration change (BR-REC-08).
- **BR-12:** Quality monitoring measures drift, missing data, recommendation performance, and outcome improvement (ADL-20), plus score distributions, recommendation exposure, completion outcomes, and error rates by approved non-identifying segments (NFR-XFA-05). The segments are to be confirmed with the team (OQ-58).
- **BR-13:** Recommendation feedback used for analytics is anonymized or pseudonymized where feasible (SRS §9.5).
- **BR-14:** Governance records follow SRS Table 69: Algorithm Version, Configuration Version, Validation Report, Deployment Record, and Monitoring Record.
- **BR-15:** Who reviews reports and the target response time are to be confirmed with the team (OQ-59).

### Main Scenarios

#### Scenario 1: Review a Report

1. Reviewer opens the Recommendation Reports queue.
2. Reviewer opens a report with decision ID, version, reason, and evidence.
3. Reviewer checks data, configuration, access, and reproducibility.
4. Reviewer classifies the issue and records the corrective action.
5. System notifies the student where appropriate and audits the decision.

#### Scenario 2: Change Recommendation Configuration

1. Authorized expert creates a new configuration version.
2. System validates weights, Top-N, and rules.
3. Expert records the validation report and approval.
4. Configuration is activated with an effective date through a controlled flag or release.

#### Scenario 3: Roll Back a Defective Version

1. Monitoring or a report shows a defective version.
2. Administrator deactivates it and reactivates the previous version.
3. New recommendations use the previous version; past results stay reproducible.

#### Scenario 4: Collaborative Signal Request

If someone tries to enable collaborative signals:

- The flag stays off unless approval metadata is present.
- The attempt is audited.

#### Scenario 5: Monitor Quality

1. Data team opens Recommendation Quality on the dashboard (US-ADM-02).
2. System shows exposure, click, save, apply, completion, rating, and outcome figures, drift, and missing data.
3. Data team records a Monitoring Record with actions taken.

### Acceptance Criteria

- **AC-01:** Reports appear in a review queue with version, reason, and evidence.
- **AC-02:** Reviewers can classify issues and record corrective actions.
- **AC-03:** Students are notified of outcomes where appropriate.
- **AC-04:** Configuration versions are validated before activation.
- **AC-05:** Configuration changes store actor, reason, effective date, version, and rollback state.
- **AC-06:** Defective versions can be rolled back without losing historical reproducibility.
- **AC-07:** The collaborative-signal flag is off by default and requires approval metadata.
- **AC-08:** Quality monitoring shows the ADL-20 and NFR-XFA-05 metrics by approved segments.
- **AC-09:** Analytics data from feedback is anonymized or pseudonymized where feasible.
- **AC-10:** All governance actions are audited.

### Tasks

#### UI/UX

- Design Recommendation Reports queue and review dialog.
- Design configuration version list, compare, and activate screens.
- Design feature flag panel with approval fields.
- Design Recommendation Quality dashboard section.

#### Frontend

- Build reports queue and review dialog.
- Build configuration and flag screens.
- Build quality dashboard section.

#### Backend (Laravel)

- Implement review queue and decision endpoints.
- Implement versioned configuration with validation and activation.
- Implement rollback and deactivation.
- Implement environment-aware feature flags with approval metadata.
- Create audit events and notifications.

#### Data Science / Data Analysis

- Define quality metrics, drift indicators, and review thresholds.
- Prepare the validation report template (SRS Table 69).
- Run fairness and distribution checks (SRS Table 68).

#### Database

- Store or reference:
- Report review (report ID, reviewer, classification, action, reason, timestamp).
- Recommendation configuration version (weights, Top-N, rules, approver, effective date, status).
- Feature flag (name, environment, value, approval reference, changed by, changed at).
- Governance records (SRS Table 69).

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- `GET /api/v1/admin/recommendation-reports`
- `POST /api/v1/admin/recommendation-reports/{id}/review`
- `GET/POST /api/v1/admin/recommendation-config`
- `POST /api/v1/admin/recommendation-config/{id}/activate`
- `PATCH /api/v1/admin/feature-flags/{name}`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Report review and classification.
- Invalid configuration rejected.
- Rollback keeps historical reproducibility (TC-16).
- Collaborative flag cannot be enabled without approval.
- Flag change audit.
- Monitoring figures against test data.

### Definition of Done

US-REC-05 is complete when:

- Report review, configuration control, feature flags, and quality monitoring are implemented.
- Governance records are kept.
- Required APIs are functional and tested.
- Required database structures are implemented.
- Frontend and Backend are integrated.
- Unit, integration, security, and system testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 45 -->
## 14. US-REC-04: Recommendation Ranking, Diversity, Suppression & Feedback Events

### Story Metadata

- **Story ID:** US-REC-04
- **Primary Actor:** System
- **Requirements:** REC-01, REC-02, REC-04, REC-05, REC-06, BR-REC-01, BR-REC-03, BR-REC-04, BR-REC-06, BR-REC-07, BR-REC-08, MATCH-01, MATCH-07, ADL-08, ADL-11, ADL-12, ADL-13, ADL-14, ADL-15, ADL-16, ADL-17, ADL-19, NFR-PERF-02, NFR-REL-03, NFR-REL-06, NFR-XFA-02, NFR-XFA-03, SRS §8.6, SRS §10.8 (steps 11 to 18), SRS §10.8.1 (Table 56), SRS Table 43 (Recommendation, Feedback Event), SRS Table 44 (Duplicates), SRS Table 58, SRS Table 75 (Recommendation statuses), TC-08, TC-09, TC-15, TC-16
- **Dependencies:** US-INT-01 (Sprint 2), US-MATCH-01 (Sprint 3, project ranking), US-CAR-01 (Sprint 2, role data)
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the system, I want to generate, rank, and explain recommendations through one controlled pipeline and record every feedback event against the recommendation version, so that results are eligible, varied, reproducible, and can be measured.

### Business Rules

- **BR-01:** The MVP uses rule-based and content-based methods only; results can be reproduced from the input snapshot and configuration version (REC-01, ADL-17, ADL-19).
- **BR-02:** The pipeline follows SRS §10.8: apply access, policy, status, capacity, prerequisite, and eligibility filters; generate candidates; calculate content match and skill-gap benefit; add collaborative signals only when enabled; apply diversity, freshness, fairness, and safety rules; rank and return the configured Top-N; provide reasons, limiting factors, algorithm version, and score components; record feedback events.
- **BR-03:** Eligibility filters run before ranking (BR-REC-01, MATCH-01, ADL-11).
- **BR-04:** Project ranking balances capability and learning value, and a manageable stretch project can outrank a zero-growth perfect match under configuration (ADL-12, MATCH-07, TC-09).
- **BR-05:** Top-N lists avoid near-duplicate items when alternatives exist (REC-05, BR-REC-04). The Top-N size and diversity rule are to be confirmed with the team (OQ-47).
- **BR-06:** Hidden or declined items are suppressed for the configured period unless the context materially changes (BR-REC-03).
- **BR-07:** Unavailable or expired resources and projects are not returned as actionable; alternatives are selected (BR-REC-06, SRS Table 58).
- **BR-08:** Collaborative signals are disabled; their weight is redistributed according to the active configuration (REC-06, BR-REC-07, ADL-15, SRS §10.8).
- **BR-09:** Protected attributes do not reduce score or rank (ADL-16, NFR-XFA-03).
- **BR-10:** Weights and thresholds are versioned configuration and every result references the configuration version (ADL-08, NFR-XFA-02).
- **BR-11:** Every recommendation stores candidate item, score, factors, reasons, versions, and eligibility state (SRS Table 43).
- **BR-12:** Feedback events (view, click/open, save, apply/accept, reject/hide, complete, rating, post-completion improvement) are timestamped, privacy-controlled, and linked to the recommendation version (REC-04, ADL-14, Table 56).
- **BR-13:** Duplicate events are detected through stable keys, and retries are bounded and idempotent (SRS Table 44, NFR-REL-03).
- **BR-14:** Feedback changes future ranking only through approved, monitored configuration (BR-REC-08).
- **BR-15:** At least 95% of synchronous recommendation requests complete within 3 seconds for supported request sizes (NFR-PERF-02).
- **BR-16:** If the intelligence service fails, the result is a safe unavailable status; nothing is invented and authorization and eligibility are not bypassed (NFR-REL-06, SRS Table 58, TC-15).
- **BR-17:** The recommendation system does not need machine-learning infrastructure to work (SRS §8.6).
- **BR-18:** When data or algorithm versions change, a new decision version is created and prior results are preserved (SRS Table 58).

### Main Scenarios

#### Scenario 1: Generate Recommendations

1. The backend sends a validated snapshot to the intelligence service.
2. The service filters, generates, scores, applies diversity and safety rules, and ranks.
3. The service returns the Top-N with reasons, limits, components, and versions.
4. The backend stores the recommendations and returns the permitted view.

#### Scenario 2: No Eligible Items

1. All candidate projects are closed, full, or ineligible.
2. The service returns an empty result with limiting reasons and suggested roadmap actions (TC-08).

#### Scenario 3: Record a Feedback Event

1. The frontend sends an event (US-REC-02, US-REC-03).
2. The backend validates the event and its idempotency key.
3. The event is stored with recommendation version and timestamp.
4. The recommendation status is updated.

#### Scenario 4: Service Timeout

1. The intelligence service does not answer within the timeout.
2. The backend returns a safe unavailable status.
3. No score is stored or shown (TC-15).

#### Scenario 5: Reproduce a Result

1. A reviewer requests verification mode for a stored recommendation.
2. The service recalculates from the stored snapshot and versions.
3. The output is equivalent or the historical explanation is reconstructed (TC-16).

### Acceptance Criteria

- **AC-01:** Eligibility filters run before ranking for every type.
- **AC-02:** Ranked results include reasons, limits, score components, and versions.
- **AC-03:** Near-duplicates are reduced in the Top-N when alternatives exist.
- **AC-04:** Suppressed items do not return during the suppression period.
- **AC-05:** Expired and unavailable items are not actionable.
- **AC-06:** Collaborative signals are not used.
- **AC-07:** Protected attributes do not reduce rank (fairness vectors).
- **AC-08:** All Table 56 events are stored with version and timestamp, without duplicates.
- **AC-09:** Identical input and configuration return identical results.
- **AC-10:** Service failure returns a safe unavailable status (TC-15).
- **AC-11:** TC-08, TC-09, and TC-16 pass.
- **AC-12:** The 3-second baseline is met in the performance test (NFR-PERF-02).

### Tasks

#### Backend (Laravel)

- Build the recommendation snapshot for each type.
- Call the intelligence service with request ID, versions, and timeout.
- Store recommendations and statuses.
- Implement the events endpoint with idempotency.
- Apply suppression and availability checks.
- Handle safe failure.

#### Data Science / Intelligence (FastAPI)

- Extend ranking to resources, assessments, roadmap actions, and roles.
- Implement diversity, freshness, fairness, and safety rules.
- Implement redistribution of the collaborative weight while disabled.
- Return explanation payloads and score components.
- Implement verification mode for reproducibility.

#### Database

- Store or reference:
- Recommendation (ID, student ID, type, item reference, score, factors, reasons, limits, algorithm version, configuration version, eligibility state, status, generated at).
- Feedback event (ID, recommendation ID, version, event type, reason, rating, idempotency key, timestamp).

#### API

Implement the required capabilities under the existing /api/v1/ convention, including:

- POST /api/v1/intelligence/project-recommendations (SRS Table 40)
- POST /api/v1/intelligence/recommendations (other types)
- `POST /api/v1/recommendations/{id}/events`

Endpoint names are proposed and shall be confirmed during API design.

#### Testing

- Unit tests for each pipeline step, including boundary and invalid input (NFR-MNT-04).
- TC-08, TC-09, TC-15, TC-16.
- Diversity and suppression tests.
- Fairness vectors.
- Contract tests between Laravel and FastAPI.
- Duplicate event tests.
- Load test for NFR-PERF-02.

### Definition of Done

US-REC-04 is complete when:

- The pipeline returns eligible, explained, versioned results for all applicable types.
- Feedback events are recorded without duplicates.
- Reproducibility and safe failure are verified.
- Required APIs and contracts are functional and tested.
- Required database structures are implemented.
- Unit, contract, integration, fairness, and performance testing are completed.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 49 -->
## 15. US-REL-01: Security & Privacy Hardening

### Story Metadata

- **Story ID:** US-REL-01
- **Primary Actor:** Team (Backend, Frontend, QA, DevOps)
- **Requirements:** NFR-SEC-01, NFR-SEC-02, NFR-SEC-03, NFR-SEC-04, NFR-SEC-05, NFR-SEC-06, NFR-SEC-07, NFR-SEC-08, AUTH-12, SRS §7.3, SRS §8.6, SRS §12.1 (Table 67), SRS §12.2, SRS §16.2, SRS Table 82 (R-08, R-16), TC-02, TC-20, SRS §14.3
- **Dependencies:** All functional stories of Sprints 1 to 6
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the SkillSpan team, we want to review and test the whole platform against the SRS security and privacy requirements before release, so that every protected action is enforced by the backend and personal data is exposed only for its purpose.

### Business Rules

- **BR-01:** All production communication uses encrypted transport and approved TLS configuration (NFR-SEC-01).
- **BR-02:** Credentials and secrets are stored with approved secure mechanisms, are never committed to source control, and are rotated by policy (NFR-SEC-02, SRS §8.6).
- **BR-03:** Passwords are processed with an approved adaptive hashing mechanism (NFR-SEC-03).
- **BR-04:** The backend enforces least privilege, RBAC, organization scope, and ownership on every protected resource. The frontend is not a trust boundary (NFR-SEC-04, SRS §7.3, SRS §12.1).
- **BR-05:** The platform is protected against injection, broken access control, unsafe uploads, cross-site scripting, request forgery where relevant, and abuse (NFR-SEC-05).
- **BR-06:** Files follow schema validation, size and type limits, safe filenames, storage isolation, and malware screening where available (SRS Table 67).
- **BR-07:** Sensitive events create audit records with protected integrity and access (NFR-SEC-06).
- **BR-08:** Only purpose-relevant fields cross service boundaries; payloads are inspected (NFR-SEC-07).
- **BR-09:** Consent, visibility, export, deletion, and account-closure rights work according to approved policy (NFR-SEC-08, SRS §12.2).
- **BR-10:** Failed logins beyond the configured threshold are throttled or locked and every attempt is recorded (AUTH-12, TC-20).
- **BR-11:** Security, privacy, data, and fairness risks are reviewed before every production release (SRS §16.2).
- **BR-12:** Whether MFA for administrators is included is to be confirmed with the team (OQ-60).

### Main Scenarios

#### Scenario 1: Direct API Access Test

1. QA calls protected APIs directly with a student, company, reviewer, and admin account.
2. Each call outside the role, organization, or ownership scope is denied with no data disclosed (TC-02).
3. Results are recorded in the authorization matrix report.

#### Scenario 2: Repository and Configuration Scan

1. DevOps runs secret and dependency scans.
2. Any secret in the repository is removed and rotated.
3. Vulnerable dependencies are updated or accepted with a reason.

#### Scenario 3: Upload and Input Test

1. QA uploads files with wrong types, large sizes, and unsafe names.
2. QA sends injection and script payloads to forms and APIs.
3. All are rejected or neutralized.

#### Scenario 4: Privacy Review

1. The team traces data flows for talent search, recommendations, administration, and the assistant.
2. The team inspects payloads for fields that are not needed.
3. Consent withdrawal, export, and account closure are tested end to end.

### Acceptance Criteria

- **AC-01:** Authorization matrix tests pass for all roles and direct API attempts (TC-02).
- **AC-02:** Failed login protection works (TC-20).
- **AC-03:** Security scan and TLS configuration report shows no open critical or high finding.
- **AC-04:** No secrets are in the repository.
- **AC-05:** Upload, injection, and XSS tests pass.
- **AC-06:** Sensitive events are audited and the audit log cannot be edited through the API.
- **AC-07:** Payload inspection shows only purpose-relevant fields across services.
- **AC-08:** Consent, export, deletion, and account-closure flows pass acceptance tests.
- **AC-09:** The pre-release security and privacy risk review is recorded.

### Tasks

#### Backend (Laravel)

- Review every route for authentication, role, organization, and ownership checks.
- Add missing policy checks and tests.
- Review upload validation and storage isolation.
- Review rate limits on login, contact, and export endpoints.
- Review audit coverage of sensitive events.

#### Frontend

- Remove any client-only permission checks that hide a missing backend check.
- Review output encoding and CSRF handling.

#### DevOps

- Configure TLS and security headers.
- Move all secrets to environment-managed storage and rotate them.
- Add secret and dependency scanning to CI (NFR-MNT-06).

#### Testing

- Authorization matrix and direct API tests.
- Security test report and dependency scan.
- TC-02 and TC-20.
- Privacy acceptance tests.

### Definition of Done

US-REL-01 is complete when:

- All security and privacy checks above pass and are documented.
- No critical or high security defect remains open.
- The security test report is attached to the release evidence.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 52 -->
## 16. US-REL-02: Performance & Capacity Verification

### Story Metadata

- **Story ID:** US-REL-02
- **Primary Actor:** Team (Backend, Data Science, QA, DevOps)
- **Requirements:** NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, NFR-PERF-04, NFR-PERF-05, NFR-PERF-06, NFR-MNT-01, SRS §8.6, SRS Table 76 (Performance Testing), OD-08
- **Dependencies:** US-REL-04 (test and staging environments), all functional stories
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the SkillSpan team, we want to measure the platform against the SRS performance baselines and fix what is slow, so that students, companies, and administrators get a reliable experience at release.

### Business Rules

- **BR-01:** At least 95% of standard authenticated read requests complete within 2 seconds under the approved normal-load profile, excluding documented external-provider latency (NFR-PERF-01).
- **BR-02:** At least 95% of synchronous intelligence requests for readiness, gap, roadmap, or recommendations complete within 3 seconds for supported request sizes (NFR-PERF-02).
- **BR-03:** List endpoints use pagination and enforce a configurable maximum page size (NFR-PERF-03).
- **BR-04:** Large exports and bulk jobs do not run synchronously when they would block interactive requests (NFR-PERF-04).
- **BR-05:** The deployment should support at least 1,000 active user sessions with a documented scale-out path (NFR-PERF-05).
- **BR-06:** Common dashboard and search queries avoid unbounded scans and N+1 patterns (NFR-PERF-06).
- **BR-07:** The intelligence service and the backend can be deployed or scaled independently (NFR-MNT-01).
- **BR-08:** Long-running or external calls use timeouts and do not block critical workflows (SRS §8.6).
- **BR-09:** The load profile and environment are to be confirmed with the team (OQ-61).

### Main Scenarios

#### Scenario 1: Read API Load Test

1. QA runs the agreed load profile against read APIs, search, and dashboards.
2. The 95th percentile time is measured and compared with 2 seconds.
3. Slow endpoints are profiled and fixed.

#### Scenario 2: Intelligence Load Test

1. QA runs readiness, gap, roadmap, and recommendation requests with representative role, skill, and candidate counts.
2. The 95th percentile time is compared with 3 seconds.

#### Scenario 3: Query Review

1. Backend lists the queries behind dashboards, talent search, recommendations, and audit search.
2. Each query is checked for indexes, pagination, and N+1 patterns.

### Acceptance Criteria

- **AC-01:** Performance test report shows NFR-PERF-01 and NFR-PERF-02 baselines are met in the approved environment.
- **AC-02:** Every list endpoint has pagination and a maximum page size (contract tests).
- **AC-03:** Exports and bulk jobs return a job reference.
- **AC-04:** The 1,000-session load test and scale-out notes are documented.
- **AC-05:** Query review is completed with fixes merged.

### Tasks

#### Backend (Laravel)

- Add missing pagination and page-size limits.
- Add indexes and remove N+1 queries.
- Move exports and bulk jobs to queues.

#### Data Science / Intelligence (FastAPI)

- Profile ranking and readiness calls.
- Set timeouts on all outgoing calls.

#### DevOps

- Prepare the load-test environment and dataset.
- Document the scale-out path.

#### Testing

- Load tests for NFR-PERF-01, NFR-PERF-02, and NFR-PERF-05.
- Contract tests for page-size limits.

### Definition of Done

US-REL-02 is complete when:

- Performance and capacity baselines are measured and met or formally waived.
- The performance report is attached to the release evidence.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 55 -->
## 17. US-REL-03: Accessibility, Arabic Localization & Usability

### Story Metadata

- **Story ID:** US-REL-03
- **Primary Actor:** Team (UX/UI, Frontend, QA)
- **Requirements:** NFR-USA-01, NFR-USA-02, NFR-USA-03, NFR-USA-04, NFR-USA-05, NFR-USA-06, NFR-USA-07, SRS §7.1, TC-17, OD-10, SRS §14.3
- **Dependencies:** All functional stories with a user interface
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the SkillSpan team, we want every core workflow to work by keyboard, meet contrast and text-alternative rules, and work in English and Arabic with right-to-left layout, so that the release meets the SRS accessibility and localization baseline.

### Business Rules

- **BR-01:** Core workflows use clear language, visible status, predictable navigation, and actionable error messages (NFR-USA-01).
- **BR-02:** All core functions work by keyboard without a pointing device (NFR-USA-02).
- **BR-03:** Text and essential controls meet the approved contrast and focus-visibility standard (NFR-USA-03). The standard is to be confirmed with the team (OQ-62).
- **BR-04:** Images, diagrams, icons, and status indicators have equivalent text where needed (NFR-USA-04).
- **BR-05:** The UI supports English and Arabic when localization is enabled, including RTL layout for Arabic (NFR-USA-05, TC-17). The Arabic scope of the first release is SRS Open Decision OD-10.
- **BR-06:** A first-time student should complete profile setup and understand the next recommended action without external training (NFR-USA-06).
- **BR-07:** Score visualizations do not rely on color alone and include labels and explanations (NFR-USA-07).
- **BR-08:** Forms show field-level validation and keep user input after recoverable errors; long lists support pagination, search, filters, sorting, and empty, loading, and error states (SRS §7.1).
- **BR-09:** The interface is responsive on supported desktop and mobile browsers (SRS §7.1).

### Main Scenarios

#### Scenario 1: Keyboard and Screen Check

1. QA completes each core workflow with the keyboard only.
2. QA checks focus order and visible focus.
3. QA checks semantic headings and text alternatives.

#### Scenario 2: Arabic Walkthrough

1. QA switches the locale to Arabic.
2. QA opens every core workflow (TC-17).
3. RTL layout and translated labels display correctly; any missing translation is logged.

#### Scenario 3: First-Time Student Test

1. A student who has not used SkillSpan registers and completes the profile without help.
2. The team records whether the student understood the next recommended action (NFR-USA-06).

### Acceptance Criteria

- **AC-01:** Keyboard-only walkthrough passes for all core workflows.
- **AC-02:** Automated and manual contrast and focus checks pass.
- **AC-03:** Text alternatives exist for images, icons, and status indicators.
- **AC-04:** TC-17 passes for the agreed Arabic scope.
- **AC-05:** Score visuals have labels and explanations.
- **AC-06:** A moderated usability test with first-time students is recorded.

### Tasks

#### UI/UX

- Review all new Sprint 5 and Sprint 6 screens for contrast, focus, and RTL.
- Prepare the usability test script.

#### Frontend

- Fix keyboard traps and focus order.
- Add missing labels and text alternatives.
- Complete Arabic translations and RTL styles for the agreed scope.

#### Testing

- Automated accessibility checks in CI where possible.
- Manual accessibility review.
- Bilingual UI test (TC-17).
- Moderated usability test.

### Definition of Done

US-REL-03 is complete when:

- Accessibility and localization baselines are met for core workflows.
- The accessibility and bilingual test results are attached to the release evidence.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 57 -->
## 18. US-REL-04: Monitoring, Backup, Recovery & Environments

### Story Metadata

- **Story ID:** US-REL-04
- **Primary Actor:** Team (DevOps, Backend)
- **Requirements:** NFR-REL-01, NFR-REL-02, NFR-REL-04, NFR-REL-05, NFR-REL-06, NFR-MNT-05, NFR-MNT-07, NFR-INT-02, SRS §8.5 (Table 42), SRS §8.6, SRS §9.5, SRS §12.1 (Monitoring, Incident Response), SRS §16.3, SRS Table 78 (Operations), SRS Table 82 (R-13, R-15), TC-15, TC-18, OD-08, SRS §14.3
- **Dependencies:** None; starts at the beginning of the sprint
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the SkillSpan team, we want separate environments, monitoring, alerts, backups, and a tested recovery procedure, so that the platform stays available and we can recover from a failure without losing data.

### Business Rules

- **BR-01:** Environments follow SRS Table 42: Local Development, Shared Development, Test / QA, Staging, and Production, each with its data rule and release rule.
- **BR-02:** Local and shared development use synthetic or sanitized data only; staging mirrors production configuration and migrations (SRS Table 42).
- **BR-03:** Operational configuration is environment-specific and needs no source-code change for routine deployment differences; there are no hard-coded hostnames, ports, credentials, or secrets (NFR-MNT-07, NFR-INT-02).
- **BR-04:** The production service targets at least 99.0% monthly availability excluding approved maintenance windows (NFR-REL-01).
- **BR-05:** Monitoring covers authentication anomalies, authorization failures, upload failures, elevated errors, and service health, with logs, health checks, and alerts (SRS Table 67, SRS Table 78).
- **BR-06:** Critical transactional writes are atomic or compensatable and never leave silent partial state (NFR-REL-02).
- **BR-07:** Failure of the intelligence service does not bypass authorization, project eligibility, or transactional consistency (NFR-REL-06, TC-15).
- **BR-08:** The database and required file metadata are backed up on a documented schedule, and backups follow the same security classification and expire on a documented schedule (NFR-REL-04, SRS §9.5).
- **BR-09:** A documented recovery procedure defines RTO and RPO and is exercised (NFR-REL-05, TC-18). The values are to be confirmed with the team (OQ-63).
- **BR-10:** Database migrations are reviewable, repeatable, and rehearsed in a non-production environment with tested rollback or recovery (NFR-MNT-05, SRS §8.6).
- **BR-11:** Incident response covers triage, containment, evidence preservation, communication, recovery, review, and corrective action (SRS Table 67).
- **BR-12:** A demo-safe mode with seed data and backup screenshots or video is prepared in case the demo internet or environment fails (R-15).

### Main Scenarios

#### Scenario 1: Restore From Backup

1. DevOps takes an approved backup.
2. DevOps runs the recovery procedure in a non-production environment.
3. Database and required metadata restore successfully (TC-18).
4. Recovery time and data loss are measured against RTO and RPO.

#### Scenario 2: Intelligence Service Down

1. DevOps stops the intelligence service in staging.
2. QA requests readiness and recommendations.
3. The platform returns a safe unavailable state and no fabricated score (TC-15).
4. The alert fires.

#### Scenario 3: Migration Rehearsal

1. Backend runs all migrations on a copy of staging.
2. Backend runs the rollback or recovery step.
3. Results are recorded.

### Acceptance Criteria

- **AC-01:** All five environments exist with their data and release rules.
- **AC-02:** Configuration is environment-specific with no hard-coded values.
- **AC-03:** Monitoring, logs, health checks, and alerts are live for backend and intelligence service.
- **AC-04:** Backups run on the documented schedule.
- **AC-05:** TC-18 restore passes and RTO and RPO are documented.
- **AC-06:** TC-15 passes.
- **AC-07:** Migration rehearsal evidence exists.
- **AC-08:** The incident runbook and demo-safe mode are ready.

### Tasks

#### DevOps

- Set up staging and production configuration per environment.
- Set up monitoring, health checks, and alerts.
- Set up backups and expiry.
- Write the recovery procedure and incident runbook.
- Run the restoration exercise.

#### Backend (Laravel)

- Review critical writes for transactions or compensation.
- Add health endpoints.
- Rehearse migrations and rollback.

#### Testing

- TC-15 and TC-18.
- Failure-injection tests for critical writes (NFR-REL-02).

### Definition of Done

US-REL-04 is complete when:

- Environments, monitoring, backup, and recovery are in place and demonstrated.
- The operations evidence is attached to the release evidence.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 60 -->
## 19. US-REL-05: Release Quality Gates & Regression Testing

### Story Metadata

- **Story ID:** US-REL-05
- **Primary Actor:** Team (QA, Backend, Frontend, Data Science)
- **Requirements:** NFR-MNT-02, NFR-MNT-03, NFR-MNT-04, NFR-MNT-06, NFR-INT-01, NFR-INT-04, NFR-INT-05, NFR-XFA-01, NFR-XFA-02, NFR-XFA-03, NFR-XFA-04, ADL-01 to ADL-19 (test vectors), SRS §7.3, SRS §12.4 (step 22), SRS §14.1 (Table 76), SRS §14.2 (TC-01 to TC-24), SRS §14.4 (Table 78), SRS §14.3
- **Dependencies:** All functional stories; US-REL-01 to US-REL-04
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the SkillSpan team, we want automated quality gates and a full regression run of the SRS test cases on the release candidate, so that we release only what is tested and traceable.

### Business Rules

- **BR-01:** Every level of SRS Table 76 is covered: static verification, unit, contract, integration, system, security, performance, and user acceptance testing.
- **BR-02:** Static analysis, formatting, linting, dependency checks, and automated tests run in CI before merge (NFR-MNT-06).
- **BR-03:** Public APIs are documented and covered by contract or integration tests (NFR-MNT-03).
- **BR-04:** JSON contracts, statuses, timestamps, identifiers, and error formats are consistent across APIs; errors include a stable code, message, field details, and request ID (NFR-INT-01, SRS §7.3).
- **BR-05:** Business rules, algorithm configuration, role profiles, and rubrics are versioned and separated from presentation code (NFR-MNT-02).
- **BR-06:** Core algorithm functions have deterministic unit tests including boundary and invalid-input cases (NFR-MNT-04), and the test vectors pass for valid, invalid, boundary, critical-cap, missing-data, and reproducibility cases (SRS §14.3, SRS §12.4 step 22).
- **BR-07:** Every readiness result and ranked recommendation exposes contributing factors (NFR-XFA-01), material decisions keep their versions (NFR-XFA-02), protected attributes are not used to reduce readiness, eligibility, or ranking (NFR-XFA-03), and users have a route to report or dispute (NFR-XFA-04).
- **BR-08:** External-resource dependencies expose availability status and do not block core student data (NFR-INT-04).
- **BR-09:** The intelligence service stays replaceable without changing backend ownership (NFR-INT-05).
- **BR-10: All 24 SRS test cases are run on the release candidate. Section 22 lists** **each test case with its feature area.**
- **BR-11:** A requirement is done only when it is implemented, traceable, and has acceptance evidence (SRS Table 78).
- **BR-12:** No unresolved critical or high-severity release-blocking defect remains (SRS §14.3).

### Main Scenarios

#### Scenario 1: Merge Gate

1. A developer opens a pull request.
2. CI runs lint, format, static checks, dependency scan, and tests.
3. The merge is blocked if any check fails.

#### Scenario 2: Regression Run

1. QA deploys the release candidate to Test / QA.
2. QA runs TC-01 to TC-24 and the automated suites.
3. Each result is recorded with evidence.
4. Failures are logged as defects with severity.

#### Scenario 3: Algorithm Vectors

1. The data team runs the approved test vectors for skill evaluation, gap, readiness caps, roadmap order, matching, and recommendations.
2. Fairness vectors confirm no adverse use of protected attributes.
3. Reproducibility tests confirm identical output for identical input and versions.

### Acceptance Criteria

- **AC-01:** CI gates run on every merge.
- **AC-02:** API documentation and contract tests exist for all public APIs.
- **AC-03:** Error and status formats are consistent across APIs.
- **AC-04:** All algorithm and fairness test vectors pass.
- **AC-05:** TC-01 to TC-24 pass on the release candidate or have an approved waiver.
- **AC-06:** No open critical or high release-blocking defect.
- **AC-07:** The traceability matrices of Sprints 1 to 6 have acceptance evidence for each Must requirement.

### Tasks

#### Backend (Laravel)

- Generate API documentation.
- Add missing contract and integration tests.
- Align error and status formats.

#### Data Science / Intelligence (FastAPI)

- Complete deterministic unit tests and test vectors.
- Run fairness and reproducibility tests.

#### Frontend

- Add tests for new Sprint 5 and Sprint 6 pages.
- Keep the frontend suite green.

#### DevOps

- Configure CI gates and branch protection.

#### Testing

- Regression run of TC-01 to TC-24.
- Defect triage and retest.

### Definition of Done

US-REL-05 is complete when:

- Quality gates are active and the regression run is complete.
- The test report with evidence is attached to the release evidence.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 63 -->
## 20. US-REL-06: UAT, Deployment & Support Readiness

### Story Metadata

- **Story ID:** US-REL-06
- **Primary Actor:** Team (Project Manager, Product Owner, QA, DevOps)
- **Requirements:** SRS §14.1 (Table 76: User Acceptance Testing), SRS §14.3, SRS §14.4 (Table 78: Documentation, Operations, Acceptance), SRS §8.5 (Production release rule), SRS §15.1 (Phase 9), SRS §15.3 (Table 81: M6, M7), SRS §15.4, SRS §16.2, SRS §16.3, SRS Table 82 (R-12, R-15), OD-08
- **Dependencies:** US-REL-01 to US-REL-05
- **Priority:** High
- **Sprint:** Sprint 6
- **Story Points:** To be estimated during Sprint Planning
- **Status:** Ready for Development
- **Owner:** Product Owner

### User Story

As the SkillSpan team, we want to run user acceptance testing with every role, deploy the approved release to production with a rollback plan, and be ready to support users, so that the MVP is accepted and goes live safely.

### Business Rules

- **BR-01: UAT uses scenario-based demonstrations against the acceptance** **criteria for student, company, reviewer, and admin needs (SRS Table 76).**
- **BR-02: The release candidate is accepted only when every MVP acceptance** **criterion in SRS §14.3 is met or formally waived with documented approval** **(Section 22).**
- **BR-03:** Milestone M6 (Recommendations and Discovery) is verified before M7 (Release Candidate) (SRS Table 81).
- **BR-04:** Production release needs change approval, backup, monitoring, and rollback (SRS Table 42).
- **BR-05:** Each deployment has a Deployment Record with environment, release, feature flag, time, actor, and rollback plan (SRS Table 69).
- **BR-06:** API, configuration, deployment, user-facing behavior, and known limitations are documented (SRS Table 78).
- **BR-07:** Changes found during UAT follow change management: affected IDs, impact analysis, approval, and traceable updates (SRS §15.4).
- **BR-08:** Security, privacy, data, and fairness risks are reviewed before the production release (SRS §16.2).
- **BR-09:** Limitations are communicated honestly; unverified capabilities are not presented as complete (SRS §16.3).
- **BR-10:** The support model is to be confirmed with the team (OQ-64). UAT participants and sign-off are to be confirmed with the team (OQ-65).

### Main Scenarios

#### Scenario 1: Run UAT

1. QA prepares UAT scripts from the acceptance criteria of Sprints 1 to 6.
2. Participants for each role run the scripts in Staging.
3. Results and defects are recorded.
4. Fixed defects are retested.

#### Scenario 2: Go / No-Go Review

1. The team reviews the Release Checklist (Section 22).
2. Open risks and waivers are reviewed.
3. The approver signs the release or lists the blocking items.

#### Scenario 3: Deploy to Production

1. DevOps takes a backup.
2. DevOps deploys the approved release with feature flags set.
3. Smoke tests run on production.
4. The Deployment Record is stored.
5. If a blocking problem appears, DevOps rolls back by the plan.

#### Scenario 4: First Days After Release

1. The team watches monitoring and user reports.
2. Incidents follow the runbook.
3. Fixes follow change management.

### Acceptance Criteria

- **AC-01:** UAT is completed for all roles with recorded results.
- **AC-02:** Every SRS §14.3 criterion is met or formally waived.
- **AC-03:** M6 and M7 exit criteria are verified.
- **AC-04:** Production deployment is done with backup, monitoring, and rollback plan.
- **AC-05:** Release notes and known limitations are published.
- **AC-06:** The support model is documented.

### Tasks

#### Project Management

- Plan UAT sessions and participants.
- Run the go / no-go review.
- Keep the risk register up to date.

#### Testing

- Write UAT scripts.
- Record UAT results and retests.

#### DevOps

- Prepare production deployment and rollback.
- Store the Deployment Record.

#### Documentation

- Write release notes and known limitations.
- Update API, configuration, and deployment documents.
- Write the user help for main workflows.

### Definition of Done

US-REL-06 is complete when:

- UAT, deployment, and support readiness are complete.
- The signed release approval is stored with the release evidence.
- Critical defects are resolved.
- Code review is completed.
- Product Owner approves the implementation.

<!-- Source PDF page 66 -->
## 21. Sprint 6 Technical Dependency Architecture

Sprint 6 keeps the same split as the earlier sprints. Laravel owns every transactional record and permission check, and the FastAPI intelligence service ranks and explains:

```text
Student / Company / Admin Frontend
        ↓
Laravel Backend
        ↓
Authentication / Role / Organization Scope / Verification
        ↓
Consent, Visibility & Contact Preferences
        ↓
Talent Search, Exports, Recommendation Events
        ↓
FastAPI Intelligence Service (ranking and explanations)
        ↓
Database / Audit / Notifications / Feature Flags / Monitoring
```

### Authority Boundary

Laravel remains the authoritative source for (SRS §9.3, SRS Table 10):

- Consent, visibility, contact preferences, and invitations.
- Saved lists, internal notes, and contact events.
- Organization verification, moderation decisions, and account status.
- Recommendations as stored decisions, feedback events, reports, and suppression entries.
- Configuration versions, feature flags, and governance records.
- Exports, audit records, and notifications.

The intelligence service does not mutate these records (SRS §9.3). It receives purpose-limited snapshots (NFR-SEC-07) and returns ranked results with algorithm and configuration versions (SRS §7.3). Where candidate ranking runs is still open (Sprint 4 OQ-16).

<!-- Source PDF page 66 -->
## 22. Sprint 6 Release Checklist

This section collects the release conditions from SRS §14.3 and §14.4 and the SRS test cases in one place. US-REL-05 and US-REL-06 use it for the go / no-go review. Each row needs evidence before release.

### MVP Acceptance Criteria (SRS §14.3)

| Criterion | Delivered In | Release Evidence |
| --- | --- | --- |
| All Must requirements selected for the MVP are implemented or formally waived with documented approval. | Sprints 1 to 6 | Traceability matrices with acceptance evidence (US-REL-05) |
| Students can register, complete a profile, submit or receive skill evidence, select a role, and obtain a readiness result and roadmap. | Sprints 1 and 2 | TC-01, TC-03 to TC-07, TC-23 |
| Authorized project owners can publish an approved project and manage applications through valid states. | Sprint 4, US-ADM-01 | TC-10, project workflow UAT |
| Accepted participants can submit versioned deliverables and receive a rubric-based evaluation. | Sprint 5 | TC-11, TC-12, TC-21, TC-22 |
| Verified project outcomes update the student's skill evidence and professional record. | Sprint 5 | TC-12, record UAT |
| Project and resource recommendations are eligibility-filtered, ranked, and explained. | Sprint 3, US-REC-02, US-REC-04 | TC-08, TC-09, TC-14 |
| Companies can discover only consented candidates using job-relevant evidence. | US-COMP-05 to US-COMP-08 | TC-13, TC-24 |
| Direct API tests confirm RBAC, organization isolation, ownership, and protected administrative actions. | US-REL-01 | TC-02, authorization matrix report |
| Core algorithm test vectors pass for valid, invalid, boundary, critical-cap, missing-data, and reproducibility cases. | US-REL-05 | TC-03 to TC-07, TC-16, vector report |
| Backup, recovery, monitoring, error handling, and rollback procedures are documented and demonstrated. | US-REL-04, US-REL-06 | TC-15, TC-18, runbook |
| The responsive interface supports the approved English/Arabic and accessibility baseline. | US-REL-03 | TC-17, accessibility report |
| No unresolved critical or high-severity release-blocking defect remains. | US-REL-05 | Defect report |
| Company accounts remain restricted until administrative verification is completed and auditable. | US-ADM-01 | TC-19 |
| The Career Journey presents assessment breakdown, phased roadmap, Next Best Action, approved resource recommendations, and measurable progress history. | Sprints 2 and 3, US-REC-02 | TC-23 |
| Project delivery supports milestone submissions, version history, approved extension handling, automated first-pass checks, and final human evaluation with criterion-level comments. | Sprint 5 | TC-21, TC-22 |

### SRS Test Cases (SRS §14.2)

| Test Case | Scenario | Feature Area | Result |
| --- | --- | --- | --- |
| TC-01 | Successful verified registration | Sprint 1 | Pass / Fail |
| TC-02 | Unauthorized role access | All sprints; US-REL-01 | Pass / Fail |
| TC-03 | Skill level valid evidence | Sprint 2 | Pass / Fail |
| TC-04 | Invalid skill level | Sprint 2 | Pass / Fail |
| TC-05 | No negative gap | Sprint 2 | Pass / Fail |
| TC-06 | Critical cap | Sprint 2 | Pass / Fail |
| TC-07 | Roadmap prerequisite order | Sprint 2 | Pass / Fail |
| TC-08 | No eligible projects | Sprint 3; US-REC-02, US-REC-04 | Pass / Fail |
| TC-09 | Growth-oriented project rank | Sprint 3; US-REC-04 | Pass / Fail |
| TC-10 | Duplicate application | Sprint 3 | Pass / Fail |
| TC-11 | Versioned submission | Sprint 5 | Pass / Fail |
| TC-12 | Final evaluation | Sprint 5 | Pass / Fail |
| TC-13 | Consent-aware talent search | US-COMP-05, US-COMP-08 | Pass / Fail |
| TC-14 | Recommendation explanation | US-REC-02 | Pass / Fail |
| TC-15 | Service timeout | Sprint 2; US-REC-04, US-REL-04 | Pass / Fail |
| TC-16 | Algorithm reproducibility | US-REC-04, US-REL-05 | Pass / Fail |
| TC-17 | Arabic interface | US-REL-03 | Pass / Fail |
| TC-18 | Backup restoration | US-REL-04 | Pass / Fail |
| TC-19 | Organization verification restriction | US-ADM-01 | Pass / Fail |
| TC-20 | Failed login protection | Sprint 1; US-REL-01 | Pass / Fail |
| TC-21 | Milestone submission and extension | Sprint 5 | Pass / Fail |
| TC-22 | Automated then human evaluation | Sprint 5 | Pass / Fail |
| TC-23 | Career journey next action | Sprints 2 and 3 | Pass / Fail |
| TC-24 | Candidate comparison privacy | US-COMP-06 | Pass / Fail |

Every test case is run again on the Sprint 6 release candidate, including the ones whose feature was built in an earlier sprint.

### Definition of Done for Release (SRS Table 78)

| Category | Done Condition |
| --- | --- |
| Requirements | Requirement ID is implemented, traceable, and acceptance evidence exists. |
| Code | Reviewed, formatted, statically checked, and merged through the approved branch process. |
| Tests | Relevant unit, integration, contract, security, and regression tests pass. |
| Security | Authorization, data exposure, secrets, uploads, and dependency risks are reviewed. |
| Data | Migrations, seed/test data, validation, lineage, and rollback/recovery are verified. |
| Documentation | API, configuration, deployment, user-facing behavior, and known limitations are updated. |
| Operations | Monitoring, logs, health checks, alerts, backup, and rollback are ready. |
| Acceptance | Product owner/project manager or delegated approver accepts the feature. |

### Milestones (SRS Table 81)

- M6, Recommendations and Discovery: recommendations, feedback, AI boundaries, and consent-aware talent search verified.
- M7, Release Candidate: security, performance, accessibility, localization, UAT, backup, monitoring, and rollback pass.

<!-- Source PDF page 69 -->
## 23. Sprint 6 Talent Discovery, Recommendation & Analytics Logic

### Talent Discovery Privacy

Candidate discovery follows this sequence (unchanged from the Sprint 4 document):

```text
All Learner Records
        ↓
Organization Scope, Verification & Permission Check
        ↓
Consent & Visibility Filter (US-COMP-08)
        ↓
Private-Item Removal
        ↓
Job-Relevant Filters
        ↓
Candidate Ranking (versioned criteria)
        ↓
Permitted Fields + Rationale + Limitations
        ↓
Human Review by the Company
```

The important rule is: consent and visibility come before ranking. A candidate who is not visible to companies must not appear, be counted, or be ranked.

### Recommendation Pipeline

Each recommendation type follows SRS §10.8:

```text
Access, Policy, Status, Capacity, Prerequisite & Eligibility Filters
        ↓
Candidates: projects, resources, assessments, actions, roles
        ↓
Content Match & Skill-Gap Benefit
        ↓
Collaborative Signals (disabled until governance approval)
        ↓
Diversity, Freshness, Fairness & Safety Rules
        ↓
Top-N Ranking
        ↓
Reasons, Limiting Factors, Algorithm Version & Score Components
        ↓
Feedback Events & Outcome Monitoring
```

When collaborative scoring is disabled, its weight is redistributed according to the active configuration (SRS §10.8).

### Recommendation Status

Recommendations use the approved status dictionary (SRS Table 75):

```text
generated
        ↓
viewed
        ↓
clicked / saved
        ↓
accepted  or  rejected / hidden
        ↓
completed  or  expired
```

The order above is the usual path. The SRS lists the values but not the allowed transitions, so the transitions are to be confirmed with the team (OQ-66).

<!-- Source PDF page 70 -->
## 24. Sprint 6 Explicitly Out of Scope

The following are not part of Sprint 6 or of the MVP release:

### Excluded by the SRS (SRS §2.4.2)

- Guaranteed employment, legally binding certification, or automatic hiring decisions.
- Autonomous AI execution of student assignments or project deliverables.
- Collaborative filtering before sufficient anonymized interaction and outcome data exists (REC-06, OD-12). Sprint 6 builds the flag and the approval record only.
- Fully automated machine-learning training or deployment without human review.
- Payroll, payment gateway settlement, formal academic grading, or full learning-content hosting. Commercial billing is SRS Open Decision OD-11.
- Native mobile applications unless separately approved.

### Not Planned in Any Sprint

- Mentor and reviewer professional profiles (PROF-03), listed out of scope in Sprint 5.
- Notification category and channel preferences (NOT-02, Should), listed out of scope in Sprint 5. Sprint 6 only adds the talent contact preferences in US-COMP-08.
- A chat or messaging feature beyond the invitation and message in UC-12.
- Deferred to Dedicated Institutions Sprint: All university and training institution / partner features (US-UNI-01 Cohorts & Sponsored Programs, US-UNI-02 Partner Project Sponsorship & Assigned Evaluation, US-UNI-03 Aggregate Cohort Analytics & Approved Exports; SRS UNI-01 to UNI-04) are moved out of Sprint 6 into a separate Institutions Sprint. New development on the AI assistant is also out of scope and verified only (Section 3).

These items can be added through change management (SRS §15.4) after the MVP release.

<!-- Source PDF page 71 -->
## 25. Sprint 6 Open Questions & Assumptions

The following points are not fully specified in the SRS. They are recorded here instead of being added as new requirements and must be confirmed by the team and the Product Owner before or during Sprint Planning. Numbering continues from the Sprint 5 document.

### Open Questions

- **OQ-40:** Recommendations already built: The student side built by the team may already show project and resource recommendations (Sprint 2 US-INT-01, Sprint 3 US-MATCH-01 and US-MATCH-02). Which parts of US-REC-02, US-REC-03, and US-REC-04 already exist, so they can be planned as verification only?
- **OQ-41:** Assistant and external AI services: SRS §12.5 does not allow sensitive data to be sent to an external AI service without explicit technical and governance approval. Does the assistant the team built use an external AI service, and if so, where is the approval recorded (check AI-10)?
- **OQ-42:** Talent-discovery consent and contact policy: The consent wording and the company contact policy are SRS Open Decision OD-07 (also Sprint 4 OQ-14). The rate limits and anti-abuse thresholds for contact still need values.
- **OQ-43:** Company visibility setting: Is talent-discovery visibility a separate setting from the record visibility built in Sprint 5 (US-PORT-01), and what is its default for new students (Sprint 4 OQ-18, Sprint 5 OQ-34)?
- **OQ-44:** Invitation response: UC-12 allows an in-platform invitation or message, but the SRS does not say how the student answers. Sprint 6 proposes accept or decline with an optional reply (AS-17). Is a message thread needed?
- **OQ-45:** Rating scale: SRS Table 56 lists an explicit rating of recommendation quality but does not define the scale (for example 1 to 5 or helpful / not helpful).
- **OQ-46:** Assessment and role recommendations: REC-02 includes assessments and career roles, and CAR-06 asks the intelligence service to suggest relevant roles. The SRS does not say which assessments exist beyond the baseline assessment (US-ASM-01) or how role suggestions are generated. The Data Science team should define both.
- **OQ-47:** Top-N size and diversity rule: REC-05 and BR-REC-04 require configured diversity rules and a configured Top-N, but give no values and no definition of a near-duplicate item.
- **OQ-48:** Suppression period: BR-REC-03 lets a hidden or declined item be suppressed for the configured period unless context materially changes. The SRS gives no period and does not define a material change (for example a new target role or new verified evidence).
- **OQ-50:** Comparison size: COMP-07 allows side-by-side comparison of selected candidates but does not set how many can be compared at once.
- **OQ-51:** Funnel definitions: COMP-06 asks for aggregate project and candidate funnel analytics but does not define the stages. Sprint 6 proposes stages from the status dictionaries (AS-18).
- **OQ-55:** Small-group threshold: UNI-02 requires small-group privacy thresholds but gives no value (the minimum group size below which figures are hidden).
- **OQ-56: Export formats and file retention: NFR-INT-03 names CSV, XLSX,** **or PDF where applicable. Which formats are needed for administrative** **exports, and how long are export files kept (ADM-07, SRS §9.5, OD-09)?**
- **OQ-57: Organization verification criteria: AUTH-11 requires administrator** **approval of company accounts but does not list what the administrator** **checks (documents, domain email, or other proof) or a target review time.**
- **OQ-58:** Monitoring segments: NFR-XFA-05 requires monitoring by approved non-identifying segments, but the SRS does not list the segments or the metrics thresholds that trigger a review.
- **OQ-59:** Report review owner: REC-08 sends reports to an operational review queue but does not name the reviewer role or a response time.
- **OQ-60:** MFA for privileged users: SRS Table 67 lists optional MFA for privileged users. Is MFA for administrators part of the MVP release?
- **OQ-61:** Load profile and test environment: NFR-PERF-01 refers to an approved normal-load profile and environment and NFR-PERF-05 to 1,000 active sessions. The SRS does not define the profile, the dataset size, or which environment is used. Production hosting is SRS Open Decision OD-08.
- **OQ-62:** Accessibility standard: NFR-USA-03 refers to approved contrast and focus-visibility standards without naming one. Which standard and level does the team test against?
- **OQ-63:** Backup schedule, RTO, and RPO: NFR-REL-04 and NFR-REL-05 require a documented backup schedule and recovery time and recovery point objectives, but the SRS gives no values. Hosting and the availability target are SRS Open Decision OD-08, and backup retention is OD-09.
- **OQ-64:** Support after release: SRS Phase 9 includes support, but no requirement defines the support channel, the people responsible, or the response time after release.
- **OQ-65:** UAT participants and sign-off: SRS Table 76 says UAT confirms fitness for student, company, reviewer, and admin needs, and Table 78 names the product owner, project manager, or delegated approver for acceptance. Who are the UAT participants, and who signs the release (for example the Product Owner and the supervisor)?
- **OQ-66:** Recommendation transitions: SRS Table 75 lists the recommendation status values but does not define which transitions are allowed (for example whether a hidden item can be saved again).

Still open from the Sprint 4 document and used in this sprint: OQ-14 (consent wording and contact policy), OQ-15 (ranking criteria), OQ-16 (where candidate ranking runs), OQ-17 (talent-discovery permission), and OQ-18 (company visibility setting, now linked to OQ-43). Sprint 4 OQ-19 is resolved by Sprint 5, and Sprint 4 OQ-05 is planned in US-ADM-01.

### Assumptions

- **AS-16:** Project experience and evaluation summaries in talent search come only from finalized evaluations and verified professional-record items created in Sprint 5 (US-EVA-08, US-PORT-03). Unverified items are shown as unverified and do not raise rank.
- **AS-17:** An invitation is answered in the platform with accept or decline and an optional short reply. Notifications are in-app only, as in Sprint 5 (AS-14).
- **AS-18:** The project funnel uses the application statuses in SRS Table 75 (submitted, shortlisted, waitlisted, accepted, rejected, withdrawn) plus project completion. The candidate funnel uses saved, contacted, and responded counts, as in Sprint 4 AS-07.
- **AS-20:** Collaborative signals stay disabled for the whole MVP release. Sprint 6 delivers the disabled flag, the approval fields, and the audit only (REC-06, OD-12).
- **AS-22:** US-REL-01 to US-REL-04 run in parallel with the functional stories from the start of the sprint, and the release candidate is cut after the functional stories are done.
- **AS-23:** Interim values for limits the SRS leaves open (rate limits, suppression period, Top-N, small-group threshold, export retention) are kept as configuration so the team can set them without code changes (NFR-MNT-07).

<!-- Source PDF page 74 -->
## 26. Sprint 6 Final Journey

At the end of Sprint 6, the main journeys of the MVP are complete:

```text
Student
Registration → Profile → Skills & Evidence → Readiness & Roadmap
   ↓
Explainable Recommendations & Feedback
   ↓
Project Application → Workspace → Submission → Evaluation
   ↓
Digital Professional Record
   ↓
Talent Visibility & Invitations
```

```text
Company
Verified Organization → Projects & Applications → Evaluation
   ↓
Talent Search → Evidence Summary & Comparison → Shortlist & Contact
```

```text
Administrator
Verification & Moderation → Audit & Dashboards
   ↓
Recommendation Governance
```

```text
Team
Hardening → Regression → UAT → Production Release
```

<!-- Source PDF page 74 -->
## 27. Sprint 6 Final Definition of Done

Sprint 6 is complete when all 16 Sprint 6 User Stories meet their individual Acceptance Criteria and Definition of Done:

- US-COMP-08
- US-REC-02
- US-REC-03
- US-COMP-05
- US-COMP-06
- US-COMP-07
- US-ADM-01
- US-ADM-02
- US-REC-05
- US-REC-04
- US-REL-01
- US-REL-02
- US-REL-03
- US-REL-04
- US-REL-05
- US-REL-06

Additionally:

- The bounded AI assistant passes the acceptance check in Section 3, or each failed check has a fixed defect.
- Only consented candidates can be discovered, compared, or contacted.
- Every recommendation is eligibility-filtered, ranked, explained, and versioned, and its feedback is recorded.
- Collaborative signals stay disabled behind an audited flag.
- Organizations stay restricted until administrator verification.
- Exports are purpose-limited, audited, and retained by configuration.
- Security, performance, accessibility, Arabic, monitoring, backup, and recovery evidence is attached to the release.
- TC-01 to TC-24 pass on the release candidate or have an approved waiver.
- Every SRS §14.3 criterion is met or formally waived.
- UAT is completed and the release is approved and deployed with a rollback plan.
- Critical defects are resolved.

<!-- Source PDF page 75 -->
## 28. Sprint 6 Scope Summary

Total User Stories: 16 (Student 3, Company Representative 3, Administrator 3, System 1, Team 6) — Institution / Partner stories (US-UNI-01 to US-UNI-03) are moved to a separate Institutions Sprint.

| Story | Role | Main Responsibility |
| --- | --- | --- |
| US-COMP-08 | Student | Control company visibility and contact preferences, and answer invitations |
| US-REC-02 | Student | See explained recommendations for projects, resources, assessments, and roles |
| US-REC-03 | Student | Save, hide, rate, and report recommendations |
| US-COMP-05 | Company Representative | Search consented candidates ranked by job-relevant evidence |
| US-COMP-06 | Company Representative | Review permitted evidence and compare candidates side by side |
| US-COMP-07 | Company Representative | Keep shortlists and notes, contact within limits, and view funnels |
| US-ADM-01 | Administrator | Verify organizations, moderate projects, and restrict accounts |
| US-ADM-02 | Administrator | Search audit logs, view dashboards, and run exports |
| US-REC-05 | Administrator / Data Team | Review reports, govern configuration, and monitor quality |
| US-REC-04 | System | Rank, diversify, suppress, and record feedback events |
| US-REL-01 | Team | Harden security and privacy |
| US-REL-02 | Team | Verify performance and capacity |
| US-REL-03 | Team | Meet accessibility, Arabic, and usability baselines |
| US-REL-04 | Team | Set up monitoring, backup, recovery, and environments |
| US-REL-05 | Team | Run quality gates and full regression |
| US-REL-06 | Team | Run UAT, deploy, and prepare support |

Sprint 6 End State:

Verified Record → Talent Discovery → Explainable Recommendations → Admin Verification & Governance → Hardened, Tested Release

This closes the SRS roadmap: Phases 7, 8, and 9 are planned here, and milestones M6 and M7 are the exit of this sprint.

<!-- Source PDF page 76 -->
## 29. Sprint 6 Traceability Matrix

The matrix maps every SRS item in the Sprint 6 scope to the user stories that implement or verify it. A story is listed when the SRS ID appears in its Requirements line. Items checked in Section 3 are listed as US-REC-01 (Section 3).

| SRS ID | Requirement (summary) | User Story |
| --- | --- | --- |
| ADL-01 | Input levels validated and normalized to the approved scale (Must) | US-REL-05 |
| ADL-02 | Skill evaluation uses only valid evidence and re-normalized weights (Must) | US-REL-05 |
| ADL-03 | Skill output includes level, confidence, evidence summary, timestamp, version (Must) | US-REL-05 |
| ADL-04 | Skill gaps are never negative (Must) | US-REL-05 |
| ADL-05 | Skill match capped at 100% (Must) | US-REL-05 |
| ADL-06 | Readiness calculated separately per role version (Must) | US-REL-05 |
| ADL-07 | Critical-skill deficiency applies configured caps (Must) | US-REL-05 |
| ADL-08 | Weights and thresholds are versioned configuration (Must) | US-COMP-05, US-REC-04, US-REL-05 |
| ADL-09 | Roadmap order honors prerequisites (Must) | US-REL-05 |
| ADL-10 | Roadmap duration uses effort and availability (Must) | US-REL-05 |
| ADL-11 | Eligibility evaluated before ranking (Must) | US-REC-02, US-REC-04, US-REL-05 |
| ADL-12 | Project recommendations balance capability and learning value (Must) | US-REC-02, US-REC-04, US-REL-05 |
| ADL-13 | Every recommendation has human-readable reasons and limitations (Must) | US-REC-02, US-REC-04, US-REL-05 |
| ADL-14 | Recommendation events recorded with version and timestamp (Must) | US-REC-03, US-REC-04, US-REL-05 |
| ADL-15 | Collaborative filtering disabled until formally approved (Must) | US-REC-05, US-REC-04, US-REL-05 |
| ADL-16 | Protected attributes do not reduce scores or rank (Must) | US-COMP-05, US-REC-04, US-REL-05 |
| ADL-17 | Deterministic results for identical input and configuration (Must) | US-COMP-05, US-REC-04, US-REL-05 |
| ADL-18 | Invalid configuration fails validation before production (Must) | US-REC-05, US-REL-05 |
| ADL-19 | Historical decisions remain reproducible (Must) | US-REC-04, US-REL-05 |
| ADL-20 | Quality monitoring of drift, missing data, performance, outcomes (Should) | US-REC-05 |
| ADM-01 | Administrators manage users, roles, organizations, restrictions (Must) | US-ADM-01 |
| ADM-03 | Review flagged projects, evidence, evaluations, recommendations, files, abuse reports (Must) | US-ADM-01, US-REC-05 |
| ADM-04 | Searchable audit logs (Must) | US-ADM-02 |
| ADM-05 | Safe rollback or deactivation of defective configuration (Must) | US-REC-05 |
| ADM-06 | Operational dashboards (Should) | US-ADM-02, US-REC-05 |
| ADM-07 | Purpose-limited, access-controlled, logged administrative exports (Must) | US-ADM-02 |
| ADM-08 | Configurable, environment-aware feature flags (Must) | US-REC-05 |
| AUTH-07 | Suspend, reactivate, or deactivate accounts with reason (Must) | US-ADM-01 |
| AUTH-08 | Record acceptance of terms, privacy notices, and consent versions (Must) | US-COMP-08 |
| AUTH-11 | Company and university accounts restricted until admin approval (Must) | US-COMP-05, US-ADM-01 |
| AUTH-12 | Lock or throttle after failed attempts; record login events (Must) | US-REL-01 |
| BR-PORT-01 | Only approved or verified items labeled verified | US-COMP-06 |
| BR-PORT-03 | Team project shows role and contribution evidence | US-COMP-06 |
| BR-PORT-06 | Talent discovery respects current consent and visibility | US-COMP-08, US-COMP-05, US-COMP-06, US-COMP-07 |
| BR-REC-01 | Eligibility filters execute before ranking | US-REC-02, US-REC-04 |
| BR-REC-02 | No recommendation score grants authorization or overrides rules | US-REC-02, US-REC-01 (Section 3) |
| BR-REC-03 | Hidden or declined items suppressed for configured period | US-REC-03, US-REC-04 |
| BR-REC-04 | Top-N avoids near-duplicates | US-REC-04 |
| BR-REC-05 | Recommendation states why selected and what limits it | US-REC-02 |
| BR-REC-06 | Unavailable or expired items not actionable | US-REC-02, US-REC-04 |
| BR-REC-07 | Collaborative signals disabled until governance approval | US-REC-05, US-REC-04 |
| BR-REC-08 | Feedback influences ranking only through approved configuration | US-REC-03, US-REC-05, US-REC-04 |
| CAR-06 | Suggest potentially relevant roles with explanations (Should) | US-REC-02 |
| COMP-01 | Search consented candidates by job-relevant filters (Must) | US-COMP-08, US-COMP-05 |
| COMP-02 | Ranking on job-relevant evidence; rationale available (Must) | US-COMP-05 |
| COMP-03 | Evidence summary without private assessment records (Must) | US-COMP-06 |
| COMP-04 | Saved candidate lists and internal notes (Should) | US-COMP-07 |
| COMP-05 | Contact follows consent, rate-limit, anti-abuse rules (Must) | US-COMP-08, US-COMP-07 |
| COMP-06 | Aggregate project and candidate funnel analytics (Should) | US-COMP-07 |
| COMP-07 | Side-by-side comparison of consented candidates (Should) | US-COMP-06 |
| MATCH-01 | Hard eligibility filters before match score (Must) | US-REC-04 |
| MATCH-03 | Reasons, unmet requirements, expected growth (Must) | US-REC-02 |
| MATCH-07 | Growth-oriented matches (Should) | US-REC-04 |
| MATCH-08 | Decline or hide a recommendation with reason (Must) | US-REC-03 |
| NFR-INT-01 | Consistent JSON contracts, statuses, errors (Must) | US-REL-05 |
| NFR-INT-02 | No hard-coded hosts, ports, credentials (Must) | US-REL-04 |
| NFR-INT-03 | Common export formats (Should) | US-ADM-02 |
| NFR-INT-04 | External dependencies expose availability (Must) | US-REC-02, US-REL-05 |
| NFR-INT-05 | Intelligence service replaceable (Should) | US-REL-05 |
| NFR-MNT-01 | Independent deployment or scaling of services (Must) | US-REL-02 |
| NFR-MNT-02 | Rules, configuration, rubrics versioned and separated (Must) | US-REL-05 |
| NFR-MNT-03 | Documented APIs with contract tests (Must) | US-REL-05 |
| NFR-MNT-04 | Deterministic algorithm unit tests (Must) | US-REL-05 |
| NFR-MNT-05 | Reviewable, rehearsed migrations (Must) | US-REL-04 |
| NFR-MNT-06 | CI checks before merge (Should) | US-REL-05 |
| NFR-MNT-07 | Environment-specific configuration (Must) | US-REL-04 |
| NFR-PERF-01 | 95% of reads within 2 seconds (Must) | US-REL-02 |
| NFR-PERF-02 | 95% of intelligence requests within 3 seconds (Must) | US-REC-04, US-REL-02 |
| NFR-PERF-03 | Pagination with maximum page size (Must) | US-COMP-05, US-REL-02 |
| NFR-PERF-04 | No synchronous large exports or bulk jobs (Must) | US-ADM-02, US-REL-02 |
| NFR-PERF-05 | At least 1,000 active sessions (Should) | US-REL-02 |
| NFR-PERF-06 | No unbounded scans or N+1 patterns (Must) | US-COMP-05, US-COMP-07, US-REL-02 |
| NFR-REL-01 | 99.0% monthly availability target (Must) | US-REL-04 |
| NFR-REL-02 | Atomic or compensatable critical writes (Must) | US-REL-04 |
| NFR-REL-03 | Bounded, idempotent retries (Must) | US-REC-04 |
| NFR-REL-04 | Documented backup schedule (Must) | US-REL-04 |
| NFR-REL-05 | Recovery procedure with RTO and RPO (Must) | US-REL-04 |
| NFR-REL-06 | Intelligence failure does not bypass rules (Must) | US-REC-04, US-REL-04, US-REC-01 (Section 3) |
| NFR-SEC-01 | Encrypted transport and TLS (Must) | US-REL-01 |
| NFR-SEC-02 | Secrets stored securely, not in source control (Must) | US-REL-01 |
| NFR-SEC-03 | Adaptive password hashing (Must) | US-REL-01 |
| NFR-SEC-04 | Least privilege, RBAC, scope, ownership (Must) | US-COMP-05, US-ADM-01, US-REL-01, US-REC-01 (Section 3) |
| NFR-SEC-05 | Protection against common web risks (Must) | US-REL-01 |
| NFR-SEC-06 | Audit records for sensitive events (Must) | US-COMP-07, US-ADM-01, US-ADM-02, US-REL-01 |
| NFR-SEC-07 | Minimal PII, purpose-relevant fields (Must) | US-COMP-05, US-COMP-06, US-REL-01, US-REC-01 (Section 3) |
| NFR-SEC-08 | Consent, visibility, export, deletion, closure rights (Must) | US-COMP-08, US-REL-01 |
| NFR-USA-01 | Clear language, status, navigation, errors (Must) | US-REL-03 |
| NFR-USA-02 | Keyboard operable (Must) | US-REL-03 |
| NFR-USA-03 | Contrast and focus visibility (Must) | US-REL-03 |
| NFR-USA-04 | Text alternatives (Must) | US-REL-03 |
| NFR-USA-05 | English and Arabic with RTL (Must) | US-REL-03 |
| NFR-USA-06 | First-time student without training (Should) | US-REL-03 |
| NFR-USA-07 | Score visuals not by color alone (Must) | US-REC-02, US-ADM-02, US-REL-03 |
| NFR-XFA-01 | Contributing factors exposed (Must) | US-REC-02, US-COMP-05, US-REL-05 |
| NFR-XFA-02 | Versions retained for material decisions (Must) | US-REC-04, US-REL-05 |
| NFR-XFA-03 | Protected attributes not used to reduce rank (Must) | US-COMP-05, US-COMP-06, US-REC-04, US-REL-05 |
| NFR-XFA-04 | Route to report or dispute a decision (Must) | US-REC-03, US-REL-05, US-REC-01 (Section 3) |
| NFR-XFA-05 | Monitoring by non-identifying segments (Should) | US-REC-05 |
| NFR-XFA-06 | Configuration changes identify actor, reason, version, rollback (Must) | US-REC-05 |
| NOT-01 | In-app notifications for material events (Must) | US-COMP-08, US-REC-03, US-COMP-07, US-ADM-01 |
| NOT-03 | Idempotent notification generation (Must) | US-COMP-08, US-COMP-07 |
| NOT-04 | Read state and notification history (Must) | US-COMP-08 |
| OD-08 | Production hosting and availability target | US-REL-02, US-REL-04, US-REL-06 |
| OD-10 | Arabic localization scope | US-REL-03 |
| OD-12 | Collaborative filtering threshold and approval | US-REC-05 |
| PORT-02 | Record items show verification state (Must) | US-COMP-06 |
| PORT-03 | Section visibility; private items omitted (Must) | US-COMP-08, US-COMP-05, US-COMP-06 |
| PORT-05 | Team projects show role and contribution (Must) | US-COMP-06 |
| PRJ-03 | Moderation or owner approval before listing (Must) | US-ADM-01 |
| PROF-04 | Profile visibility and consent settings (Must) | US-COMP-08, US-COMP-05 |
| PROF-10 | Role-specific profiles with verification status (Must) | US-ADM-01 |
| REC-01 | Rule-based and content-based methods (Must) | US-REC-02, US-REC-04 |
| REC-02 | Recommend projects, actions, resources, assessments, roles (Must) | US-REC-02, US-REC-04 |
| REC-03 | Explanation and limiting factors (Must) | US-REC-02 |
| REC-04 | Record views, clicks, saves, and other feedback (Must) | US-REC-03, US-REC-04 |
| REC-05 | Diversity controls (Should) | US-REC-04 |
| REC-06 | Collaborative signals disabled until approval (Must) | US-REC-05, US-REC-04 |
| REC-07 | Assistant identifies uncertainty, no guaranteed outcomes (Must) | US-REC-01 (Section 3) |
| REC-08 | Report unsafe, irrelevant, or unfair recommendation (Must) | US-REC-03, US-REC-05, US-REC-01 (Section 3) |
| ROAD-12 | Recommend approved learning resources (Must) | US-REC-02 |
| TC-01 | Test case: Successful verified registration | US-REL-05 |
| TC-02 | Test case: Unauthorized role access | US-REL-01, US-REL-05 |
| TC-03 | Test case: Skill level valid evidence | US-REL-05 |
| TC-04 | Test case: Invalid skill level | US-REL-05 |
| TC-05 | Test case: No negative gap | US-REL-05 |
| TC-06 | Test case: Critical cap | US-REL-05 |
| TC-07 | Test case: Roadmap prerequisite order | US-REL-05 |
| TC-08 | Test case: No eligible projects | US-REC-02, US-REC-04, US-REL-05 |
| TC-09 | Test case: Growth-oriented project rank | US-REC-04, US-REL-05 |
| TC-10 | Test case: Duplicate application | US-REL-05 |
| TC-11 | Test case: Versioned submission | US-REL-05 |
| TC-12 | Test case: Final evaluation | US-REL-05 |
| TC-13 | Test case: Consent-aware talent search | US-COMP-08, US-COMP-05, US-REL-05 |
| TC-14 | Test case: Recommendation explanation | US-REC-02, US-REL-05 |
| TC-15 | Test case: Service timeout | US-REC-04, US-REL-04, US-REL-05 |
| TC-16 | Test case: Algorithm reproducibility | US-REC-04, US-REL-05 |
| TC-17 | Test case: Arabic interface | US-REL-03, US-REL-05 |
| TC-18 | Test case: Backup restoration | US-REL-04, US-REL-05 |
| TC-19 | Test case: Organization verification restriction | US-ADM-01, US-REL-05 |
| TC-20 | Test case: Failed login protection | US-REL-01, US-REL-05 |
| TC-21 | Test case: Milestone submission and extension | US-REL-05 |
| TC-22 | Test case: Automated then human evaluation | US-REL-05 |
| TC-23 | Test case: Career journey next action | US-REL-05 |
| TC-24 | Test case: Candidate comparison privacy | US-COMP-06, US-REL-05 |
| UC-05 | Generate Readiness and Career Roadmap | US-REC-02 |
| UC-06 | Discover and Apply to a Project | US-REC-02 |
| UC-07 | Publish and Manage a Project | US-ADM-01 |
| UC-09 | Submit Project Deliverables (step 2, assistant) | US-REC-01 (Section 3) |
| UC-12 | Discover Talent | US-COMP-08, US-COMP-05, US-COMP-06, US-COMP-07 |
| WRK-06 | Assistant gives bounded guidance without doing the work (Must) | US-REC-01 (Section 3) |
| SRS §2.4.2 | Out of scope for the initial release | US-COMP-06, US-REC-01 (Section 3), Section 24 |
| SRS §3.6 | Design and delivery constraints (assistant) | US-REC-01 (Section 3) |
| SRS §7.1 / §7.1.1 | User interface requirements and Career Journey view | US-REC-02, US-REL-03 |
| SRS §7.3 | API standards | US-REL-01, US-REL-05, US-REC-02 |
| SRS §8.5, Table 42 | Environment strategy | US-REL-04, US-REL-06 |
| SRS §8.6 | Technical constraints | US-REC-04, US-REL-01, US-REL-02, US-REL-04 |
| SRS §9.5 | Data retention and deletion | US-ADM-02, US-REC-05, US-REL-04 |
| SRS §10.8 | Recommendation system (steps 11 to 18) | US-REC-04, Section 23 |
| SRS §10.8.1, Table 56 | Recommendation feedback events | US-REC-03, US-REC-04 |
| SRS Table 43 | Entities: Recommendation, Feedback Event | US-REC-02, US-REC-04 |
| SRS Table 44 | Duplicate detection (recommendation events) | US-REC-04 |
| SRS Table 52 | Readiness bands (talent filter) | US-COMP-05 |
| SRS Table 58 | Algorithmic edge cases | US-REC-02, US-REC-04, US-REC-01 (Section 3) |
| SRS Table 75 | Status dictionaries: Recommendation, Account, Project, Application | US-REC-03, US-REC-04, US-ADM-01, US-COMP-07 |
| SRS Table 9 | Role-permission summary (Admin & audit scopes) | US-ADM-02 |
| SRS §12.1, Table 67 | Security control domains | US-REL-01, US-REL-04, US-ADM-02 |
| SRS §12.2 | Privacy principles | US-COMP-08, US-ADM-02, US-REL-01 |
| SRS §12.3, Table 68 | Fairness controls | US-COMP-05, US-REC-05 |
| SRS §12.4, Table 69 | Algorithm governance and records | US-REC-05, US-REL-05, US-REL-06 |
| SRS §12.5 | AI assistant boundaries | US-REC-01 (Section 3) |
| SRS §12.6 | Decision incident and dispute flow | US-REC-03, US-REC-05 |
| SRS §14.1, Table 76 | Verification strategy | US-REL-05, US-REL-06 |
| SRS §14.3 | MVP acceptance criteria | Section 22, US-REL-05, US-REL-06, US-ADM-01 |
| SRS §14.4, Table 78 | Definition of Done | Section 22, US-REL-05, US-REL-06 |
| SRS §15.1, Table 79 | Phases 7, 8, and 9 | Sections 1 and 2 |
| SRS §15.3, Table 81 | Milestones M6 and M7 | Section 22, US-REL-06 |
| SRS §15.4 | Change management | US-REL-06 |
| SRS §16.2 / §16.3 | Risk review cadence and contingency priorities | US-REL-01, US-REL-04, US-REL-06 |
| SRS Table 82 | Risks R-05, R-06, R-08, R-12, R-13, R-14, R-15, R-16 | US-REC-05, US-REL-01, US-REL-04, US-REL-06, Section 3 |

### Coverage Check

All 150 in-scope SRS IDs and the 29 SRS sections and tables listed above are covered by at least one Sprint 6 user story or by the acceptance check in Section 3. This includes REC-01 to REC-08, BR-REC-01 to BR-REC-08, COMP-01 to COMP-07, ADL-01 to ADL-20, all 45 NFR requirements (NFR-PERF, NFR-REL, NFR-SEC, NFR-USA, NFR-MNT, NFR-XFA, NFR-INT), ADM-01 and ADM-03 to ADM-08, test cases TC-01 to TC-24, and UC-12. University/partner requirements (UNI-01 to UNI-04) are deferred to a separate Institutions Sprint. No in-scope item is left without a story.

### Notes

- Some IDs were already traced in earlier sprints, for example REC-01 to REC-04 and REC-06 to REC-08 in Sprint 3 (US-REC-01), COMP-01 to COMP-07 in the Sprint 4 draft of US-COMP-05 to US-COMP-07, and ADL-01 to ADL-19 in Sprint 2 (US-INT-01). They appear again here because Sprint 6 completes or re-verifies them for the release.
- ADM-02 (expert configuration management) was delivered for rubrics in Sprint 5 (US-EVA-05). Sprint 6 adds recommendation configuration under ADM-05, ADM-08, and NFR-XFA-06 in US-REC-05.
- The SRS does not define dedicated screens for talent discovery, recommendations, or administration in §7.1.1. The screens in this document come from UC-12, the requirement tables, and the general interface rules in SRS §7.1.
- Where the SRS does not give a value (limits, periods, thresholds, formats, segments, scales), this document marks it as to be confirmed with the team and lists it under Open Questions (OQ-40 to OQ-66).
