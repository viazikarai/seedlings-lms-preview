import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {readRing,storage} from './storage.mjs';
import {hashPassword,verifyPassword,token,digest} from './auth.mjs';
import {applyAction,projectState} from '../src/domain.js';
import {serveStatic} from './static.mjs';
export function createLmsServer({store,origin,basePath='',production=true}){
 const sessions=new Map(),limits=new Map();let loginWork=0,activationWork=0;
 const cookieName=production?'__Secure-seedlings':'seedlings-dev';
 function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}
 function cookie(res,value,expiry=28800){res.setHeader('Set-Cookie',`${cookieName}=${value}; Path=${basePath||'/'}; HttpOnly; SameSite=Strict; Max-Age=${expiry}${production?'; Secure':''}`);}
 function limit(key,max){const now=Date.now(),current=limits.get(key);const entry=current&&current.until>now?current:{until:now+900000,count:0};entry.count++;limits.set(key,entry);return entry.count<=max;}
 function prune(){const now=Date.now();for(const[k,v]of limits)if(v.until<now)limits.delete(k);for(const[k,v]of sessions)if(v.expires<now)sessions.delete(k);}
 const timer=setInterval(prune,60000);timer.unref();
 function authorize(req,vault){const raw=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);const session=raw?sessions.get(digest(raw)):null;
  if(!session||session.expires<Date.now())return null;
  const user=vault.users.find(u=>u.id===session.userId);if(!user||user.disabled)return null;
  const teacher=vault.state.teachers.find(t=>t.id===user.teacherId);
  if(user.role==='teacher'&&!teacher?.active)return null;
  return {session,actor:{role:user.role,name:user.name,teacherId:user.teacherId}};
 }
 function signIn(res,user,vault){const value=token(),session={userId:user.id,csrf:token(),expires:Date.now()+8*3600000};sessions.set(digest(value),session);cookie(res,value);json(res,200,{actor:{role:user.role,name:user.name,teacherId:user.teacherId},state:projectState(vault.state,user),csrf:session.csrf});}
 return createServer(async(req,res)=>{
  res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  if(production)res.setHeader('Strict-Transport-Security','max-age=31536000');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  let path;try{path=decodeURIComponent(new URL(req.url,origin).pathname);}catch{return json(res,400,{error:'Invalid path.'});}
  if(basePath && path===basePath){res.writeHead(302,{Location:basePath+'/'});res.end();return;}
  if(basePath&&!path.startsWith(basePath+'/'))return json(res,404,{error:'Not found.'});
  path=basePath?path.slice(basePath.length):path;
  if(path==='/config.js'){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end("window.SEEDLINGS_CONFIG=Object.freeze({mode:'private'});");return;}
  if(!path.startsWith('/api/')){if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});return serveStatic(res,path,resolve('dist'));}
  try{
   const ip=req.socket.remoteAddress||'unknown';
   if(!limit('all:'+ip,500))return json(res,429,{error:'Too many requests. Please try again later.'});
   if(req.method==='POST'&&req.headers.origin!==origin)return json(res,403,{error:'Origin check failed.'});
   let body={};if(req.method==='POST'){if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{error:'Use JSON.'});let raw='';for await(const part of req){raw+=part;if(Buffer.byteLength(raw)>32768)return json(res,413,{error:'Request too large.'});}body=JSON.parse(raw);}
   let vault=store.load();if(!vault)throw new Error('Server not initialized.');
   if(path==='/api/login'&&req.method==='POST'){
    const email=String(body.email||'').toLowerCase().trim();if(!limit('login:'+ip,30)||!limit('account:'+digest(email),10))return json(res,429,{error:'Too many sign-in attempts. Try again in 15 minutes.'});
    if(loginWork>=2)return json(res,429,{error:'Sign-in is busy. Please try again.'});loginWork++;
    let ok;const user=vault.users.find(u=>u.email===email&&!u.disabled);
    try{ok=await verifyPassword(body.password,user?.password);}finally{loginWork--;}
    // Re-read after the asynchronous password check so disable/activation changes apply immediately.
    vault=store.load();const live=vault.users.find(u=>u.id===user?.id&&!u.disabled);
    if(!ok||!live||(live.role==='teacher'&&!vault.state.teachers.some(t=>t.id===live.teacherId&&t.active)))return json(res,401,{error:'Email or password is incorrect, or account is inactive.'});
    return signIn(res,live,vault);
   }
   if(path==='/api/activate'&&req.method==='POST'){
    if(!limit('activate:'+ip,10)||activationWork>=2)return json(res,429,{error:'Too many attempts. Try again later.'});
    const invite=vault.invites.find(i=>i.hash===digest(String(body.token||''))&&i.expires>Date.now());
    if(!invite)return json(res,400,{error:'Activation code is invalid or expired.'});
    activationWork++;let password;try{password=await hashPassword(body.password);}finally{activationWork--;}
    vault=store.load();const live=vault.invites.find(i=>i.hash===invite.hash&&i.expires>Date.now());
    if(!live||vault.users.some(u=>u.teacherId===live.teacherId||u.email===live.email))return json(res,409,{error:'Activation already used.'});
    if(!vault.state.teachers.some(t=>t.id===live.teacherId&&t.active))return json(res,403,{error:'Teacher is inactive.'});
    const user={id:token(),role:'teacher',teacherId:live.teacherId,name:live.name,email:live.email,password};
    vault.users.push(user);vault.invites=vault.invites.filter(i=>i.hash!==live.hash);store.save(vault);return signIn(res,user,vault);
   }
   const auth=authorize(req,vault);if(!auth)return json(res,401,{error:'Please sign in.'});
   const {actor,session}=auth;
   if(path==='/api/session'&&req.method==='GET')return json(res,200,{actor,state:projectState(vault.state,actor),csrf:session.csrf});
   if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
   if(req.headers['x-csrf-token']!==session.csrf)return json(res,403,{error:'Session verification failed. Refresh and try again.'});
   if(path==='/api/logout'){for(const[k,s]of sessions)if(s===session)sessions.delete(k);cookie(res,'',0);return json(res,200,{ok:true});}
   if(path==='/api/action'){
    if(body.version!==vault.state.version)return json(res,409,{error:'Another person updated these records. Refresh before saving.'});
    vault.state=applyAction(vault.state,actor,body);store.save(vault);return json(res,200,{state:projectState(vault.state,actor)});
   }
   if(path==='/api/invite'){
    if(actor.role!=='admin')return json(res,403,{error:'Administrator access required.'});
    const teacher=vault.state.teachers.find(t=>t.id===body.teacherId&&t.active);
    if(!teacher||!/^\S+@\S+\.\S+$/.test(teacher.email))throw new Error('Teacher needs an active profile and valid email.');
    const email=teacher.email.toLowerCase();if(vault.users.some(u=>u.email===email||u.teacherId===teacher.id))throw new Error('An account already exists. Use the administrator recovery procedure.');
    const value=token();vault.invites=vault.invites.filter(i=>i.teacherId!==teacher.id);vault.invites.push({hash:digest(value),teacherId:teacher.id,email,name:teacher.name,expires:Date.now()+86400000});
    vault.state.audit.unshift({id:token(),at:new Date().toISOString(),actor:actor.name,type:'inviteTeacher',subject:teacher.id});store.save(vault);return json(res,200,{token:value});
   }
   return json(res,404,{error:'Not found.'});
  }catch(e){const safe=/required|Choose|must|Teacher|Student|teacher|student|Assign|Hours|date|Capacity|capacity|Unsupported action|password|Activation|account already|session|Administrator|administrator|coordinator|Question|Answer|Zoom|https|Class|availability/i.test(e.message);json(res,400,{error:safe?e.message:'The request could not be completed.'});}
 });
}
if(import.meta.url===`file://${process.argv[1]}`){
 const origin=process.env.LMS_ORIGIN,production=process.env.NODE_ENV!=='development';
 if(!origin||production&&!origin.startsWith('https://'))throw new Error('LMS_ORIGIN must be the exact HTTPS origin.');
 if(!process.env.LMS_KEYRING||!process.env.LMS_DATABASE)throw new Error('Set LMS_KEYRING and LMS_DATABASE to private paths outside the web root.');
 const store=storage(process.env.LMS_DATABASE,readRing(process.env.LMS_KEYRING));
 const server=createLmsServer({store,origin,basePath:process.env.LMS_BASE_PATH||'',production});
 server.listen(Number(process.env.PORT||4180),'127.0.0.1',()=>console.log('Private Seedlings server listening on loopback.'));
}
