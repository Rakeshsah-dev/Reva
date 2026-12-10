const ts=require('typescript'),fs=require('fs'),path=require('path');
let count=0, errors=0;
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isDirectory())walk(p);else if(/\.tsx?$/.test(p)){count++;const s=ts.createSourceFile(p,fs.readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true);for(const e of s.parseDiagnostics){errors++;console.error(p,ts.flattenDiagnosticMessageText(e.messageText,' '));}}}}
walk('src');console.log(`${count} source files parsed; ${errors} syntax errors`);process.exitCode=errors?1:0;
