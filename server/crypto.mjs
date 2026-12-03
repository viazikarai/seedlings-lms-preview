import {randomBytes,encapsulate,decapsulate,generateKeyPairSync,createPublicKey,createPrivateKey,hkdfSync,createCipheriv,createDecipheriv} from 'node:crypto';
export const CURRENT_SUITE='ML-KEM-768/HKDF-SHA-256/AES-256-GCM/v1';
const b64=b=>Buffer.from(b).toString('base64');
const from=s=>Buffer.from(s,'base64');
export function generateKey(id) {
 const {publicKey,privateKey}=generateKeyPairSync('ml-kem-768');
 return {id,suite:CURRENT_SUITE,publicKey:publicKey.export({format:'pem',type:'spki'}),privateKey:privateKey.export({format:'pem',type:'pkcs8'})};
}
function aad(header,context){return Buffer.from(JSON.stringify({...header,context}));}
const providers=new Map([[CURRENT_SUITE,{
 seal(value,key,context){
  const {sharedKey,ciphertext:kemCiphertext}=encapsulate(createPublicKey(key.publicKey));
  const salt=randomBytes(32),iv=randomBytes(12),header={v:1,suite:CURRENT_SUITE,keyId:key.id};
  const derived=Buffer.from(hkdfSync('sha256',sharedKey,salt,Buffer.from(CURRENT_SUITE),32));
  try{const cipher=createCipheriv('aes-256-gcm',derived,iv);cipher.setAAD(aad(header,context));
   const ciphertext=Buffer.concat([cipher.update(JSON.stringify(value),'utf8'),cipher.final()]);
   return {...header,kem:b64(kemCiphertext),salt:b64(salt),iv:b64(iv),tag:b64(cipher.getAuthTag()),ciphertext:b64(ciphertext)};
  }finally{sharedKey.fill(0);derived.fill(0);}
 },
 open(envelope,key,context){
  const {v,suite,keyId}=envelope;if(v!==1||suite!==CURRENT_SUITE||key.id!==keyId)throw new Error('Unsupported encryption envelope.');
  const sharedKey=decapsulate(createPrivateKey(key.privateKey),from(envelope.kem));
  const derived=Buffer.from(hkdfSync('sha256',sharedKey,from(envelope.salt),Buffer.from(suite),32));
  try{const cipher=createDecipheriv('aes-256-gcm',derived,from(envelope.iv));cipher.setAAD(aad({v,suite,keyId},context));cipher.setAuthTag(from(envelope.tag));
   return JSON.parse(Buffer.concat([cipher.update(from(envelope.ciphertext)),cipher.final()]).toString('utf8'));
  }finally{sharedKey.fill(0);derived.fill(0);}
 }
}]]);
export function seal(value,ring,context='seedlings-database'){
 const key=ring.keys.find(k=>k.id===ring.activeKeyId),provider=providers.get(key?.suite);
 if(!provider)throw new Error('Encryption provider unavailable. Refusing plaintext storage.');
 return provider.seal(value,key,context);
}
export function open(envelope,ring,context='seedlings-database'){
 const key=ring.keys.find(k=>k.id===envelope.keyId),provider=providers.get(envelope.suite);
 if(!key||!provider||key.suite!==envelope.suite)throw new Error('Encryption key or suite unavailable.');
 return provider.open(envelope,key,context);
}
