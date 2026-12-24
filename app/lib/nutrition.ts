import catalog from "./catalog.json";
export const nutrients = ["kcal","Proteína (g)","Carboidratos (g)","Gordura (g)","Fibras (g)","Açúcares (g)","Sódio (mg)"] as const;
export type Nutrient = typeof nutrients[number];
export type Food = {id:string;name:string;category:string;prep:string;description:string;source:string;nutrients:Partial<Record<Nutrient,number|null>>;portions:{label:string;grams:number}[]};
export const foodCatalog: Food[] = catalog as Food[];
export const mealGroups = ["Café da manhã", "Almoço", "Lanche", "Jantar", "Adicionais"];
export const known = (v:unknown):v is number => typeof v === "number" && Number.isFinite(v) && v>=0;
export function scale(food: Food, grams: number) {
 if (!Number.isFinite(grams)||grams<=0||grams>10000) throw Error("Porção inválida");
 return Object.fromEntries(nutrients.map(k=>[k,known(food.nutrients[k])? Number(food.nutrients[k])*grams/100:null]));
}
export function total(items:Record<string,any>[],key:string) {
 const vals=items.map(x=>x[key]).filter(known);
 return {value: vals.length ? vals.reduce((a,b)=>a+b,0):items.length?null:0,missing:items.length-vals.length};
}
export const fmt=(x:unknown)=>known(x)?x.toLocaleString("pt-BR",{maximumFractionDigits:2}):"—";
export const norm=(x:string)=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
