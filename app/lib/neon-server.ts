import {createNeonAuth} from "@neon/auth/next/server";
import {productionReady} from "./production";
import {neon} from "@neondatabase/serverless";
export function getAuth(){if(!productionReady())throw new Error("RITMO indisponível em produção");if(!process.env.NEON_AUTH_BASE_URL||!process.env.NEON_AUTH_COOKIE_SECRET)throw new Error("Neon Auth não configurado");return createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET}});}
export function sqlDb(){if(!productionReady())throw new Error("RITMO indisponível em produção");if(!process.env.DATABASE_URL)throw new Error("Banco não configurado");return neon(process.env.DATABASE_URL);}
export async function viewer(){const {data}=await getAuth().getSession({query:{}});const u=data?.user;if(!u?.id)return null;return {id:u.id,label:u.name||u.email||"Aluno"};}
export function applicationOrigin(req:Request){const origin=req.headers.get("origin");return origin===new URL(req.url).origin;}
export function json(x:unknown,status=200){return Response.json(x,{status,headers:{"Cache-Control":"private, no-store"}});}
// Each operation runs in a transaction with a restricted role. Never accept actor IDs from a request body.
export function actorDb(actor:string){
 const sql=sqlDb();
 return async (strings:TemplateStringsArray,...params:any[])=>{
  const result=await sql.transaction([sql`SET LOCAL ROLE ritmo_app`,sql`SELECT set_config('ritmo.actor_id',${actor},true)`,sql(strings,...params)]);
  return result[2];
 };
}
