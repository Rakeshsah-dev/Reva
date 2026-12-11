const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const roots = ['src', 'plugins', '__tests__'];
let count = 0, failures = 0;
function visit(dir) {
  for (const item of fs.readdirSync(dir, {withFileTypes: true})) {
    const f = path.join(dir, item.name);
    if (item.isDirectory()) visit(f);
    else if (/\.(tsx?|jsx?|cjs|mjs)$/.test(f)) {
      const src = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);
      count++;
      for (const d of src.parseDiagnostics) {
        const pos = src.getLineAndCharacterOfPosition(d.start || 0);
        console.error(`${f}:${pos.line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`);
        failures++;
      }
    }
  }
}
roots.forEach(visit);
console.log(`Parsed ${count} source files; ${failures} syntax errors`);
if (failures) process.exitCode = 1;
