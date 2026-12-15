---
name: business-trip-application
description: 使用 FargoWork 为当前登录员工办理正式出差申请，按已核验的行程与项目规则提交到固定正式表单和流程码。
---

# 正式出差申请

安装升级与原对话衔接见[入口](../../../SKILL.md#首次安装)；登录或后续读取认证失效按[统一恢复规则](../../../SKILL.md#登录与认证恢复)处理。按[草稿资料复用与刷新](../../../references/WORKFLOW-DIRECTORY.md#办理行为)，新建草稿或成功刷新后复用公司资料 48 小时，编辑不续期，旧草稿沿用已记录的到期时间。提交不全量重查。过期或用户要求时用 `refresh <draftId>`，保留输入、材料和回执，展示并确认实际差异。

从本文件位置向上三级确定包根，在包根执行：

```text
node scripts/fargowork.cjs status
node scripts/fargowork.cjs requirements business_trip_application
node scripts/fargowork.cjs prepare business_trip_application --input <绝对路径的UTF-8业务JSON>
node scripts/fargowork.cjs preview <draftId>
```

本流程只使用固定正式目标 `FORM-674D4FE01A894121BB2FF2A851F5CF76H0AD`。不接续已移除测试流程的旧草稿，不搜索其他表单替代。

收集地点、出差目的、起止日期、港币预算、出差内容及是否项目出差。当天行程可用地点和内容生成一行；多日出差须逐日提供安排。项目出差根据 `needsInput.choices` 选择生效项目、项目部门；不猜测部门或主管。发起部门只能从本人任职部门中选择，默认主部门。

附件可选，放在业务 JSON 顶层 `attachments` 数组中，填写员工明确提供的本地绝对路径。不要扫描目录或复用其他申请的附件。

准备成功后读取并展示最终预览，按[最终提交确认](../../../SKILL.md#最终提交确认)，用当前对话语言问“申请已准备好，确认提交吗？”，停下等待员工对这份预览的新确认。确认后才用该草稿的摘要提交一次。变更内容、日期或账号后重新准备并展示预览。提交成功后用同一草稿执行 `result <draftId>` 只读核对一次，已有本次回读结果就复用。简短告知“已提交”，有 `serialNumber` 时附本单流水号，缺失时不拿技术编号代替。回读失败仍保留已提交状态。提交结果未知时只用 `result` 核查原草稿，不重提、不重传。审批由宜搭既有流程处理，本 Skill 只发起申请。

仅展示待补信息、业务预览、结果及必要阻塞说明。禁止检索其他流程、查询其他员工、调用任意连接器或改变表单和权限。
