import {randomBytes,createHash,scrypt as scryptCallback,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
export const digest=x=>createHash('sha256').update(x).digest('hex');
export const token=()=>randomBytes(32).toString('base64url');
export async function hashPassword(password){
 if(typeof password!=='string'||password.length<14||password.length>128)throw new Error('Use a password between 14 and 128 characters.');
 const salt=randomBytes(16).toString('hex'),params={N:131072,r:8,p:1,maxmem:256*1024*1024};
 const key=await scrypt(password,salt,64,params);return {version:1,algorithm:'scrypt',salt,hash:key.toString('hex'),N:params.N,r:8,p:1};
}
export async function verifyPassword(password,record){
 if(typeof password!=='string'||password.length>128)return false;
 const params=record||{salt:'d07b95efb78d8faad3c1e968ccb2eb40',N:131072,r:8,p:1,hash:'00'.repeat(64)};
 const key=await scrypt(password,params.salt,64,{N:params.N,r:params.r,p:params.p,maxmem:256*1024*1024});
 return record?.algorithm==='scrypt'&&timingSafeEqual(key,Buffer.from(params.hash,'hex'));
}
