import Platform from "../platform";
import {productionReady} from "../lib/production";
export const dynamic = "force-dynamic";
export default function StudentArea(){
  if(!productionReady())return <main className="consultation-gate"><a href="/" className="consult-back">← Voltar à TecnoSaúde</a><div className="eyebrow">TECNO SAÚDE · ÁREA DO ALUNO</div><h1>RITMO</h1><section><h2>Área do aluno em configuração</h2><p>Estamos preparando o acesso seguro ao seu plano. Para contratar ou tirar dúvidas, fale com a equipe pelo WhatsApp oficial.</p><a className="primary contact" href="https://wa.me/5511966205035" target="_blank" rel="noreferrer">Falar com a equipe</a></section></main>;
  return <Platform seed={null}/>;
}
