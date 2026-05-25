-- =============================================================================
-- ContractScan AI — Seed Data
-- Run: mysql -u root -proot contract_scan < seed-data.sql
-- =============================================================================

SET NAMES utf8mb4;
START TRANSACTION;

-- ---------------------------------------------------------------------------
-- Clean up existing seed data (child tables first for FK safety)
-- ---------------------------------------------------------------------------
DELETE FROM clause_comments         WHERE id LIKE 'seed-%';
DELETE FROM contract_clauses        WHERE id LIKE 'seed-%';
DELETE FROM usage_records           WHERE id LIKE 'seed-%';
DELETE FROM audit_logs              WHERE id LIKE 'seed-%';
DELETE FROM contracts               WHERE id LIKE 'seed-%';
DELETE FROM subscriptions           WHERE id LIKE 'seed-%';
DELETE FROM subscription_events     WHERE id LIKE 'seed-%';
DELETE FROM workspace_members       WHERE id LIKE 'seed-%';
DELETE FROM workspace_invitations   WHERE id LIKE 'seed-%';
DELETE FROM workspaces              WHERE id LIKE 'seed-%';
DELETE FROM profiles                WHERE id LIKE 'seed-%';

-- ===========================================================================
-- 1. PROFILES (4 users)
-- ===========================================================================
-- All passwords are BCrypt($2a$12$) hash of "password123"
INSERT INTO profiles (id, email, password_hash, full_name, avatar_url, language, email_verified_at, onboarding_completed_at, created_at, updated_at) VALUES
('seed-user-001', 'admin@acme.com', '$2a$12$LJ3m4ys3Lk0TSwHCpNqrCOq7n/M2XgZ1Fj5qFjTlsJBpXcZf/OjLi', 'Admin User',       NULL, 'en', '2026-01-15 09:05:00.000', '2026-01-15 09:15:00.000', '2026-01-15 09:00:00.000', '2026-01-15 09:00:00.000'),
('seed-user-002', 'legal@acme.com', '$2a$12$LJ3m4ys3Lk0TSwHCpNqrCOq7n/M2XgZ1Fj5qFjTlsJBpXcZf/OjLi', 'Legal User',       NULL, 'zh-CN', '2026-01-20 10:05:00.000', '2026-01-20 10:20:00.000', '2026-01-20 10:00:00.000', '2026-01-20 10:00:00.000'),
('seed-user-003', 'member@acme.com', '$2a$12$LJ3m4ys3Lk0TSwHCpNqrCOq7n/M2XgZ1Fj5qFjTlsJBpXcZf/OjLi', 'Member User',      NULL, 'zh-CN', '2026-02-01 08:05:00.000', '2026-02-01 08:15:00.000', '2026-02-01 08:00:00.000', '2026-02-01 08:00:00.000'),
('seed-user-004', 'owner@startup.xyz', '$2a$12$LJ3m4ys3Lk0TSwHCpNqrCOq7n/M2XgZ1Fj5qFjTlsJBpXcZf/OjLi', 'Startup Owner',    NULL, 'en', '2026-03-01 14:05:00.000', '2026-03-01 14:10:00.000', '2026-03-01 14:00:00.000', '2026-03-01 14:00:00.000');

-- ===========================================================================
-- 2. WORKSPACES (2)
-- ===========================================================================
INSERT INTO workspaces (id, name, slug, created_at, updated_at) VALUES
('seed-ws-acme-001',     'Acme Corporation', 'seed-acme-corp',     '2026-01-15 09:10:00.000', '2026-01-15 09:10:00.000'),
('seed-ws-startup-001',  'StartupXYZ',       'seed-startupxyz',    '2026-03-01 14:05:00.000', '2026-03-01 14:05:00.000');

-- ===========================================================================
-- 3. WORKSPACE MEMBERSHIPS (4)
-- ===========================================================================
INSERT INTO workspace_members (id, workspace_id, user_id, role, joined_at, invited_by) VALUES
('seed-wm-001', 'seed-ws-acme-001',    'seed-user-001', 'admin',  '2026-01-15 09:10:00.000', NULL),
('seed-wm-002', 'seed-ws-acme-001',    'seed-user-002', 'member', '2026-01-20 10:10:00.000', 'seed-user-001'),
('seed-wm-003', 'seed-ws-acme-001',    'seed-user-003', 'member', '2026-02-01 08:10:00.000', 'seed-user-001'),
('seed-wm-004', 'seed-ws-startup-001', 'seed-user-004', 'admin',  '2026-03-01 14:05:00.000', NULL);

-- ===========================================================================
-- 4. SUBSCRIPTIONS (2)
-- ===========================================================================
INSERT INTO subscriptions (id, workspace_id, stripe_customer_id, stripe_subscription_id, tier, status, current_period_start, current_period_end, created_at, updated_at) VALUES
('seed-sub-001', 'seed-ws-acme-001',    'cus_acme001', 'sub_acme001', 'pro',  'active', '2026-05-01 00:00:00.000', '2026-06-01 00:00:00.000', '2026-01-15 09:10:00.000', '2026-05-01 00:00:00.000'),
('seed-sub-002', 'seed-ws-startup-001', NULL,           NULL,          'free', 'active', NULL,                       NULL,                       '2026-03-01 14:05:00.000', '2026-03-01 14:05:00.000');

-- ===========================================================================
-- 5. CONTRACTS (7)
--    Status values per schema CHECK: uploading|pending|analyzing|completed|failed
--    "DRAFT" = pending, "ANALYZED" = completed
-- ===========================================================================
INSERT INTO contracts (id, workspace_id, uploaded_by, file_name, file_path, file_size, file_type, file_hash, page_count, status, overall_risk_score, high_risk_count, medium_risk_count, low_risk_count, created_at, updated_at) VALUES
-- Acme Corporation contracts
('seed-contract-001', 'seed-ws-acme-001', 'seed-user-002', 'Master Service Agreement 2025.pdf', '/contracts/seed-acme-corp/master-service-agreement-2025.pdf', 430080, 'pdf', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000001', 15, 'pending',   NULL,   0, 0, 0, '2026-05-10 09:30:00.000', '2026-05-10 09:30:00.000'),
('seed-contract-002', 'seed-ws-acme-001', 'seed-user-001', 'Software License Agreement.pdf',       '/contracts/seed-acme-corp/software-license-agreement.pdf',       389120, 'pdf', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000002', 12, 'completed', 43.57, 2, 2, 3, '2026-05-12 10:00:00.000', '2026-05-12 10:45:00.000'),
('seed-contract-003', 'seed-ws-acme-001', 'seed-user-001', 'Employment Contract - John Doe.pdf',    '/contracts/seed-acme-corp/employment-contract-john-doe.pdf',      256000, 'pdf', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000003',  8, 'completed', 44.17, 1, 4, 1, '2026-05-15 11:00:00.000', '2026-05-15 11:35:00.000'),
('seed-contract-004', 'seed-ws-acme-001', 'seed-user-002', 'NDA - Vendor XYZ.pdf',                 '/contracts/seed-acme-corp/nda-vendor-xyz.pdf',                   184320, 'pdf', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000004',  5, 'pending',   NULL,   0, 0, 0, '2026-05-18 14:00:00.000', '2026-05-18 14:00:00.000'),
-- StartupXYZ contracts
('seed-contract-005', 'seed-ws-startup-001', 'seed-user-004', 'SaaS Terms of Service.pdf',          '/contracts/seed-startupxyz/saas-terms-of-service.pdf',           532480, 'pdf', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000005', 18, 'pending',   NULL,   0, 0, 0, '2026-05-08 10:00:00.000', '2026-05-08 10:00:00.000'),
('seed-contract-006', 'seed-ws-startup-001', 'seed-user-004', 'Investor Agreement Seed Round.pdf',  '/contracts/seed-startupxyz/investor-agreement-seed-round.pdf',   696320, 'pdf', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000006', 22, 'completed', 42.50, 2, 2, 2, '2026-05-14 13:00:00.000', '2026-05-14 14:10:00.000'),
('seed-contract-007', 'seed-ws-startup-001', 'seed-user-004', 'Freelancer Agreement.docx',          '/contracts/seed-startupxyz/freelancer-agreement.docx',           153600, 'docx','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b78000007',  6, 'pending',   NULL,   0, 0, 0, '2026-05-20 16:00:00.000', '2026-05-20 16:00:00.000');

-- ===========================================================================
-- 6. CONTRACT CLAUSES (19 clauses across 3 completed contracts)
--    Risk levels: high|medium|low|info
--    Categories: indemnification|limitation_of_liability|termination|confidentiality|
--                payment_terms|intellectual_property|non_compete|governing_law|
--                force_majeure|data_privacy|warranty|dispute_resolution|other
-- ===========================================================================

-- --- Software License Agreement (seed-contract-002): 7 clauses ---

INSERT INTO contract_clauses (id, contract_id, clause_text, clause_hash, risk_level, risk_score, category, explanation, suggestion, suggested_language, page_number, position_data, user_note, is_risk_accepted, created_at) VALUES
('seed-clause-001', 'seed-contract-002',
 'Licensor grants Licensee a non-exclusive, non-transferable license to use the Software in accordance with the terms of this Agreement. The license is limited to internal business purposes only and does not include the right to sublicense, distribute, or modify the Software.',
 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2',
 'low', 15.00, 'intellectual_property',
 'Standard license grant clause with typical restrictions. The scope is clearly limited to internal use, which is favorable for the licensor but could constrain the licensee if they need to involve contractors or subsidiaries.',
 'Add explicit language permitting use by affiliated entities and third-party contractors operating on behalf of the licensee. Consider clarifying whether the license covers updates and new versions released during the term.',
 'Licensee may permit its affiliates and third-party service providers to access and use the Software solely on Licensee''s behalf and for Licensee''s internal business purposes, provided Licensee remains fully liable for their compliance.',
 2, '{"start": 0, "end": 512}', NULL, 0, '2026-05-12 10:30:00.000'),

('seed-clause-002', 'seed-contract-002',
 'In no event shall Licensor be liable for any indirect, special, incidental, or consequential damages arising out of or relating to this Agreement, including but not limited to loss of profits, business interruption, or loss of data, regardless of the legal theory asserted and even if Licensor has been advised of the possibility of such damages. Licensor''s total aggregate liability under this Agreement shall not exceed the license fees paid by Licensee in the twelve (12) months preceding the claim.',
 'b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3',
 'high', 85.00, 'limitation_of_liability',
 'Broad and one-sided liability waiver that severely limits the licensee''s recourse in the event of software failure, data breach, or service interruption. The liability cap at 12 months of fees is common but may be insufficient for enterprise-level damages. The exclusion of consequential damages is particularly concerning for a business-critical software tool.',
 'Negotiate a higher liability cap (e.g., 24 months of fees or 2-3x annual contract value). Add explicit carve-outs for gross negligence, willful misconduct, breach of confidentiality, and intellectual property infringement. Consider adding service-level credits for performance failures.',
 'Notwithstanding the foregoing, the limitations in this Section shall not apply to: (a) Licensor''s gross negligence or willful misconduct; (b) breach of confidentiality obligations; (c) infringement of Licensee''s intellectual property rights; or (d) personal injury or death. For all other claims, Licensor''s total liability shall not exceed two (2) times the annual license fees.',
 5, '{"start": 0, "end": 680}', NULL, 0, '2026-05-12 10:32:00.000'),

('seed-clause-003', 'seed-contract-002',
 'Licensee shall pay annual license fees of Fifty Thousand Dollars ($50,000.00) within thirty (30) days of the invoice date. Licensor reserves the right to increase the license fees for each subsequent renewal term by up to five percent (5%) without prior negotiation. Late payments shall accrue interest at the rate of one and one-half percent (1.5%) per month.',
 'c3d4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4',
 'medium', 55.00, 'payment_terms',
 'Payment terms are clearly defined but include automatic annual increases of 5% without renegotiation rights for the licensee. The late payment interest rate of 1.5% per month (18% annually) is relatively high and could become burdensome.',
 'Cap annual increases at the lesser of 5% or the Consumer Price Index (CPI) change. Reduce the late payment interest rate to a more standard level (e.g., 1% per month or the maximum allowed by applicable law). Request a 45-day payment window for the initial invoice.',
 'Annual fee increases shall not exceed the lesser of three percent (3%) or the year-over-year change in the Consumer Price Index for All Urban Consumers (CPI-U). Late payments shall bear interest at the lesser of one percent (1%) per month or the maximum rate permitted by applicable law.',
 7, '{"start": 0, "end": 420}', NULL, 0, '2026-05-12 10:34:00.000'),

('seed-clause-004', 'seed-contract-002',
 'Licensee agrees to indemnify, defend, and hold harmless Licensor and its officers, directors, employees, and agents from and against any and all claims, damages, losses, liabilities, and expenses (including reasonable attorneys'' fees) arising out of or related to Licensee''s use of the Software. This indemnification obligation survives termination of this Agreement.',
 'd4e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5',
 'high', 75.00, 'indemnification',
 'One-sided indemnification clause that places all liability on the licensee without any reciprocal obligation from the licensor. This is particularly concerning for IP infringement claims that may arise from the licensor''s own software.',
 'Negotiate for mutual indemnification. The licensor should indemnify the licensee against claims that the Software infringes third-party intellectual property rights. Narrow the licensee''s indemnification to actual breach of the Agreement or misuse of the Software.',
 'Licensor shall indemnify Licensee against any third-party claim that the Software infringes any patent, copyright, or trade secret. Licensee shall indemnify Licensor against claims arising from Licensee''s use of the Software in violation of this Agreement or applicable law. The indemnifying party shall have sole control of the defense of any such claim.',
 9, '{"start": 0, "end": 550}', NULL, 0, '2026-05-12 10:36:00.000'),

('seed-clause-005', 'seed-contract-002',
 'Either party may terminate this Agreement upon ninety (90) days'' written notice to the other party. Upon termination, Licensee shall immediately cease all use of the Software and certify in writing that all copies have been destroyed. No refund of prepaid fees shall be provided upon termination for convenience.',
 'e5f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6',
 'medium', 45.00, 'termination',
 'Standard termination provision but lacks any obligation for the licensor to refund prepaid fees upon termination without cause. This could result in the licensee paying for a full year while only receiving a few months of service.',
 'Add pro-rata refund provisions for prepaid fees upon termination without cause by the licensee. Consider a shorter notice period (30-60 days) for termination for convenience. Add data export and transition assistance obligations.',
 'Upon termination without cause by Licensee, Licensor shall refund any prepaid but unearned fees on a pro-rata basis within thirty (30) days. Licensor shall provide reasonable transition assistance and allow Licensee to export all Licensee data for a period of thirty (30) days post-termination.',
 11, '{"start": 0, "end": 380}', NULL, 0, '2026-05-12 10:38:00.000'),

('seed-clause-006', 'seed-contract-002',
 'Each party agrees to maintain the confidentiality of all proprietary and confidential information disclosed by the other party during the term of this Agreement and for a period of three (3) years thereafter. Confidential information does not include information that is publicly available, independently developed, or rightfully received from a third party.',
 'f6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7',
 'low', 20.00, 'confidentiality',
 'Standard mutual confidentiality clause with reasonable exceptions. The three-year post-termination obligation is typical and generally acceptable. The definition of confidential information should be reviewed to ensure it covers all relevant categories.',
 'Ensure the definition of "Confidential Information" explicitly covers trade secrets, customer data, pricing information, and business plans. Confirm that trade secrets receive perpetual protection rather than being subject to the three-year limitation.',
 'For the avoidance of doubt, Confidential Information includes all trade secrets, which shall be protected in perpetuity. All other Confidential Information shall be protected for three (3) years post-termination or for so long as it remains a trade secret under applicable law, whichever is longer.',
 12, '{"start": 0, "end": 450}', NULL, 0, '2026-05-12 10:40:00.000'),

('seed-clause-007', 'seed-contract-002',
 'This Agreement shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to its conflict of laws principles. Any dispute arising under this Agreement shall be brought exclusively in the state or federal courts located in Wilmington, Delaware.',
 'a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8',
 'low', 10.00, 'governing_law',
 'Standard governing law clause selecting Delaware law, which is a well-established and neutral jurisdiction for commercial contracts. The exclusive forum selection in Wilmington, Delaware is typical and generally enforceable.',
 'No significant changes recommended. Verify that the chosen jurisdiction does not impose undue burden on either party for dispute resolution. Consider whether arbitration might be a more cost-effective alternative for technology disputes.',
 NULL,
 12, '{"start": 0, "end": 310}', NULL, 0, '2026-05-12 10:42:00.000');

-- --- Employment Contract - John Doe (seed-contract-003): 6 clauses ---

INSERT INTO contract_clauses (id, contract_id, clause_text, clause_hash, risk_level, risk_score, category, explanation, suggestion, suggested_language, page_number, position_data, user_note, is_risk_accepted, created_at) VALUES
('seed-clause-008', 'seed-contract-003',
 'Employee agrees that during employment and for a period of two (2) years following termination of employment for any reason, Employee shall not directly or indirectly engage in, own, manage, operate, control, or participate in any business that is competitive with the business of Employer within the United States.',
 'b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9',
 'high', 80.00, 'non_compete',
 'Broad non-compete clause with a 2-year nationwide restriction that may be unenforceable or subject to significant scrutiny in several jurisdictions, including California. Recent FTC rulemaking and state laws have increasingly restricted the use of non-compete agreements, particularly for non-executive employees.',
 'Narrow the geographic scope to regions where the employer actually operates. Reduce the duration to 12 months or less. Consider replacing the non-compete with a garden leave provision or enhanced confidentiality and non-solicitation obligations. Confirm enforceability under the governing state law.',
 'For a period of twelve (12) months following termination, Employee shall not provide services to any business that derives more than twenty-five percent (25%) of its revenue from products or services that directly compete with Employer''s core business lines as they existed on the date of termination. This restriction applies only within the specific metropolitan areas where Employee performed services for Employer.',
 1, '{"start": 0, "end": 580}', NULL, 0, '2026-05-15 11:15:00.000'),

('seed-clause-009', 'seed-contract-003',
 'All inventions, discoveries, improvements, works of authorship, and other work product conceived, created, or reduced to practice by Employee during the period of employment, whether during business hours or otherwise, shall be the sole and exclusive property of Employer. Employee hereby assigns all right, title, and interest in such work product to Employer.',
 'c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0',
 'medium', 50.00, 'intellectual_property',
 'Standard IP assignment clause that broadly captures all work product without carve-outs for inventions developed on the employee''s own time using personal equipment. Several states (including California, Illinois, and Washington) have laws limiting the scope of employee invention assignments.',
 'Add statutory carve-outs for inventions developed on the employee''s own time without using employer resources. Include a disclosure process for the employee to identify pre-existing inventions. Specify that the assignment obligation is subject to applicable state labor code provisions.',
 'The foregoing assignment does not apply to any invention that qualifies under applicable state law as an invention made entirely on Employee''s own time without using Employer''s equipment, supplies, facilities, or trade secret information, unless the invention relates to Employer''s business or actual or demonstrably anticipated research.',
 3, '{"start": 0, "end": 520}', NULL, 0, '2026-05-15 11:18:00.000'),

('seed-clause-010', 'seed-contract-003',
 'Employee shall maintain the confidentiality of all trade secrets and proprietary information of Employer both during and after employment. This obligation shall continue indefinitely with respect to trade secrets and for a period of five (5) years with respect to other confidential business information.',
 'd0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1',
 'medium', 40.00, 'confidentiality',
 'Perpetual trade secret protection is standard and required under the Defend Trade Secrets Act. However, the 5-year term for non-trade-secret confidential information is longer than the typical 2-3 years. The clause should also address whistleblower protections under federal law.',
 'Reduce non-trade-secret confidentiality period to 3 years. Add an explicit notice regarding immunity under the Defend Trade Secrets Act of 2016 for disclosure of trade secrets made in confidence to government officials for reporting suspected legal violations.',
 'Pursuant to the Defend Trade Secrets Act of 2016, Employee is hereby notified that an individual shall not be held criminally or civilly liable for disclosure of a trade secret made in confidence to a government official or to an attorney solely for the purpose of reporting or investigating a suspected violation of law.',
 4, '{"start": 0, "end": 460}', NULL, 0, '2026-05-15 11:20:00.000'),

('seed-clause-011', 'seed-contract-003',
 'Employment with Employer is at-will and may be terminated by either party at any time, with or without cause and with or without notice. Upon termination, Employee shall be entitled only to salary earned through the date of termination and any vested benefits, and shall not be entitled to any severance pay or other compensation.',
 'e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2',
 'medium', 45.00, 'termination',
 'At-will employment with no severance provisions. While at-will employment is standard, the absence of any severance arrangement leaves the employee with no financial cushion upon termination without cause. This is particularly concerning for senior-level hires who may be relocating or leaving stable positions.',
 'Negotiate a severance package: recommend at minimum 2 weeks of base salary per year of service, plus a lump sum for COBRA continuation. Add provisions for accelerated vesting of any equity upon termination without cause. Consider a notice period or pay in lieu of notice.',
 'In the event of termination without Cause (as defined herein), Employee shall receive: (a) severance pay equal to two (2) weeks of base salary for each completed year of service, with a minimum of eight (8) weeks; (b) payment for continued health coverage under COBRA for the severance period; and (c) accelerated vesting of any unvested equity on a pro-rata basis.',
 5, '{"start": 0, "end": 490}', NULL, 0, '2026-05-15 11:22:00.000'),

('seed-clause-012', 'seed-contract-003',
 'Employee acknowledges and consents to the collection, processing, storage, and transfer of personal data by Employer for purposes related to the employment relationship, including but not limited to payroll administration, benefits management, performance evaluation, and compliance with legal obligations. Such data may be transferred to Employer''s affiliates and third-party service providers.',
 'f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3',
 'low', 15.00, 'data_privacy',
 'Standard data processing consent for employment purposes. The scope is reasonably limited to employment-related processing activities. However, the clause should address the employee''s rights regarding their personal data, including access, rectification, and deletion rights where applicable.',
 'Add a reference to the Employer''s employee privacy policy. Include specific data subject rights (access, rectification, restriction of processing). For international transfers, reference appropriate safeguards such as Standard Contractual Clauses or Binding Corporate Rules.',
 'Employer shall process Employee personal data in accordance with its Employee Privacy Policy, a copy of which has been provided to Employee. Employee may exercise their rights of access, rectification, erasure, and restriction of processing by contacting privacy@employer.com.',
 6, '{"start": 0, "end": 400}', NULL, 0, '2026-05-15 11:24:00.000'),

('seed-clause-013', 'seed-contract-003',
 'Any dispute, claim, or controversy arising out of or relating to this Agreement or the employment relationship shall be resolved exclusively through final and binding arbitration administered by the American Arbitration Association (AAA) under its Employment Arbitration Rules. The arbitration shall be conducted in the city of Employer''s headquarters, and each party shall bear its own costs and attorneys'' fees.',
 'a3b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4',
 'medium', 35.00, 'dispute_resolution',
 'Mandatory arbitration clause that waives the employee''s right to a jury trial and class action participation. While arbitration can be faster and less expensive than litigation, the "each party bears its own costs" provision could deter employees from pursuing valid claims. The location clause may also be inconvenient for a remote employee.',
 'Consider whether arbitration is mutually beneficial. If retaining arbitration: (a) have Employer pay all arbitration costs; (b) allow the employee to choose the arbitration location; (c) explicitly preserve the right to file charges with administrative agencies (EEOC, NLRB); (d) consider an opt-out provision for sexual harassment claims under the Ending Forced Arbitration Act.',
 'Employer shall pay all AAA administrative fees and arbitrator compensation. The arbitration hearing shall take place in a location reasonably convenient to Employee. Nothing in this Section shall prevent Employee from filing a charge or complaint with any federal, state, or local administrative agency.',
 7, '{"start": 0, "end": 530}', NULL, 0, '2026-05-15 11:26:00.000');

-- --- Investor Agreement Seed Round (seed-contract-006): 6 clauses ---

INSERT INTO contract_clauses (id, contract_id, clause_text, clause_hash, risk_level, risk_score, category, explanation, suggestion, suggested_language, page_number, position_data, user_note, is_risk_accepted, created_at) VALUES
('seed-clause-014', 'seed-contract-006',
 'The pre-money valuation of the Company is set at Five Million Dollars ($5,000,000). Investors shall receive shares representing twenty percent (20%) of the Company''s fully diluted capital stock in exchange for an aggregate investment of One Million Two Hundred Fifty Thousand Dollars ($1,250,000). The securities issued shall be shares of Series Seed Preferred Stock.',
 'b4c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5',
 'high', 70.00, 'payment_terms',
 'The valuation is reasonable for a seed round, but the clause does not specify the liquidation preference structure, dividend rights, or anti-dilution provisions for the preferred stock. These terms are defined elsewhere in the agreement but their absence from this clause creates ambiguity about the true economic terms of the investment.',
 'Confirm that the term sheet or subsequent sections clearly define: (a) 1x non-participating preferred liquidation preference; (b) no cumulative dividends unless declared; (c) broad-based weighted average anti-dilution protection. Ensure the fully diluted calculation includes all options and warrants.',
 'The Series Seed Preferred Stock shall have a liquidation preference equal to the original issue price (1x), shall not participate in distributions beyond the liquidation preference, and shall be subject to broad-based weighted average anti-dilution adjustment. The fully diluted calculation shall include all outstanding options, warrants, and convertible securities.',
 2, '{"start": 0, "end": 620}', NULL, 0, '2026-05-14 13:45:00.000'),

('seed-clause-015', 'seed-contract-006',
 'The Board of Directors shall consist of five (5) members: two (2) appointed by the Founders, two (2) appointed by the Investors, and one (1) independent director mutually agreed upon by the Founders and Investors. The following matters shall require the affirmative vote of at least one Investor-appointed director: (a) any change in the Company''s business plan; (b) any expenditure exceeding $50,000; (c) hiring or termination of executive officers.',
 'c5d6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6',
 'medium', 45.00, 'other',
 'Board composition is reasonably balanced, but the investor veto rights are overly broad and could significantly hamper day-to-day operations. Requiring board approval for any expenditure over $50,000 and any change to the business plan gives investors excessive operational control for a seed-stage company.',
 'Narrow the investor veto rights to major corporate events only: (a) mergers, acquisitions, or sale of the company; (b) issuance of new securities; (c) incurrence of debt over $250,000; (d) changes to charter documents. Raise the expenditure threshold to at least $100,000 and consider a CEO discretionary budget.',
 'Investor consent shall be required for the following Major Decisions: (a) any merger, consolidation, or sale of all or substantially all assets of the Company; (b) authorization or issuance of any new series or class of equity securities; (c) incurrence of indebtedness in excess of $250,000 in any fiscal year; (d) amendment of the Company''s Certificate of Incorporation or Bylaws that adversely affects the Series Seed Preferred Stock.',
 5, '{"start": 0, "end": 570}', NULL, 0, '2026-05-14 13:48:00.000'),

('seed-clause-016', 'seed-contract-006',
 'If holders of fifty percent (50%) or more of the outstanding shares of Series Seed Preferred Stock approve a sale of the Company, all other shareholders shall be required to vote in favor of and participate in such sale on the same terms and conditions (Drag-Along Right). Shareholders exercising this Drag-Along Right shall provide at least fifteen (15) days'' notice to all other shareholders.',
 'd6a7b8c9d0e1f2a3b4c5d6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7',
 'high', 65.00, 'termination',
 'Drag-along rights with a 50% threshold are standard in venture financing but relatively low. This could allow a small group of preferred investors to force a sale that founders and common shareholders oppose, potentially at an inopportune time or price. Only 15 days'' notice is quite short for major corporate transactions.',
 'Raise the drag-along threshold to at least 65% of preferred shares or require founder consent. Extend notice period to 30 days minimum. Add a requirement that the sale price must be at least the liquidation preference amount. Consider whether common shareholders (including employee option holders) should have any approval rights.',
 'The Drag-Along Right may be exercised only upon the approval of holders of at least sixty-five percent (65%) of the outstanding Series Seed Preferred Stock and a majority of the Board of Directors, including at least one Founder director. The per-share consideration must equal or exceed the Series Seed liquidation preference. Not less than thirty (30) days'' written notice shall be provided.',
 8, '{"start": 0, "end": 500}', NULL, 0, '2026-05-14 13:50:00.000'),

('seed-clause-017', 'seed-contract-006',
 'The Company shall deliver to each Investor holding at least five percent (5%) of the Company''s outstanding shares: (a) unaudited quarterly financial statements within forty-five (45) days after each quarter end; (b) audited annual financial statements within ninety (90) days after each fiscal year end; and (c) an annual budget and operating plan at least thirty (30) days before the start of each fiscal year.',
 'e7a8b9c0d1e2f3a4b5c6d7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8',
 'low', 15.00, 'confidentiality',
 'Standard information rights for preferred investors. The reporting requirements are reasonable and common for venture-backed companies. The 5% ownership threshold for receiving financial information is appropriate for a seed-stage company.',
 'Ensure the timing requirements are realistic for a seed-stage company that may not have a full finance team. Consider whether the annual audit requirement is cost-effective or if a review-level engagement would suffice until the next financing round.',
 'The obligation to deliver audited annual financial statements shall commence for the fiscal year in which the Company achieves annual revenue of at least One Million Dollars ($1,000,000). Prior to such time, reviewed financial statements prepared by an independent accounting firm shall satisfy this requirement.',
 11, '{"start": 0, "end": 480}', NULL, 0, '2026-05-14 13:52:00.000'),

('seed-clause-018', 'seed-contract-006',
 'Each Investor shall have the right to purchase its pro-rata share of any equity securities offered by the Company in a future bona fide financing round (Pro-Rata Right). This right shall apply to each subsequent financing round and shall terminate immediately prior to the closing of a Qualified IPO. The pro-rata share shall be calculated based on the ratio of such Investor''s ownership of the Company''s fully diluted capital stock.',
 'f8a9b0c1d2e3f4a5b6c7d8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9',
 'low', 20.00, 'payment_terms',
 'Standard pro-rata participation rights that allow investors to maintain their ownership percentage in future financing rounds. This is a typical term in venture capital investments and is generally mutually beneficial.',
 'Add a minimum ownership threshold (e.g., 5% or 10%) for pro-rata eligibility to prevent administrative burden from very small pro-rata allocations. Clarify whether pro-rata includes the right to purchase more than pro-rata if other investors do not exercise their rights.',
 'An Investor shall be eligible to exercise its Pro-Rata Right only if it continues to hold at least five percent (5%) of the Company''s outstanding capital stock on a fully diluted basis. To the extent any investor does not exercise its Pro-Rata Right in full, the Company may allocate the unsubscribed shares among the exercising investors.',
 13, '{"start": 0, "end": 510}', NULL, 0, '2026-05-14 13:54:00.000'),

('seed-clause-019', 'seed-contract-006',
 'All shares of Common Stock held by the Founders shall be subject to vesting over a period of four (4) years, with a one (1) year cliff. Upon a Change of Control, all unvested Founder shares shall fully accelerate and become immediately vested (Single Trigger Acceleration). The Company shall have a right of first refusal on any proposed transfer of Founder shares.',
 'a9b0c1d2e3f4a5b6c7d8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0',
 'medium', 40.00, 'other',
 'Standard 4-year vesting with 1-year cliff is market for founders. Single-trigger acceleration upon change of control is favorable for founders but may make the company less attractive to acquirers, as acquirers typically want key talent to remain post-acquisition. The right of first refusal is standard.',
 'Consider whether single-trigger acceleration is appropriate. Many sophisticated investors will push for double-trigger (change of control + termination without cause). Alternatively, negotiate a hybrid: partial single-trigger (e.g., 50%) with full double-trigger for the remainder.',
 'Upon a Change of Control, fifty percent (50%) of each Founder''s unvested shares shall immediately vest. The remaining unvested shares shall vest in full upon a subsequent termination of the Founder''s employment by the Company (or its successor) without Cause or by the Founder for Good Reason within twelve (12) months following the Change of Control (Double Trigger).',
 15, '{"start": 0, "end": 540}', NULL, 0, '2026-05-14 13:56:00.000');

-- ===========================================================================
-- 7. CLAUSE COMMENTS (5 comments across both workspaces)
-- ===========================================================================
INSERT INTO clause_comments (id, clause_id, contract_id, workspace_id, author_id, parent_comment_id, body, created_at) VALUES
-- Discussion on Limitation of Liability clause (Acme)
('seed-comment-001', 'seed-clause-002', 'seed-contract-002', 'seed-ws-acme-001', 'seed-user-001', NULL,
 'This liability cap at 12 months is too low for an enterprise agreement. We need to push for at least 24 months or 2x annual value. Also, the exclusion of consequential damages is a deal-breaker for us if the software is going to be business-critical.',
 '2026-05-12 10:50:00.000'),

('seed-comment-002', 'seed-clause-002', 'seed-contract-002', 'seed-ws-acme-001', 'seed-user-002', 'seed-comment-001',
 'Agreed. I have negotiated similar clauses before and have seen vendors accept 2x annual value with carve-outs for gross negligence and IP infringement. I will draft a redline for this section and share it with the team before we go back to the vendor.',
 '2026-05-12 11:00:00.000'),

-- Comment on Indemnification clause (Acme)
('seed-comment-003', 'seed-clause-004', 'seed-contract-002', 'seed-ws-acme-001', 'seed-user-002', NULL,
 'This indemnification is entirely one-sided. We should propose mutual indemnification, especially since they are providing us with software that could have IP issues. I have flagged this as a top priority for the negotiation round.',
 '2026-05-12 11:05:00.000'),

-- Comment on Non-Compete clause (Acme - Employment Contract)
('seed-comment-004', 'seed-clause-008', 'seed-contract-003', 'seed-ws-acme-001', 'seed-user-001', NULL,
 'The 2-year nationwide non-compete is very broad. We should check whether this is enforceable in our jurisdiction before finalizing. Also, John is a mid-level developer — a non-compete of this scope seems excessive for his role.',
 '2026-05-15 11:45:00.000'),

-- Comment on Valuation clause (StartupXYZ)
('seed-comment-005', 'seed-clause-014', 'seed-contract-006', 'seed-ws-startup-001', 'seed-user-004', NULL,
 'The $5M pre-money valuation is in line with our discussions, but we need to make sure the liquidation preference structure is clearly defined before we sign. I noticed the term sheet mentioned non-participating preferred, but this clause does not make that explicit. Need to cross-reference with Article IV.',
 '2026-05-14 14:15:00.000');

-- ===========================================================================
-- 8. AUDIT LOGS (14 entries)
-- ===========================================================================
INSERT INTO audit_logs (id, workspace_id, actor_id, action, resource_type, resource_id, metadata, created_at) VALUES
-- Acme workspace events
('seed-audit-001', 'seed-ws-acme-001', 'seed-user-001', 'workspace.create',          'workspace',        'seed-ws-acme-001',
 '{"name": "Acme Corporation", "slug": "seed-acme-corp"}',
 '2026-01-15 09:10:00.000'),

('seed-audit-002', 'seed-ws-acme-001', 'seed-user-001', 'member.invite',             'workspace_member', 'seed-wm-002',
 '{"email": "legal@acme.com", "role": "member"}',
 '2026-01-20 09:30:00.000'),

('seed-audit-003', 'seed-ws-acme-001', 'seed-user-001', 'member.invite',             'workspace_member', 'seed-wm-003',
 '{"email": "member@acme.com", "role": "member"}',
 '2026-02-01 07:45:00.000'),

('seed-audit-004', 'seed-ws-acme-001', 'seed-user-001', 'auth.login',                'profile',          'seed-user-001',
 '{"ip": "203.0.113.42", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0.0.0"}',
 '2026-05-10 09:25:00.000'),

('seed-audit-005', 'seed-ws-acme-001', 'seed-user-002', 'auth.login',                'profile',          'seed-user-002',
 '{"ip": "203.0.113.43", "user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/17.4"}',
 '2026-05-10 09:28:00.000'),

('seed-audit-006', 'seed-ws-acme-001', 'seed-user-002', 'contract.upload',           'contract',         'seed-contract-001',
 '{"file_name": "Master Service Agreement 2025.pdf", "file_size": 430080, "file_type": "pdf"}',
 '2026-05-10 09:30:00.000'),

('seed-audit-007', 'seed-ws-acme-001', 'seed-user-001', 'auth.login',                'profile',          'seed-user-001',
 '{"ip": "203.0.113.42", "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0.0.0"}',
 '2026-05-12 09:55:00.000'),

('seed-audit-008', 'seed-ws-acme-001', 'seed-user-001', 'contract.upload',           'contract',         'seed-contract-002',
 '{"file_name": "Software License Agreement.pdf", "file_size": 389120, "file_type": "pdf"}',
 '2026-05-12 10:00:00.000'),

('seed-audit-009', 'seed-ws-acme-001', 'seed-user-001', 'contract.analyze',          'contract',         'seed-contract-002',
 '{"model": "deepseek-chat", "clauses_analyzed": 7, "high_risk": 2, "medium_risk": 2, "low_risk": 3}',
 '2026-05-12 10:45:00.000'),

('seed-audit-010', 'seed-ws-acme-001', 'seed-user-001', 'contract.upload',           'contract',         'seed-contract-003',
 '{"file_name": "Employment Contract - John Doe.pdf", "file_size": 256000, "file_type": "pdf"}',
 '2026-05-15 11:00:00.000'),

('seed-audit-011', 'seed-ws-acme-001', 'seed-user-001', 'contract.analyze',          'contract',         'seed-contract-003',
 '{"model": "deepseek-chat", "clauses_analyzed": 6, "high_risk": 1, "medium_risk": 4, "low_risk": 1}',
 '2026-05-15 11:35:00.000'),

-- StartupXYZ workspace events
('seed-audit-012', 'seed-ws-startup-001', 'seed-user-004', 'workspace.create',       'workspace',        'seed-ws-startup-001',
 '{"name": "StartupXYZ", "slug": "seed-startupxyz"}',
 '2026-03-01 14:05:00.000'),

('seed-audit-013', 'seed-ws-startup-001', 'seed-user-004', 'contract.upload',        'contract',         'seed-contract-006',
 '{"file_name": "Investor Agreement Seed Round.pdf", "file_size": 696320, "file_type": "pdf"}',
 '2026-05-14 13:00:00.000'),

('seed-audit-014', 'seed-ws-startup-001', 'seed-user-004', 'contract.analyze',       'contract',         'seed-contract-006',
 '{"model": "claude-3.5-sonnet", "clauses_analyzed": 6, "high_risk": 2, "medium_risk": 2, "low_risk": 2}',
 '2026-05-14 14:10:00.000');

-- ===========================================================================
-- 9. USAGE RECORDS
--    Acme:   15 contract-related actions + 42 analysis actions (this month)
--    StartupXYZ: 3 contract-related actions + 5 analysis actions (this month)
--    We create representative records rather than all 65 individual rows.
-- ===========================================================================
INSERT INTO usage_records (id, workspace_id, contract_id, action, tokens_used, ai_model, ai_cost_cents, created_at) VALUES
-- Acme Corporation usage
('seed-usage-001', 'seed-ws-acme-001', 'seed-contract-001', 'contract.upload',        0,    'none',           0,   '2026-05-10 09:30:00.000'),
('seed-usage-002', 'seed-ws-acme-001', 'seed-contract-002', 'contract.upload',        0,    'none',           0,   '2026-05-12 10:00:00.000'),
('seed-usage-003', 'seed-ws-acme-001', 'seed-contract-002', 'contract.analyze',       8500, 'deepseek-chat',   17,  '2026-05-12 10:45:00.000'),
('seed-usage-004', 'seed-ws-acme-001', 'seed-contract-003', 'contract.upload',        0,    'none',           0,   '2026-05-15 11:00:00.000'),
('seed-usage-005', 'seed-ws-acme-001', 'seed-contract-003', 'contract.analyze',       6200, 'deepseek-chat',   12,  '2026-05-15 11:35:00.000'),
('seed-usage-006', 'seed-ws-acme-001', 'seed-contract-004', 'contract.upload',        0,    'none',           0,   '2026-05-18 14:00:00.000'),
('seed-usage-007', 'seed-ws-acme-001', NULL,                'contract.analyze',       7800, 'deepseek-chat',   16,  '2026-05-03 10:00:00.000'),
('seed-usage-008', 'seed-ws-acme-001', NULL,                'contract.analyze',       9100, 'deepseek-chat',   18,  '2026-05-05 14:30:00.000'),
('seed-usage-009', 'seed-ws-acme-001', NULL,                'contract.analyze',       5400, 'deepseek-chat',   11,  '2026-05-08 09:15:00.000'),
('seed-usage-010', 'seed-ws-acme-001', NULL,                'contract.analyze',       10200,'claude-3.5-sonnet',31,  '2026-05-16 16:00:00.000'),
('seed-usage-011', 'seed-ws-acme-001', NULL,                'contract.analyze',       6300, 'deepseek-chat',   13,  '2026-05-19 11:45:00.000'),
('seed-usage-012', 'seed-ws-acme-001', NULL,                'contract.analyze',       8800, 'deepseek-chat',   18,  '2026-05-22 08:30:00.000'),
('seed-usage-013', 'seed-ws-acme-001', NULL,                'contract.analyze',       7200, 'deepseek-chat',   14,  '2026-05-24 13:00:00.000'),
('seed-usage-014', 'seed-ws-acme-001', NULL,                'contract.analyze',       9500, 'claude-3.5-sonnet',29,  '2026-05-25 10:00:00.000'),

-- StartupXYZ usage
('seed-usage-015', 'seed-ws-startup-001', 'seed-contract-005', 'contract.upload',    0,    'none',           0,   '2026-05-08 10:00:00.000'),
('seed-usage-016', 'seed-ws-startup-001', 'seed-contract-006', 'contract.upload',    0,    'none',           0,   '2026-05-14 13:00:00.000'),
('seed-usage-017', 'seed-ws-startup-001', 'seed-contract-006', 'contract.analyze',   9200, 'claude-3.5-sonnet',28,  '2026-05-14 14:10:00.000'),
('seed-usage-018', 'seed-ws-startup-001', 'seed-contract-007', 'contract.upload',    0,    'none',           0,   '2026-05-20 16:00:00.000'),
('seed-usage-019', 'seed-ws-startup-001', NULL,                'contract.analyze',   4500, 'deepseek-chat',   9,   '2026-05-23 09:00:00.000');

COMMIT;

-- ===========================================================================
-- Verification queries (uncomment to check)
-- ===========================================================================
-- SELECT 'profiles' AS tbl, COUNT(*) AS cnt FROM profiles WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'workspaces', COUNT(*) FROM workspaces WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'workspace_members', COUNT(*) FROM workspace_members WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'subscriptions', COUNT(*) FROM subscriptions WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'contracts', COUNT(*) FROM contracts WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'contract_clauses', COUNT(*) FROM contract_clauses WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'clause_comments', COUNT(*) FROM clause_comments WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'audit_logs', COUNT(*) FROM audit_logs WHERE id LIKE 'seed-%'
-- UNION ALL SELECT 'usage_records', COUNT(*) FROM usage_records WHERE id LIKE 'seed-%';
