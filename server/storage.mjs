import {DatabaseSync} from 'node:sqlite';
import {readFileSync,statSync} from 'node:fs';
import {seal,open} from './crypto.mjs';
export function readRing(path){if(process.platform!=='win32' && (statSync(path).mode & 0o077))throw new Error('Key ring must have mode 0600.');return JSON.parse(readFileSync(path,'utf8'));}
export function storage(path,ring){
 const db=new DatabaseSync(path);db.exec('PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS vault (id INTEGER PRIMARY KEY CHECK(id=1), envelope TEXT NOT NULL)');
 return {
  load(){const row=db.prepare('SELECT envelope FROM vault WHERE id=1').get();return row?open(JSON.parse(row.envelope),ring):null;},
  save(value){const envelope=JSON.stringify(seal(value,ring));db.prepare('INSERT INTO vault(id,envelope) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET envelope=excluded.envelope').run(envelope);},
  close(){db.close();}
 };
}
