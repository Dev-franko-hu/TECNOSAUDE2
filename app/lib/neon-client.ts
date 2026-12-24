import {createAuthClient} from "@neon/auth/next";
export const authClient=createAuthClient();
export async function mutate(body:Record<string,unknown>){const r=await fetch("/api/painel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error||"Falha na operação.");return data}
export async function photos(){const r=await fetch("/api/photos",{cache:"no-store"});if(!r.ok)throw Error("Falha ao carregar fotos.");return r.json()}
export async function uploadPhoto(path:string,file:File){const f=new FormData();f.append("path",path);f.append("file",file);const r=await fetch("/api/photos",{method:"POST",body:f});if(!r.ok)throw Error((await r.json()).error||"Falha ao enviar.")}
export async function deletePhoto(path:string){const r=await fetch("/api/photos?path="+encodeURIComponent(path),{method:"DELETE"});if(!r.ok)throw Error("Falha ao excluir.")}
