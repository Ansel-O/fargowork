'use strict';

const {check, today} = require('./common.cjs');
const {ROOT, TENANT, CORP} = require('./policy.cjs');
const cli = require('./official-cli.cjs');
const PERSISTENCE_SCOPES = new Set(['user', 'project', 'process', 'sandbox', 'attempt']);
function context({optional = false} = {}) {
  const s = cli.run(['auth', 'status']);
  check(s && typeof s === 'object' && !Array.isArray(s), 'AUTH_STATUS_UNAVAILABLE');
  if (s.base_url) check([ROOT, TENANT].includes(s.base_url), 'OPENYIDA_ENVIRONMENT_UNSUPPORTED');
  if (s.corp_id) check(s.corp_id === CORP, 'COMPANY_MISMATCH');
  const code = cli.recoveryCode(s);
  if (optional && code === 'OPENYIDA_LOGIN_REQUIRED') return null;
  if (code) check(false, code);
  check(s.status === 'ok' && s.ok !== false && s.can_auto_use !== false && s.user_id && s.corp_id && s.base_url,
    cli.hostAuth(s) ? 'OPENYIDA_HOST_AUTH_REQUIRED' : 'AUTH_STATUS_UNAVAILABLE');
  return s;
}
function actorFrom(s) {
  return {userid: s.user_id, corp_id: s.corp_id, name: s.user_name || s.user_id};
}
function actor() { return actorFrom(context()); }
function same(before, after) {
  check(after.user_id === before.user_id && after.corp_id === before.corp_id, 'IDENTITY_CHANGED');
}
async function command(args, options = {}) {
  const before = context();
  const result = cli.run(args, {...options, identity: before});
  same(before, context());
  return result;
}
async function token() {
  const before = context();
  // Only the official provider resolves credentials and performs any refresh.
  // There is no local expiry timer, auth-store access or business-request retry.
  const provider = cli.gapProvider();
  let t;
  try {
    t = await provider.getAccessToken({
      authProfile: before.auth_profile || undefined, corpId: before.corp_id, userId: before.user_id});
  } catch (error) {
    check(false, cli.recoveryCode(error, before) || 'OPENYIDA_COMMAND_FAILED');
  }
  check(typeof t === 'string' && t.length > 0, cli.hostAuth(before) ? 'OPENYIDA_HOST_AUTH_REQUIRED' : 'OPENYIDA_LOGIN_REQUIRED');
  same(before, context());
  return t;
}
function statusValue(s) {
  return {status: s ? 'ready' : 'login_required', ...(s ? {actor: actorFrom(s)} : {}),
    ...(PERSISTENCE_SCOPES.has(s?.persistence_scope) ? {persistenceScope: s.persistence_scope} : {}),
    businessDate: today(), timeZone: 'Asia/Shanghai'};
}
async function status() { return statusValue(context({optional: true})); }
async function login() {
  const before = context({optional: true});
  check(!cli.hostAuth(before), 'OPENYIDA_HOST_AUTH_REQUIRED');
  // Explicit login also repairs a locally ready session rejected by the server.
  const result = cli.run(['login'], {login: true, ...(before ? {identity: before} : {})});
  // A process-local OAuth result disappears when this child process exits.
  check(result?.auth_store !== 'process' && result?.persistence_scope !== 'process', 'OPENYIDA_AUTH_NOT_SAVED');
  check((result?.ok === true || result?.success === true) && result.can_auto_use !== false, 'LOGIN_NOT_COMPLETED');
  const after = context({optional: true});
  check(after, 'LOGIN_NOT_COMPLETED');
  if (before) same(before, after);
  return statusValue(after);
}
async function logout() {
  cli.run(['logout']);
  return {status: 'logged_out'};
}
module.exports = {actor, token, status, login, logout, command};
