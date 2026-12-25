#!/usr/bin/env node
'use strict';

const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const {
  check,
  dataRoot,
  read,
  write,
  safeCode
} = require('./lib/common.cjs');
const {official} = require('./lib/official-cli.cjs');
function hash(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function verify(root, manifest) {
  const pkg = read(path.join(root,'package.json'));
  check(manifest.name === 'fargowork-openyida-skills' && manifest.version === pkg.version && Array.isArray(manifest.files) && manifest.files.length > 10, 'PACKAGE_MANIFEST_INVALID');
  const workflows = read(path.join(root, 'config/workflow-index.json'));
  const categories = new Set(['finance','leave','assets','business','hr']);
  check(Array.isArray(workflows) && workflows.length > 0
    && workflows.every(item => item && typeof item === 'object' && !Array.isArray(item)
      && Object.keys(item).length === 2 && typeof item.key === 'string'
      && /^[a-z][a-z0-9_]*$/.test(item.key) && categories.has(item.category))
    && new Set(workflows.map(item => item.key)).size === workflows.length, 'PACKAGE_MANIFEST_INVALID');
  const required = ['README.md','README.en.md','SKILL.md','LICENSE','package.json','package-lock.json','scripts/setup.cjs','scripts/fargowork.cjs',
    'scripts/lib/common.cjs','scripts/lib/auth.cjs','scripts/lib/official-cli.cjs','scripts/lib/policy.cjs','scripts/lib/runtime.cjs',
    'scripts/lib/process.cjs','scripts/lib/native-attachment.cjs','scripts/lib/verification.cjs','scripts/lib/support.cjs',
    'scripts/lib/personal.cjs','scripts/lib/workflow-directory.cjs','scripts/lib/attachment-verification-cache.cjs',
    'scripts/lib/draft-snapshot.cjs','scripts/lib/update-notice.cjs','shared/finance-calculations.cjs',
    'assets/finance-account-picker.js',
    'shared/finance-local-update.cjs','shared/finance-detail-editor.cjs','assets/finance-detail-editor.html','assets/finance-trip-detail-editor.html','assets/finance-expense-detail-editor.html','assets/finance-payment-detail-editor.html','assets/finance-meal-detail-editor.html','references/FINANCE-DETAIL-EDITOR.md',
    'shared/finance-markdown.cjs','shared/finance-local-editor.cjs','scripts/finance-editor-server.cjs','assets/finance-expense-details.md','assets/finance-trip-details.md','assets/finance-payment-details.md','assets/finance-meal-details.md',
    'shared/local-datetime.cjs','shared/scoped-catalog.cjs','shared/account-recommendation.cjs','shared/finance-catalog.cjs',
    'shared/finance-details.cjs','shared/detail-review.cjs','shared/exchange-rates.cjs','shared/leave-calendar.cjs',
    'shared/reimbursement-info.cjs','shared/employee-selection.cjs','shared/workflow-subject.cjs','shared/travel-allowance.cjs',
    'shared/payment-history.cjs',
    'shared/department-hierarchy.cjs',
    'shared/department-details.cjs',
    'shared/decimal-arithmetic.cjs',
    'shared/employee-roster.cjs',
    'shared/initial-values.cjs',
    'shared/process-association.cjs',
    'shared/workflow-attachments.cjs',
    'references/ADAPTING.md','references/ATTACHMENTS.md','references/CHECKS.md','references/CONNECTORS.md','references/DEBUG.md','references/FINANCE-DETAILS.md',
    'references/PERSONAL.md','references/WORKFLOW-DIRECTORY.md',
    'config/company.json','config/sources.json','config/workflow-index.json','config/workflow-versions.json',
    ...workflows.map(({key,category})=>'config/workflows/'+category+'/'+key+'.json'),
    ...workflows.map(({key,category})=>'skills/'+category+'/'+key.replaceAll('_','-')+'/SKILL.md'),
    ...workflows.map(({key,category})=>'workflows/'+category+'/'+key.replaceAll('_','-')+'.cjs'),
    'workflows/business-trip-common.cjs','workflows/leave-trip-common.cjs',
    'workflows/procurement-common.cjs','workflows/asset-common.cjs','workflows/hr-common.cjs','workflows/leave-common.cjs'];
  const seen = new Set(),
    realRoot = fs.realpathSync(root) + path.sep;
  for (const f of manifest.files) {
    check(typeof f.path === 'string' && f.path.length > 0 && !f.path.includes('\\') && !f.path.includes(':') && !f.path.startsWith('/') && f.path.split('/').every(p => p && p !== '.' && p !== '..') && !seen.has(f.path) && /^[0-9a-f]{64}$/.test(f.sha256) && Number.isSafeInteger(f.bytes) && f.bytes >= 0, 'PACKAGE_MANIFEST_INVALID');
    seen.add(f.path);
    check(required.includes(f.path) || f.path === '.gitignore', 'PACKAGE_MANIFEST_INVALID');
    const p = path.join(root, f.path);
    check(fs.existsSync(p) && fs.lstatSync(p).isFile() && !fs.lstatSync(p).isSymbolicLink() && fs.realpathSync(p).startsWith(realRoot) && fs.statSync(p).size === f.bytes && hash(p) === f.sha256, 'PACKAGE_INTEGRITY_FAILED');
  }
  check(required.every(p => seen.has(p)), 'PACKAGE_MANIFEST_INVALID');
}
function installOptions(args) {
  let expectedRoot, login = true;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--no-login' && login) login = false;
    else if (args[i] === '--expect-data-root' && expectedRoot === undefined) {
      expectedRoot = args[++i];
      check(typeof expectedRoot === 'string' && path.isAbsolute(expectedRoot), 'ARGUMENT_INVALID');
    } else check(false, 'ARGUMENT_INVALID');
  }
  return {expectedRoot, login};
}

function previousEntry(file) {
  const stat = fs.lstatSync(file, {throwIfNoEntry: false});
  if (!stat) return null;
  check(stat.isFile() && !stat.isSymbolicLink(), 'INSTALL_CURRENT_INVALID');
  let entry;
  try { entry = read(file); } catch { check(false, 'INSTALL_CURRENT_INVALID'); }
  check(entry && !Array.isArray(entry) && entry.schemaVersion === 1, 'INSTALL_CURRENT_INVALID');
  return entry;
}

const scopeNames = new Map([
  ['process', '当前进程'], ['project', '当前项目'], ['sandbox', '当前沙箱'], ['attempt', '本次任务']
]);
function completionMessage(first, identity) {
  const done = first ? '安装完成。' : '更新完成。';
  const scope = scopeNames.get(identity.persistenceScope);
  if (scope) return done + '钉钉授权仅在' + scope + '内复用，切换后如需登录，请本人重新授权后继续。';
  const skipped = identity.status === 'not_requested' ? '本次未检查登录状态。' : '';
  return done + skipped + (first ? '办理时可复用已有钉钉授权，需要时由本人重新登录即可继续。' : '');
}

function installFailure(error) {
  const code = safeCode(error);
  const failure = {installed: false, code};
  if (code === 'INSTALL_CURRENT_INVALID')
    return {...failure, nextAction: 'check_current_entry', message: '原安装记录无法识别，已保留原文件。请联系 IT 核对后再更新。'};
  if (/^OPENYIDA_(?:LOGIN|AUTH|HOST|PROFILE|REFRESH|NETWORK|PERMISSION)_/.test(code)
      || ['INSTALL_DATA_ROOT_MISMATCH', 'AUTH_STATUS_UNAVAILABLE', 'LOGIN_NOT_COMPLETED', 'IDENTITY_CHANGED', 'COMPANY_MISMATCH'].includes(code))
    return {...failure, ...require('./lib/support.cjs').supportForError(code)};
  return {...failure, message: '安装未完成，请联系 IT 核对安装环境后再试。'};
}

async function setup(args) {
  check(Number(process.versions.node.split('.')[0]) >= 22, 'NODE_22_REQUIRED');
  const {expectedRoot, login} = installOptions(args);
  const source = path.resolve(__dirname, '..'),
    manifest = read(path.join(source, 'manifest.json'));
  verify(source, manifest);
  // An earlier receipt can assert the original directory, never select one.
  const base = dataRoot({create: expectedRoot === undefined});
  if (expectedRoot !== undefined) {
    check(path.relative(expectedRoot, base) === '' && fs.statSync(base, {throwIfNoEntry: false})?.isDirectory(),
      'INSTALL_DATA_ROOT_MISMATCH');
  }
  const fingerprint = hash(path.join(source, 'manifest.json')).slice(0, 16),
    dest = path.join(base, 'packages', manifest.version + '-' + fingerprint);
  const lock = path.join(base, 'install.lock'),
    currentFile = path.join(base, 'current.json');
  let fd;
  let officialInfo;
  try {
    fd = fs.openSync(lock, 'wx', 0o600);
  } catch {
    check(false, 'INSTALL_BUSY_OR_INTERRUPTED');
  }
  try {
    officialInfo = {openyidaVersion: official().version};
    fs.mkdirSync(dest, {
      recursive: true,
      mode: 0o700
    });
    // The same installed package can have two spellings (e.g. /var and /private/var).
    if (fs.realpathSync(source) !== fs.realpathSync(dest)) {
      for (const f of manifest.files) {
        const out = path.join(dest, f.path);
        fs.mkdirSync(path.dirname(out), {
          recursive: true,
          mode: 0o700
        });
        if (fs.existsSync(out)) check(hash(out) === f.sha256, 'EXISTING_PACKAGE_CHANGED');else fs.copyFileSync(path.join(source, f.path), out, fs.constants.COPYFILE_EXCL);
      }
      fs.copyFileSync(path.join(source, 'manifest.json'), path.join(dest, 'manifest.json'));
    }
    verify(dest, manifest);
    let identity = {
      status: 'not_requested'
    };
    if (login) {
      const auth = require(path.join(dest, 'scripts', 'lib', 'auth.cjs'));
      identity = await auth.status();
      if (identity.status !== 'ready') identity = await auth.login();
    }
    // Read last, in case an extension changed its settings during authorization.
    // Only installer-owned fields drive activation. Never return opaque extensions.
    const previous = previousEntry(currentFile);
    const current = {
      ...previous,
      schemaVersion: 1,
      version: manifest.version,
      packageRoot: dest,
      skillEntry: path.join(dest, 'SKILL.md'),
      skills: manifest.files.filter(f => /^skills\/(finance|leave|assets|business|hr)\/[^/]+\/SKILL\.md$/.test(f.path))
        .map(f => path.join(dest, f.path)),
      command: [process.execPath, path.join(dest, 'scripts', 'fargowork.cjs')]
    };
    write(currentFile, current);
    return {
      installed: true,
      version: current.version,
      ...officialInfo,
      identity: identity.status,
      dataRoot: base,
      currentFile,
      packageRoot: current.packageRoot,
      skillEntry: current.skillEntry,
      skills: current.skills,
      activationCheck: {
        command: [...current.command, 'doctor'],
        expectedVersion: current.version
      },
      agentNextStep: '重读本次 skillEntry 和当前流程 Skill，使用本次 command；按入口说明执行 activationCheck 一次并在原对话继续。identity 仅表示本地会话状态，真实请求要求登录时按入口的登录恢复规则处理。无法切换新版时提示新建对话，并交接已有草稿和材料。',
      command: current.command,
      message: completionMessage(!previous, identity)
    };
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}
if (require.main === module) setup(process.argv.slice(2)).then(r => process.stdout.write(JSON.stringify(r, null, 2) + '\n')).catch(e => {
  process.stdout.write(JSON.stringify(installFailure(e)) + '\n');
  process.exitCode = 1;
});
module.exports = {
  setup,
  verify
};
