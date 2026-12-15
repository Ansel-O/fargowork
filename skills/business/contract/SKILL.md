---
name: contract
description: 使用 FargoWork 为当前登录员工发起合同申请，按固定公司及汇率资料计算字段，上传合同正文并在本人确认后提交。
---

# 合同申请

安装升级与原对话衔接见[入口](../../../SKILL.md#首次安装)；登录或后续读取认证失效按[统一恢复规则](../../../SKILL.md#登录与认证恢复)处理。按[草稿资料复用与刷新](../../../references/WORKFLOW-DIRECTORY.md#办理行为)，新建草稿或成功刷新后复用公司资料 48 小时，编辑不续期，旧草稿沿用已记录的到期时间。提交不全量重查。过期或用户要求时用 `refresh <draftId>`，保留输入、材料和回执，展示并确认实际差异。

从本文件位置向上三级确定包根，在包根执行：

```text
node scripts/fargowork.cjs status
node scripts/fargowork.cjs requirements contract
node scripts/fargowork.cjs prepare contract --input <绝对路径的UTF-8业务JSON>
node scripts/fargowork.cjs preview <draftId>
```

业务 JSON 可包含 `contract_name`、`contract_number`、`company`、`contract_type`、`content`、`counterparty`、`contract_amount`、`currency`、`payment_terms` 和 `remarks`。按 `needsInput.choices` 选择公司、合同类型和币种。公司候选来自固定公司目录；合同类型使用流程选项；币种和港币汇率来自固定汇率表。币种和金额的港币折算由脚本计算。各文字、金额字段遵循原表单可空规则，不编造合同内容。

合同正文为必需附件，使用 JSON 顶层 `attachments` 数组提供员工指定文件的绝对路径。盖章后的扫描件属于后续流程，不在此申请中上传。

展示最终预览中的合同信息、换算结果和正文文件名，按[最终提交确认](../../../SKILL.md#最终提交确认)，用当前对话语言问“申请已准备好，确认提交吗？”，停下等待员工对本次预览的新确认。确认后仅提交一次。若资料或汇率无法唯一核实，停止并请 Finance 核查。提交成功后用同一草稿执行 `result <draftId>` 只读核对一次，已有本次回读结果就复用。简短告知“已提交”，有 `serialNumber` 时附本单流水号，缺失时不拿技术编号代替。回读失败仍保留已提交状态。提交结果未知时只用 `result` 核查原草稿，不重提、不重传。上传结果未知时先核对，不重传。审批由宜搭流程处理，本 Skill 只发起合同申请。

只展示必要补充问题、业务预览、结果和确实影响办理的错误。不要收集隐藏审批人、查其他员工或替换固定表单目标。
