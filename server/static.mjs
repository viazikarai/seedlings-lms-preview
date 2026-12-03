import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
export async function serveStatic(res,path,root){
 const base=resolve(root),file=resolve(base,'.'+(path==='/'?'/index.html':path));
 if(!file.startsWith(base+sep)||!types[extname(file)]){res.writeHead(404);res.end('Not found');return;}
 try{const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(404);res.end('Not found');}
}
