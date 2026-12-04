// Parse source; never import/evaluate application or authentication modules.
const assert = require('node:assert/strict');
const ts = require('typescript');
function parse(text) {
  const file = ts.createSourceFile('review.ts', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  assert.equal(file.parseDiagnostics.length, 0, 'STATIC_PARSE_FAILURE');
  return file;
}
function calls(node) {
  const out = [];
  function visit(n) { if (ts.isCallExpression(n)) out.push(n); ts.forEachChild(n, visit); }
  visit(node); return out;
}
function name(c) { return c.expression.getText(); }
function arg(c, i) {
  const a = c.arguments[i];
  return a && ts.isStringLiteral(a) ? a.text : a?.getText();
}
function one(list, predicate, error) {
  const found = list.filter(predicate); assert.equal(found.length, 1, error); return found[0];
}
function validateStaticBinding(sources) {
  try {
    const app = parse(sources.app), index = parse(sources.index), guard = parse(sources.guard);
    const top = app.statements.filter(ts.isExpressionStatement).map(s => s.expression).filter(ts.isCallExpression);
    const requirements = [
      ['app.use', 0, 'preAuthAbuseRateLimit'],
      ['app.use', 0, '/api/ai/media/transcribe'],
      ['configureHistoryBodyParsing', 0, 'app'],
      ['app.use', 0, 'unsupportedBodyContentType'],
      ['CLERK_WRAPPER', 0, ''],
      ['app.use', 1, 'provisionDevelopmentMockAccount'],
      ['app.use', 1, 'sensitiveEndpointRateLimit'],
      ['app.use', 1, 'garageAccessMiddleware'],
      ['app.use', 1, 'router'],
      ['app.use', 0, 'historyPayloadErrorHandler'],
    ];
    let previous = -1;
    for (const [callee, position, value] of requirements) {
      const c = one(top, c => callee === 'CLERK_WRAPPER'
        ? name(c) === 'app.use' && c.arguments.some(a => ts.isArrowFunction(a) &&
          calls(a.body).some(x => name(x) === 'clerkAuthMiddleware'))
        : name(c) === callee && arg(c, position) === value, `MISSING_OR_DUPLICATE:${callee}:${value}`);
      assert(c.pos > previous, 'MIDDLEWARE_ORDER'); previous = c.pos;
      if (position === 1) assert.equal(arg(c, 0), '/api', 'API_MOUNT_REQUIRED');
    }
    const indexCalls = index.statements.filter(ts.isExpressionStatement).map(s => s.expression).filter(ts.isCallExpression);
    const routes = [
      ['sync', 'syncRouter', '/sync/mutate'],
      ['sync', 'syncRouter', '/sync/clear'],
      ['ride', 'rideRouter', '/ride/state'],
      ['garage', 'garageRouter', '/motorcycles'],
      ['garage', 'garageRouter', '/motorcycles/:motorcycleId/:resource'],
    ];
    for (const [file, alias, path] of routes) {
      one(index.statements, n => ts.isImportDeclaration(n) && n.moduleSpecifier.text === `./${file}` &&
        n.importClause?.name?.text === alias, `ROUTER_IMPORT:${file}`);
      one(indexCalls, c => name(c) === 'router.use' && arg(c, 0) === alias, `ROUTER_MOUNT:${file}`);
      const parsed = parse(sources[file]);
      const registrations = parsed.statements.filter(ts.isExpressionStatement).map(s => s.expression).filter(ts.isCallExpression);
      const route = one(registrations, c => name(c) === 'router.post' && arg(c, 0) === path, `CALLBACK_ROUTE:${path}`);
      assert(route.arguments.slice(1).some(a => ts.isArrowFunction(a) || ts.isFunctionExpression(a)), 'CALLBACK_REQUIRED');
      assert(calls(route).some(c => name(c) === 't.runD1Transaction'), 'D1_CALLBACK_BINDING_REQUIRED');
      if (path.endsWith('/:resource')) {
        assert(calls(route).some(c => name(c) === 'createRideOnce'), 'LEGACY_RIDE_BRANCH_REQUIRED');
        assert(calls(route).some(c => name(c) === 'ownedMotorcycle'), 'LEGACY_OWNER_CHECK_REQUIRED');
      }
    }
    const g = one(guard.statements, n => ts.isFunctionDeclaration(n) && n.name?.text === 'garageAccessMiddleware', 'GARAGE_GUARD_REQUIRED');
    const gc = calls(g), identity = one(gc, c => name(c) === 'authenticatedUserId', 'GUARD_IDENTITY_REQUIRED');
    const lock = one(gc, c => name(c) === 'lockGarageOwner', 'GUARD_LOCK_REQUIRED');
    assert(identity.pos < lock.pos, 'GUARD_ORDER');
    one(gc, c => name(c) === 'resolveAccessibleMotorcycle', 'GUARD_ACCESS_REQUIRED');
    return { status: 'STATIC_BINDING_PASS', runtimeAuthorized: false, authenticatedTraversal: 'BLOCKED' };
  } catch (error) {
    return { status: 'STATIC_BINDING_FAIL', reason: error.message, runtimeAuthorized: false, authenticatedTraversal: 'BLOCKED' };
  }
}
module.exports = { validateStaticBinding };
