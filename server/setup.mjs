import {mkdir,writeFile,chmod,access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {generateKey} from './crypto.mjs';
import {hashPassword,token} from './auth.mjs';
import {storage} from './storage.mjs';
const dir=resolve(process.env.LMS_DATA_DIR||'.data');
await mkdir(dir,{recursive:true,mode:0o700});await chmod(dir,0o700);
const keyPath=resolve(dir,'keyring.json'),database=resolve(dir,'lms.sqlite');
for(const path of [keyPath,database]){try{await access(path);throw new Error('Existing server data found. Setup refuses to overwrite it.');}catch(e){if(e.code!=='ENOENT')throw e;}}
const email=process.env.LMS_ADMIN_EMAIL?.toLowerCase().trim();if(!email||!/^\S+@\S+\.\S+$/.test(email))throw new Error('Set LMS_ADMIN_EMAIL.');
// Read password from stdin only. Do not put it in shell arguments or environment variables.
let raw='';for await(const part of process.stdin)raw+=part;
const password=await hashPassword(raw.trimEnd());raw='';
const key=generateKey('initial-'+new Date().toISOString().slice(0,10));const ring={activeKeyId:key.id,keys:[key]};
await writeFile(keyPath,JSON.stringify(ring),{mode:0o600,flag:'wx'});
const store=storage(database,ring);store.save({users:[{id:token(),email,name:'Seedlings Admin',role:'admin',password}],invites:[],state:{version:1,students:[],teachers:[],assignments:[],sessions:[],schedule:[],audit:[]}});store.close();await chmod(database,0o600);
console.log('Created a private empty studio. Keep the key ring outside backups containing the database. No data or credentials were printed.');
