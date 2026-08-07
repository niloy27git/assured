-- Assured Compliance Lite — Supabase Schema + Seed Data
-- Run this against your Supabase project to create all tables and initial data

-- ============================================================
-- SCHEMA
-- ============================================================

CREATE TABLE IF NOT EXISTS obligations (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  source_type TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unknown',
  owning_agent TEXT NOT NULL,
  quality_area TEXT,
  evidence_count INTEGER NOT NULL DEFAULT 0,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS policies (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'current',
  obligation_ref TEXT,
  review_cadence_days INTEGER NOT NULL DEFAULT 365,
  last_reviewed_at TIMESTAMPTZ,
  next_review_due TIMESTAMPTZ,
  superseded_reason TEXT,
  current_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incidents (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  reg176_category TEXT,
  requires_notification BOOLEAN NOT NULL DEFAULT FALSE,
  notification_window_hours INTEGER,
  notification_deadline TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'open',
  notified_at TIMESTAMPTZ,
  notified_by TEXT,
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ratio_snapshots (
  id SERIAL PRIMARY KEY,
  room_id TEXT NOT NULL,
  room_name TEXT NOT NULL,
  age_group TEXT,
  children_present INTEGER NOT NULL,
  educators_present INTEGER NOT NULL,
  required_ratio TEXT NOT NULL,
  actual_ratio TEXT NOT NULL,
  compliant BOOLEAN NOT NULL,
  breach TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS educator_qualifications (
  id SERIAL PRIMARY KEY,
  educator_name TEXT NOT NULL,
  room_id TEXT NOT NULL,
  room_name TEXT NOT NULL,
  qualification TEXT NOT NULL,
  first_aid_expiry TEXT,
  wwcc_expiry TEXT,
  anaphylaxis_expiry TEXT,
  asthma_expiry TEXT,
  wwcc_status TEXT NOT NULL DEFAULT 'valid',
  qualified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS record_items (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'complete',
  expiry_date TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS qip_items (
  id SERIAL PRIMARY KEY,
  quality_area TEXT NOT NULL,
  element TEXT NOT NULL,
  goal TEXT NOT NULL,
  strategies TEXT,
  progress TEXT NOT NULL DEFAULT 'not_started',
  evidence_notes TEXT,
  target_date TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS approval_requests (
  id SERIAL PRIMARY KEY,
  action_type TEXT NOT NULL,
  description TEXT NOT NULL,
  risk_tier INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_by TEXT NOT NULL,
  decided_by TEXT,
  decided_at TIMESTAMPTZ,
  notes TEXT,
  entity_type TEXT,
  entity_id INTEGER,
  deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  actor_role TEXT,
  detail TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SEED DATA
-- ============================================================

-- Obligations
INSERT INTO obligations (title, description, source_type, source_ref, status, owning_agent, quality_area, evidence_count) VALUES
('Educator-to-child ratios maintained at all times', 'Educators must maintain prescribed ratios in all rooms', 'national_regulation', 'Reg 123', 'compliant', 'ratios', 'QA4 - Staffing Arrangements', 3),
('Educator qualifications meet NQF requirements', 'All educators must hold approved qualifications', 'national_regulation', 'Reg 137', 'at_risk', 'ratios', 'QA4 - Staffing Arrangements', 1),
('WWCC held by all educators', 'Working With Children Check required for all staff', 'national_regulation', 'Reg 102', 'compliant', 'ratios', 'QA7 - Governance & Leadership', 6),
('Child safe policy current and ratified', 'Child Safe Policy must be reviewed annually', 'policy', 'Policy-001', 'compliant', 'policy', 'QA7 - Governance & Leadership', 2),
('Incident notification within 24 hours', 'Serious incidents must be notified to regulatory authority within 24 hours', 'national_regulation', 'Reg 176', 'breached', 'incident', 'QA2 - Children''s Health & Safety', 0),
('Emergency evacuation procedures current', 'Emergency management plan reviewed annually', 'policy', 'Policy-EMG', 'at_risk', 'policy', 'QA2 - Children''s Health & Safety', 1),
('Enrolment records complete and current', 'Enrolment records maintained for all enrolled children', 'national_regulation', 'Reg 168', 'compliant', 'records', 'QA7 - Governance & Leadership', 8),
('WWCC records maintained for all staff', 'Working With Children Check records for all staff and volunteers', 'national_regulation', 'Reg 102', 'at_risk', 'records', 'QA7 - Governance & Leadership', 4),
('QIP reviewed and updated annually', 'Quality Improvement Plan must be reviewed at least annually', 'nqs_element', 'Element 7.2.2', 'at_risk', 'qip', 'QA7 - Governance & Leadership', 1),
('Service philosophy embedded in practice', 'Educational program reflects service philosophy', 'nqs_element', 'Element 1.1.1', 'compliant', 'qip', 'QA1 - Educational Program', 5)
ON CONFLICT DO NOTHING;

-- Policies
INSERT INTO policies (title, description, status, obligation_ref, review_cadence_days, last_reviewed_at, next_review_due, current_version) VALUES
('Child Safe Policy', 'Policy outlining procedures to keep children safe from harm', 'current', 'Reg 168', 365, NOW() - INTERVAL '2 months', NOW() + INTERVAL '10 months', 3),
('Incident, Injury, Trauma & Illness Policy', 'Procedures for managing and reporting incidents', 'current', 'Reg 176', 365, NOW() - INTERVAL '6 months', NOW() + INTERVAL '6 months', 2),
('Emergency Management & Evacuation Policy', 'Emergency procedures including fire evacuation and lockdown', 'review_due', 'Reg 97', 365, NOW() - INTERVAL '13 months', NOW() - INTERVAL '1 month', 1),
('Educator Supervision Policy', 'Adequate supervision of children at all times', 'current', 'Reg 100', 365, NOW() - INTERVAL '3 months', NOW() + INTERVAL '9 months', 2),
('Sleep, Rest & Relaxation Policy', 'Safe sleep practices for infants and toddlers', 'review_due', 'Reg 81', 365, NOW() - INTERVAL '14 months', NOW() - INTERVAL '2 months', 1),
('Excursion & Incursion Policy', 'Risk management for off-site activities', 'superseded', 'Reg 100', 365, NOW() - INTERVAL '24 months', NOW() - INTERVAL '12 months', 1),
('Enrolment & Orientation Policy', 'Procedures for enrolling new children and families', 'current', 'Reg 156', 730, NOW() - INTERVAL '1 month', NOW() + INTERVAL '23 months', 4)
ON CONFLICT DO NOTHING;

-- Incidents
INSERT INTO incidents (title, description, category, reg176_category, requires_notification, notification_window_hours, notification_deadline, status, occurred_at) VALUES
('Child fall from climbing equipment — serious laceration', 'Child aged 3 fell from climbing frame, sustained laceration requiring hospital treatment', 'serious_injury', 'Reg 176 - serious injury', true, 24, NOW() - INTERVAL '2 hours', 'overdue', NOW() - INTERVAL '26 hours'),
('Fire alarm activation — building evacuated', 'Smoke detector triggered by cooking smoke in kitchen. Full evacuation completed in 4 minutes.', 'emergency', 'Reg 176 - emergency', true, 24, NOW() + INTERVAL '3 hours', 'open', NOW() - INTERVAL '21 hours'),
('Child illness — gastroenteritis cluster', 'Three children presented with vomiting and diarrhoea symptoms', 'illness', NULL, false, NULL, NULL, 'closed', NOW() - INTERVAL '5 days'),
('Missing medication — EpiPen not in bag', 'Child''s prescribed EpiPen not found in medication bag during morning check', 'other', NULL, false, NULL, NULL, 'notified', NOW() - INTERVAL '3 days')
ON CONFLICT DO NOTHING;

-- Ratio Snapshots
INSERT INTO ratio_snapshots (room_id, room_name, age_group, children_present, educators_present, required_ratio, actual_ratio, compliant, breach) VALUES
('room-babies', 'Babies Room', '0-2 years', 8, 4, '1:4', '1:2', true, NULL),
('room-toddlers', 'Toddlers Room', '2-3 years', 12, 2, '1:5', '1:6', false, 'Ratio 6:1 exceeds required 1:5'),
('room-preschool', 'Preschool Room', '3-5 years', 20, 5, '1:11', '1:4', true, NULL)
ON CONFLICT DO NOTHING;

-- Educator Qualifications
INSERT INTO educator_qualifications (educator_name, room_id, room_name, qualification, first_aid_expiry, wwcc_expiry, anaphylaxis_expiry, asthma_expiry, wwcc_status, qualified) VALUES
('Sarah Mitchell', 'room-babies', 'Babies Room', 'Diploma of Early Childhood Education', '2027-03-15', '2026-08-20', '2026-09-01', '2026-09-01', 'valid', true),
('James Okafor', 'room-babies', 'Babies Room', 'Certificate III in ECEC', '2026-09-10', '2026-08-15', '2026-10-15', '2026-10-15', 'expiring', true),
('Priya Sharma', 'room-toddlers', 'Toddlers Room', 'Diploma of Early Childhood Education', '2025-12-01', '2027-01-30', '2026-11-20', '2026-11-20', 'valid', true),
('Tom Nguyen', 'room-toddlers', 'Toddlers Room', 'Certificate III in ECEC', '2027-06-01', NULL, '2027-02-10', '2027-02-10', 'missing', false),
('Alice Chen', 'room-preschool', 'Preschool Room', 'Bachelor of Education (Early Childhood)', '2027-01-20', '2028-03-10', '2026-12-01', '2026-12-01', 'valid', true),
('Marcus Webb', 'room-preschool', 'Preschool Room', 'Diploma of Early Childhood Education', '2026-10-05', '2026-09-30', '2027-04-15', '2027-04-15', 'valid', true)
ON CONFLICT DO NOTHING;

-- Record Items
INSERT INTO record_items (category, subject, description, status, expiry_date, notes) VALUES
('enrolment', 'Child enrolment — Liam Patterson', 'Signed enrolment form, immunisation records', 'complete', NULL, NULL),
('enrolment', 'Child enrolment — Sofia Rodriguez', 'Signed enrolment form', 'missing', NULL, 'Awaiting immunisation record'),
('wwcc', 'WWCC — Sarah Mitchell', 'Working With Children Check', 'complete', '2026-08-20', NULL),
('wwcc', 'WWCC — Tom Nguyen', 'Working With Children Check not submitted', 'missing', NULL, 'Educator notified 2x'),
('wwcc', 'WWCC — James Okafor', 'Working With Children Check expiring soon', 'expiring', '2026-08-15', 'Renewal in progress'),
('staff', 'Staff record — Priya Sharma', 'Employment contract, qualifications, references', 'complete', NULL, NULL),
('staff', 'Staff record — Marcus Webb', 'Employment contract on file', 'complete', NULL, NULL),
('medical', 'Anaphylaxis plan — Ethan Kim', 'ASCIA action plan for anaphylaxis', 'complete', '2027-02-01', NULL),
('medical', 'Asthma plan — Mia Johnson', 'Asthma action plan expired', 'expired', '2026-06-30', 'Parent contacted for renewal'),
('attendance', 'Attendance register — Babies Room', 'Daily sign-in/sign-out records', 'complete', NULL, NULL),
('attendance', 'Attendance register — Preschool Room', 'Daily sign-in/sign-out records', 'complete', NULL, NULL)
ON CONFLICT DO NOTHING;

-- QIP Items
INSERT INTO qip_items (quality_area, element, goal, strategies, progress, evidence_notes, target_date) VALUES
('QA1', '1.1.1', 'Embed intentional teaching across all learning environments', 'Develop 12-week programming cycle; mentor new educators in planning', 'in_progress', 'Programming templates updated; 2 of 4 planning meetings completed', '2026-09-30'),
('QA2', '2.1.1', 'Strengthen incident prevention through risk assessments', 'Audit all play spaces monthly; update risk assessment templates', 'in_progress', 'Risk assessment template updated; 2 audits completed', '2026-08-31'),
('QA3', '3.1.1', 'Improve outdoor environment to maximise natural materials', 'Source loose-parts resources; redesign sandpit area', 'not_started', NULL, '2026-11-30'),
('QA4', '4.2.2', 'Implement peer mentoring program for Certificate III educators', 'Pair each Certificate III educator with a Diploma-qualified mentor', 'achieved', 'All pairs established; fortnightly check-ins running', '2026-07-31'),
('QA5', '5.1.1', 'Strengthen family communication through digital portfolio system', 'Trial Storypark for 3 months; gather family feedback', 'in_progress', 'Trial underway; 18/24 families activated accounts', '2026-09-15'),
('QA6', '6.2.1', 'Build partnerships with local Aboriginal community elders', 'Contact local Land Council; invite elder to share stories quarterly', 'not_started', NULL, '2026-12-01'),
('QA7', '7.1.1', 'Develop succession planning for service leadership', 'Identify potential future leaders; create development plans', 'not_started', NULL, '2026-10-31')
ON CONFLICT DO NOTHING;

-- Approval Requests
INSERT INTO approval_requests (action_type, description, risk_tier, status, requested_by, entity_type, entity_id, deadline) VALUES
('regulatory_notification', 'Submit Reg 176 notification to ACECQA for serious injury incident — child fall on 7 Aug', 3, 'pending', 'Sarah Mitchell', 'incident', 1, NOW() + INTERVAL '2 hours'),
('policy_update', 'Approve updated Emergency Management & Evacuation Policy v2 for ratification', 2, 'pending', 'Alice Chen', 'policy', 3, NOW() + INTERVAL '2 days'),
('staff_action', 'Approve formal performance improvement plan for educator with missing WWCC', 2, 'pending', 'Marcus Webb', 'record_item', 4, NOW() + INTERVAL '3 days'),
('ratio_variance', 'Approve temporary ratio variance for toddler room pending new hire start date', 1, 'approved', 'Priya Sharma', 'ratio_snapshot', 2, NULL)
ON CONFLICT DO NOTHING;

-- Update decided approval
UPDATE approval_requests SET decided_by = 'Director', decided_at = NOW() - INTERVAL '1 hour', notes = 'Approved pending new hire orientation completion' WHERE action_type = 'ratio_variance';

-- Audit Log
INSERT INTO audit_log (action, entity, entity_id, actor, actor_role, detail, timestamp) VALUES
('create', 'incident', '1', 'Sarah Mitchell', 'Lead Educator', 'Child fall from climbing equipment', NOW() - INTERVAL '26 hours'),
('create', 'approval_request', '1', 'Sarah Mitchell', 'Lead Educator', 'regulatory_notification', NOW() - INTERVAL '25 hours'),
('create', 'incident', '2', 'Alice Chen', 'Room Leader', 'Fire alarm activation', NOW() - INTERVAL '21 hours'),
('snapshot', 'ratio', 'room-toddlers', 'system', NULL, 'Toddlers Room breach: 6:1 exceeds required 1:5', NOW() - INTERVAL '4 hours'),
('approved', 'approval_request', '4', 'Director', 'Director', 'Approved pending new hire orientation completion', NOW() - INTERVAL '1 hour'),
('create', 'approval_request', '2', 'Alice Chen', 'Room Leader', 'policy_update', NOW() - INTERVAL '1 day'),
('update', 'policy', '3', 'system', NULL, 'Status set to review_due', NOW() - INTERVAL '2 days'),
('mark_notified', 'incident', '4', 'Marcus Webb', 'Educator', 'Regulator notified', NOW() - INTERVAL '3 days'),
('create', 'record_item', '9', 'Director', 'Director', 'Asthma plan expired — parent contacted', NOW() - INTERVAL '5 days')
ON CONFLICT DO NOTHING;
