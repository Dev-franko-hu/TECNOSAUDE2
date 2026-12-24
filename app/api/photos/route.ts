import {viewer,actorDb,applicationOrigin,json} from "../../lib/neon-server";
export async function GET(req:Request){
 try{
  const u=await viewer();if(!u)return json({error:"Sessão necessária."},401);
  const sql=actorDb(u.id),path=new URL(req.url).searchParams.get("path");
  if(path){
   const rows=await sql`SELECT p.mime,encode(p.content,'base64') AS encoded FROM ritmo.photos p JOIN ritmo.members m ON m.id=p.owner_id LEFT JOIN ritmo.consultations c ON c.student_id=m.id WHERE p.owner_id=${u.id} AND p.path=${path} AND (m.role IN ('admin','profissional') OR c.status='active')`;
   if(!rows.length)return json({error:"Foto indisponível."},404);
   return new Response(new Uint8Array(Buffer.from(rows[0].encoded,"base64")),{headers:{"Content-Type":rows[0].mime,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }
  const rows=await sql`SELECT p.path FROM ritmo.photos p JOIN ritmo.members m ON m.id=p.owner_id LEFT JOIN ritmo.consultations c ON c.student_id=m.id WHERE p.owner_id=${u.id} AND (m.role IN ('admin','profissional') OR c.status='active') ORDER BY p.created_at DESC`;
  return json(rows.map(p=>({path:p.path,src:"/api/photos?path="+encodeURIComponent(p.path)})));
 }catch{return json({error:"Fotos indisponíveis."},503)}
}
export async function POST(req:Request){
 if(!applicationOrigin(req))return json({error:"Origem inválida."},403);
 try{
  const u=await viewer();if(!u)return json({error:"Sessão necessária."},401);
  if(Number(req.headers.get("content-length")||0)>3300000)return json({error:"Imagem muito grande."},413);
  const fd=await req.formData(),f=fd.get("file"),path=String(fd.get("path")||"");
  if(!(f instanceof File)||!path.startsWith(u.id+"/")||path.length>200||!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size<1||f.size>3145728)return json({error:"Arquivo inválido."},400);
  const bytes=Buffer.from(await f.arrayBuffer());const valid=f.type==="image/jpeg"?bytes[0]===255&&bytes[1]===216:f.type==="image/png"?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP";
  if(!valid)return json({error:"Formato de imagem inválido."},400);
  const sql=actorDb(u.id),rows=await sql`INSERT INTO ritmo.photos(owner_id,path,mime,content) SELECT m.id,${path},${f.type},decode(${bytes.toString("base64")},'base64') FROM ritmo.members m LEFT JOIN ritmo.consultations c ON c.student_id=m.id WHERE m.id=${u.id} AND (m.role IN ('admin','profissional') OR c.status='active') AND (SELECT count(*) FROM ritmo.photos WHERE owner_id=m.id)<6 ON CONFLICT DO NOTHING RETURNING path`;
  return rows.length?json(rows[0]):json({error:"Limite de seis fotos ou acesso não autorizado."},409);
 }catch{return json({error:"Não foi possível enviar a foto."},400)}
}
export async function DELETE(req:Request){
 if(!applicationOrigin(req))return json({error:"Origem inválida."},403);
 try{const u=await viewer();if(!u)return json({error:"Sessão necessária."},401);const path=new URL(req.url).searchParams.get("path");const sql=actorDb(u.id);const rows=await sql`DELETE FROM ritmo.photos p USING ritmo.members m WHERE p.owner_id=${u.id} AND m.id=p.owner_id AND p.path=${path} RETURNING p.path`;return rows.length?json(rows[0]):json({error:"Foto indisponível."},404)}catch{return json({error:"Falha ao excluir."},400)}
}
