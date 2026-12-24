// Fictitious records in disposable in-memory Postgres only.
import { PGlite } from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
const ids=Array.from({length:5},(_,i)=>'00000000-0000-0000-0000-00000000000'+(i+1));
const [admin,coach,a,b,pending]=ids;
const q=(s)=>db.query(s);
try {
 await db.exec('CREATE SCHEMA neon_auth; CREATE TABLE neon_auth."user"(id uuid PRIMARY KEY)');
 for(const id of ids)await q(`INSERT INTO neon_auth."user" VALUES('${id}')`);
 for(const f of ['001_ritmo.sql','002_validation.sql','003_access.sql','004_bootstrap.sql'])await db.exec(readFileSync(new URL('neon/'+f,import.meta.url),'utf8'));
 for (const [i,id] of ids.entries())await q(`INSERT INTO ritmo.members(id,label,role,coach) VALUES('${id}','Fictício ${i}','${i===0?'admin':i===1?'profissional':'aluno'}',${id===a?"'"+coach+"'":"NULL"})`);
 for(const id of ids.slice(0,4)) await q(`INSERT INTO ritmo.journals(id) VALUES('${id}')`);
 for(const id of [a,b])await q(`INSERT INTO ritmo.consultations(student_id,plan,status,intake) VALUES('${id}','completo','active','{"nome":"Aluno fictício","whatsapp":"00000000000","objetivo":"teste"}')`);
 async function actor(id,fn){await db.exec(`BEGIN; SET LOCAL ROLE ritmo_app; SELECT set_config('ritmo.actor_id','${id}',true)`);try{await fn()}finally{await db.exec('ROLLBACK')}}
 const rows=async s=>(await q(s)).rows;
 await actor(a,async()=>{
  assert.deepEqual((await rows('SELECT id FROM ritmo.members')).map(x=>x.id),[a]);
  assert.deepEqual((await rows('SELECT id FROM ritmo.journals')).map(x=>x.id),[a]);
  assert.equal((await q(`UPDATE ritmo.journals SET data='{"water":{"2026-12-24":250}}',rev=1 WHERE id='${a}'`)).affectedRows,1);
  assert.equal((await q(`UPDATE ritmo.journals SET data='{}',rev=1 WHERE id='${b}'`)).affectedRows,0);
  assert.equal((await q(`UPDATE ritmo.members SET role='admin' WHERE id='${a}'`)).affectedRows,0);
 });
 await actor(a,async()=>{await assert.rejects(q(`UPDATE ritmo.journals SET data='{"goals":{"kcal":1234}}',rev=1 WHERE id='${a}'`),/Plano reservado/);});
 await actor(coach,async()=>{assert.deepEqual((await rows('SELECT id FROM ritmo.journals ORDER BY id')).map(x=>x.id),[coach,a]);assert.equal((await q(`UPDATE ritmo.journals SET data='{"goals":{"kcal":1234}}',rev=1 WHERE id='${a}'`)).affectedRows,1);});
 await actor(admin,async()=>{assert.equal((await rows('SELECT id FROM ritmo.journals')).length,4);assert.equal((await q(`UPDATE ritmo.members SET role='profissional' WHERE id='${b}'`)).affectedRows,1);});
 await actor(pending,async()=>{assert.equal((await rows('SELECT id FROM ritmo.journals')).length,0);await q('SELECT ritmo.ensure_own_journal()');await q('SELECT ritmo.ensure_own_journal()');assert.equal((await rows('SELECT id FROM ritmo.journals')).length,0);});
 await actor(a,async()=>{await assert.rejects(q(`INSERT INTO ritmo.photos(owner_id,path,mime,content) VALUES('${b}','fake','image/png',decode('aaaa','hex'))`),/row-level security/);});
 await actor('',async()=>{assert.equal((await rows('SELECT id FROM ritmo.members')).length,0);assert.equal((await rows('SELECT id FROM ritmo.journals')).length,0);});
 console.log('OK RLS: aluno isolado, diário editável, plano bloqueado, profissional vinculado, admin, pendente e fotos privadas, identidade vazia.');
} finally {await db.close();}
