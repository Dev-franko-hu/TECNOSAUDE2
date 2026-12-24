"use client";
import React, { useState as state, useEffect as effect } from "react";
import { ConsultationGate, RequestDetails, planNames, statusNames } from "./consultation";
import { FoodPicker, MealDiary } from "./nutrition";
import { foodCatalog, nutrients, mealGroups, fmt, known, total as nutritionTotal, Food } from "./lib/nutrition";
import { createClient } from "@supabase/supabase-js";
import {
  LayoutDashboard,
  Dumbbell,
  Utensils,
  ChartNoAxesCombined,
  Settings,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Timer,
  LogOut,
  Droplets,
  Flame,
  Activity,
  CalendarDays,
  Play,
  Camera,
  X,
  Trophy,
} from "lucide-react";
type Obj = Record<string, any>;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;
const days = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
];
const blank = {
  groups: days.map(() => "Livre"),
  ex: [],
  cycle: [],
  meals: [],
  history: {},
  metrics: {},
  goals: {},
  water: {},
  food: {},
  checks: {},
  favorites: [],
  savedMeals: [],
  customFoods: [],
};
const labels = ["Visão geral", "Treinos", "Alimentação", "Evolução", "Gestão"];
const icons = [
  LayoutDashboard,
  Dumbbell,
  Utensils,
  ChartNoAxesCombined,
  Settings,
];
const date = (t = new Date()) =>
  new Date(t.getTime() - t.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const shift = (s: string, n: number) => {
  const t = new Date(s + "T12:00");
  t.setDate(t.getDate() + n);
  return date(t);
};
const dow = (s: string) => (new Date(s + "T12:00").getDay() + 6) % 7;
const uid = () => crypto.randomUUID();
const macro = ["kcal", "Proteína (g)", "Carboidratos (g)", "Gordura (g)"];
const measures = [
  "Peso (kg)",
  "Cintura (cm)",
  "Braço (cm)",
  "Quadril (cm)",
  "Peito (cm)",
  "Coxa (cm)",
];
const defaults = {
  name: "RITMO",
  accent: "#D71920",
  image: "/gym.jpg",
  title: "Seu ritmo, seu treino",
  step: 250,
};
function Btn({
  title,
  on,
  children,
}: {
  title: string;
  on: () => void;
  children: React.ReactNode;
}) {
  return (
    <button title={title} aria-label={title} onClick={on}>
      {children}
    </button>
  );
}
function Form({
  spec,
  initial = {},
  save,
  submit = "Salvar",
}: {
  spec: Obj;
  initial?: Obj;
  save: (o: Obj) => void;
  submit?: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const o: Obj = {};
        for (const [k, v] of new FormData(e.currentTarget)) {
          const s = spec[k];
          o[k] =
            Array.isArray(s) && typeof s[1] === "number" && v !== ""
              ? Number(v)
              : String(v).trim();
        }
        save(o);
      }}
    >
      {Object.entries(spec).map(([k, v]) => {
        const [label, a, b, step] = Array.isArray(v) ? v : [v];
        return (
          <label key={k}>
            {label}
            {Array.isArray(a) ? (
              <select name={k} defaultValue={initial[k] ?? ""}>
                {a.map((x: string, i: number) => (
                  <option key={i} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            ) : (
              <input
                name={k}
                required={!label.includes("opcional")}
                pattern={a ? undefined : ".*\\S.*"}
                maxLength={400}
                type={typeof a === "number" ? "number" : a || "text"}
                min={typeof a === "number" ? a : undefined}
                max={b}
                step={step || "any"}
                defaultValue={initial[k] ?? ""}
              />
            )}
          </label>
        );
      })}
      <button className="primary">{submit}</button>
    </form>
  );
}
async function localDB(mode: "get" | "put", value?: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("ritmo-v1", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("store");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction("store", "readwrite"),
        s = t.objectStore("store"),
        q = mode === "put" ? s.put(value, "state") : s.get("state");
      t.oncomplete = () => {
        resolve(q.result);
        r.result.close();
      };
      t.onabort = () => reject(t.error);
    };
  });
}
export default function Platform({ seed }: { seed: any }) {
  const [store, S] = state<Obj>(),
    [err, E] = state(""),
    [busy, B] = state(false),
    [who, W] = state(""),
    [tab, T] = state(0),
    [day, D] = state(date()),
    [modal, M] = state<any>(),
    [until, U] = state(0),
    [left, L] = state(0),
    [metric, A] = state(measures[0]),
    [period, P] = state(30),
    [record, R] = state(""),
    [photos, F] = state<Obj[]>([]),
    [login, G] = state(false),
    [recovery, setRecovery] = state(false),
    [selectedPlan,setSelectedPlan] = state("");
  const local = !!seed;
  async function run(fn: () => Promise<any>) {
    B(true);
    E("");
    try {
      await fn();
    } catch (e: any) {
      E(e.message || "Não foi possível salvar. Tente novamente.");
    } finally {
      B(false);
    }
  }
  async function load() {
    if (local) {
      const data = (await localDB("get")) || {
        uid: "local",
        profiles: [{ id: "local", label: seed.name, role: "admin" }],
        docs: [{ id: "local", data: seed, rev: 0 }],
        brand: {},
        images: {},
      };
      S(data);
      W(data.uid);
      return;
    }
    if (!db) throw Error("Configure o Supabase para acessar a plataforma.");
    const token = (await db.auth.getSession()).data.session?.access_token;
    if (!token) {
      G(true);
      return;
    }
    const res = await fetch("/api/painel", {
      headers: { Authorization: "Bearer " + token },
    });
    if (!res.ok)
      throw Error(
        "Sessão ou banco indisponível. Verifique a configuração e entre novamente.",
      );
    const data = await res.json();
    S(data);
    W(data.uid);
    G(false);
  }
  effect(() => {
    setSelectedPlan(new URLSearchParams(location.search).get("plano")||"");
    if (local || !db) { run(load); return; }
    const sub = db.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") { setRecovery(true); G(true); S(undefined); }
    });
    if (location.hash.includes("type=recovery")) { setRecovery(true); G(true); }
    else run(load);
    return () => sub.data.subscription.unsubscribe();
  }, []);
  effect(() => {
    if (!until) return;
    const tick = () => {
      const v = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      L(v);
      if (!v) U(0);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [until]);
  effect(() => {
    if (tab !== 3 || !store || who !== store.uid || local || !db) return;
    const bucket = db.storage.from("ritmo-private");
    let live = true;
    bucket
      .list(who, { limit: 1000 })
      .then(async ({ data, error }) => {
        if (error) throw error;
        const files = await Promise.all(
          (data || []).map(async (f) => {
            const path = who + "/" + f.name;
            const res = await bucket.createSignedUrl(path, 900);
            if (res.error) throw res.error;
            return { path, src: res.data.signedUrl };
          }),
        );
        if (live) F(files);
      })
      .catch(() => E("Falha ao carregar fotos."));
    return () => {
      live = false;
    };
  }, [tab, who, store]);
  effect(()=>{
    if(!modal)return;
    const previous=document.activeElement as HTMLElement|null;
    const id=setTimeout(()=>document.querySelector<HTMLElement>('[role="dialog"] input, [role="dialog"] button')?.focus(),20);
    const trap=(e:KeyboardEvent)=>{if(e.key!=="Tab")return;const a=Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"] button:not(:disabled), [role="dialog"] input:not(:disabled), [role="dialog"] select:not(:disabled), [role="dialog"] a[href]'));if(!a.length)return;const first=a[0],last=a[a.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}};
    document.addEventListener("keydown",trap);return()=>{clearTimeout(id);document.removeEventListener("keydown",trap);previous?.focus()};
  },[modal]);
  const logo = (
    <strong className="logo">
      <i />
      {store?.brand.name || "RITMO"}
    </strong>
  );
  if (!store || recovery)
    return (
      <main className="login">
        <a className="consult-back" href="/">← Tecno Saúde</a>
        {logo}
        {selectedPlan&&planNames[selectedPlan]&&<p>Consultoria: {planNames[selectedPlan]}. Crie uma conta ou entre para continuar.</p>}
        <section>
          <h2>
            {recovery ? "Redefinir senha" : login
              ? "Acesse sua conta"
              : err
                ? "Acesso indisponível"
                : "Carregando…"}
          </h2>
          {recovery ? <form onSubmit={e=>{e.preventDefault(); const password=String(new FormData(e.currentTarget).get("password"));run(async()=>{const r=await db!.auth.updateUser({password});if(r.error)throw r.error;setRecovery(false);window.history.replaceState(null,"",location.pathname);await load()})}}><label>Nova senha<input required type="password" minLength={8} name="password" autoComplete="new-password"/></label><button className="primary">Atualizar senha</button></form> : login && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  run(async () => {
                    const creds = {
                      email: String(form.get("email")),
                      password: String(form.get("password")),
                    };
                    const res =
                      (e.nativeEvent as SubmitEvent).submitter?.id === "new"
                        ? await db!.auth.signUp({...creds,options:{emailRedirectTo:location.origin+"/ritmo"+(selectedPlan?"?plano="+encodeURIComponent(selectedPlan):"")}})
                        : await db!.auth.signInWithPassword(creds);
                    if (res.error) throw res.error;
                    if (!res.data.session) {
                      E("Confira seu e-mail para confirmar o cadastro.");
                      return;
                    }
                    await load();
                  });
                }}
              >
                <label>
                  E-mail
                  <input required type="email" name="email" autoComplete="email" />
                </label>
                <label>
                  Senha
                  <input
                    required
                    minLength={8}
                    type="password"
                    name="password"
                  />
                </label>
                <button disabled={busy} className="primary">
                  Entrar
                </button>
                <button id="new">Criar conta</button>
                <button type="button" onClick={e=>{const email=e.currentTarget.form?.querySelector<HTMLInputElement>('input[name="email"]');if(!email?.reportValidity())return;run(async()=>{const r=await db!.auth.resetPasswordForEmail(email.value,{redirectTo:location.origin+"/ritmo"});if(r.error)throw r.error;E("Se a conta existir, você receberá o link de recuperação.")})}}>Esqueci a senha</button>
              </form>
            </>
          )}
          {err && <p role="alert">{err}</p>}
          {!login && err && (
            <button onClick={() => run(load)}>Tentar novamente</button>
          )}
        </section>
      </main>
    );
  const myRequest = store.consultations?.find((x:Obj)=>x.student_id===store.uid);
  const me = store.profiles.find((x: Obj) => x.id === store.uid),
    user = store.profiles.find((x: Obj) => x.id === who),
    doc = store.docs.find((x: Obj) => x.id === who);
  if(!me) return <main className="login"><h2>Perfil indisponível</h2><p>Entre novamente ou contate a equipe.</p><button onClick={()=>run(async()=>{await db?.auth.signOut();location.reload()})}>Sair</button></main>;
  if(!local&&me.role==="aluno"&&myRequest?.status!=="active")return <ConsultationGate request={myRequest} selected={selectedPlan} busy={busy} error={err} refresh={()=>run(load)} logout={()=>run(async()=>{await db!.auth.signOut();location.reload()})} submit={(plan,intake)=>run(async()=>{const res=await db!.from("consultations").insert({student_id:store.uid,plan,intake});if(res.error)throw Error("Não foi possível enviar a solicitação. Confira os campos e tente novamente.");await load()})}/>;
  if(!doc||!user) return <main className="login"><h2>Plano indisponível</h2><button onClick={()=>run(load)}>Atualizar</button></main>;
  const activeRequest = store.consultations?.find((x:Obj)=>x.student_id===who);
  const canTrain = !activeRequest || activeRequest.plan!=="dieta";
  const canDiet = !activeRequest || activeRequest.plan!=="treino";
  const admin = me.role === "admin",
    manager = me.role !== "aluno",
    brand = { ...defaults, ...store.brand },
    d: Obj = { ...blank, ...doc.data },
    idx = dow(day),
    week = days.map((_, i) => shift(day, i - idx)),
    ex: Obj[] = d.ex.filter((x: Obj) => x.day === idx),
    hist: Obj = d.history[day] || {},
    goals = d.goals,
    water = d.water[day] || 0,
    foods: Obj[] = d.food[day] || [],
    meals: Obj[] = d.meals,
    checks: string[] = d.checks[day] || [];
  const count = (a: Obj) =>
    Object.keys(a).filter((k) => k.includes(":")).length;
  const done = ex.reduce(
      (n, x) =>
        n +
        Array.from({ length: x.sets }, (_, i) => hist[x.id + ":" + i]).filter(
          Boolean,
        ).length,
      0,
    ),
    total = ex.reduce((s, x) => s + x.sets, 0),
    freq = week.filter(
      (k) => d.history[k]?.finished && d.history[k]?.strength,
    ).length;
  const sum = (k: string) => nutritionTotal(foods,k).value;
  const missing = (k: string) => nutritionTotal(foods,k).missing;
  const amount = (k:string) => fmt(sum(k)) + (missing(k) ? " (parcial)" : "");
  const volume = (h:Obj) => Object.entries(h).filter(([k])=>k.includes(":")).reduce((n,[,o])=>n+(known(o.kg)&&known(o.reps)?o.kg*o.reps:0),0);
  const dayVolume=volume(hist);
  const name = d.name || user.label.split("@")[0];
  async function commit(next: Obj) {
    if (local) await localDB("put", next);
    S(next);
    M(null);
  }
  function update(patch: Obj) {
    run(async () => {
      const data = { ...doc.data, ...patch };
      if (!local) {
        const res = await db!
          .from("journals")
          .update({ data, rev: doc.rev + 1 })
          .eq("id", who)
          .eq("rev", doc.rev)
          .select("rev")
          .single();
        if (res.error)
          throw Error(
            "Não salvo. Confira a conexão e recarregue para sincronizar versões.",
          );
      }
      await commit({
        ...store,
        docs: store.docs.map((x: Obj) =>
          x.id === who ? { ...x, data, rev: x.rev + 1 } : x,
        ),
      });
    });
  }
  const daily = (k: string, v: any) => update({ [k]: { ...d[k], [day]: v } });
  function go(t: number) {
    M(null);
    if((t===1&&!canTrain)||(t===2&&!canDiet)||(t===4&&!manager)){T(0);return;}
    T(t);
    scrollTo(0, 0);
  }
  const dialog = (title: string, body: React.ReactNode) => M({ title, body });
  const edit = (
    title: string,
    spec: Obj,
    initial: Obj,
    save: (v: Obj) => void,
  ) => dialog(title, <Form {...{ spec, initial, save }} />);
  function list(k: string, x: Obj, act = "save") {
    const arr = [...(k === "food" ? foods : d[k])];
    const i = arr.findIndex((y) => y.id === x.id);
    if (act === "remove") {
      if(i < 0) return;
      if (!confirm("Excluir este item?")) return;
      arr.splice(i, 1);
    } else if (act === "up" || act === "down") {
      let j = i + (act === "up" ? -1 : 1);
      while (arr[j] && arr[j].day !== x.day) j += act === "up" ? -1 : 1;
      if (!arr[j]) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    } else if (i < 0) arr.push({ ...x, id: uid() });
    else arr[i] = x;
    if (k === "food") daily(k, arr);
    else update({ [k]: arr });
  }
  const controls = (k: string, x: Obj, fn: () => void) => (manager||k==="food") ? (
    <div className="tools">
      {k !== "food" && (
        <>
          <Btn title="Subir" on={() => list(k, x, "up")}>
            <ArrowUp />
          </Btn>
          <Btn title="Descer" on={() => list(k, x, "down")}>
            <ArrowDown />
          </Btn>
        </>
      )}
      <Btn title="Editar" on={fn}>
        <Pencil />
      </Btn>
      <Btn title="Excluir" on={() => list(k, x, "remove")}>
        <Trash2 />
      </Btn>
    </div>
  ):null;
  const exercise = (x: Obj = { day: idx, rest: 60, intensity: "Moderado" }) =>
    edit(
      "Exercício",
      {
        name: "Nome",
        day: ["Dia", days],
        sets: ["Séries", 1, 30, 1],
        reps: "Repetições por série",
        kg: "Carga em kg ou descrição (opcional)",
        rest: ["Descanso em segundos", 0, 900, 1],
        intensity: "Intensidade",
        tip: "Instruções",
        demo: "Link HTTPS de demonstração autorizada (opcional)",
      },
      x,
      (v) => {if(v.demo&&!/^https:\/\/[^\s]+$/.test(v.demo)){E("Informe um link HTTPS.");return;}list("ex", { ...x, ...v, day: Number(v.day) });},
    );
  const numbers = (arr: string[]) =>
    Object.fromEntries(arr.map((k) => [k, [k + " (opcional)", 0, 99999]]));
  const meal = (x: Obj = {}) =>
    edit(
      "Refeição do plano",
      {
        time: ["Horário", "time"],
        name: "Refeição",
        desc: "Alimentos e porções",
      },
      x,
      (v) => list("meals", { ...x, ...v }),
    );
  const food = (x: Obj = { time: new Date().toTimeString().slice(0, 5) }) =>
    edit(
      "Diário alimentar",
      {
        time: ["Horário", "time"],
        mealIndex: ["Refeição",mealGroups],
        name: "Alimento e quantidade",
        ...numbers([...nutrients]),
      },
      {...x,mealIndex:mealGroups.indexOf(x.meal||"Adicionais")},
      (v) => list("food", { ...x, ...v,meal:mealGroups[Number(v.mealIndex)] }),
    );
  const picker = (group="Adicionais",initial:Obj={}) => dialog("Registrar alimento",<FoodPicker initial={initial} group={group} custom={d.customFoods} favorites={d.favorites} local={local} token={async()=> (await db?.auth.getSession())?.data.session?.access_token} save={v=>list("food",v)}/>);
  const toggleFavorite=(id:string)=>update({favorites:d.favorites.includes(id)?d.favorites.filter((x:string)=>x!==id):[...d.favorites,id]});
  const diary=<MealDiary foods={foods} add={g=>picker(g)} edit={x=>x.foodRef?picker(x.meal,x):food(x)} remove={x=>list("food",x,"remove")} duplicate={x=>list("food",{...x,id:undefined})} favorites={d.favorites} toggle={toggleFavorite} templates={d.savedMeals} saveMeal={g=>edit("Salvar conjunto / receita",{name:"Nome da receita"}, {},v=>update({savedMeals:[...d.savedMeals,{id:uid(),name:v.name,group:g,items:foods.filter(x=>(x.meal||"Adicionais")===g)}]}))} applyMeal={(x,g)=>daily("food",[...foods,...x.items.map((f:Obj)=>({...f,id:uid(),meal:g}))])} deleteMeal={x=>{if(confirm("Excluir conjunto salvo?"))update({savedMeals:d.savedMeals.filter((t:Obj)=>t.id!==x.id)})}}/>;
  const customFood=(f?:Food)=>edit("Alimento personalizado — por 100 g",{name:"Nome",category:"Categoria",prep:"Preparação",description:"Identificação ou referência da fonte",source:"Fonte autorizada",...numbers([...nutrients])},f?{...f,...f.nutrients}:{},v=>{const item={id:f?.id||uid(),name:v.name,category:v.category,prep:v.prep,description:v.description,source:v.source,nutrients:Object.fromEntries(nutrients.map(k=>[k,known(v[k])?v[k]:null])),portions:[]};update({customFoods:[...d.customFoods.filter((x:Food)=>x.id!==item.id),item]})});
  const target = () =>
    edit(
      "Metas pessoais",
      {
        ...numbers([...macro, "Água (ml)", "Peso (kg)"]),
        note: "Orientação profissional (opcional)",
      },
      goals,
      (v) => update({ goals: v }),
    );
  const bar = (n: number|null, m: number) => (
    <div className="bar">
      <i style={{ width: (m ? Math.min(((n ?? 0) / m) * 100, 100) : 0) + "%" }} />
    </div>
  );
  const nutritionSummary=<section className="nutrition-summary"><h3><Flame/> Nutrição do dia {manager&&<button onClick={target}>Metas</button>}</h3>{macro.map(k=><div key={k} className="macro-row"><div className="row"><span>{k}</span><b>{amount(k)} / {goals[k]||"—"}</b></div>{bar(sum(k),goals[k])}<small>{goals[k]&&sum(k)!==null&&!missing(k) ? (Number(goals[k])-Number(sum(k))>=0?fmt(Number(goals[k])-Number(sum(k)))+" restante(s)":fmt(Number(sum(k))-Number(goals[k]))+" acima da meta"):"Meta ou dados completos não disponíveis"}</small></div>)}<p>Metas inseridas pelo usuário ou profissional. Totais parciais não representam o consumo completo.</p><button className="primary" onClick={()=>picker()}><Plus/> Registrar alimento</button></section>;
  const history = Object.keys(d.history).sort().reverse();
  const entries = history.flatMap((k) =>
    Object.entries(d.history[k])
      .filter(([id]) => id.includes(":"))
      .map(([id, o]) => ({ ...(o as Obj), id, date: k })),
  );
  const best = (x: Obj) =>
    Math.max(
      0,
      ...entries
        .filter((a) => a.id.split(":")[0] === x.id)
        .map((a: any) => Number(a.kg) || 0),
    );
  const nav = (
    <nav>
      {labels.map((x, i) => {
        const Icon = icons[i];
        return (i === 4 && !manager)||(i===1&&!canTrain)||(i===2&&!canDiet) ? null : (
          <button
            key={x}
            className={tab === i ? "on" : ""} aria-current={tab===i?"page":undefined}
            onClick={() => go(i)}
          >
            <Icon />
            {x}
          </button>
        );
      })}
    </nav>
  );
  const calendar = (
    <div className="week">
      {week.map((k, i) => (
        <button key={k} className={k === day ? "sel" : ""} onClick={() => D(k)}>
          {days[i].slice(0, 3)}
          <b>{k.slice(-2)}</b>
          <i
            className={
              d.history[k]?.finished
                ? "yes"
                : d.food[k]?.length ||
                    d.water[k] ||
                    d.metrics[k] ||
                    count(d.history[k] || {})
                  ? "some"
                  : ""
            }
          />
        </button>
      ))}
    </div>
  );
  const drink = (
    <section>
      <h3>
        <Droplets /> Água{" "}
        <small>
          {water} ml{goals["Água (ml)"] ? " / " + goals["Água (ml)"] : ""}
        </small>
      </h3>
      {bar(water, goals["Água (ml)"])}
      <div className="row">
        <button onClick={() => daily("water", water + Number(brand.step))}>
          + {brand.step} ml
        </button>
        <button
          onClick={() =>
            edit(
              "Consumo de água",
              { ml: ["Total do dia (ml)", 0, 99999, 1] },
              { ml: water },
              (v) => daily("water", v.ml),
            )
          }
        >
          Ajustar
        </button>
      </div>
    </section>
  );
  const menu = (
    <section>
      <h3>
        <Utensils /> Refeições{" "}
        <small>
          {meals.filter((x) => checks.includes(x.id)).length} de {meals.length}
        </small>
      </h3>
      {!meals.length && <p>{manager?"Adicione as refeições do plano alimentar.":"Aguarde a atualização do plano pelo profissional."}</p>}
      {meals.map((x) => (
        <article key={x.id}>
          <div className="row">
            <button
              aria-label={"Confirmar " + x.name}
              className={checks.includes(x.id) ? "ok" : ""}
              onClick={() =>
                daily(
                  "checks",
                  checks.includes(x.id)
                    ? checks.filter((i) => i !== x.id)
                    : [...checks, x.id],
                )
              }
            >
              <Check />
            </button>
            <div className="grow">
              <b>
                {x.time} · {x.name}
              </b>
              <p>{x.desc}</p>
            </div>
          </div>
          {tab === 2 && controls("meals", x, () => meal(x))}
        </article>
      ))}
      {(tab!==2||manager)&&<button onClick={() => (tab === 2 ? meal() : go(2))}>
        {tab === 2 ? "Adicionar refeição" : "Abrir alimentação"}{" "}
        <ArrowUpRight />
      </button>}
    </section>
  );
  const dataPoints = Object.keys(d.metrics)
    .sort()
    .filter(
      (k) => k <= day && k > shift(day, -period) && d.metrics[k][metric] > 0,
    );
  const chart = (pts: { k: string; v: number }[], unit: string) => {
    if (!pts.length) return <p>Sem registros no período selecionado.</p>;
    const max = Math.max(...pts.map((p) => p.v)),
      min = Math.min(...pts.map((p) => p.v));
    return (
      <>
        <div className="plot">
          {pts.map(({ k, v }) => (
            <button title={k} key={k} onClick={() => D(k)}>
              <b>{v}</b>
              <i style={{ height: max ? (100 * v) / max : 0 }} />
              {k.slice(5).split("-").reverse().join("/")}
            </button>
          ))}
        </div>
        <p>
          Variação de {+(pts.at(-1)!.v - pts[0].v).toFixed(2)} {unit} no
          período. Selecione uma barra para abrir a data.
        </p>
      </>
    );
  };
  const pickPeriod = (
    <select
      aria-label="Período"
      value={period}
      onChange={(e) => P(+e.target.value)}
    >
      {[7, 30, 90, 365].map((n) => (
        <option value={n} key={n}>
          {n} dias
        </option>
      ))}
    </select>
  );
  const chosen = d.ex.find((x: Obj) => x.id === record) || d.ex[0];
  const performance = (
    <section>
      <h3>
        <Trophy /> Evolução de carga
      </h3>
      {chosen && (
        <>
          <select
            aria-label="Exercício"
            value={chosen.id}
            onChange={(e) => R(e.target.value)}
          >
            {d.ex.map((x: Obj) => (
              <option key={x.id} value={x.id}>
                {days[x.day]} · {x.name}
              </option>
            ))}
          </select>
          {pickPeriod}
          <p>Recorde pessoal · {best(chosen) || "—"} kg</p>
          {chart(
            history
              .filter((k) => k <= day && k > shift(day, -period))
              .reverse()
              .map((k) => ({
                k,
                v: Math.max(
                  0,
                  ...entries
                    .filter(
                      (e) => e.date === k && e.id.split(":")[0] === chosen.id,
                    )
                    .map((e: any) => +e.kg || 0),
                ),
              }))
              .filter((p) => p.v > 0),
            "kg",
          )}
        </>
      )}
    </section>
  );
  const photoList = local
    ? Object.entries(store.images[who] || {}).map(([path, src]) => ({
        path,
        src,
      }))
    : photos;
  const upload = async (f: File) => {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
      f.size > 3145728
    )
      throw Error("Escolha uma imagem JPG, PNG ou WebP de até 3 MB.");
    const path = who + "/" + day + "_" + uid();
    if (local) {
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(f);
      });
      return commit({
        ...store,
        images: {
          ...store.images,
          [who]: { ...store.images[who], [path]: src },
        },
      });
    }
    const res = await db!.storage.from("ritmo-private").upload(path, f);
    if (res.error) throw res.error;
    S({ ...store });
  };
  function manage(x: Obj, patch: Obj) {
    run(async () => {
      if (!local) {
        const res = await db!
          .from("members")
          .update(patch)
          .eq("id", x.id)
          .select()
          .single();
        if (res.error) throw res.error;
      }
      await commit({
        ...store,
        profiles: store.profiles.map((m: Obj) =>
          m.id === x.id ? { ...m, ...patch } : m,
        ),
      });
    });
  }
  function changeUser(id: string) {
    W(id);
    U(0);
    F([]);
    R("");
    go(0);
  }
  const active = ex.length || idx === 3;
  const percent = total ? Math.min(100, Math.round((100 * done) / total)) : 0;
  return (
    <div
      className="shell"
      style={{ "--red": brand.accent } as React.CSSProperties}
    >
      <aside>
        {logo}
        <a href="/" className="consult-back">Tecno Saúde ↗</a>
        {nav}
        <footer>
          {local ? "Modo local · neste navegador" : me.role}
          <br />
          {me.label}
          {!local && (
            <button
              onClick={() =>
                run(async () => {
                  await db!.auth.signOut();
                  location.reload();
                })
              }
            >
              <LogOut /> Sair
            </button>
          )}
        </footer>
      </aside>
      <main>
        <header>
          <div>
            {logo}
            <span>{local ? "Local" : me.role}</span>
            {!local && (
              <Btn
                title="Sair"
                on={() =>
                  run(async () => {
                    await db!.auth.signOut();
                    location.reload();
                  })
                }
              >
                <LogOut />
              </Btn>
            )}
          </div>
          <div className="row">
            <Btn title="Semana anterior" on={() => D(shift(day, -7))}>
              <ChevronLeft />
            </Btn>
            <input
              aria-label="Data"
              type="date"
              value={day}
              onChange={(e) => e.target.value && D(e.target.value)}
            />
            <Btn title="Próxima semana" on={() => D(shift(day, 7))}>
              <ChevronRight />
            </Btn>
            <button onClick={() => D(date())}>Hoje</button>
          </div>
        </header>
        {manager && store.profiles.length > 1 && (
          <select
            aria-label="Perfil ativo"
            value={who}
            onChange={(e) => changeUser(e.target.value)}
          >
            {store.profiles.map((x: Obj) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        )}
        <div className="eyebrow">
          {days[idx]} ·{" "}
          {new Date(day + "T12:00").toLocaleDateString("pt-BR", {
            day: "numeric",
            month: "long",
          })}{" "}
          · {name}
        </div>
        <h1>{tab === 0 ? "Olá, " + (activeRequest?.intake?.nome||name).split(" ")[0] + "." : labels[tab]}</h1>
        {activeRequest&&<div className="consult-status"><b>{planNames[activeRequest.plan]}</b> · {statusNames[activeRequest.status]}</div>}
        {tab < 4 && calendar}
        {tab === 0 && (
          <>
            {canTrain&&<div
              className="hero"
              style={{
                backgroundImage:
                  brand.image === "/gym.jpg" && location.protocol === "file:"
                    ? undefined
                    : 'linear-gradient(90deg,#100c0f 0%,#160a0dbb 47%,#61060a40),url("' +
                      brand.image +
                      '")',
              }}
            >
              <div className="eyebrow">{brand.title}</div>
              <h2>{d.groups[idx]}</h2>
              <p>
                {ex.length
                  ? ex.length +
                    " exercícios • " +
                    total +
                    " séries • " +
                    percent +
                    "% concluído"
                  : idx === 3
                    ? d.cardio
                    : "Sem treino definido para este dia."}
              </p>
              <button className="primary" onClick={() => {if(active&&!hist.finished&&!hist.startedAt)daily("history",{...hist,startedAt:Date.now()});go(1)}}>
                <Play fill="currentColor" />
                {hist.finished
                  ? "Rever treino"
                  : done
                    ? "Continuar treino"
                    : active
                      ? "Iniciar treino"
                      : "Abrir ficha"}
              </button>
            </div>}
            <div className="stats">
              {[
                [
                  Dumbbell,
                  "Treinos na semana",
                  freq + " / " + new Set(d.ex.map((x: Obj) => x.day)).size,
                  1,
                ],
                [Activity, "Séries do dia", done + " / " + total, 1],
                [Flame, "Calorias registradas", amount("kcal") + " kcal", 2],
                [Droplets, "Água", water + " ml", 2],
              ].filter(([, , ,t])=>t===1?canTrain:canDiet).map(([Icon, label, v, t]: any) => (
                <button key={label} onClick={() => go(t)}>
                  <Icon />
                  <small>{label}</small>
                  <strong>{v}</strong>
                </button>
              ))}
            </div>
            <div className="cols">
              <div>
                {canDiet&&nutritionSummary}
                {canDiet&&menu}
                {canDiet&&drink}
              </div>
              <div>
                {canTrain&&<><section className="next-workout"><h3><Dumbbell/> Próximos exercícios</h3>{ex.length?ex.slice(0,4).map((x,i)=><article key={x.id} className="row"><span className="exercise-num">{String(i+1).padStart(2,"0")}</span><div className="grow"><b>{x.name}</b><small>{x.sets} séries · {x.reps} reps</small></div><button onClick={()=>go(1)} aria-label={"Abrir "+x.name}><ArrowUpRight/></button></article>):<p>Sem exercícios na ficha deste dia.</p>}<button onClick={()=>go(1)}>Abrir ficha completa</button></section>
                <section><h3>Volume na semana <small>{fmt(week.reduce((n,k)=>n+volume(d.history[k]||{}),0))} kg</small></h3>{chart(week.map(k=>({k,v:volume(d.history[k]||{})})),"kg")}</section>
                {performance}</>}
                <section>
                  <h3>Perfil</h3>
                  <p>{d.bio}</p>
                  <p>{d.info}</p>
                  <p>{goals.note}</p>
                  {manager&&<button onClick={target}>Editar metas</button>}
                </section>
              </div>
            </div>
          </>
        )}
        {tab === 1 && canTrain && (
          <>
            <section>
              <h3>
                <Dumbbell />
                {d.groups[idx]}
                <small>
                  {done}/{total} séries
                </small>
              </h3>
              {bar(done, total)}
              <div className="row"><span>Volume registrado</span><b>{fmt(dayVolume)} kg</b></div>
              <div className="row">{hist.startedAt?<small>Início: {new Date(hist.startedAt).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}{hist.endedAt?" · "+Math.max(0,Math.round((hist.endedAt-hist.startedAt)/60000))+" min":""}</small>:<button onClick={()=>daily("history",{...hist,startedAt:Date.now()})}><Play/> Iniciar sessão</button>}</div>
              {idx === 3 && <p>{d.cardio || "Descanso ativo"}</p>}
              {manager&&<div className="row">
                <button onClick={() => exercise()}>
                  <Plus /> Exercício
                </button>
                <button onClick={()=>dialog("Biblioteca de exercícios",<div className="food-results">{d.ex.filter((x:Obj,i:number,a:Obj[])=>a.findIndex(y=>y.name===x.name)===i).map((x:Obj)=><button key={x.id} className="food-result" onClick={()=>exercise({...x,id:undefined,day:idx})}><span><b>{x.name}</b><small>{d.groups[x.day]} · {x.sets} séries</small></span><Plus/></button>)}</div>)}>Biblioteca</button>
                <button onClick={()=>edit("Duplicar ficha",{day:["Destino",days]}, {day:(idx+1)%7},v=>{const dest=Number(v.day);if(dest===idx){E("Escolha um dia diferente.");return;}update({ex:[...d.ex,...ex.map(x=>({...x,id:uid(),day:dest}))],groups:d.groups.map((g:string,i:number)=>i===dest?d.groups[idx]:g)})})}>Duplicar ficha</button>
                <button
                  onClick={() =>
                    edit(
                      "Grupo muscular",
                      { group: "Nome do treino" },
                      { group: d.groups[idx] },
                      (v) =>
                        update({
                          groups: d.groups.map((g: string, i: number) =>
                            i === idx ? v.group : g,
                          ),
                        }),
                    )
                  }
                >
                  Editar grupo
                </button>
              </div>}
              <p>
                Instruções complementares. Descanso inicial de 60 s, ajustável
                na edição.
              </p>
            </section>
            {ex.map((x) => (
              <section key={x.id}>
                <h3>
                  {x.name}
                  <small>{x.intensity}</small>
                </h3>
                <p>{x.tip}</p>
                {typeof x.demo==="string"&&/^https:\/\/[^\s]+$/.test(x.demo)&&<a className="demo-link" href={x.demo} target="_blank" rel="noreferrer">Ver demonstração autorizada</a>}
                <div className="row">
                  <b>
                    {x.sets} × {x.reps} · {x.kg || "—"}{" "}
                    {Number(x.kg) ? "kg" : ""}
                  </b>
                  <button onClick={() => U(Date.now() + x.rest * 1000)}>
                    <Timer />
                    {x.rest}s
                  </button>
                </div>
                <div className="sets">
                  {Array.from({ length: x.sets }, (_, i) => {
                    const id = x.id + ":" + i,
                      o = hist[id];
                    return (
                      <button
                        key={id}
                        className={o ? "ok" : ""}
                        onClick={() =>
                          edit(
                            "Série " + (i + 1) + " · " + x.name,
                            {
                              reps: ["Repetições", 1, 1000, 1],
                              kg: ["Carga em kg (opcional)", 0, 5000],
                              rpe: ["Esforço percebido, 1–10 (opcional)", 1, 10, 1],
                              note: "Observações (opcional)",
                            },
                            o || {
                              reps:
                                parseInt(x.reps.split(",")[i] || x.reps) || "",
                              kg: Number(x.kg) || "",
                            },
                            (v) => {
                              daily("history", {
                                ...hist,
                                [id]: { ...v, name: x.name },
                              });
                              if (x.rest) U(Date.now() + x.rest * 1000);
                            },
                          )
                        }
                      >
                        {o ? (
                          <>
                            <Check />
                            {o.reps} × {o.kg || "—"} kg
                          </>
                        ) : (
                          "Série " + (i + 1)
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="row">
                  <small>Recorde · {best(x) || "—"} kg · Última série anterior: {(()=>{const e=entries.find(a=>a.date<day&&a.id.split(":")[0]===x.id) as Obj|undefined;return e?e.reps+" × "+(e.kg??"—")+" kg":"—"})()}</small>
                  {controls("ex", x, () => exercise(x))}
                </div>
                {Object.keys(hist).some((k) => k.startsWith(x.id + ":")) && (
                  <button
                    onClick={() => {
                      const v = { ...hist };
                      delete v[
                        Object.keys(v)
                          .filter((k) => k.startsWith(x.id + ":"))
                          .pop()!
                      ];
                      daily("history", { ...v, finished: false });
                    }}
                  >
                    Desfazer última série
                  </button>
                )}
              </section>
            ))}
            {!!active && (
              <button
                className="primary"
                onClick={() => {
                  if (
                    !hist.finished &&
                    done < total &&
                    !confirm("Encerrar com séries pendentes?")
                  )
                    return;
                  daily("history", {
                    ...hist,
                    finished: !hist.finished,
                    strength: !!ex.length,
                    endedAt: hist.finished ? null : Date.now(),
                  });
                }}
              >
                {hist.finished ? "Reabrir treino" : "Encerrar sessão"}
              </button>
            )}
            <section>
              <h3>Progressão original</h3>
              {d.cycle.map((v: string, i: number) => (
                <p key={i}>
                  {i < 4 ? "Semana " + (i + 1) + " · " : ""}
                  {v}
                </p>
              ))}
              <p>
                Os aumentos do plano são opcionais. Confirme os ajustes com o
                profissional.
              </p>
            </section>
            <section>
              <h3>Histórico de sessões</h3>
              {history.map((k) => (
                <details key={k}>
                  <summary>
                    {k} · {count(d.history[k])} séries{" "}
                    {d.history[k].finished ? "· Finalizado" : ""} · {fmt(volume(d.history[k]))} kg
                  </summary>
                  {entries
                    .filter((a) => a.date === k)
                    .map((a: any) => (
                      <p key={a.id}>
                        {a.name} · {a.reps} repetições · {a.kg ?? "—"} kg {a.rpe?" · RPE "+a.rpe:""} {a.note?" · "+a.note:""}
                      </p>
                    ))}
                  <button onClick={() => D(k)}>Abrir dia</button>
                </details>
              ))}
            </section>
          </>
        )}
        {tab === 2 && canDiet && (
          <div className="cols nutrition-layout"><div>{nutritionSummary}{drink}{menu}<section><h3>Outros nutrientes</h3>{nutrients.slice(4).map(k=><div key={k} className="row"><span>{k}</span><b>{amount(k)}</b></div>)}<p>Dados ausentes são marcados como —.</p><button onClick={()=>food()}>Registro manual</button></section></div><div>{diary}</div></div>
        )}
        {tab === 3 && (
          <div className="cols">
            <div>
              <section>
                <h3>Medidas corporais</h3>
                <select value={metric} onChange={(e) => A(e.target.value)}>
                  {measures.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                {pickPeriod}
                {chart(
                  dataPoints.map((k) => ({ k, v: d.metrics[k][metric] })),
                  metric === measures[0] ? "kg" : "cm",
                )}
                <p>{d.info}</p>
                <p>Meta de peso · {goals[measures[0]] || "—"} kg</p>
                <div className="row">
                  <button
                    className="primary"
                    onClick={() =>
                      edit(
                        "Medidas de " + day,
                        numbers(measures),
                        d.metrics[day] || {},
                        (v) => daily("metrics", v),
                      )
                    }
                  >
                    Registrar medidas
                  </button>
                  {manager&&<button onClick={target}>Metas</button>}
                </div>
                {Object.keys(d.metrics)
                  .sort()
                  .reverse()
                  .map((k) => (
                    <details key={k}>
                      <summary>{k}</summary>
                      {measures.map((m) => (
                        <p key={m}>
                          {m} · {d.metrics[k][m] || "—"}
                        </p>
                      ))}
                    </details>
                  ))}
              </section>
              {canTrain&&performance}
            </div>
            <section>
              <h3>
                <Camera /> Fotos de progresso
              </h3>
              {who !== store.uid ? (
                <p>Disponíveis apenas para o próprio aluno.</p>
              ) : (
                <>
                  <p>
                    {local
                      ? "Armazenadas neste navegador. Use um dispositivo pessoal."
                      : "Visíveis apenas na sua conta."}
                  </p>
                  <input
                    type="file"
                    aria-label="Adicionar foto"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) run(() => upload(f));
                      e.target.value = "";
                    }}
                  />
                  <div className="photos">
                    {photoList.map(({ path, src }) => (
                      <figure key={path}>
                        <img alt="Progresso" src={String(src)} />
                        {path.split("/")[1].slice(0, 10)}
                        <button
                          onClick={() =>
                            run(async () => {
                              if (!confirm("Excluir foto?")) return;
                              if (local) {
                                const imgs = { ...store.images[who] };
                                delete imgs[path];
                                await commit({
                                  ...store,
                                  images: { ...store.images, [who]: imgs },
                                });
                              } else {
                                const res = await db!.storage
                                  .from("ritmo-private")
                                  .remove([path]);
                                if (res.error) throw res.error;
                                S({ ...store });
                              }
                            })
                          }
                        >
                          Excluir
                        </button>
                      </figure>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
        {tab === 4 && manager && (
          <div className="cols">
            <div>
              <section>
                <h3>Alunos e equipe</h3>
                <p>
                  Abra um perfil para editar a ficha e as refeições nas abas
                  correspondentes.
                </p>
                {store.profiles.map((m: Obj) => (
                  <article key={m.id}>
                    <b>{store.consultations?.find((c:Obj)=>c.student_id===m.id)?.intake?.nome||m.label}</b>
                    {store.consultations?.filter((c:Obj)=>c.student_id===m.id).map((c:Obj)=><div key={c.student_id}><RequestDetails request={c}/>{admin&&<label>Estado da consultoria<select value={c.status} onChange={e=>{const status=e.target.value;if(status==="active"&&!confirm("Confirma a contratação e a publicação do plano para este aluno?"))return;run(async()=>{const r=await db!.from("consultations").update({status}).eq("student_id",c.student_id).select().single();if(r.error)throw r.error;await commit({...store,consultations:store.consultations.map((x:Obj)=>x.student_id===c.student_id?r.data:x)})})}}>{Object.entries(statusNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}</div>)}
                    <button onClick={() => changeUser(m.id)}>
                      Abrir perfil
                    </button>
                    {admin && m.id !== me.id && (
                      <>
                        <select
                          aria-label="Permissão"
                          value={m.role}
                          onChange={(e) => {
                            if (confirm("Alterar permissão desta conta?"))
                              manage(m, { role: e.target.value });
                          }}
                        >
                          {["aluno", "profissional", "admin"].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Profissional"
                          value={m.coach || ""}
                          onChange={(e) =>
                            manage(m, { coach: e.target.value || null })
                          }
                        >
                          <option value="">Sem profissional</option>
                          {store.profiles
                            .filter((a: Obj) => a.role === "profissional")
                            .map((a: Obj) => (
                              <option key={a.id} value={a.id}>
                                {a.label}
                              </option>
                            ))}
                        </select>
                        {local && (
                          <button
                            onClick={() => {
                              if (
                                confirm("Remover perfil local e registros?")
                              ) {
                                W(me.id);
                                const images = { ...store.images };
                                delete images[m.id];
                                run(() =>
                                  commit({
                                    ...store,
                                    images,
                                    docs: store.docs.filter(
                                      (a: Obj) => a.id !== m.id,
                                    ),
                                    profiles: store.profiles.filter(
                                      (a: Obj) => a.id !== m.id,
                                    ),
                                  }),
                                );
                              }
                            }}
                          >
                            Remover
                          </button>
                        )}
                      </>
                    )}
                  </article>
                ))}
                {local ? (
                  <button
                    onClick={() =>
                      edit("Novo perfil", { label: "Nome" }, {}, (v) => {
                        const id = uid();
                        run(() =>
                          commit({
                            ...store,
                            profiles: [
                              ...store.profiles,
                              { id, label: v.label, role: "aluno" },
                            ],
                            docs: [
                              ...store.docs,
                              { id, data: { name: v.label }, rev: 0 },
                            ],
                          }),
                        );
                      })
                    }
                  >
                    Cadastrar aluno
                  </button>
                ) : (
                  <p>
                    Novas contas aparecem após cadastro. Exclusão de contas pelo
                    Supabase Auth.
                  </p>
                )}
              </section>
            </div>
            <div>
              <section>
                <h3>Perfil ativo · {name}</h3>
                {local&&<button onClick={()=>{const blob=new Blob([JSON.stringify(store)],{type:"application/json"});const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="ritmo-backup-privado.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}}>Exportar backup local privado</button>}
                <button
                  onClick={() =>
                    edit(
                      "Editar perfil",
                      {
                        name: "Nome",
                        bio: "Perfil (opcional)",
                        info: "Observações (opcional)",
                      },
                      d,
                      update,
                    )
                  }
                >
                  Editar dados
                </button>

              </section>
              <section><h3>Catálogo de alimentos do perfil</h3><p>{foodCatalog.length} alimentos USDA integrados. Itens personalizados exigem uma fonte informada.</p>{d.customFoods.map((f:Food)=><article key={f.id}><b>{f.name}</b><small>{f.source} · {f.description}</small><button onClick={()=>customFood(f)}>Editar</button><button onClick={()=>{if(confirm("Excluir alimento do catálogo?"))update({customFoods:d.customFoods.filter((x:Food)=>x.id!==f.id)})}}>Excluir</button></article>)}<button onClick={()=>customFood()}>Adicionar alimento personalizado</button></section>
              {admin && (
                <section>
                  <h3>Identidade e configurações</h3>
                  <Form
                    spec={{
                      name: "Marca",
                      title: "Título da capa",
                      accent: ["Cor principal", "color"],
                      image: "Imagem de capa (HTTPS ou /gym.jpg)",
                      step: ["Água por toque (ml)", 1, 2000, 1],
                    }}
                    initial={brand}
                    save={(v) =>
                      run(async () => {
                        if (
                          v.image !== "/gym.jpg" &&
                          !/^https:\/\/[^"()\s]+$/.test(v.image)
                        )
                          throw Error("Use uma URL HTTPS válida.");
                        if (!local) {
                          const res = await db!
                            .from("branding")
                            .update({ data: v })
                            .eq("id", 1)
                            .select()
                            .single();
                          if (res.error) throw res.error;
                        }
                        await commit({ ...store, brand: v });
                      })
                    }
                  />
                </section>
              )}
            </div>
          </div>
        )}
      </main>
      {until > 0 && (
        <div className="timer">
          <Timer /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}{" "}
          <button onClick={() => U(until + 15000)}>+15s</button>
          <button onClick={() => U(0)}>Parar</button>
        </div>
      )}
      {modal && (
        <div
          className="shade"
          onKeyDown={(e) => {
            if (e.key === "Escape") M(null);
          }}
        >
          <section role="dialog" aria-modal="true" aria-label={modal.title}>
            <h3>
              {modal.title}
              <Btn title="Fechar" on={() => M(null)}>
                <X />
              </Btn>
            </h3>
            {modal.body}
          </section>
        </div>
      )}
      {busy && (
        <div className="busy" role="status">
          Salvando…
        </div>
      )}
      {err && (
        <div className="error" role="alert">
          {err}
          <button onClick={() => E("")}>Fechar</button>
        </div>
      )}
    </div>
  );
}
