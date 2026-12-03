import {createServer} from 'node:http';
import {serveStatic} from './static.mjs';
const port=Number(process.env.PORT||4178);
createServer((req,res)=>serveStatic(res,new URL(req.url,'http://localhost').pathname,'dist')).listen(port,'127.0.0.1',()=>console.log(`Seedlings approval preview: http://127.0.0.1:${port}`));
