// Run with the service stopped. Retain old keys for older encrypted backups.
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {generateKey} from './crypto.mjs';
import {storage,readRing} from './storage.mjs';
if(!process.env.LMS_KEYRING||!process.env.LMS_DATABASE)throw new Error('Set LMS_KEYRING and LMS_DATABASE. Stop the service and back up first.');
const ring=readRing(process.env.LMS_KEYRING),db=storage(process.env.LMS_DATABASE,ring),vault=db.load();
const key=generateKey('rotation-'+crypto.randomUUID());ring.keys.push(key);ring.activeKeyId=key.id;
// Persist the new key before writing ciphertext. Old envelopes remain readable if interrupted.
writeFileSync(process.env.LMS_KEYRING+'.new',JSON.stringify(ring),{mode:0o600,flag:'wx'});renameSync(process.env.LMS_KEYRING+'.new',process.env.LMS_KEYRING);
db.save(vault);db.close();console.log('Rotated the active key and re-encrypted the database. Old keys retained for backup recovery.');
