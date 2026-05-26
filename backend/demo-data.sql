-- =====================================================
-- ContractScan Demo Data
-- =====================================================

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE usage_records;
TRUNCATE TABLE audit_logs;
TRUNCATE TABLE ai_analysis_cache;
TRUNCATE TABLE clause_comments;
TRUNCATE TABLE contract_clauses;
TRUNCATE TABLE contracts;
TRUNCATE TABLE subscription_events;
TRUNCATE TABLE subscriptions;
TRUNCATE TABLE workspace_invitations;
TRUNCATE TABLE workspace_members;
TRUNCATE TABLE stripe_events;
TRUNCATE TABLE rate_limits;
TRUNCATE TABLE workspaces;
TRUNCATE TABLE profiles;
SET FOREIGN_KEY_CHECKS = 1;

SET @pw = '$2a$12$LJ3m4ys3Lk0TSwHCpNqrNe7CmX1jfzMQTk3SmKXNZ1qcZ3P/asVBi';
SET @ws = 'w00000000000000000000000000001';
SET @u1 = 'u00000000000000000000000000001';
SET @u2 = 'u00000000000000000000000000002';
SET @u3 = 'u00000000000000000000000000003';
SET @u4 = 'u00000000000000000000000000004';

-- =====================================================
-- Users
-- =====================================================
INSERT INTO profiles (id, email, password_hash, full_name, language, created_at, updated_at) VALUES
(@u1, 'admin@demo.com',    @pw, '张明远', 'zh', NOW(), NOW()),
(@u2, 'zhangsan@demo.com', @pw, '张三',   'zh', NOW(), NOW()),
(@u3, 'lisi@demo.com',     @pw, '李四',   'zh', NOW(), NOW()),
(@u4, 'wangwu@demo.com',   @pw, '王五',   'zh', NOW(), NOW());

-- =====================================================
-- Workspace + Members
-- =====================================================
INSERT INTO workspaces (id, name, slug, created_at, updated_at)
VALUES (@ws, '星辰科技有限公司', 'xingchen-tech', NOW(), NOW());

INSERT INTO workspace_members (id, workspace_id, user_id, role, joined_at, invited_by) VALUES
('wm0000000000000000000000000001', @ws, @u1, 'owner',  NOW(), NULL),
('wm0000000000000000000000000002', @ws, @u2, 'admin',  NOW(), @u1),
('wm0000000000000000000000000003', @ws, @u3, 'member', NOW(), @u1),
('wm0000000000000000000000000004', @ws, @u4, 'viewer', NOW(), @u1);

-- =====================================================
-- Subscription
-- =====================================================
INSERT INTO subscriptions (id, workspace_id, stripe_customer_id, stripe_subscription_id, tier, status, current_period_start, current_period_end, created_at, updated_at)
VALUES ('s00000000000000000000000000001', @ws, 'cus_demo_001', 'sub_demo_001', 'pro', 'active',
        DATE_SUB(NOW(), INTERVAL 15 DAY), DATE_ADD(NOW(), INTERVAL 15 DAY), NOW(), NOW());

-- =====================================================
-- Contracts
-- =====================================================
SET @c1 = 'c00000000000000000000000000001';
SET @c2 = 'c00000000000000000000000000002';
SET @c3 = 'c00000000000000000000000000003';
SET @c4 = 'c00000000000000000000000000004';
SET @c5 = 'c00000000000000000000000000005';

INSERT INTO contracts (id, workspace_id, uploaded_by, file_name, file_path, file_size, file_type, file_hash, page_count, status, overall_risk_score, high_risk_count, medium_risk_count, low_risk_count, created_at, updated_at) VALUES
(@c1, @ws, @u1, '采购框架协议.pdf',   CONCAT(@ws,'/',@c1,'_采购框架协议.pdf'),   245760, 'application/pdf', 'a1b2c3d4e5f6', 12, 'completed', 72.5, 2, 2, 1, DATE_SUB(NOW(), INTERVAL 7 DAY), NOW()),
(@c2, @ws, @u1, '软件开发外包合同.pdf', CONCAT(@ws,'/',@c2,'_软件开发外包合同.pdf'), 358400, 'application/pdf', 'b2c3d4e5f6a1', 18, 'completed', 45.0, 0, 3, 2, DATE_SUB(NOW(), INTERVAL 5 DAY), NOW()),
(@c3, @ws, @u2, '保密协议.docx',       CONCAT(@ws,'/',@c3,'_保密协议.docx'),       102400, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'c3d4e5f6a1b2', 6, 'completed', 15.0, 0, 1, 3, DATE_SUB(NOW(), INTERVAL 3 DAY), NOW()),
(@c4, @ws, @u1, '投资意向书.pdf',      CONCAT(@ws,'/',@c4,'_投资意向书.pdf'),      180224, 'application/pdf', 'd4e5f6a1b2c3', 9, 'analyzing', NULL, 0, 0, 0, DATE_SUB(NOW(), INTERVAL 1 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(@c5, @ws, @u3, '办公室租赁合同.docx',   CONCAT(@ws,'/',@c5,'_办公室租赁合同.docx'), 153600, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'e5f6a1b2c3d4', 4, 'pending', NULL, 0, 0, 0, DATE_SUB(NOW(), INTERVAL 30 MINUTE), DATE_SUB(NOW(), INTERVAL 30 MINUTE));

-- =====================================================
-- Contract Clauses
-- =====================================================
SET @cl01 = 'cl000000000000000000000000000001';
SET @cl02 = 'cl000000000000000000000000000002';
SET @cl03 = 'cl000000000000000000000000000003';
SET @cl04 = 'cl000000000000000000000000000004';
SET @cl05 = 'cl000000000000000000000000000005';
SET @cl06 = 'cl000000000000000000000000000006';
SET @cl07 = 'cl000000000000000000000000000007';
SET @cl08 = 'cl000000000000000000000000000008';
SET @cl09 = 'cl000000000000000000000000000009';
SET @cl10 = 'cl000000000000000000000000000010';
SET @cl11 = 'cl000000000000000000000000000011';
SET @cl12 = 'cl000000000000000000000000000012';
SET @cl13 = 'cl000000000000000000000000000013';
SET @cl14 = 'cl000000000000000000000000000014';

-- Contract 1: 采购框架协议 (score 72.5)
INSERT INTO contract_clauses (id, contract_id, clause_text, clause_hash, risk_level, risk_score, category, explanation, suggestion, page_number, is_risk_accepted, created_at) VALUES
(@cl01, @c1, '甲方委托乙方供应各类电子元器件及相关配套产品，具体规格、数量、价格以双方确认的采购订单为准。本合同为框架性协议，不构成甲方的最低采购承诺。',
 'h00000000000000000000000000000001', 'low', 15.0, 'other', '条款内容明确，框架协议性质清晰。明确约定"不构成最低采购承诺"对采购方有利。', '建议在附件中明确产品的技术规格和质量标准，避免后续因规格理解不一致产生争议。', 1, 0, DATE_SUB(NOW(), INTERVAL 7 DAY)),

(@cl02, @c1, '产品价格以附件A《价格清单》为准。如遇原材料市场价格波动超过15%，任一方可提出价格调整协商。协商期间，原价格继续有效。新价格自双方书面确认之日起执行。',
 'h00000000000000000000000000000002', 'medium', 45.0, 'payment_terms', '调价阈值15%设置较为合理，但缺少具体的调价计算公式和参考基准。', '建议明确原材料价格波动的参考基准（如上海有色网SMM报价），并约定调价计算公式，减少协商争议空间。', 2, 0, DATE_SUB(NOW(), INTERVAL 7 DAY)),

(@cl03, @c1, '乙方交付产品后，甲方应在10个工作日内完成验收。验收不合格的产品，乙方应在收到甲方通知后15个工作日内完成换货或退货。如乙方逾期未处理，甲方有权从应付货款中直接扣除相应金额。',
 'h00000000000000000000000000000003', 'medium', 50.0, 'warranty', '验收期限和退货流程基本合理，但"直接扣除应付货款"条款可能引发争议。', '建议增加验收不合格的具体判定标准（如AQL抽样标准），并约定争议产品的第三方检测机制。', 3, 0, DATE_SUB(NOW(), INTERVAL 7 DAY)),

(@cl04, @c1, '任何一方违反本合同约定，应向守约方支付违约金。违约金上限不超过争议订单金额的30%。但如因产品质量问题导致人身伤害或重大财产损失的，赔偿上限不受本条款限制。',
 'h00000000000000000000000000000004', 'high', 72.0, 'limitation_of_liability', '违约金上限30%属于合理范围。但未明确间接损失的赔偿范围。', '建议明确排除或限定间接损失（如利润损失、商誉损失）的赔偿范围，并考虑购买产品责任保险以转移风险。', 5, 0, DATE_SUB(NOW(), INTERVAL 7 DAY)),

(@cl05, @c1, '双方应对在合作过程中获知的对方商业秘密承担保密义务，保密期限为合同终止后3年。乙方保证其提供的产品不侵犯第三方知识产权。如发生侵权索赔，乙方应承担全部责任并赔偿甲方因此遭受的损失。',
 'h00000000000000000000000000000005', 'high', 78.0, 'intellectual_property', '知识产权侵权责任完全由乙方承担，对甲方保护力度大。但商业秘密定义较为笼统。', '建议明确定义商业秘密的范围（可采用清单方式），对核心技术信息适当延长保密期限至5-7年。', 8, 0, DATE_SUB(NOW(), INTERVAL 7 DAY));

-- Contract 2: 软件开发外包合同 (score 45)
INSERT INTO contract_clauses (id, contract_id, clause_text, clause_hash, risk_level, risk_score, category, explanation, suggestion, page_number, is_risk_accepted, created_at) VALUES
(@cl06, @c2, '乙方根据甲方提供的《需求规格说明书》（附件A）进行软件系统的设计、开发、测试和部署。项目采用敏捷开发模式，每个Sprint周期为2周。需求变更需经双方书面确认，并相应调整项目周期和费用。',
 'h00000000000000000000000000000006', 'low', 20.0, 'other', '采用敏捷开发模式并约定需求变更流程是良好的实践。但附件A的完整性和明确性直接决定项目成败。', '建议在附件A中至少包含核心功能列表、性能指标（如响应时间<200ms）、兼容性要求和验收测试用例。', 1, 0, DATE_SUB(NOW(), INTERVAL 5 DAY)),

(@cl07, @c2, '项目总费用为人民币80万元，分四期支付：第一期（合同签订后5个工作日）支付20%；第二期（UI设计稿确认后）支付30%；第三期（Beta版交付后）支付30%；第四期（最终验收通过后）支付20%。',
 'h00000000000000000000000000000007', 'low', 18.0, 'payment_terms', '付款节点与交付物挂钩，结构合理。但UI设计稿确认和Beta版交付的验收标准未明确定义。', '建议为每个付款节点设置明确的验收标准，避免因标准模糊导致付款延迟。', 3, 0, DATE_SUB(NOW(), INTERVAL 5 DAY)),

(@cl08, @c2, '项目开发过程中产生的所有源代码、文档、设计稿等知识产权，在甲方付清全部合同款项后，归甲方所有。乙方保留开源组件和通用工具库的版权。乙方承诺交付时不包含任何传染性开源许可（如GPL）的代码。',
 'h00000000000000000000000000000008', 'medium', 42.0, 'intellectual_property', '知识产权归属约定对甲方有利，GPL传染性许可的排除是良好的保护措施。', '建议要求乙方提供完整开源组件清单及对应许可证，确保合规性。约定知识产权瑕疵担保责任。', 6, 0, DATE_SUB(NOW(), INTERVAL 5 DAY)),

(@cl09, @c2, '项目最终验收通过后，乙方提供12个月的免费质保期。质保期内，乙方应在收到甲方故障报告后4小时内响应，严重故障需在8小时内修复，一般故障在48小时内修复。免费质保期满后，维护费用按项目总费用的15%/年计算。',
 'h00000000000000000000000000000009', 'medium', 35.0, 'termination', 'SLA响应时间定义清晰，维护费用比例合理。但故障等级定义需进一步细化。', '建议在附件中明确定义故障等级分类标准（如P0/P1/P2），并约定不同等级的响应和修复时间要求。', 10, 0, DATE_SUB(NOW(), INTERVAL 5 DAY)),

(@cl10, @c2, '如乙方未按期交付，每逾期一日支付合同总金额0.1%的违约金，累计不超过合同总金额的20%。如逾期超过60日，甲方有权单方面解除合同，乙方应退还已收全部款项并支付合同总金额20%的违约金。',
 'h00000000000000000000000000000010', 'medium', 55.0, 'limitation_of_liability', '违约金比例在合理范围内。但退款+再支付违约金的约定可能在实际执行中遇到困难。', '建议增加履约保函或分期担保条款，降低乙方无法退还资金的风险。', 14, 0, DATE_SUB(NOW(), INTERVAL 5 DAY));

-- Contract 3: 保密协议 (score 15)
INSERT INTO contract_clauses (id, contract_id, clause_text, clause_hash, risk_level, risk_score, category, explanation, suggestion, page_number, is_risk_accepted, created_at) VALUES
(@cl11, @c3, '本协议所称"保密信息"是指一方向另一方披露的、与业务相关的所有非公开信息，包括但不限于技术方案、客户名单、财务数据、商业计划、产品设计等，无论该等信息以口头、书面、电子或任何其他形式存在。',
 'h00000000000000000000000000000011', 'low', 8.0, 'other', '保密信息的定义较为全面，覆盖了多种形式和信息类型。', '建议增加信息标记要求（如披露时标注"保密"），口头披露的信息建议要求事后书面确认为保密信息。', 1, 0, DATE_SUB(NOW(), INTERVAL 3 DAY)),

(@cl12, @c3, '接收方应对保密信息严格保密，未经披露方书面同意，不得向任何第三方披露。保密义务自本协议签署之日起生效，持续有效至保密信息进入公有领域（非因接收方违约所致）之日止。',
 'h00000000000000000000000000000012', 'low', 12.0, 'termination', '无限期保密义务直至信息公开，对披露方保护力度强。', '建议为不同级别的保密信息设置分级保护措施，并对核心商业秘密制定额外的安全规定。', 2, 0, DATE_SUB(NOW(), INTERVAL 3 DAY)),

(@cl13, @c3, '保密义务不适用于以下情况：(a)接收方在披露前已合法知悉的信息；(b)非因接收方违约而已进入公有领域的信息；(c)接收方从有权披露的第三方合法获得的信息；(d)根据法律、法规或法院命令需要披露的信息，但接收方应在合理可行的范围内提前通知披露方。',
 'h00000000000000000000000000000013', 'low', 5.0, 'other', '例外条款约定完整，符合商业惯例。第(d)项的提前通知义务对披露方是重要的保护。', '建议增加：如因法律法规要求必须披露，接收方应仅披露法律要求的最小范围。', 3, 0, DATE_SUB(NOW(), INTERVAL 3 DAY)),

(@cl14, @c3, '如接收方违反本协议，披露方有权要求立即停止违约行为、消除影响，并要求赔偿因此造成的全部损失。双方确认保密信息的价值难以精确计算，披露方有权向法院申请禁令救济，无需提供实际损失的证明。',
 'h00000000000000000000000000000014', 'low', 15.0, 'limitation_of_liability', '禁令救济条款对披露方保护力度强。但"全部损失"的范围未作限制。', '建议明确损失的计算方式，或在适当情况下约定违约金上限（如合同金额的2-3倍），增加条款的可执行性。', 5, 0, DATE_SUB(NOW(), INTERVAL 3 DAY));

-- =====================================================
-- Clause Comments
-- =====================================================
INSERT INTO clause_comments (id, clause_id, contract_id, workspace_id, author_id, parent_comment_id, body, created_at) VALUES
('cm00000000000000000000000000001', @cl04, @c1, @ws, @u2, NULL, '这条违约金30%的上限相比行业标准（通常20%）偏高，需要我们法务评估一下是否可以接受。', DATE_SUB(NOW(), INTERVAL 6 DAY)),
('cm00000000000000000000000000002', @cl04, @c1, @ws, @u1, 'cm00000000000000000000000000001', '和张总确认过了，30%可以接受。供应商那边坚持30%，我们这边法务说在合理范围内。', DATE_SUB(NOW(), INTERVAL 6 DAY)),
('cm00000000000000000000000000003', @cl05, @c1, @ws, @u3, NULL, '知识产权侵权全部赔款这条能不能加个上限？万一产品真的有IP问题，我们风险太大了。', DATE_SUB(NOW(), INTERVAL 6 DAY)),
('cm00000000000000000000000000004', @cl05, @c1, @ws, @u1, 'cm00000000000000000000000000003', 'IP条款是供应商标准条款，他们给华为、中兴都是同样的条款。建议保持不变，但可以要求供应商提供产品责任险保单。', DATE_SUB(NOW(), INTERVAL 5 DAY)),
('cm00000000000000000000000000005', @cl07, @c2, @ws, @u2, NULL, '二期付款放在UI设计稿确认后会不会太早？设计稿到实际开发还有距离，建议二期付款放在第一个Sprint验收后。', DATE_SUB(NOW(), INTERVAL 4 DAY)),
('cm00000000000000000000000000006', @cl07, @c2, @ws, @u1, 'cm00000000000000000000000000005', '有道理，我跟乙方沟通一下，看能不能调整。如果可以的话也把验收标准写得更具体一些。', DATE_SUB(NOW(), INTERVAL 4 DAY));

-- =====================================================
-- Audit Logs
-- =====================================================
INSERT INTO audit_logs (id, workspace_id, actor_id, action, resource_type, resource_id, metadata, created_at) VALUES
('a00000000000000000000000000001', @ws, @u1, 'WORKSPACE_CREATE',  'workspace',    @ws,  '{"name":"星辰科技有限公司"}', DATE_SUB(NOW(), INTERVAL 14 DAY)),
('a00000000000000000000000000002', @ws, @u1, 'MEMBER_INVITE',     'workspace',    @ws,  '{"email":"zhangsan@demo.com","role":"admin"}', DATE_SUB(NOW(), INTERVAL 13 DAY)),
('a00000000000000000000000000003', @ws, @u1, 'MEMBER_INVITE',     'workspace',    @ws,  '{"email":"lisi@demo.com","role":"member"}', DATE_SUB(NOW(), INTERVAL 13 DAY)),
('a00000000000000000000000000004', @ws, @u1, 'MEMBER_INVITE',     'workspace',    @ws,  '{"email":"wangwu@demo.com","role":"viewer"}', DATE_SUB(NOW(), INTERVAL 13 DAY)),
('a00000000000000000000000000005', @ws, @u2, 'INVITATION_ACCEPT', 'workspace',    @ws,  '{"email":"zhangsan@demo.com"}', DATE_SUB(NOW(), INTERVAL 12 DAY)),
('a00000000000000000000000000006', @ws, @u3, 'INVITATION_ACCEPT', 'workspace',    @ws,  '{"email":"lisi@demo.com"}', DATE_SUB(NOW(), INTERVAL 12 DAY)),
('a00000000000000000000000000007', @ws, @u4, 'INVITATION_ACCEPT', 'workspace',    @ws,  '{"email":"wangwu@demo.com"}', DATE_SUB(NOW(), INTERVAL 12 DAY)),
('a00000000000000000000000000008', @ws, @u1, 'SUBSCRIPTION_CREATE','subscription', 's00000000000000000000000000001', '{"plan":"pro","period":"monthly"}', DATE_SUB(NOW(), INTERVAL 14 DAY)),
('a00000000000000000000000000009', @ws, @u1, 'CONTRACT_UPLOAD',   'contract',     @c1, '{"file_name":"采购框架协议.pdf","file_size":245760}', DATE_SUB(NOW(), INTERVAL 7 DAY)),
('a00000000000000000000000000010', @ws, @u1, 'CONTRACT_UPLOAD',   'contract',     @c2, '{"file_name":"软件开发外包合同.pdf","file_size":358400}', DATE_SUB(NOW(), INTERVAL 5 DAY)),
('a00000000000000000000000000011', @ws, @u2, 'CONTRACT_UPLOAD',   'contract',     @c3, '{"file_name":"保密协议.docx","file_size":102400}', DATE_SUB(NOW(), INTERVAL 3 DAY)),
('a00000000000000000000000000012', @ws, @u1, 'ANALYSIS_COMPLETE', 'contract',     @c1, '{"overall_risk_score":72.5,"clause_count":5}', DATE_SUB(NOW(), INTERVAL 7 DAY)),
('a00000000000000000000000000013', @ws, @u1, 'ANALYSIS_COMPLETE', 'contract',     @c2, '{"overall_risk_score":45.0,"clause_count":5}', DATE_SUB(NOW(), INTERVAL 5 DAY)),
('a00000000000000000000000000014', @ws, @u2, 'ANALYSIS_COMPLETE', 'contract',     @c3, '{"overall_risk_score":15.0,"clause_count":4}', DATE_SUB(NOW(), INTERVAL 3 DAY));

-- =====================================================
-- Usage Records
-- =====================================================
INSERT INTO usage_records (id, workspace_id, contract_id, action, tokens_used, ai_model, ai_cost_cents, created_at) VALUES
('ur0000000000000000000000000001', @ws, @c1, 'ANALYSIS', 15200, 'deepseek-chat', 2, DATE_SUB(NOW(), INTERVAL 7 DAY)),
('ur0000000000000000000000000002', @ws, @c2, 'ANALYSIS', 18300, 'deepseek-chat', 3, DATE_SUB(NOW(), INTERVAL 5 DAY)),
('ur0000000000000000000000000003', @ws, @c3, 'ANALYSIS', 8900,  'deepseek-chat', 1, DATE_SUB(NOW(), INTERVAL 3 DAY));

SELECT 'Demo data created!' AS result;
