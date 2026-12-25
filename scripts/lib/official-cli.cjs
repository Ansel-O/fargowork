'use strict';

// Resolve an already installed official CLI; no bundled dependency or install.
const fs = require('node:fs'), path = require('node:path');
const {spawnSync} = require('node:child_process');
const {check, dataRoot, read} = require('./common.cjs');
const VERIFIED_VERSIONS = Object.freeze(['2026.10.16', '2026.10.19', '2026.12.25']);
const MINIMUM_VERSION = VERIFIED_VERSIONS[0];
function usableVersion(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z][0-9A-Za-z.-]*)?(?:\+[0-9A-Za-z][0-9A-Za-z.-]*)?$/.test(version)) return false;
  const parts = version.split(/[.+-]/).slice(0, 3).map(Number);
  if (!parts.every(Number.isSafeInteger)) return false;
  const minimum = MINIMUM_VERSION.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (parts[i] !== minimum[i]) return parts[i] > minimum[i];
  return true;
}
let cached;
// Resolve npm links/shims without which, shell parsing or Windows code pages.
function* commandPaths(name) {
  const windows = process.platform === 'win32';
  for (const part of (process.env.PATH || '').split(path.delimiter)) {
    const dir = windows ? part.replace(/^"(.*)"$/, '$1') : part;
    if (!path.isAbsolute(dir)) continue;
    const file = path.join(dir, windows ? name + '.cmd' : name);
    try {
      if (!fs.statSync(file, {throwIfNoEntry: false})?.isFile()) continue;
      if (!windows) fs.accessSync(file, fs.constants.X_OK);
      yield fs.realpathSync(file);
    } catch { /* Ignore inaccessible PATH entries and stale links. */ }
  }
}
function npmGlobalRoot() {
  const npmEntry = dir => path.join(dir, process.platform === 'win32' ? '.' : '../lib', 'node_modules', 'npm', 'bin', 'npm-cli.js');
  const candidates = [npmEntry(path.dirname(process.execPath))];
  for (const real of commandPaths('npm')) {
    if (path.basename(real) === 'npm-cli.js') candidates.push(real);
    else candidates.push(npmEntry(path.dirname(real)));
  }
  for (const file of [...new Set(candidates)]) {
    if (!fs.existsSync(file)) continue;
    const result = spawnSync(process.execPath, [file, 'root', '--global'], {
      encoding: 'utf8', windowsHide: true, timeout: 15000, maxBuffer: 65536});
    const root = String(result.stdout || '').trim();
    if (result.status === 0 && !/[\r\n]/.test(root) && path.isAbsolute(root) && fs.existsSync(root)) return root;
  }
  return null;
}
function validatePackage(root) {
  const real = fs.realpathSync(root), pkg = read(path.join(real, 'package.json'));
  check(pkg.name === 'openyida' && pkg.bin?.openyida === 'bin/yida.js', 'OPENYIDA_PROVIDER_UNAVAILABLE');
  check(usableVersion(pkg.version), 'OPENYIDA_VERSION_UNSUPPORTED');
  const entry = path.join(real, 'bin/yida.js');
  check(fs.existsSync(entry) && fs.statSync(entry).isFile()
    && fs.realpathSync(entry).startsWith(real + path.sep), 'OPENYIDA_PROVIDER_UNAVAILABLE');
  return {packageRoot: real, entry, version: pkg.version};
}

function findPackage(root) {
  if (!fs.existsSync(path.join(root, 'package.json'))) return;
  try { return validatePackage(root); }
  catch (error) {
    if (error.code === 'OPENYIDA_VERSION_UNSUPPORTED') throw error;
    check(false, 'OPENYIDA_PROVIDER_UNAVAILABLE');
  }
}
function official() {
  if (cached) return cached;
  for (const real of commandPaths('openyida')) {
    const dir = path.dirname(real);
    cached = findPackage(path.basename(real) === 'yida.js' && path.basename(dir) === 'bin'
      ? path.dirname(dir) : path.join(dir, 'node_modules', 'openyida'));
    if (cached) return cached;
  }
  const globalRoot = npmGlobalRoot();
  if (globalRoot) cached = findPackage(path.join(globalRoot, 'openyida'));
  check(cached, 'OPENYIDA_CLI_REQUIRED');
  return cached;
}
// The public CLI owns profiles, project selection, login, refresh and endpoints.
// No FargoWork auth directory or workspace pointer is created.
function parseJson(text) {
  try { return JSON.parse(String(text || '').trim()); } catch { return null; }
}
const LOGIN_FAILURE_CODES = new Set(['TOKEN_AUTH_REQUIRED', 'not_logged_in', 'invalid_access_token',
  'expired_access_token', 'access_token_expired', 'missing_access_token', 'auth_required', 'token_expired']);
const LOGIN_FAILURE_TEXT = 'not_logged_in: token auth is unavailable. Run openyida login first.';
function hostAuth(identity) {
  return ['env', 'task_grant'].includes(identity?.auth_source) || identity?.auth_store === 'sandbox_cache';
}
function networkFailure(message) {
  const text = message.trim().replace(/^(?:❌\s*)?(?:执行失败|Execution failed):\s*/i, '');
  return /^(?:❌\s*)?(?:请求超时|Request timed out)$/i.test(text)
    || /^(?:getaddrinfo (?:ENOTFOUND|EAI_AGAIN)|connect (?:ETIMEDOUT|ECONNREFUSED)|read ECONNRESET)\b/.test(text);
}
// Examine only the official error envelope, never a returned form or its contents.
// A failed refresh may carry the original 401. Preserve the more specific cause.
function recoveryCode(value, identity) {
  const failed = item => item && typeof item === 'object' && !Array.isArray(item)
    && item.success !== true && item.ok !== true;
  if (!failed(value)) return null;
  const items = [value, value.details].filter(failed);
  const codes = new Set(items.flatMap(item => [item.code, item.errorCode, item.status, item.failure_reason, item.reason]));
  const has = (...names) => names.some(name => codes.has(name));
  const http = status => items.some(item => [item.__httpStatus, item.httpStatus, item.statusCode]
    .some(n => n === status || n === String(status)));
  const messages = items.flatMap(item => [item.errorMsg, item.message]).filter(s => typeof s === 'string');
  if (has('AUTH_STORE_ACCESS_DENIED', 'auth_store_access_denied')) return 'OPENYIDA_AUTH_STORE_DENIED';
  if (has('AUTH_PERSISTENCE_FAILED', 'auth_persistence_failed')) return 'OPENYIDA_AUTH_NOT_SAVED';
  if (has('AUTH_PROFILE_NOT_FOUND', 'profile_not_found')) return 'OPENYIDA_PROFILE_NOT_FOUND';
  if (has('AUTH_PROFILE_REQUIRED', 'profile_required')) return 'OPENYIDA_PROFILE_REQUIRED';
  if (has('AUTH_IDENTITY_CHANGED', 'oauth_target_identity_mismatch', 'profile_changed_during_refresh',
    'profile_identity_changed_during_refresh', 'sandbox_identity_changed')) return 'IDENTITY_CHANGED';
  if (has('ENV_TOKEN_AUTH_REQUIRED', 'env_token_missing', 'managed_task_grant_cannot_refresh')
    || items.some(item => item.missing_token_action)
    || messages.some(s => /^not_logged_in: env token bootstrap/.test(s))) return 'OPENYIDA_HOST_AUTH_REQUIRED';
  if (has('TOKEN_REFRESH_FAILED', 'token_refresh_failed') || messages.some(s => /^token_refresh_failed:/.test(s)))
    return 'OPENYIDA_REFRESH_FAILED';
  if (http(403) || has('FORBIDDEN', 'PERMISSION_DENIED', 'permission_required', 'YIDA_PLATFORM_ACCESS_REQUIRED',
    'YIDA_APP_CREATE_PERMISSION_REQUIRED', 'YIDA_PERMISSION_REQUIRED')) return 'OPENYIDA_PERMISSION_DENIED';
  if (has('ETIMEDOUT', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'request_timeout', 'NETWORK_ERROR')
    || messages.some(networkFailure)) return 'OPENYIDA_NETWORK_FAILED';
  if (http(401) || items.some(item => item.__needLogin === true) || messages.some(s => /^not_logged_in:/.test(s))
    || [...codes].some(code => LOGIN_FAILURE_CODES.has(code))) {
    return hostAuth(identity) || items.some(hostAuth) ? 'OPENYIDA_HOST_AUTH_REQUIRED' : 'OPENYIDA_LOGIN_REQUIRED';
  }
  return null;
}
const READ_FAILURES = new Set(['IDENTITY_CHANGED','COMPANY_MISMATCH','AUTH_STATUS_UNAVAILABLE',
  'OPENYIDA_LOGIN_REQUIRED','OPENYIDA_PROFILE_REQUIRED','OPENYIDA_PROFILE_NOT_FOUND','OPENYIDA_ENVIRONMENT_UNSUPPORTED',
  'OPENYIDA_AUTH_STORE_DENIED','OPENYIDA_AUTH_NOT_SAVED','OPENYIDA_HOST_AUTH_REQUIRED',
  'OPENYIDA_REFRESH_FAILED','OPENYIDA_PERMISSION_DENIED','OPENYIDA_NETWORK_FAILED']);
function isReadFailure(code) {
  return READ_FAILURES.has(code);
}
function targetFailure(preflightCode) {
  const error = Object.assign(new Error('OPENYIDA_TARGET_UNVERIFIED'), {
    code: 'OPENYIDA_TARGET_UNVERIFIED', sideEffectState: 'none', retrySafe: true});
  if (isReadFailure(preflightCode)) error.preflightCode = preflightCode;
  throw error;
}
function run(args, {mutation = false, login = false, identity, input} = {}) {
  const cli = official();
  const argv = [...args, '--json'];
  let temporary;
  try {
    if (input !== undefined) {
      temporary = fs.mkdtempSync(path.join(dataRoot(), 'command-'));
      const file = path.join(temporary, 'input.json');
      fs.writeFileSync(file, typeof input === 'string' ? input : JSON.stringify(input), {mode: 0o600, flag: 'wx'});
      const index = argv.indexOf('__FARGOWORK_INPUT__');
      check(index > 0 && ['--data-file', '--search-file'].includes(argv[index - 1]), 'OFFICIAL_ARGUMENT_INVALID');
      argv[index] = file;
    }
    const env = {...process.env, YIDA_QUIET: '1', OPENYIDA_NO_AUTO_UPDATE: '1'};
    if (identity) {
      // Select the exact already observed official profile for this command.
      // This is a process-local selector, never a persisted FargoWork binding.
      env.OPENYIDA_AUTH_CORP_ID = identity.corp_id;
      env.OPENYIDA_AUTH_USER_ID = identity.user_id;
      if (identity.auth_profile) env.OPENYIDA_AUTH_PROFILE = identity.auth_profile;
    }
    const result = spawnSync(process.execPath, [cli.entry, ...argv], {
      cwd: process.cwd(), env, encoding: 'utf8', windowsHide: true, shell: false,
      timeout: login ? 600000 : 120000, maxBuffer: 8 * 1024 * 1024});
    const value = parseJson(result.stdout);
    const completed = result.status === 0 && !result.error && value !== null;
    // A local auth status is deliberately a report, including not_logged_in.
    // Read failures carry only a stable recovery code, never raw CLI diagnostics.
    if (completed && args[0] === 'auth' && args[1] === 'status') return value;
    const error = parseJson(result.stderr);
    if (!mutation) {
      let code = recoveryCode(value, identity);
      if (!completed) {
        // A person may still be authorizing when our child-process timer ends.
        const loginTimeout = login && result.error?.code === 'ETIMEDOUT';
        const diagnostic = recoveryCode(error || (!loginTimeout && result.error), identity);
        if (!code || code === 'OPENYIDA_LOGIN_REQUIRED') code = diagnostic || code;
        // Older releases can print a localized prefix before the English diagnostic.
        if ((!code || code === 'OPENYIDA_LOGIN_REQUIRED') && !error) {
          const text = String(result.stderr || '');
          if (text.includes('not_logged_in: env token bootstrap')) code = 'OPENYIDA_HOST_AUTH_REQUIRED';
          else if (text.includes('token_refresh_failed:')) code = 'OPENYIDA_REFRESH_FAILED';
          else if (networkFailure(text)) code = 'OPENYIDA_NETWORK_FAILED';
          else if (text.includes(LOGIN_FAILURE_TEXT)) code = hostAuth(identity) ? 'OPENYIDA_HOST_AUTH_REQUIRED' : 'OPENYIDA_LOGIN_REQUIRED';
        }
      }
      if (code) check(false, login && code === 'OPENYIDA_LOGIN_REQUIRED' ? 'LOGIN_NOT_COMPLETED' : code);
    }
    if (completed) return value;
    // These official errors occur before createProcess calls sendPostOnce.
    if (mutation && ['DATA_TARGET_IDENTITY_UNVERIFIED', 'DATA_TARGET_IDENTITY_MISMATCH',
      'DATA_FORM_MODE_UNVERIFIED', 'DATA_TARGET_EXPECTATION_INVALID', 'DATA_INVALID_ARGUMENTS'].includes(error?.errorCode)) targetFailure();
    const rejected = error?.errorCode === 'DATA_API_ERROR' ? error.details : null;
    const upstreamCode = rejected?.errorCode;
    if (mutation && rejected?.success === false && !Object.keys(rejected).some(k => k.startsWith('__'))
      && (typeof upstreamCode === 'string' || Number.isSafeInteger(upstreamCode))
      && /^[A-Za-z0-9_.-]{1,100}$/.test(String(upstreamCode))
      && !['TOKEN_AUTH_REQUIRED', 'TOKEN_REFRESH_FAILED', 'NON_IDEMPOTENT_RESULT_UNKNOWN', 'AUTH_IDENTITY_CHANGED'].includes(String(upstreamCode))) {
      return {success: false, errorCode: upstreamCode};
    }
    check(false, mutation ? 'WRITE_OUTCOME_UNKNOWN' : login ? 'LOGIN_NOT_COMPLETED' : 'OPENYIDA_COMMAND_FAILED');
  } finally {
    if (temporary) {
      const file = path.join(temporary, 'input.json');
      if (fs.existsSync(file)) fs.unlinkSync(file);
      fs.rmdirSync(temporary);
    }
  }
}
// Only native attachments and existing page connector actions need this gap
// adapter. The upstream module is not a public SDK; check its interface when
// needed instead of treating historical verification dates as a version lock.
function gapProvider() {
  const cli = official(), file = path.join(cli.packageRoot, 'lib/auth/token-auth.js');
  check(fs.existsSync(file) && fs.realpathSync(file).startsWith(cli.packageRoot + path.sep), 'OPENYIDA_PROVIDER_UNAVAILABLE');
  const provider = require(file);
  check(typeof provider.getAccessToken === 'function', 'OPENYIDA_PROVIDER_UNAVAILABLE');
  return provider;
}
module.exports = {VERIFIED_VERSIONS, MINIMUM_VERSION, official, run, gapProvider, targetFailure, recoveryCode, hostAuth, isReadFailure};
