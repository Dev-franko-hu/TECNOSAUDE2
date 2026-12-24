export const intakeFields=["nome","whatsapp","objetivo","nivel","frequencia","localTreino","tempoTreino","peso","altura","limitacoes","refeicoes","rotinaAlimentar","restricoes","condicoesSaude","observacoes"] as const;
export const consentVersion="2026-12-24";
export function parseIntake(input:unknown,plan:string,consent:unknown){
 if(consent!==consentVersion||!input||typeof input!=="object"||Array.isArray(input)||!["treino","dieta","completo"].includes(plan))return null;
 const value=input as Record<string,unknown>;
 if(Object.keys(value).some(k=>!intakeFields.includes(k as any)))return null;
 const data:Record<string,string>={};
 for(const k of intakeFields){
  if(k in value){if(typeof value[k]!=="string"||(value[k] as string).length>500)return null;data[k]=(value[k] as string).trim();}
 }
 if((data.nome?.length||0)<3||!/^\+?[\d ()-]{10,22}$/.test(data.whatsapp||"")||(data.whatsapp||"").replace(/\D/g,"").length<10||!data.objetivo||(plan!=="dieta"&&!data.nivel))return null;
 for(const k of plan==="treino"?["refeicoes","rotinaAlimentar","restricoes"]:plan==="dieta"?["nivel","frequencia","localTreino","tempoTreino"]:[])delete data[k];
 return {...data,consentVersion};
}
