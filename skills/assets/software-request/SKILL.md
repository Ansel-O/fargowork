---
name: software-request
description: 使用 FargoWork 和官方 OpenYida 为当前员工发起软件申请、更改或取消需求，上传原生附件并在最终预览得到本人确认后提交。
---

# 软件申请

安装升级与原对话衔接见[入口](../../../SKILL.md#首次安装)；登录或后续读取认证失效按[统一恢复规则](../../../SKILL.md#登录与认证恢复)处理。按[草稿资料复用与刷新](../../../references/WORKFLOW-DIRECTORY.md#办理行为)，新建草稿或成功刷新后复用公司资料 48 小时，编辑不续期，旧草稿沿用已记录的到期时间。提交不全量重查。过期或用户要求时用 `refresh <draftId>`，保留输入、材料和回执，展示并确认实际差异。

从本文件向上三级确定完整包根，在包根执行：

```text
node scripts/fargowork.cjs status
node scripts/fargowork.cjs requirements software_request
node scripts/fargowork.cjs prepare software_request --input <绝对路径的UTF-8业务JSON>
node scripts/fargowork.cjs preview <draftId>
```

复用官方 OpenYida 当前本人登录，不注册 MCP。

按员工表达填写业务 JSON：`request_type` 为“申请／更改／取消”，`system_name` 为系统名称，`involves_amount` 为“是／否”，`user_or_department` 为使用人或部门，`remarks` 为需求备注。两组选项均无预设答案，不替员工猜选；字段遵循原表的可空规则。

“是否涉及金额”不会生成额外金额、币种或采购明细问题，也不自动发起其他流程。“使用人或部门”只是文字，不是查询其他员工资料或更换发起人的授权。

可选附件使用 JSON 顶层 `attachments` 数组传员工指定文件的本地绝对路径，最多 9 件、单件 100 MiB，见[附件说明](../../../references/ATTACHMENTS.md)。补充时提供本次完整业务输入和附件清单，用 `--draft <原draftId>` 更新；不要另建重复申请。

办公场所、执行 IT 和 IT 主管由固定联动自动取得，不向员工展示或确认正常隐藏字段。只在问题确实影响办理时按[资料检查](../../../references/CHECKS.md)请员工协助。

展示最终业务预览及附件名后，按[最终提交确认](../../../SKILL.md#最终提交确认)，用当前对话语言问“申请已准备好，确认提交吗？”，**停下来等待员工下一条明确确认**。收到确认才执行 `node scripts/fargowork.cjs submit <draftId> --confirm <本次preview返回的draftSha256>` 一次。最初的“帮我提交”不替代预览后的确认；修改使旧确认失效。

提交成功后用同一草稿执行 `result <draftId>` 只读核对一次，已有本次回读结果就复用。简短告知“已提交”，有 `serialNumber` 时附本单流水号，缺失时不拿技术编号代替。回读失败仍保留已提交状态。提交结果未知时只用 `result` 核查原草稿，不重提、不重传。只输出必要问题、业务预览与结果，不输出调用日志或技术报告。本 Skill 只发起固定软件流程，不处理审批、任意人员查询或其他表单。
