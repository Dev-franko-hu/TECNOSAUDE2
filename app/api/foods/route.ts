import {viewer,actorDb} from "../../lib/neon-server";
import { nutrients, Food } from "../../lib/nutrition";
const mapping:Record<string,number>={"kcal":1008,"Proteína (g)":1003,"Carboidratos (g)":1005,"Gordura (g)":1004,"Fibras (g)":1079,"Açúcares (g)":2000,"Sódio (mg)":1093};
export async function GET(req:Request){
 const usda=process.env.USDA_API_KEY;
 try{const u=await viewer();if(!u)return Response.json({error:"Sessão inválida."},{status:401}); const sql=actorDb(u.id);const rows=await sql`SELECT m.id FROM ritmo.members m LEFT JOIN ritmo.consultations c ON c.student_id=m.id WHERE m.id=${u.id} AND (m.role IN ('admin','profissional') OR (c.status='active' AND c.plan IN ('dieta','completo')))`;if(!rows.length)return Response.json({error:"Consulta nutricional não disponível para este perfil."},{status:403});}catch{return Response.json({error:"Autenticação indisponível."},{status:503});}
 if(!usda)return Response.json({error:"Configure USDA_API_KEY no servidor."},{status:503});
 const q=new URL(req.url).searchParams.get("q")?.trim()||"";if(q.length<2||q.length>100)return Response.json({error:"Busca inválida."},{status:400});
 const barcode=/^\d{8,14}$/.test(q);
 try{const endpoint=new URL("https://api.nal.usda.gov/fdc/v1/foods/search");endpoint.searchParams.set("api_key",usda);endpoint.searchParams.set("query",q);endpoint.searchParams.set("dataType",barcode?"Branded":"SR Legacy,Foundation");endpoint.searchParams.set("pageSize","20");
 const r=await fetch(endpoint,{signal:AbortSignal.timeout(10000),cache:"no-store"});if(!r.ok)throw Error();
 const raw=await r.json();const foods:Food[]=(raw.foods||[]).filter((x:any)=>!barcode||String(x.gtinUpc)===q).map((x:any)=>({id:String(x.fdcId),name:String(x.description),category:"USDA",prep:x.dataType,description:String(x.description),source:"USDA FoodData Central · "+x.dataType,nutrients:Object.fromEntries(nutrients.map(k=>{const n=x.foodNutrients?.find((n:any)=>n.nutrientId===mapping[k]);return [k,typeof n?.value==="number"&&Number.isFinite(n.value)&&n.value>=0?n.value:null]})),portions:typeof x.servingSize==="number"&&String(x.servingSizeUnit).toLowerCase()==="g"?[{label:x.householdServingFullText||"Porção declarada",grams:x.servingSize}]:[]}));
 return Response.json({foods},{headers:{"Cache-Control":"private,no-store"}});
 }catch{return Response.json({error:"USDA temporariamente indisponível."},{status:502})}
}
