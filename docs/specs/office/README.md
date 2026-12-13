# 办事入口

接口契约：[员工查询与打开](api/office-entry-api.yaml)、[入口治理](api/office-admin-api.yaml)。实现位于 `apps/api/src/modules/office/` 和 `apps/web/src/features/office/`；表结构以 entity 和 migration 为准。

- 固定七类：海事、海关、边检、船检、环保、其他、石化园区；不支持前台新增分类。
- 员工只看自己有权限且已发布的入口；搜索与分类筛选不能扩大范围。
- 维护权按分类和角色控制。发布、停用必须是显式操作，保存表单不能隐式变更发布状态。
- 打开入口前调用 `/open` 留审计，再执行跳转；治理动作保留入口、动作、操作人和时间。
- 搜索条件写入 URL，支持返回与直达。
