# FargoWork

**Install with one prompt:** Give this instruction to an agent that supports Skills and local commands:

> Install or update FargoWork from https://github.com/Ansel-O/fargowork. Follow the repository instructions to set up the official OpenYida CLI. On upgrade, reuse my existing data directory and keep my settings, preferences, drafts and duplicate-submission records. Prompt me if sign-in is needed.

**Not a Fargo employee? Use the project structure as a reference and adapt it to your own workflows. Do not copy the company configuration unchanged.**

[简体中文](README.md)

**3.5.0 supports Windows, macOS and Linux.** Use the same [release package](https://github.com/Ansel-O/fargowork/releases/latest) on all three systems. You need an agent that can run local commands, Node.js 22+, npm and the [official OpenYida CLI](https://github.com/openyida/openyida). FargoWork does not use the separate OpenYida Local Agent.

**First installation**　Extract the package and open the FargoWork directory containing `SKILL.md` and `scripts`. If the CLI is missing, run `npm install -g openyida@latest`. Reuse an installed version of `2026.10.16` or later. Run `node scripts/setup.cjs`, follow the sign-in prompts and load the returned `skillEntry` in your agent. See [installation](SKILL.md#首次安装) and [troubleshooting](references/DEBUG.md) in Chinese.

**Local data**　Windows keeps `%LOCALAPPDATA%/FargoWorkOpenYida`. macOS and Linux use `~/.local/share/FargoWorkOpenYida`. On all three systems, `FARGOWORK_OPENYIDA_HOME` can specify a private absolute path. Settings, preferences, drafts and duplicate-submission records stay on that computer. They do not sync between devices.

**Sign-in.** DingTalk verifies who is accessing OA, even through the CLI. FargoWork reuses your existing authorization. Sign in if you have no session or if the platform confirms your authorization is no longer valid. How long it lasts depends on the platform and the environment your client uses. Repeated sign-ins won’t resolve a network or permissions issue. On headless hosts or when the browser callback is unavailable, use [official device authorization](https://github.com/openyida/openyida#quick-start) in the same environment if supported by your CLI.

**Manual upgrades.** Use `currentFile` from your previous installation receipt to locate the original directory containing `current.json`. If you set a custom `FARGOWORK_OPENYIDA_HOME`, keep that value for setup and subsequent commands, including when switching clients. From the new release directory, run `node scripts/setup.cjs --expect-data-root "<absolute path to original data directory>"`. This option only checks the directory. If the path differs or the directory is missing, check the original settings before proceeding.

After an upgrade, the agent switches to the new entry and continues in the current chat by default. If it cannot switch, it will tell you clearly and provide a handoff note so a new chat can continue the existing request.

**New in 3.4.10**

An expired access token alone no longer prompts a sign-in reminder. OpenYida can refresh it during a routine lookup. If the lookup succeeds, the assistant continues. It asks you to sign in only when it needs your authorization.

**New in 3.4.9**

- New and refreshed drafts reuse company data for 48 hours. Editing keeps the existing deadline. Earlier drafts retain their original expiry. You can request fresh data at any time.
- Expense and payment forms keep suggested accounts. Search within the selected category by code, Chinese or English. Save your changes and continue the conversation. You still confirm the complete application before submission.
- After submission, the assistant shows the workflow serial number when it can verify the number on the original application.
- Sign-in guidance distinguishes expired authorization, storage, runtime and connection issues. Keep the same data directory when upgrading to retain your preferences and drafts.

**New in 3.4.8:**

After showing the complete application, ask simply: “Your application is ready. Submit it?” A clear reply such as “Confirm,” “Submit,” or “Looks good, go ahead” in your language is enough; no exact phrase is required. Confirming details still means continuing preparation. Confirm the complete application once before submission.

**New in 3.4.7:**

Recognize explicit authentication failures even when local sign-in status still appears ready. Sign in again through the same official CLI, verify the account, retry the failed read and continue the existing draft. Keep existing reference-data reuse and upgrade handoff in the current chat. Uploads and submissions are never replayed automatically.

**New in 3.4.6:**

After an upgrade, load the new entry in the current chat and verify the running version and sign-in status. If switching fails, clearly suggest a new chat and provide a handoff note. Continue from verified drafts, materials and pending work while preserving existing confirmation and duplicate-submission safeguards.

**New in 3.4.5:**

Save the current installation entry for reuse across chats. Financial materials enter one draft earlier, reducing repeated reference-data queries. Detail confirmation and final submission prompts are clearer, and explicit department choices are reused. Group-marker compatibility, financial validation and existing confirmation requirements remain in place.

## 1. What it does

FargoWork is an enterprise workflow Skill package built on [OpenYida](https://github.com/openyida/openyida). Describe what you need and provide the materials. The agent helps prepare your application and starts a Yida approval process after you confirm it.

It provides a single entry point for the workflows Fargo uses:

| Category | What you can do |
| --- | --- |
| Finance | Expense, travel and medical checkup reimbursement; external payments; meal and transport allowances; default bank account changes |
| Assets | Procurement, hardware and software requests |
| Business | Business trips, contracts, company seals, business cards and listing applications |
| Leave | Get directions to complete leave requests and cancellations in Moka |
| HR | Get directions to complete certificates, referrals, probation, onboarding, offboarding and transfers in Moka |

See the [Skill entry point](SKILL.md) for the full scope.

## 2. How to use it

Try: “I need to claim these receipts. Please help me organize the expense details first.”

Financial applications follow this sequence:

**Establish company, currency and any project allocation → Organize materials and calculate details → Edit and confirm details → Complete the main form → Confirm the full application → Submit.**

Expense and travel claims, external payments, and meal and transport allowances open their own HTML details. After editing, click Save changes or press Ctrl+S (⌘S on macOS). Return to chat and say what you want to do next. The agent first reads your saved changes and shows the affected rows and recalculated totals. Skip saving if nothing changed. You can also describe changes in chat or edit and save the original Markdown if the browser cannot reach the local editor on the machine running the command. No export is needed. Confirm the details, then confirm the full application in chat before submission.

Medical checkups and bank account changes use chat directly, with one final confirmation. Medical claims remain CNY only, capped at CNY 1,500. Meal and transport claims take end times from attendance attachments; start times default to 18:00 unless the user specifies otherwise. Minute precision and separate attachment groups remain unchanged.

The agent fills in recommended expense categories and accounting codes. Accept them or change a specific row. For expense claims and external payments, the dropdown lists recommendations and alternatives first and lets you search all valid codes in the current category. Fixed codes follow the existing rules. Currencies, exchange rates and other reference data come from company-maintained sources, not replacement values in chat or online market rates. Forms without a detail table, such as medical checkup reimbursement, go straight to confirming the full application.

Personal reimbursement payment details default to the employee roster. Only an explicit request to change accounts triggers a search of your own completed, approved reimbursement records, or use of details you provide for this application. External payments use the external recipient's details for this application. You confirm the final application before submission; the company’s existing approval process still applies.

After a successful submission, the agent includes the application’s serial number when available. A missing serial number does not undo a successful submission. If the submission outcome is unclear, check your submitted applications in DingTalk before taking any further action. Do not resubmit.

## 3. Personalization, maintenance and adaptation

**Remember preferences while preserving company rules.** With your permission, the agent can save common purposes, language and display preferences. You can view, edit or delete them, and they survive upgrades. After a default account change, an old card you still plan to use can be remembered by nickname, last four digits and purpose only. When you explicitly ask to use it again, full details are retrieved from your own completed, approved reimbursement records; if unavailable, you provide them again. Full bank details, credentials and original documents are not stored in long-term memory. See [personal preferences](references/PERSONAL.md).

**Reuse data and refresh when needed.** New applications check the company directory and required reference data. New drafts reuse that data for 48 hours from creation, including drafts with missing information. A successful refresh starts a new 48-hour window. Edits do not extend it. Existing expiry times stay unchanged on upgrade. Ask to refresh company data when needed. Changes made by maintainers during this period do not automatically enter an existing draft. The 48-hour window is separate from sign-in. Your draft is preserved when the data needs refreshing or an initial check fails. New applications check for updates with at most two attempts and skip the notice if the network is unavailable. Recommended releases and minimum supported versions are maintained separately. See [version handling](references/WORKFLOW-DIRECTORY.md).

**Adapt the structure for your company.** `config/` contains company and workflow configuration, `workflows/` contains processing logic, `skills/` contains interaction instructions, and `shared/` contains common tools. Workflow folders are organized into Finance, Leave, Assets, Business and HR. The [adaptation guide](references/ADAPTING.md) lists the files to change and checks to perform. The public package does not include the directory page template or build tools; another company’s version needs adaptation and verification before use. These detailed guides are currently in Chinese.

## 4. Responsibilities and contact

**AI does not replace human judgment, verification or approval.** Document recognition, recommendations, calculations and integrations may contain errors or omissions. Check the purpose, amounts, currencies, payment details and attachments before submitting. Client-side checks also cannot replace platform permissions or server-side validation.

This project is provided “as is” under the [Apache-2.0 license](LICENSE), without guarantees of accuracy, freedom from errors or continuous availability. To the extent permitted by applicable law, and unless separately agreed in writing, the project providers and contributors accept no liability for losses arising from use of the project or its errors or omissions. Sections 7 and 8 of the license govern; liabilities that cannot legally be excluded remain unaffected.

**For feature requests, bug reports or collaboration, please email [ansel.wang@fargowealth.com.hk](mailto:ansel.wang@fargowealth.com.hk).** Include the version, reproduction steps and sanitized error details. Do not send credentials or sensitive business data. Issues and pull requests are also welcome.
