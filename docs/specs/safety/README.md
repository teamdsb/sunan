# 安全管理

安全能力位于现有工作平台，不新增第五个一级板块；内部监管登记不等于接通海事、AIS 或 CCTV。M8 已归档，但代码、本地验证和生产现场验收需分别核对；当前计划状态见[项目文档](../../README.md)。

保留包含独特业务约束的资料：

- [接口契约](api/)：权限、证据、主数据、任务和检查 CAPA。
- [对象与状态词典](terminology-and-status.md)。
- [工作流动作](state/workflow-lifecycle.md)、[证据与导出](state/evidence-jobs.md)、[计划与任务](state/task-lifecycle.md)、[检查与 CAPA](state/inspection-capa-lifecycle.md)：状态门槛、签认、职责隔离、去重和补偿。
- [数据约束](db/)：业务唯一键、并发、来源关系及迁移限制；实际表字段以 migration 为准。
- [主数据选择和隐私](ui/master-data-pages.md)：停用对象、历史快照和手机号/UserId 可见范围。
- [迁移原则](migration-principles.md)与[存量迁移](db/legacy-migration-schema.md)：保留来源、逐行对账、回滚边界和实际命令。

列表、详情、动作、附件、打印和导出必须使用同一授权范围。任务和 CAPA 使用独立领域对象，不能用通用记录 `payload` 替代。业务解除附件只移除关系，不删除其他记录仍引用的全局文件。原始记录、文件与历史审计不得被迁移覆盖或删除。
