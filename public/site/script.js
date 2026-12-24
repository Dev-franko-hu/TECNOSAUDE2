(() => {
  "use strict";
  const config = window.TECNO;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const money = x => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:0,minimumFractionDigits:0}).format(x);
  const node = (tag, text, cls) => { const e=document.createElement(tag); if(text!=null)e.textContent=text;if(cls)e.className=cls;return e; };
  const link = (text,url,cls) => { const a=node("a",text,cls);a.href=url;return a; };
  const whatsapp = text => "https://wa.me/"+config.whatsapp+(text?"?text="+encodeURIComponent(text):"");
  const hostedPortal = location.hostname==="localhost"||location.hostname==="127.0.0.1"||location.hostname.endsWith(".vercel.app") ? "/ritmo" : config.portal;
  $$("[data-portal]").forEach(a => a.href=hostedPortal);
  $$("[data-whatsapp]").forEach(a => {a.href=whatsapp();a.target="_blank";a.rel="noopener noreferrer";});
  const menu=$(".menu"),nav=$("#navigation");
  function toggleMenu(open){menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Fechar menu":"Abrir menu");nav.classList.toggle("open",open);}
  menu.addEventListener("click",()=>toggleMenu(menu.getAttribute("aria-expanded")!=="true"));
  nav.addEventListener("click",e=>{if(e.target.closest("a"))toggleMenu(false);});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){toggleMenu(false);menu.focus();}});
  const cardContainer=$("#plan-cards"),opts=$("#plan-options");
  for(const p of config.plans){
    const card=node("article",null,"plan"+(p.id==="completo"?" featured":""));
    const top=node("div",null,"plan-top");top.append(node("span","CONSULTORIA MENSAL"));if(p.id==="completo")top.append(node("span","MELHOR CUSTO-BENEFÍCIO","badge"));
    const price=node("p",money(p.price),"plan-price");price.append(node("small","/mês"));
    const benefits=node("ul",null,"benefits");p.benefits.forEach(b=>benefits.append(node("li",b)));
    card.append(top,node("h3",p.name),price,node("p",p.desc,"plan-desc"),benefits);
    if(p.id==="completo")card.append(node("p","Economize "+money(config.plans[0].price+config.plans[1].price-p.price)+"/mês","saving"));
    const btn=link("Quero esse plano ↗","#contratar","btn "+(p.id==="completo"?"primary":"outline"));btn.dataset.plan=p.id;card.append(btn);cardContainer.append(card);
    const radio=node("input");radio.type="radio";radio.name="plan";radio.value=p.id;radio.required=true;const label=node("label",null,"radio-option");label.append(radio,node("span",p.name),node("strong",money(p.price)+"/mês"));opts.append(label);
  }
  let step=1,selected=null;
  const form=$("#contract-form"),name=$("#name"),interest=$("#interest"),agreed=$("#agreed"),err=$("#form-error"),next=$("#next"),back=$("#back");
  const labels=["Escolha do plano","Seus dados","Resumo"];
  function clearError(){err.hidden=true;err.textContent="";$$("[aria-invalid=true]").forEach(e=>e.removeAttribute("aria-invalid"));}
  function fail(message,field){err.textContent=message;err.hidden=false;if(field){field.setAttribute("aria-invalid","true");field.focus();}}
  function updateInterest(){
    interest.replaceChildren(node("option","Selecione uma opção"));interest.options[0].value="";
    for(const q of selected.questions){const o=node("option",q);o.value=q;interest.append(o);}
  }
  function choose(id){
    const p=config.plans.find(q=>q.id===id);if(!p)return;
    if(selected?.id!==p.id){selected=p;updateInterest();agreed.checked=false;}
    const radio=opts.querySelector('input[value="'+p.id+'"]');radio.checked=true;
  }
  function summary(){
    const dl=$("#summary");dl.replaceChildren();$("#continue-portal").href=hostedPortal+"?plano="+encodeURIComponent(selected.id);
    for(const [label,value] of [["Plano",selected.name],["Valor",money(selected.price)+"/mês"],["Nome",name.value.trim()],["Assunto",interest.value]]){const row=node("div");row.append(node("dt",label),node("dd",value));dl.append(row);}
  }
  function show(n,focus=true){
    step=n;clearError();$$("[data-step]").forEach(el=>{el.hidden=Number(el.dataset.step)!==n;});
    $("#step-counter").textContent="Etapa "+n+" de 3";$("#progress-label").textContent=labels[n-1];$("#progress").setAttribute("aria-valuenow",String(n));$("#progress i").style.width=(n/3*100)+"%";
    back.hidden=n===1;next.textContent=n===3?"Iniciar atendimento no WhatsApp ↗":"Continuar →";if(n===3)summary();if(focus)$('[data-step="'+n+'"] h3').focus({preventScroll:true});
  }
  $$("[data-plan]").forEach(a=>a.addEventListener("click",()=>{choose(a.dataset.plan);show(2);}));
  opts.addEventListener("change",e=>{if(e.target.name==="plan"){choose(e.target.value);clearError();}});
  back.addEventListener("click",()=>show(step-1));
  form.addEventListener("input",clearError);
  form.addEventListener("submit",e=>{
    e.preventDefault();clearError();
    if(step===1){if(!selected)return fail("Escolha um plano antes de continuar.",opts.querySelector("input"));return show(2);}
    if(step===2){const v=name.value.trim();if(v.length<2||v.length>60||!/[\p{L}]/u.test(v))return fail("Informe um nome válido.",name);if(!selected.questions.includes(interest.value))return fail("Selecione o assunto que deseja conversar.",interest);agreed.checked=false;return show(3);}
    if(!agreed.checked)return fail("Confirme o compartilhamento dos dados para continuar.",agreed);
    const message=["Olá! Gostaria de iniciar o atendimento da TecnoSaúde.","Meu nome: "+name.value.trim(),"Plano: "+selected.name+" — "+money(selected.price)+"/mês","Assunto: "+interest.value,"Gostaria de confirmar as condições de contratação."].join("\n");
    window.open(whatsapp(message), "_self");
  });
  // No query parameters, localStorage, cookies, analytics or submissions to a backend.
  function safeExternal(s){try{const u=new URL(s);return u.protocol==="https:"?u.href:null;}catch{return null;}}
  if(config.professionals.length){const section=$("#professionals");section.replaceChildren(node("h3","Conheça a equipe"));for(const p of config.professionals){const a=node("article");a.append(node("h3",p.name),node("p",p.credential),node("p",p.bio));section.append(a);}}
  if(config.testimonials.length){const section=$("#testimonials");section.replaceChildren(node("h3","Relatos autorizados"));for(const t of config.testimonials){const a=node("article");a.append(node("p",t.quote),node("p",t.attribution));section.append(a);}}
  for(const social of config.socials){const url=safeExternal(social.url);if(url){const a=link(social.name,url);a.rel="noopener noreferrer";a.target="_blank";$("#socials").append(a);$("#socials").hidden=false;}}
  function expandLegal(){const details=document.getElementById(location.hash.slice(1));if(details?.tagName==="DETAILS")details.open=true;}
  window.addEventListener("hashchange",expandLegal);expandLegal();
  window.addEventListener("pageshow",e=>{if(e.persisted){form.reset();selected=null;show(1,false);}});
})();
