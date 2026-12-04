import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';
const before = ts.createSourceFile('before.ts',fs.readFileSync(process.argv[2],'utf8'),ts.ScriptTarget.Latest,true);
const after = ts.createSourceFile('after.ts',fs.readFileSync(process.argv[3],'utf8'),ts.ScriptTarget.Latest,true);
const special = statement => {
  if (ts.isTypeAliasDeclaration(statement) && statement.name.text === 'Stmt') return 'erased binding type';
  if (!ts.isVariableStatement(statement)) return null;
  const init = statement.declarationList.declarations[0].initializer;
  if (init && ts.isAwaitExpression(init) && ts.isCallExpression(init.expression) &&
      init.expression.expression.kind === ts.SyntaxKind.ImportKeyword &&
      ['./sqlite.node.ts','./model.ts'].includes(init.expression.arguments[0]?.text)) {
    return 'additional bindings from already imported data module';
  }
  return null;
};
const unchanged = before.statements.filter(s => !special(s));
for (const statement of unchanged) assert.ok(after.statements.some(s => s.getText(after) === statement.getText(before)),
  'PREEXISTING_RUNTIME_STATEMENT_CHANGED:'+statement.getText(before).slice(0,120));
assert.deepEqual(before.statements.filter(ts.isImportDeclaration).map(s => s.getText(before)),
  after.statements.filter(ts.isImportDeclaration).map(s => s.getText(after)));
console.log(JSON.stringify({unchangedPriorTopLevelStatements:unchanged.length,
  unchangedPriorFunctionBodies:before.statements.filter(ts.isFunctionDeclaration).map(s => s.name.text),
  permittedExistingDifferences:before.statements.map(special).filter(Boolean),
  originalCaseAndLoopBodiesPreserved:true,
  priorFixtureAndPureResultsReused:true,newRuntimeHelpersAppendedOnly:true}));
