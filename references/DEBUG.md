# DEBUG

员工可见的进度和失败说明遵循[入口沟通规则](../SKILL.md)：只讲业务现象、影响和下一步，失败不自动开启技术报告。以下命令和错误码供 Agent 与维护者排查，不直接转贴给员工。

仅在维护者主动排查或用户明确要求技术说明时，提供时间（Asia/Shanghai）、阶段、版本、实际错误码及必要的表单／实例编号。不发送完整日志、业务 JSON、附件内容、员工资料、登录地址栏、二维码、凭据、Cookie、授权码或签名。

只有用户主动提供实例用于排查且官方能力可用时，才核验该实例；所属表单按官方回读的 `formUuid`／`modelUuid` 确认，不凭 ID 前缀或对话猜成报销单等其他记录。员工账号无法读取时，只说明“暂时未能核实”。普通办理不为此额外查询实例。

正常入口优先读取安装器保存的 `currentFile`：默认 `%LOCALAPPDATA%/FargoWorkOpenYida/current.json`，或 `FARGOWORK_OPENYIDA_HOME/current.json`。读取其中 `command` 的 Node 与脚本绝对路径，并加载 `skillEntry` 及本流程 Skill；记录不存在时先用宿主保存的安装回执。只在记录不可用或路径失效时定向恢复安装，不扫描全部历史包或反复搜索运行时。此文件仅是安装位置，不代表登录状态。

安装／升级后默认在原对话继续：先读取本次回执的 `skillEntry`，如已有办理事项再读对应流程新 Skill；弃用旧 `command` 引用，再执行本次 `activationCheck.command`。它使用新版完整启动命令调用 `doctor`；核对实际返回的 `version` 等于 `activationCheck.expectedVersion` 且 `identity` 为 `ready`，才说明已切换可继续。`status` 只核实身份，安装成功或登录成功都不能单独证明后续命令已切到新版。此检查只用于本次安装／升级衔接，日常不重复执行，不把命令、版本或检查报告交给员工。

身份未就绪按下表的登录或账号选择处理。公司目录失败是独立问题：核对实际错误，不自动归因为网络，也不因此要求新对话。只有宿主无法加载／执行新版，或按本次回执纠正一次后仍返回旧版，才提示：“新版已安装，但当前对话未能切换。请新建对话，我会给你一段接续说明。” 不循环安装或反复尝试旧路径。

接续文字由 Agent 填好，包含本次 `currentFile` 的实际位置、已核实流程、已有 `draftId`、材料位置及待办。区分已保存草稿与仅在当前对话整理的未保存内容；没有保存回执不能说“草稿已保存”，不虚构路径或编号。新对话读取当前入口并继续原草稿；已提交或结果未知先 `result`，不自动重放最后一条命令或 `submit`。旧版草稿沿原恢复规则处理，确认和防重机制不变。HTML是否已生成与是否已呈现给用户分别核实，后者应有本次修订的页面呈现或可点击入口。

3.4财务页面应打开工具返回的 `detailEditor.url`（本机127.0.0.1地址），不要打开旧的file://HTML。页面到期或本机程序已退出时，在同一草稿执行 `editor <draftId>` 重新取得入口。宿主无法访问该地址或工具返回 `fallbackReason` 时，使用同草稿 `detailEditor.path` 的MD或口述修改，不反复安装依赖、不搜索下载目录。保存成功后 `read-edit` 回读；修订冲突说明草稿已有其他修改，应核对新旧内容，不覆盖。银行卡变更没有页面属于正常设计。

| 情况 | 处理 |
| --- | --- |
| `NODE_22_REQUIRED`、`OPENYIDA_CLI_REQUIRED`、`SETUP_REQUIRED` | 按[入口 Skill](../SKILL.md)安装 Node.js 和官方 OpenYida，再从完整包根运行安装器。遵循公司 IT 规范，不提权或修改系统策略。 |
| `OPENYIDA_VERSION_UNSUPPORTED` | 版本低于最低基线 `2026.10.16` 或格式无法识别时，记录当前版本并更新官方最新版：`npm install -g openyida@latest`。`2026.10.16`、`2026.10.19` 仅是历史兼容验证记录，不是安装白名单，不因未列入记录而降级。 |
| `OPENYIDA_PROFILE_REQUIRED` | 用官方 `openyida auth profiles --json` 查看已有账号配置，由本人选择并执行 `openyida auth profile switch <auth_profile>`。不猜选账号、不复制凭据。 |
| `OPENYIDA_LOGIN_REQUIRED`、`LOGIN_NOT_COMPLETED` | 通过本包 `login` 调用官方登录，由本人授权；已有有效登录时直接复用。不要循环重试扫码。 |
| `OPENYIDA_ENVIRONMENT_UNSUPPORTED`、`COMPANY_MISMATCH`、`IDENTITY_CHANGED` | 停止当前操作，核对官方选定的公司和账号。本包接受官方根域名或本公司的已知租户域名，不允许任意配置目标地址。切换账号后不能沿用原账号草稿。 |
| `OPENYIDA_COMMAND_FAILED`、`OPENYIDA_PROVIDER_UNAVAILABLE`、权限或格式错误 | 先区分权限问题和实际接口不兼容；前者联系 IT，新版兼容问题附阶段、实际版本和错误码联系 [作者](mailto:ansel.wang@fargowealth.com.hk)，不要自动降级。不打印完整响应、翻凭据文件、换身份试探或扩大权限。 |
| `PROCESS_PREVIEW_REQUIRED`、确认摘要不符 | 读取并展示当前草稿预览，停止操作，等本人下一条明确确认。旧授权、旧草稿和脚本读过预览都不代表本人已同意。 |
| `PROCESS_DRAFT_EXPIRED`、`DRAFT_REFRESH_REQUIRED` | 原草稿运行 `refresh <draftId>`，保留输入、材料和已知上传回执；成功刷新重新起算24小时，展示并确认实际差异。仅跨午夜不失效。 |
| `DRAFT_SOURCE_REFRESH_REQUIRED`、`DRAFT_SOURCE_SNAPSHOT_CHANGED`、`DRAFT_SOURCE_SNAPSHOT_INVALID` | 提交所需来源未完整保存或本地快照异常，保留输入和材料，用 `refresh <draftId>` 恢复并核对差异；不在提交阶段自动联网重建整套资料。 |
| `DRAFT_VERSION_CHANGED`、`DRAFT_REVISION_INCOMPLETE`、`BUSINESS_FACTS_CHANGED_REPREPARE` | 按返回的恢复入口继续同一草稿、展示预览；旧版草稿可用 `refresh` 迁移。已提交或结果未知先查询原结果，不能另建申请重提。 |
| `WORKFLOW_CLIENT_UPDATE_REQUIRED` | 读取返回的实际运行版本、最低客户端版本、规则版本及阻断原因，不能凭聊天猜旧版或把规则patch升级说成不兼容。按需要更新完整包，最低版本不随最新版机械上调。 |
| `DIRECTORY_UNAVAILABLE`、`DIRECTORY_DATA_INVALID` | 当前尚未取得可用公司目录；权限、返回格式、目录数据及访问失败均可能造成此结果，仅凭提示不能认定网络故障。保留已核实材料和草稿，暂停依赖目录的提交，按实际证据排查；不把它当作会话切换失败，不让员工通过新对话绕过。 |
| `check-update` 返回 `skipped` | 公开更新检查暂未成功，可继续办理；不声称已是最新版，不反复自动重试，不抵消已知的公司最低兼容要求。 |
| `OPENYIDA_TARGET_UNVERIFIED` | 官方写前校验未通过，本次未发送业务提交。请 IT 核对固定目标；不得搜索其他表单代替。 |
| `PAYMENT_COMPANY_NOT_FOUND`、`PAYMENT_SOURCE_MISSING` | 当前查询尚未取得可用的支付公司或财务资料，不代表记录未维护。由维护者核对读取权限、匹配条件和返回格式，确认实际原因后再分工；不要求员工新增记录或提供内部编码。保留材料、暂停提交；只读查询成功不代表草稿已保存。 |
| 组织或财务资料阻断 | 按[检查与求助](CHECKS.md)联系 HR、Finance 或 IT。正常可空字段不向员工提示。 |
| 附件失败 | 按[原生附件说明](ATTACHMENTS.md)处理；结果未知时禁止自动重传。 |
| 提交结果未知 | 保留草稿，执行 `node scripts/fargowork.cjs result <draftId>` 并核对宜搭已有申请。禁止自动重提或另建草稿规避。 |

`status: submitted` 表示已经取得明确的成功回执。`verificationStatus` 单独说明回读：`verified` 已核对、`partial` 部分字段未能判断、`unavailable` 暂时无法核对、`mismatch` 存在实际差异。后三者不撤销提交成功，也不允许重提。`attachmentVerification` 单独表示附件引用的核对结果，不代表当前下载及各端预览都已验收。

状态保存在当前用户的 `%LOCALAPPDATA%/FargoWorkOpenYida`。其中草稿包含个人业务信息，不属于可公开诊断日志；不要整目录上传或清空来重试。登录凭据仍由官方 OpenYida 管理，本包不另存凭据。旧版工作目录关联不再使用，不要复制或修改它来恢复身份。
