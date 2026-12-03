import { cp, mkdir, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const p of ['index.html', 'config.js', 'src']) await cp(p, `dist/${p}`, { recursive: true });
await cp('public', 'dist', { recursive: true });
console.log('Built Seedlings LMS preview in dist/ (fictional sample records only).');
