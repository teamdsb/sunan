# 企业微信集成

登录与消息使用主应用身份；独立通知应用和人工角色覆盖的边界见[身份与配置基线](../m9-wave1-identity-configuration-baseline.md)。

- 登录：[OAuth2](oauth2-spec.md)、[JS-SDK](jssdk-spec.md)、[Token 与密钥](token-cache-spec.md)。
- 消息与审批：[消息推送](message-push-spec.md)、[原生审批桥](approval-native-bridge-spec.md)、[回调安全](callback-security-spec.md)、[审批重试与对账](approval-ops-spec.md)。
- 发布操作：[配置矩阵](production-config-matrix.md)、[模板绑定](template-binding-checklist.md)、[切换与回滚](production-cutover-runbook.md)。
- 现场核验：[真机回归](real-device-regression-matrix.md)、[工作平台清单](workbench-go-live-checklist.md)、[采购清单](procurement-go-live-checklist.md)、[上线材料](go-live-materials-checklist.md)。

这些契约和检查模板不证明生产已执行。取得 token、本地 Chromium 截图或合成回调均不能替代真实租户、真实收发和企业微信三端验收。
