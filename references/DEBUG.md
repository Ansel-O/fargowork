# DEBUG

员工可见的进度和失败说明遵循[入口沟通规则](../SKILL.md)：只讲业务现象、影响和下一步，失败不自动开启技术报告。以下命令和错误码供 Agent 与维护者排查，不直接转贴给员工。

仅在维护者主动排查或用户明确要求技术说明时，提供时间（Asia/Shanghai）、阶段、版本、实际错误码及必要的表单／实例编号。不发送完整日志、业务 JSON、附件内容、员工资料、登录地址栏、二维码、凭据、Cookie、授权码或签名。

只有用户主动提供实例用于排查且官方能力可用时，才核验该实例；所属表单按官方回读的 `formUuid`／`modelUuid` 确认，不凭 ID 前缀或对话猜成报销单等其他记录。员工账号无法读取时，只说明“暂时未能核实”。普通办理不为此额外查询实例。

正常入口优先读取安装器返回的 `currentFile`，即[数据目录](../SKILL.md#数据目录和升级)下的 `current.json`。读取其中 `command` 的 Node 与脚本绝对路径，并加载 `skillEntry` 及本流程 Skill；记录不存在时先用宿主保存的安装回执。只在记录不可用或路径失效时定向恢复安装，不扫描全部历史包或反复搜索运行时。此文件仅是安装位置，不代表登录状态。

三端在实际运行命令的宿主中核对 `node --version`、`npm root --global`、`openyida --version`。桌面 Agent 不一定继承终端的 PATH。确保同一用户能访问 npm 的命令目录和包，Windows 通常使用 `openyida.cmd`，macOS 和 Linux 通常使用指向官方入口的可执行符号链接。FargoWork 直接用 Node 调用官方脚本，不执行 Shell 别名。普通 CLI 的平台范围见[官方说明](https://github.com/openyida/openyida#connect-a-local-agent)。

无桌面或回调受限时见[设备授权](../SKILL.md#登录与认证恢复)。仅检查安装时可用 `node scripts/setup.cjs --no-login`，仍需已装官方 CLI，成功会更新本机入口，未核实登录。HTML 明细要求浏览器能访问同一环境的 `127.0.0.1` 且宿主允许本地 Node 子进程。远程、容器或沙箱不满足条件时沿用原 MD 或口述，不对外开放端口。

安装／升级按[入口步骤](../SKILL.md#首次安装)在原对话重读新版 Skill，并用本次 `activationCheck.command` 核对实际版本与本地身份一次。`doctor` 的 `identity: ready`、`status` 和官方 check-only 只能确认本地可用。根据实际返回区分下表情形，不因目录失败要求换对话。

官方 `auth status` 中的 `expires_at` 只描述访问凭据的到期时间。即使本机时间已超过该值，只要身份就绪，就沿用办理所需的只读查询，让 OpenYida 按需自动刷新。以查询最终结果为准，成功就继续。不预报扫码，不额外探测、手动刷新凭据或定期登录。不要用上传、提交或重放写入来验证登录状态。

同一员工反复被要求授权时，先核实是否一直使用同一台机器、系统账号和项目，机器人是否重建了运行环境。若官方报告了保存范围，`status` 的 `persistenceScope` 只会是 `user`（当前系统用户）、`project`（当前项目）、`process`（本次进程）、`sandbox`（当前沙箱）或 `attempt`（本次任务）。未提供时不要猜测。保存范围无法推断平台授权期限，48 小时仅指草稿内公司资料复用。升级时保留用户指定的数据目录，排查时不读取或搬运授权文件。

只有新版入口无法加载／执行，或按本次回执纠正一次仍运行旧版，才提示新开对话并提供已核实的入口、流程、草稿、材料及待办。未保存如实标明；已提交或结果未知先查 `result`，不重放上传或提交。HTML是否已生成与是否已呈现给用户分别核实，后者应有本次修订的页面呈现或可点击入口。

财务页面应打开工具返回的 `detailEditor.url`（本机127.0.0.1地址），不要打开旧的file://HTML。页面到期或本机程序已退出时，在同一草稿执行 `editor <draftId>` 重新取得入口。宿主无法访问该地址或工具返回 `fallbackReason` 时，使用同草稿 `detailEditor.path` 的MD或口述修改，不反复安装依赖、不搜索下载目录。保存成功后 `read-edit` 回读；修订冲突说明草稿已有其他修改，应核对新旧内容，不覆盖。银行卡变更没有页面属于正常设计。

| 情况 | 处理 |
| --- | --- |
| `NODE_22_REQUIRED`、`OPENYIDA_CLI_REQUIRED`、`SETUP_REQUIRED` | 按[入口 Skill](../SKILL.md)安装 Node.js 和官方 OpenYida，再从完整包根运行安装器。遵循公司 IT 规范，不提权或修改系统策略。 |
| `OPENYIDA_VERSION_UNSUPPORTED` | 版本低于最低基线 `2026.10.16` 或格式无法识别时，记录当前版本并更新官方最新版：`npm install -g openyida@latest`。有离线验证记录的版本见[连接器说明](CONNECTORS.md)，不因未列入记录而降级。 |
| `OPENYIDA_PROFILE_REQUIRED`、`OPENYIDA_PROFILE_NOT_FOUND` | 前者需选定账号，后者找不到先前选择。用官方 `openyida auth profiles --json` 核对可用账号，由本人选择后执行 `openyida auth profile switch <auth_profile>`。不猜选或自动换账号。 |
| `OPENYIDA_AUTH_STORE_DENIED`、`OPENYIDA_AUTH_NOT_SAVED` | 前者无法读取官方授权，后者授权未能留存。保留进度，请 IT 核对当前执行环境的存储访问。支持时由维护者在同一环境运行 `openyida doctor --auth --json`。不反复扫码，不删除授权记录。 |
| `OPENYIDA_HOST_AUTH_REQUIRED` | 当前环境需要由宿主提供或恢复授权。保留进度，让宿主按官方指引恢复原身份，不在普通登录入口反复要求本人扫码。 |
| `OPENYIDA_REFRESH_FAILED`、`OPENYIDA_NETWORK_FAILED` | 分别表示暂时无法刷新授权、网络请求失败。即便刷新失败附有原始 401，也不能据此判断登录到期。恢复后只重试失败的只读查询，不自动重放上传或提交。 |
| `OPENYIDA_PERMISSION_DENIED` | 官方明确拒绝访问。请 IT 核对原账号的访问权限，不反复授权或切换账号试探。 |
| `AUTH_STATUS_UNAVAILABLE` | 无法确认当前登录状态。保留进度，核对官方 CLI 版本和运行环境，不直接断言授权已过期。 |
| `login_required`、`OPENYIDA_LOGIN_REQUIRED` | 按[认证恢复](../SKILL.md#登录与认证恢复)，通过当前入口 `login` 调用同一官方 CLI，由本人授权一次。后续读取明确要求本人重新授权时，本地 ready 也不能跳过。核对原公司和本人后仅重试失败的只读查询一次，再沿同草稿继续。写入及 unknown 不重放。 |
| `LOGIN_NOT_COMPLETED` | 官方授权尚未完成，等待本人完成；不循环扫码、代授权或换账号试探。 |
| `OPENYIDA_ENVIRONMENT_UNSUPPORTED`、`COMPANY_MISMATCH`、`IDENTITY_CHANGED` | 停止当前操作，核对官方选定的公司和账号。本包接受官方根域名或本公司的已知租户域名，不允许任意配置目标地址。切换账号后不能沿用原账号草稿。 |
| `OPENYIDA_COMMAND_FAILED`、`OPENYIDA_PROVIDER_UNAVAILABLE`、权限或格式错误 | 先区分权限问题和实际接口不兼容；前者联系 IT，新版兼容问题附阶段、实际版本和错误码联系 [作者](mailto:ansel.wang@fargowealth.com.hk)，不要自动降级。不打印完整响应、翻凭据文件、换身份试探或扩大权限。 |
| `PROCESS_PREVIEW_REQUIRED`、确认摘要不符 | 读取并展示当前草稿预览，停止操作，等本人下一条明确确认。旧授权、旧草稿和脚本读过预览都不代表本人已同意。 |
| `PROCESS_DRAFT_EXPIRED`、`DRAFT_REFRESH_REQUIRED` | 原草稿运行 `refresh <draftId>`，保留输入、材料和已知上传回执；成功刷新重新起算48小时，展示并确认实际差异。仅跨午夜不失效。 |
| `DRAFT_SOURCE_REFRESH_REQUIRED`、`DRAFT_SOURCE_SNAPSHOT_CHANGED`、`DRAFT_SOURCE_SNAPSHOT_INVALID` | 提交所需来源未完整保存或本地快照异常，保留输入和材料，用 `refresh <draftId>` 恢复并核对差异；不在提交阶段自动联网重建整套资料。 |
| `DRAFT_VERSION_CHANGED`、`DRAFT_REVISION_INCOMPLETE`、`BUSINESS_FACTS_CHANGED_REPREPARE` | 按返回的恢复入口继续同一草稿、展示预览；旧版草稿可用 `refresh` 迁移。已提交或结果未知先查询原结果，不能另建申请重提。 |
| `WORKFLOW_CLIENT_UPDATE_REQUIRED` | 读取返回的实际运行版本、最低客户端版本、规则版本及阻断原因，不能凭聊天猜旧版或把规则patch升级说成不兼容。按需要更新完整包，最低版本不随最新版机械上调。 |
| `DIRECTORY_UNAVAILABLE`、`DIRECTORY_DATA_INVALID` | 尚未取得可用公司目录。明确认证失效应按上方登录恢复；其余按实际权限、网络、返回格式或目录数据证据排查，不笼统认定网络故障或反复重登。保留材料和草稿，暂停依赖目录的提交，不通过新对话绕过。 |
| `check-update` 返回 `skipped` | 公开更新检查暂未成功，可继续办理；不声称已是最新版，不反复自动重试，不抵消已知的公司最低兼容要求。 |
| `OPENYIDA_TARGET_UNVERIFIED` | 官方写前校验未通过，本次未发送业务提交。请 IT 核对固定目标；不得搜索其他表单代替。 |
| `PAYMENT_COMPANY_NOT_FOUND`、`PAYMENT_SOURCE_MISSING` | 当前查询尚未取得可用的支付公司或财务资料，不代表记录未维护。由维护者核对读取权限、匹配条件和返回格式，确认实际原因后再分工；不要求员工新增记录或提供内部编码。保留材料、暂停提交；只读查询成功不代表草稿已保存。 |
| 组织或财务资料阻断 | 按[检查与求助](CHECKS.md)联系 HR、Finance 或 IT。正常可空字段不向员工提示。 |
| 附件失败 | 按[原生附件说明](ATTACHMENTS.md)处理；结果未知时禁止自动重传。 |
| 提交结果未知 | 保留草稿，执行 `node scripts/fargowork.cjs result <draftId>` 并核对宜搭已有申请。禁止自动重提或另建草稿规避。 |

`status: submitted` 表示已经取得明确的成功回执。`verificationStatus` 单独说明回读：`verified` 已核对、`partial` 部分字段未能判断、`unavailable` 暂时无法核对、`mismatch` 存在实际差异。后三者不撤销提交成功，也不允许重提。`attachmentVerification` 单独表示附件引用的核对结果，不代表当前下载及各端预览都已验收。

状态保存在当前用户的 FargoWork 数据目录。其中草稿包含个人业务信息，不属于可公开诊断日志；不要整目录上传或清空来重试。登录凭据仍由官方 OpenYida 管理，本包不另存凭据。旧版工作目录关联不再使用，不要复制或修改它来恢复身份。
