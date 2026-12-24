import {getAuth} from "../../../lib/neon-server";
type Context={params:Promise<{path:string[]}>};
const unavailable=()=>Response.json({error:"Neon Auth indisponível."},{status:503});
export async function GET(req:Request,ctx:Context){try{return await getAuth().handler().GET(req as any,ctx as any)}catch{return unavailable()}}
export async function POST(req:Request,ctx:Context){try{return await getAuth().handler().POST(req as any,ctx as any)}catch{return unavailable()}}
