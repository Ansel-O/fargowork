---
name: fargowork
description: 官方 OpenYida CLI 的 FargoWork 附加技能包。办理固定公司流程，预览确认后提交；正式假期、销假及已迁移 HR 流程转往 Moka。
---

# FargoWork

只展示必要问题、用户业务预览和结果。隐藏字段由脚本自动查询、计算和提交；正常时不展示、不解释、不逐项确认。只在确实影响办理时按[资料检查](references/CHECKS.md)请员工协助。

可见进度和失败说明都用业务语言，例如“正在核对报销币种和金额”。遇阻只说明已确认的现象、影响和下一步，不把命令、错误码、表单／字段 ID、userid 或执行链贴给员工；技术信息仅在维护者主动排查或用户明确要求技术说明时按 [DEBUG](references/DEBUG.md)提供。查询没有匹配结果不等于资料未维护，不能据此要求新增记录。保留已整理材料；只有确认保存成功后才说“草稿已保存”。

按本流程 Skill 和 workflow 已定义的步骤、工具及固定来源直接办理，不在每次申请前重新搜索全仓、试探接口或重建已有规则。只有信息缺失、来源冲突或工具失败时，才围绕具体问题补问和排查。新建草稿或成功刷新后，已取得的合法来源复用 48 小时。待补资料也从建草稿时计时，编辑不续期，升级保留旧草稿已记录的到期时间。提交不全量联网重查。缺少新值只补取对应资料，用户主动要求或草稿过期时用 `refresh <draftId>` 刷新。集中补问缺项，只改说明等无关主表字段时传最小修改，不重复整理材料、核对未改行或刷新整单。保留原确认步骤和未知结果恢复规则；提交成功先告知结果。

正常办理执行本流程需要的身份、资料、计算、确认和结果回读；不逐单下载发布包、比对源码或整理维护证据。版本和包完整性按安装／升级流程检查，维护排查仅在明确要求或实际故障时开展，不让员工选择技术模式或增加确认步骤。

## 首次安装

已有完整安装包时直接使用。需要下载时，从 [GitHub 最新正式发布](https://github.com/Ansel-O/fargowork/releases/latest) 下载完整的 FargoWork-OpenYida 安装包，按同版 `SHA256SUMS.txt` 核对后解压，进入含 `manifest.json`、`SKILL.md` 和 `scripts` 的目录。三种系统共用一份包。不要混入其他版本文件或只复制单个 Skill。

1. 确认运行命令的宿主是 Windows、macOS 或 Linux，支持本地文件读写及 Node.js 22+、npm。缺少运行环境按公司 IT 规范准备，不提权或修改系统策略。
2. 使用[官方 OpenYida CLI](https://github.com/openyida/openyida)。缺少时安装最新版：`npm install -g openyida@latest`；最低兼容基线为 `2026.10.16`，已有满足基线的安装先复用，不重复安装或静默换版本。`2026.10.16`、`2026.10.19` 和 `2026.12.25` 有离线接口验证记录。仅需普通 CLI，无需 Local Agent。若新版发生实际接口不兼容，记录当前版本与错误码并联系 [作者](mailto:ansel.wang@fargowealth.com.hk)，不要自动降级。
3. 在完整包根运行 `node scripts/setup.cjs`。无桌面或回调不可用时先按[设备授权说明](#登录与认证恢复)处理。本人只在官方要求时授权。不手动读取、复制或修改认证文件，不配置 MCP。首次安装用一句话说明“以后会复用本次钉钉授权，宜搭需要再次确认身份时，我会提醒你。”如果安装回执明确提示仅当前环境可用，按实际范围说明，避免承诺跨环境复用。
4. 默认在当前对话重读本次 `skillEntry` 及正在办理流程的新版 Skill，改用本次 `command`。执行一次 `activationCheck.command`，确认 `version` 等于 `activationCheck.expectedVersion`，且本地 `identity` 为 `ready` 后继续；这只核对新版入口与本地身份，不代表远端认证已通过。身份或读取失败按下方[认证恢复](#登录与认证恢复)处理，日常不重复 `doctor`。保留完整目录，按宿主能力导入。

### 数据目录和升级

安装器在当前系统用户的数据目录写入 `current.json`。Windows 沿用 `%LOCALAPPDATA%/FargoWorkOpenYida`。macOS、Linux 及未设置 LOCALAPPDATA 的 Windows 使用用户主目录下的 `.local/share/FargoWorkOpenYida`。若已指定 `FARGOWORK_OPENYIDA_HOME`，三端均优先使用该绝对路径。macOS 和 Linux 的环境变量需使用展开后的路径，不传字面量 `~`。数据不会跨设备自动同步。

安装返回的 `currentFile` 给出实际位置，记录含版本、`packageRoot`、`skillEntry`、`skills` 和 `command`（Node 与脚本的绝对路径），升级成功后更新。

升级或修复前，优先从原安装回执的 `currentFile` 或已知安装记录核对原数据目录。保留原用户、宿主、`FARGOWORK_OPENYIDA_HOME` 及个人信息存储设置。确认仍指向原目录后，在新版包根运行 `node scripts/setup.cjs --expect-data-root "<原目录绝对路径>"`。参数只核对路径，不迁移数据。按数组逐项传递命令、参数和路径，保留空格、中文及大小写。目录不符或已知原记录不可读时，先恢复路径或访问权限。不要在另一个空目录创建替代配置，不复制登录文件，不重置个人偏好、草稿及防重记录。程序入口失效只修复安装，不能据此判断授权过期。

新会话先读取这个固定记录，核对 Node、脚本及 Skill 路径存在后，加载入口和对应流程 Skill，直接使用 `command`。不要按 PATH 中另一个 `node` 启动或扫描历史版本目录猜最新版。记录缺失时先复用宿主保留的安装回执；两者都不可用、目标路径失效或明确升级时，才定向恢复安装。记录没有登录身份，身份仍由官方 OpenYida 核实。下文 `node scripts/fargowork.cjs` 均表示该完整 `command`，后接对应参数。

宿主无法加载／执行新版，或按本次回执纠正一次后仍运行旧版时，明确提示新开对话并给出接续文字：实际 `currentFile`、已核实流程、已有 `draftId`、材料位置和待办。未保存的内容如实标明，不要求重填整单。新对话沿原草稿和确认规则继续；已提交或结果未知先 `result`，不重放 `submit`。认证或目录失败本身不要求换对话。

## 登录与认证恢复

默认授权需要系统浏览器和到 CLI 所在环境的本机回调。无桌面或无法回调时，若同一官方 CLI 的 `openyida login --help` 支持 `--device`，请本人在同一系统用户、同一项目和目标组织下，通过交互终端运行 `openyida login --device`，遵循[官方指引](https://github.com/openyida/openyida#quick-start)。不转发授权链接、验证码或凭据。无桌面时先完成设备授权，再运行安装器。恢复时核对原公司和本人，按下文第 2、3 步续办，不重复授权。宿主管理的身份仍由宿主恢复。

复用官方 OpenYida 的本人登录态。本包 `status`、`doctor` 的 `identity` 以及官方 `auth status`／`login --check-only` 只反映本地状态，`ready` 不保证远端仍接受凭据。

**不要仅凭访问凭据（Access Token）的到期时间判断登录失效。** 即使 `expires_at` 已过或即将到期，也不要据此预告扫码、声称登录过期或主动重登。身份就绪时，照常执行本次办理已有的只读查询，如 `requirements` 或首次 `review`／`prepare` 中的公司目录读取。让 OpenYida 按需自动刷新凭据，读取成功就直接继续，不加固定天数重登或额外探针。

仅当 `status` 返回 `login_required`，或业务读取的最终结果明确要求本人授权（`OPENYIDA_LOGIN_REQUIRED`）时，按以下步骤恢复。不要仅凭中间出现的 HTTP 401 要求登录。

1. 简短告知“需要你完成官方登录后继续”，执行当前入口的 `login`，由同一官方 CLI 引导本人授权一次。本地仍为 `ready` 也不能跳过此次重新授权；不退出账号、不换 CLI、不读取或复制凭据。
2. 核对恢复后的公司与本人仍与本次申请一致；不一致就停止，不能沿用原账号草稿。因读取认证失败而重登时，通过当前入口的 `directory` 重新核对原公司目录一次；成功后核对草稿状态，按流程沿同一草稿续办。尚未建稿则保留已整理材料；首次登录且没有失败读取时按原步骤办理。仍失败就保留进度，按 [DEBUG](references/DEBUG.md)处理，不循环授权。
3. 不把整个 `prepare` 当成只读命令自动重跑。上传、提交等写入和结果未知的操作均不自动重放；提交未知先 `result <draftId>` 核查，附件未知按[附件恢复](references/ATTACHMENTS.md)核查，保留原确认和防重规则。

只有明确需要本人授权才提示扫码。不要把本地程序路径失效、会话只能留在当前进程、存储受限或远程机器人换了运行环境描述成“登录已过期”。授权未保存或存储受拒先恢复原用户环境及存储访问，宿主托管授权缺失交由宿主恢复，找不到原账号先核对原登录选择。刷新失败原因不明、网络异常、权限不足按 [DEBUG](references/DEBUG.md) 分别处理，不循环扫码。用户问起时简短说明“命令行每次办事都要用你的钉钉授权。授权可复用，宜搭要求重新确认身份时，登录后就能继续。”不要承诺固定天数或续期，认证恢复不延长草稿已记录的资料有效期。

## 流程分类

按用途分为以下五类；目录分类与正式、Moka迁移状态独立，不能据此改变办理范围。

| 类别 | 目录 | 入口数 |
| --- | --- | ---: |
| 财务 | `finance` | 6 |
| 假勤 | `leave` | 7 |
| 资产 | `assets` | 3 |
| 业务 | `business` | 5 |
| 人事 | `hr` | 9 |

逐流程文件位于 `skills/<类别>/<流程>/SKILL.md`，以下入口链接与安装返回的Skill路径均按此目录组织。办理命令的workflow key保持不变。

## 已迁移流程

先按请求识别流程。以下十六项只提示“该流程不可发起，请转至 HR 应用 Moka”，不登录、不收集资料、不准备或提交旧流程。餐費與交通補貼仍可按后文办理。

| 意图 | Skill | workflow key |
| --- | --- | --- |
| 员工证明材料 | [employee-certificate](skills/hr/employee-certificate/SKILL.md) | `employee_certificate` |
| 推荐候选人奖励 | [referral-reward](skills/hr/referral-reward/SKILL.md) | `referral_reward` |
| 试用期转正 | [probation-confirmation](skills/hr/probation-confirmation/SKILL.md) | `probation_confirmation` |
| 试用期计划 | [probation-plan](skills/hr/probation-plan/SKILL.md) | `probation_plan` |
| 雇主提供居所 | [employer-housing](skills/hr/employer-housing/SKILL.md) | `employer_housing` |
| 新员工入职 | [onboarding](skills/hr/onboarding/SKILL.md) | `onboarding` |
| 离职 | [resignation](skills/hr/resignation/SKILL.md) | `resignation` |
| 转岗 | [transfer](skills/hr/transfer/SKILL.md) | `transfer` |
| HR 操作离职 | [hr-offboarding](skills/hr/hr-offboarding/SKILL.md) | `hr_offboarding` |
| 年假 | [annual-leave-application](skills/leave/annual-leave-application/SKILL.md) | `annual_leave_application` |
| 年假销假 | [annual-leave-cancellation](skills/leave/annual-leave-cancellation/SKILL.md) | `annual_leave_cancellation` |
| 无薪病假 | [unpaid-sick-leave](skills/leave/unpaid-sick-leave/SKILL.md) | `unpaid_sick_leave` |
| 带薪病假 | [paid-sick-leave](skills/leave/paid-sick-leave/SKILL.md) | `paid_sick_leave` |
| 带薪病假销假 | [paid-sick-leave-cancellation](skills/leave/paid-sick-leave-cancellation/SKILL.md) | `paid_sick_leave_cancellation` |
| 其他假期（婚产等） | [other-leave](skills/leave/other-leave/SKILL.md) | `other_leave` |
| 事假 | [personal-leave](skills/leave/personal-leave/SKILL.md) | `personal_leave` |

普通假期及销假请求都转至 Moka，体检假也一样；无需先补问种类、日期、病情或证明文件。已停用正式流程的旧草稿不能继续提交。不能换表单、搜索同名或隐藏流程、修改状态或直接调用官方 CLI 继续旧流程。

入职、离职、转岗和 HR 操作离职属于重要人事流程，不建议由 Agent 发起。直接引导本人前往 Moka，不能搜索旧宜搭流程、修改状态或调用脚本绕过迁移提示。

## 正式流程

| 意图 | Skill | workflow key | 唯一目标 |
| --- | --- | --- | --- |
| 餐費與交通補貼 | [meal-transport](skills/finance/meal-transport/SKILL.md) | `meal_transport` | `FORM-37E345438F1344298217640B2437B76AJ2LU` |
| 正式出差 | [business-trip-application](skills/business/business-trip-application/SKILL.md) | `business_trip_application` | `FORM-674D4FE01A894121BB2FF2A851F5CF76H0AD` |
| 正式采购 | [procurement-application](skills/assets/procurement-application/SKILL.md) | `procurement_application` | `FORM-99C895A427654BE6AF298B7EF6BE5D7DC3ML` |
| 硬件申请 | [hardware-request](skills/assets/hardware-request/SKILL.md) | `hardware_request` | `FORM-A502753D2A4546258915AAC3C89EFEA68IZS` |
| 软件申请 | [software-request](skills/assets/software-request/SKILL.md) | `software_request` | `FORM-C06FA1CEE16B4EA4B1A8D9B5082A68DAV02L` |
| 正式对外费用 / 对外付款 | [external-expense-application](skills/finance/external-expense-application/SKILL.md) | `external_expense_application` | `FORM-0AE7D3E4C01D45AC97D8C68DF7FF6B6CH3LQ` |
| 费用报销 | [expense-reimbursement](skills/finance/expense-reimbursement/SKILL.md) | `expense_reimbursement` | `FORM-6EB2E57A94CF4445BB28508DC45262E3MDDX` |
| 出差费用报销 / 出差报销 | [trip-expense-reimbursement](skills/finance/trip-expense-reimbursement/SKILL.md) | `trip_expense_reimbursement` | `FORM-FF467D1C65F940C2A7A65C6EA234BB95QVO8` |
| 体检报销 | [medical-checkup-reimbursement](skills/finance/medical-checkup-reimbursement/SKILL.md) | `medical_checkup_reimbursement` | `FORM-FEA10FAA67204CCABD64295DE2A91857DH4G` |
| 补录 / 更换默认银行卡 | [default-bank-change](skills/finance/default-bank-change/SKILL.md) | `default_bank_change` | `FORM-119A5B3BC5034DFEB609977A41F2EBE576IB` |
| 合同 | [contract](skills/business/contract/SKILL.md) | `contract` | `FORM-3DB996CA240D4F3FAB0CC8C9E72A092BUJGU` |
| 用印 | [seal](skills/business/seal/SKILL.md) | `seal` | `FORM-ABF68B75000543F4A34EFCB284AC13FAZL8E` |
| 名片 | [business-card](skills/business/business-card/SKILL.md) | `business_card` | `FORM-F3B3659CD74D4260BDE5F2BEA4CEEB02TGYX` |
| 挂牌 | [listing](skills/business/listing/SKILL.md) | `listing` | `FORM-682B25DB197D42869C87AB548BB66C91YB25` |

普通出差、采购和付款请求分别使用 `business_trip_application`、`procurement_application`、`external_expense_application`。已移除的测试入口及其旧草稿不能继续或转换为正式申请。

## 财务与资料规则

餐費與交通補貼属于财务组，继续使用原有 `meal_transport`。本包只办理表中已列出的固定流程，不检索隐藏或测试流程作为替代，不自行拼 API 或替换目标。

本人费用报销、出差费用报销、体检报销或餐补中缺少默认收款资料、或员工指定本次换卡时，按其已明确的资料继续当前申请，将实际收款资料纳入最终预览；不提前转去办变更，也不单独重复确认已明确的修改。当前申请提交成功后，仅在本次补录或修改了收款资料、且员工未说明是否长期使用时，简短询问一次是否另提[默认银行卡变更申请](skills/finance/default-bank-change/SKILL.md)；已说“就这一次／仅本次”的不再询问。这是可选后续，不自动创建或提交第二单，不改写花名册。代办出差报销不自动引出对方的默认资料变更。只有员工主动单独要求先改本人默认资料时才切换，并保留原草稿；独立变更需预览和新确认，提交成功不代表资料已经生效。

出差费用报销与出差申请分别办理：报销读取行程、实报费用及差旅津贴，使用本流程的可编辑明细；不能用一般费用报销或出差申请替代。

票据姓名与本次报销人不一致时，只提示一次，让用户选择按当前报销人继续、换报销人，或由本人切换账号。用户已解释或明确继续时不反复问，不猜领导代办、代收代付等关系，不要求HR新增人员；更换报销人仍遵守本流程既有代办范围。

体检报销面向大陆员工，仅办理本人人民币申请；超过1500元自动封顶，保留原申请金额和实际结果。收款五项先从本人花名册带入，明确修改才覆盖。支付公司沿原合同公司初值及“有银行账号”目录，保留原可空规则，不套员工支付公司映射或因目录唯一强填。直接 `prepare` → `preview` → 对话完整核对 → 一次新确认 → 提交；不生成HTML、MD小样或正式编辑页面，不调用文件编辑／回读入口。口述修改同草稿 `prepare` 并由代码重算，不增加费用子表、科目、汇率或首轮明细确认。正式员工及一年一次由原表校验，本地不加资格门禁。

花名册默认只查本人。挂牌可读取已选员工的必要字段；出差费用报销仅允许配置获准的登录人员通过官方目录明确选择其他报销人，再读取本次办理所需资料；硬件和软件由固定部门配置自动选取第一位 IT 主管，仅补查其姓名。各用途受各自流程配置限制，不能扩为任意人员查询。平台权限仍由宜搭控制，本地脚本不构成服务端授权。

## 最终提交确认

在对话中展示最新的完整申请后，按当前对话语言简短询问：“申请已准备好，确认提交吗？”正常办理只问当前申请，不要求员工复述固定句子，也不重复讲解本节规则。

等待展示后的新答复。上下文明确且无歧义地指向当前申请的最终提交时，“确认”“提交”“确认提交”“没问题，提交吧”及对应语种的自然表达（如“yes”）都可表示授权；这些是示例，不是确认词白名单。答复仍要求修改、附有未满足的条件，或无法确定是否在确认提交时，先处理或简短澄清，不猜测授权。

有修改先更新并展示完整预览，再取得针对新版本的确认。明细确认只允许继续准备申请；“改好了”、保存、沉默及开始办理时的请求不能代替最终预览后的授权。收到本次明确确认后只提交一次，结果未知仍先核查，不重提。

## 办理与确认

首次办理核对[在线目录与版本](references/WORKFLOW-DIRECTORY.md)，取得的目录与合法来源随同一草稿复用48小时。首次无法核对、刷新失败、流程不可用或实际版本不兼容时，保留材料和草稿，暂停依赖操作；不能改配置、改版本号或直接调用 OpenYida 绕过。有效期内维护更新不自动反映到已有草稿，用户可主动刷新。

新办理由工具自动检查公开新版，最多两次、每次2秒，请求不到静默跳过；已有草稿编辑、确认和提交不另做更新联网检查。收到 `updateNotice` 时简短提示一次，不自动安装。用户主动检查用 `check-update`。推荐最新版与公司最低兼容版本独立，兼容小更新只提醒，不据此阻止办理。

公司维护的科目、币种、汇率和计算规则优先于用户建议及个人记忆。不得联网补造公司目录，也不能用用户指定汇率替代维护值。类别／科目允许员工在工具返回的合法范围内选择：每行按实际用途推荐一组，给一句理由及1至2个合理备选，不凑数、不编统计概率。费用和正式付款的HTML按行展示并可展开当前类别全部合法科目，其他流程沿各自候选排版；保留完整目录原文和员工明确选择，不复制样例用途或科目编号。接受则继续，明确替换后只修改受影响内容并回显，固定科目不开放更换。参见[财务明细](references/FINANCE-DETAILS.md)。

财务按[本流程明细模板](references/FINANCE-DETAIL-EDITOR.md)默认展示，不等待用户要求。**费用、出差、正式付款和餐费交通默认打开本机HTML明细；Markdown保留为同草稿兜底，体检和银行卡变更直接对话。** Node保存程序由工具自动启动，优先打开 `detailEditor.url`；仅在返回兜底或宿主不可访问时打开 `detailEditor.path` 的原MD。不要直接打开旧的file://HTML，不要求导出或搜索下载目录。

财务HTML只用于明细展示和修改；银行、申请部门、主表业务层级及汇率不放进明细页面。费用使用专用紧凑七列，原币种及换算金额只读；正式付款使用五列、统一付款币种，只合计本次金额。项目名与共同类别顶部一次，项目字段仍沿各流程原规则处理。餐费交通使用六列、分钟级时间，开始默认加班当天18:00，员工明确18:30或其他时间则采用；结束优先读打卡附件／截图并保留用户纠正，缺失询问，不猜、不以开始回填。费用、出差、正式付款和餐费交通在明细确认后补主表；所有流程最终完整申请在对话核对，不渲染整张表单。

有明细页的流程，员工可口述修改，也可编辑后点“保存修改”或按 Ctrl+S（Mac 用 ⌘S）。MD 兜底在原文件按同样的快捷键保存。没改动可直接继续。保存后回到对话直接说下一步，无需固定口令。费用和对外付款仍由 Agent 根据实际用途填好合法的类别和科目，显示推荐理由。员工可在同一个下拉框里按编号、中英文搜索当前类别下的所有可选科目。

员工下一次继续本单时，如果已有明细编辑文件，先 `read-edit <draftId>` 回读，再处理这句话。没有变化就沿用原进度，不重复展示或要求再次确认。已变更则用现有资料重算，展示更新后的相关明细和合计，合并处理本轮其他要求，再按流程取得新版确认。遇到 `DETAIL_EDITOR_UNAPPLIED_CHANGES` 先回读，遇到冲突核对最新内容，不覆盖。不能因页面保存、继续对话或旧版确认自动提交。体检和银行卡变更口述修改用同草稿 `prepare`，仍只做一次完整确认。明细仅改金额时不重查全量资料。

1. 使用当前入口记录的 `command` 执行 `status`；登录及后续认证失效按[统一恢复规则](#登录与认证恢复)处理。读取对应流程的 `requirements`，按语义字段收集输入，不编造事由、金额或内部事实。
2. 财务换算和完整明细展示前按本流程确定币种，需选择的组合唯一则采用，多个才询问；体检固定CNY、公司沿其合同默认与可空规则。费用报销、出差费用报销、正式对外费用和餐费交通补贴从实际材料中整理出足以标识本次申请的费用内容、行程或加班时段等业务事实后，按[财务明细](references/FINANCE-DETAILS.md)直接用 `review <workflow-key>` 建立待补或可核对草稿，在同一草稿补齐公司、币种、科目等缺项并展示各自HTML。不以空对象、仅材料清单或无实际业务事实的占位输入建草稿；已有 `draftId` 后始终加 `--draft`，不返回无草稿 `details` 重查资料。明细完整后提示“确认明细，继续准备申请”。收到当前明细的新确认后执行 `confirm-details`，再在同一草稿补主表并 `prepare <workflow-key> --draft <draftId> --input <绝对路径UTF-8业务JSON>`。`details` 保留为独立只读查询或试算，不作为正常办理的固定前置，也不能代替确认。体检直接 `prepare` 并在对话核对，不加首轮明细确认。已有草稿加 `--draft <draftId>`。`needsInput` 的Agent推荐项先由Agent处理，只询问员工能回答的业务问题。附件按[共用附件模块](references/ATTACHMENTS.md)，餐费交通保持分栏。
3. 返回 `nextAction: preview` 后调用 `preview <draftId>`，**在对话中核对完整申请，不生成整单HTML**。保留已有明细页，主表修改用同草稿 `prepare`；费用、出差、正式付款及餐费交通的明细修改回 `review` 并确认受影响内容。银行卡变更显示原新资料；正式付款核对外部收款；餐费交通展示真实主表及打卡／报销两栏文件名；体检展示原金额、封顶结果和收款资料。按[最终提交确认](#最终提交确认)，用当前对话语言问“申请已准备好，确认提交吗？”。**展示后结束当前操作，等待员工下一条明确确认；不得把 prepare、preview、submit 连成脚本一次执行。**
4. 起初“帮我申请名片”“帮我提交”不代替看完最终预览后的确认。只有收到这份预览之后、符合[最终提交确认](#最终提交确认)的新答复，才执行 `submit <draftId> --confirm <本次preview返回的draftSha256>` 一次。摘要用于绑定草稿，不是人类同意的证据。不得自行生成员工确认或让其他Agent代为确认。
5. 用户修改后在原草稿本地核验、重算并展示新预览，不主动全量刷新。过期或用户要求时用 `refresh <draftId>`，保留输入、材料及已知上传回执，展示实际差异并确认受影响内容；成功刷新后重新起算48小时。财务按本流程展示最新HTML／MD或对话预览；未变化的已确认明细不重问。账号变化不能沿用原账号草稿，可空隐藏字段不额外提示。
6. 收到成功回执后及时告知“已提交”，不表示已审批。执行一次原草稿 `result <draftId>`，已有本次回读则复用。仅当返回 `serialNumber` 时原样给出“流程流水号”，不从标题猜测、不显示技术编号、不指定某个钉钉入口。没有号码仍按实际提交状态答复，部分内容未核对只说明需核对的部分。结果未知核查原草稿，禁止重提或重传。

以上命令均为 `node scripts/fargowork.cjs <命令>`。脚本固定的查询、计算和字段映射保留；不执行下载自网页的任意JS。遇阻塞按 [CHECKS](references/CHECKS.md) 和 [DEBUG](references/DEBUG.md) 处理，不向员工索取凭据。

## 个人偏好与修改边界

需要沿用个人偏好时读取[PERSONAL](references/PERSONAL.md)，使用 `personal view`。Agent 可根据使用情况建议记住出差用途倾向、费用场景倾向或展示偏好，用户明确同意后才保存；临时输入不自动变成长久偏好。偏好按当前公司和官方登录用户隔离、独立于安装目录，升级保留；不可读取时按正常流程询问，不阻止办理。

个人入口只修改允许的偏好键。员工及 Agent 办理时不编辑官方 Skill、脚本、公司配置、版本或校验规则；公司维护者通过完整版本更新规则。偏好不能覆盖本人范围、必要确认、公司数据源、固定科目或公式。用户本次事实和选择优先于习惯提示，提示不能代替本次真实用途。

四个正式个人报销默认仍取花名册，只有明确说换收款账号／卡才按[换卡检索](references/PERSONAL.md#本次换收款卡)进入本人已完成且同意的历史候选或自行提供。候选先核对本人和户名，展示遮掩账号，选中后五项整组带入本次申请。完整收款资料不写长期记忆；默认卡变更后，仍会用的旧卡经本人明确同意才存昵称、尾号、用途。不用不记，不自动记新卡，不自动检索或换卡；查不到合规历史则请本人提供。代办不查询他人的历史卡，外部收款方沿对应付款流程办理。
