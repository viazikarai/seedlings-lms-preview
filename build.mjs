import { cp, mkdir, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const sourceFiles=['index.html','config.js',...(await readdir('src')).sort().map(x=>`src/${x}`)];
const hash=createHash('sha256');
for(const path of sourceFiles)hash.update(path).update(await readFile(path));
const revision=hash.digest('hex').slice(0,12);
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const p of ['index.html', 'config.js', 'src']) await cp(p, `dist/${p}`, { recursive: true });
await cp('public', 'dist', { recursive: true });
// Version entry points and imports together so returning reviewers see one release.
let html=await readFile('dist/index.html','utf8');
for(const path of ['./config.js','./src/app.js','./src/styles.css'])html=html.replaceAll(path,`${path}?v=${revision}`);
await writeFile('dist/index.html',html);
for(const file of await readdir('dist/src'))if(file.endsWith('.js')){
 const path=`dist/src/${file}`,content=await readFile(path,'utf8');
 await writeFile(path,content.replace(/(from\s+['"])(\.\/[^'"?]+\.js)(['"])/g,`$1$2?v=${revision}$3`));
}
const config=await readFile('dist/config.js','utf8');
await writeFile('dist/config.js',config.replace("mode: 'demo'",`mode: 'demo', revision: '${revision}'`));
console.log(`Built Seedlings Learning Tracker ${revision} in dist/ (sample records only).`);
