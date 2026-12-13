# 工作平台

实际业务完成范围见[原始目标核查](../../audits/2026-09-07-original-goal-audit.md)，考勤、学习与燃油的有效规则见[业务规则](business-reporting.md)。接口契约在 [api/](api/)。

- 通用模块、记录、动作与权限：`apps/api/src/modules/workbench/workbench.service.ts`。
- 船舶自查下发、证据与审核：`apps/api/src/modules/workbench/self-inspection.service.ts`。
- 页面：`apps/web/src/features/workbench/`；数据结构以 entity 与 migration 为准。
- 安全领域的独立任务、问题及 CAPA 规则见[安全管理](../safety/README.md)；企业微信审批桥见[企业微信](../wecom/README.md)。

作业流程保留步骤顺序、现场照片、具名签认和完工确认；检查整改保留前后照片、整改要求与审核结论。海图更新的最小业务字段为更新批次、适用船舶、版本/日期、说明、附件和确认记录。不能把通用台账、占位页或模块注册当成业务闭环。

财务板块历史自生成材料保留供核对，不作为客户正式原件：[字段](finance-business-board-field-dictionary.md)、[样表](finance-business-board-sample-forms.md)、[流程](finance-business-board-flowchart.md)、[打印](finance-business-board-print-template.md)。如取得正式样表，应据原件核验这些假设。
