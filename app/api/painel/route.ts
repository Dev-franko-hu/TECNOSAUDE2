import {parseIntake} from "../../lib/intake";
import {viewer,actorDb,applicationOrigin,json} from "../../lib/neon-server";
export async function GET(){
 try{
  const u=await viewer();if(!u)return json({error:"Sessão necessária."},401);
  const sql=actorDb(u.id);
  await sql`INSERT INTO ritmo.members(id,label) VALUES(${u.id},${u.label}) ON CONFLICT(id) DO NOTHING`;
  await sql`SELECT ritmo.ensure_own_journal()`;
  const [profiles,docs,brand,consultations]=await Promise.all([
   sql`SELECT t.id,t.label,t.role,t.coach FROM ritmo.members t JOIN ritmo.members m ON m.id=${u.id} WHERE t.id=m.id OR m.role='admin' OR (m.role='profissional' AND t.coach=m.id AND t.role='aluno')`,
   sql`SELECT j.id,j.data,j.rev FROM ritmo.journals j JOIN ritmo.members t ON t.id=j.id JOIN ritmo.members m ON m.id=${u.id} LEFT JOIN ritmo.consultations c ON c.student_id=j.id WHERE (m.role='admin' OR (m.role='profissional' AND (m.id=t.id OR (t.coach=m.id AND t.role='aluno'))) OR (m.id=t.id AND c.status='active'))`,
   sql`SELECT data FROM ritmo.branding WHERE id=1`,
   sql`SELECT c.* FROM ritmo.consultations c JOIN ritmo.members t ON t.id=c.student_id JOIN ritmo.members m ON m.id=${u.id} WHERE t.id=m.id OR m.role='admin' OR (m.role='profissional' AND t.coach=m.id AND t.role='aluno')`
  ]);
  return json({uid:u.id,profiles,docs,brand:brand[0]?.data||{},consultations});
 }catch{return json({error:"Banco ou autenticação indisponível."},503)}
}
export async function POST(req:Request){
 if(!applicationOrigin(req))return json({error:"Origem inválida."},403);
 try{
  const u=await viewer();if(!u)return json({error:"Sessão necessária."},401);
  if(Number(req.headers.get("content-length")||0)>3100000)return json({error:"Conteúdo muito grande."},413);
  const raw=await req.text();if(Buffer.byteLength(raw,"utf8")>3100000)return json({error:"Conteúdo muito grande."},413);
  const body=JSON.parse(raw),{action,id,data,rev,status,plan,intake,patch,consent}=body;const sql=actorDb(u.id);
  let rows:any[]=[];
  if(action==="request"){
   const sanitized=parseIntake(intake,plan,consent);if(!sanitized)return json({error:"Ficha ou consentimento inválido. Confira os campos."},400);
   rows=await sql`INSERT INTO ritmo.consultations(student_id,plan,intake) SELECT m.id,${plan},${JSON.stringify(sanitized)}::jsonb FROM ritmo.members m WHERE m.id=${u.id} AND m.role='aluno' ON CONFLICT DO NOTHING RETURNING *`;
  }else if(action==="status"){
   if(!["pending","preparing","active","suspended"].includes(status))return json({error:"Estado inválido."},400);
   rows=await sql`UPDATE ritmo.consultations c SET status=${status} FROM ritmo.members m,ritmo.journals j WHERE m.id=${u.id} AND m.role='admin' AND c.student_id=${id} AND j.id=c.student_id AND (${status}<>'active' OR ((c.plan='dieta' OR (jsonb_typeof(j.data->'ex')='array' AND jsonb_array_length(j.data->'ex')>0)) AND (c.plan='treino' OR (jsonb_typeof(j.data->'meals')='array' AND jsonb_array_length(j.data->'meals')>0)))) RETURNING c.*`;
  }else if(action==="journal"){
   if(!data||typeof data!=="object"||Array.isArray(data)||!Number.isInteger(rev))return json({error:"Registro inválido."},400);
   const payload=JSON.stringify(data);
   rows=await sql`UPDATE ritmo.journals j SET data=${payload}::jsonb,rev=j.rev+1 FROM ritmo.members m,ritmo.members t LEFT JOIN ritmo.consultations c ON c.student_id=t.id WHERE m.id=${u.id} AND t.id=j.id AND j.id=${id} AND j.rev=${rev}-1 AND (m.role='admin' OR (m.role='profissional' AND (t.id=m.id OR (t.coach=m.id AND t.role='aluno'))) OR (m.id=j.id AND c.status='active' AND (j.data - CASE c.plan WHEN 'treino' THEN ARRAY['history','metrics','water'] WHEN 'dieta' THEN ARRAY['metrics','water','food','checks','favorites','savedMeals'] ELSE ARRAY['history','metrics','water','food','checks','favorites','savedMeals'] END)=(${payload}::jsonb - CASE c.plan WHEN 'treino' THEN ARRAY['history','metrics','water'] WHEN 'dieta' THEN ARRAY['metrics','water','food','checks','favorites','savedMeals'] ELSE ARRAY['history','metrics','water','food','checks','favorites','savedMeals'] END))) RETURNING j.rev`;
  }else if(action==="member"){
   if(!patch||typeof patch!=="object"||Object.keys(patch).some(k=>!["role","coach"].includes(k)))return json({error:"Permissão inválida."},400);
   if("role" in patch&&!["admin","profissional","aluno"].includes(patch.role))return json({error:"Função inválida."},400);
   rows=await sql`UPDATE ritmo.members t SET role=CASE WHEN ${"role" in patch} THEN ${patch.role??null} ELSE t.role END,coach=CASE WHEN ${"coach" in patch} THEN ${patch.coach??null}::uuid ELSE t.coach END FROM ritmo.members m WHERE m.id=${u.id} AND m.role='admin' AND t.id=${id} AND t.id<>m.id AND (${patch.coach??null}::uuid IS NULL OR EXISTS(SELECT 1 FROM ritmo.members x WHERE x.id=${patch.coach??null}::uuid AND x.role='profissional')) RETURNING t.*`;
  }else if(action==="brand"){
   if(!data||typeof data!=="object"||Array.isArray(data)||JSON.stringify(data).length>10000)return json({error:"Configuração inválida."},400);
   rows=await sql`UPDATE ritmo.branding b SET data=${JSON.stringify(data)}::jsonb FROM ritmo.members m WHERE m.id=${u.id} AND m.role='admin' AND b.id=1 RETURNING b.*`;
  }else return json({error:"Ação inválida."},400);
  if(!rows.length)return json({error:"Operação não permitida, registro já existe, plano incompleto ou versão desatualizada."},409);
  return json(rows[0]);
 }catch{return json({error:"Não foi possível salvar. Confira os dados e permissões."},400)}
}
