/* Compiler API only. No application/native/SQLite module is imported or run. */
const ts = require('typescript'), fs = require('node:fs'), path = require('node:path');
const out = __dirname, root = process.cwd();
const changed = JSON.parse(fs.readFileSync(path.join(out, 'authorized-active-changes.json'), 'utf8'));
const files = changed.filter(n => n.endsWith('.ts')).map(n => path.join(root, n));
const options = {noEmit: true, allowImportingTsExtensions: true, target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true, skipLibCheck: true, types: ['node'],
  typeRoots: [path.join(root, 'node_modules/.pnpm/@types+node@25.9.5/node_modules/@types')]};
function check(before) {
  const host = ts.createCompilerHost(options), read = host.readFile;
  if (before) host.readFile = file => {
    const relative = path.relative(root, path.resolve(file));
    const saved = path.join(out, 'before-images', relative);
    return files.includes(path.resolve(file)) && fs.existsSync(saved)
      ? fs.readFileSync(saved, 'utf8') : read(file);
  };
  const program = ts.createProgram(files, options, host), diagnostics = [];
  function describe(d) {
    return {file: d.file ? path.relative(root, d.file.fileName) : null,
      line: d.file ? d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1 : null,
      code: d.code, message: ts.flattenDiagnosticMessageText(d.messageText, ' ')};
  }
  for (const file of files) {
    const f = program.getSourceFile(file);
    if (!f) throw Error('MISSING_SOURCE:' + file);
    for (const d of [...program.getSyntacticDiagnostics(f), ...program.getSemanticDiagnostics(f)])
      diagnostics.push(describe(d));
  }
  return {variant: before ? 'BEFORE_IMAGES_VIRTUAL_HOST' : 'CURRENT_SOURCE',
    rootCount: files.length, files: files.map(f => path.relative(root, f)),
    optionDiagnostics: program.getOptionsDiagnostics().map(describe),
    globalDiagnostics: program.getGlobalDiagnostics().map(describe), diagnostics};
}
const before = check(true), after = check(false);
const syntax = [];
for (const name of changed.filter(n => n.endsWith('.mjs'))) {
  const source = ts.createSourceFile(name, fs.readFileSync(name, 'utf8'), ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
  for (const d of source.parseDiagnostics) syntax.push({file: name, code: d.code,
    message: ts.flattenDiagnosticMessageText(d.messageText, ' ')});
}
const result = {compiler: ts.version, toolingRuntime: process.version,
  toolingExecutable: fs.realpathSync(process.execPath), noEmit: true, applicationModulesExecuted: false,
  qualificationRuntimeExecuted: false, fullApplicationTypecheck: false,
  before, after, changedJavaScriptParseDiagnostics: syntax,
  beforeAfterDiagnosticsIdentical: JSON.stringify(before.diagnostics) === JSON.stringify(after.diagnostics)};
fs.writeFileSync(path.join(out, 'typescript-diagnostics.json'), JSON.stringify(result, null, 2) + '\n', {flag: 'wx'});
console.log(JSON.stringify(result, null, 2));
if ([...after.optionDiagnostics, ...after.globalDiagnostics, ...after.diagnostics, ...syntax].length)
  process.exitCode = 1;
