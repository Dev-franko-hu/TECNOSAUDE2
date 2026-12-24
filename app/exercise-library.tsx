"use client";
import React,{useMemo,useState} from "react";
import {Dumbbell,Search,Plus,Layers} from "lucide-react";
import {norm} from "./lib/nutrition";
type Exercise={name:string;muscle:string;equipment:string;template?:Record<string,any>};
const grouped:Record<string,[string,string][]>={
 "Peito":[["Supino reto","Barra"],["Supino inclinado","Halteres"],["Crucifixo","Halteres"],["Flexão de braços","Peso corporal"]],
 "Costas":[["Remada curvada","Barra"],["Remada baixa","Cabo"],["Puxada frontal","Cabo"],["Remada unilateral","Halteres"],["Barra fixa","Peso corporal"]],
 "Pernas":[["Agachamento","Barra"],["Leg press","Máquina"],["Cadeira extensora","Máquina"],["Mesa flexora","Máquina"],["Elevação pélvica","Barra"],["Panturrilha em pé","Máquina"]],
 "Ombros":[["Desenvolvimento","Halteres"],["Elevação lateral","Halteres"],["Face pull","Cabo"]],
 "Braços":[["Rosca direta","Barra"],["Rosca alternada","Halteres"],["Tríceps na polia","Cabo"],["Rosca martelo","Halteres"]],
 "Core":[["Prancha","Peso corporal"],["Abdominal","Peso corporal"],["Pallof press","Cabo"]],
 "Cardio":[["Caminhada","Esteira"],["Bicicleta ergométrica","Máquina"]]
};
export const exerciseCatalog:Exercise[]=Object.entries(grouped).flatMap(([muscle,items])=>items.map(([name,equipment])=>({name,muscle,equipment})));
export function ExerciseLibrary({existing=[],choose}:{existing?:Record<string,any>[];choose:(e:Exercise)=>void}){
 const [query,Q]=useState(""),[muscle,M]=useState("Todos"),[equipment,E]=useState("Todos");
 const catalog=useMemo(()=>[...existing.filter((x,i,a)=>a.findIndex(y=>y.name===x.name)===i).map(x=>({name:x.name,muscle:x.muscle||"Minha ficha",equipment:x.equipment||"Não informado",template:x})),...exerciseCatalog], [existing]);
 const results=catalog.filter(e=>(muscle==="Todos"||e.muscle===muscle)&&(equipment==="Todos"||e.equipment===equipment)&&norm(e.name+" "+e.muscle+" "+e.equipment).includes(norm(query.trim())));
 return <div className="exercise-library"><p>Catálogo de nomes e equipamentos. O profissional define séries, carga, descanso e execução. Demonstrações só por link autorizado.</p><label className="search-label"><Search/><input value={query} onChange={e=>Q(e.target.value)} aria-label="Buscar exercício" placeholder="Buscar exercício…"/></label><div className="row"><select aria-label="Grupo muscular" value={muscle} onChange={e=>M(e.target.value)}>{["Todos",...new Set(catalog.map(x=>x.muscle))].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Equipamento" value={equipment} onChange={e=>E(e.target.value)}>{["Todos",...new Set(catalog.map(x=>x.equipment))].map(x=><option key={x}>{x}</option>)}</select></div><small role="status">{results.length} resultados</small><div className="food-results">{results.map((x,i)=><button type="button" className="food-result" key={x.muscle+":"+x.name+":"+i} onClick={()=>choose(x)}><span className="exercise-avatar">{x.template?<Layers/>:<Dumbbell/>}</span><span className="grow"><b>{x.name}</b><small>{x.muscle} · {x.equipment}</small></span><Plus size={18}/></button>)}{!results.length&&<p>Nenhum exercício encontrado.</p>}</div></div>
}
