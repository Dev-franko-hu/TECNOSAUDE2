# Tecno Saúde + RITMO
Consultoria fitness com vitrine pública e aplicativo protegido no mesmo domínio. O projeto é Next.js + TypeScript + Tailwind + Neon PostgreSQL.

## Fluxo
1. Na vitrine, o visitante escolhe Treino (R$ 95/mês), Dieta (R$ 95/mês) ou Dieta + Treino (R$ 180/mês), preços preservados do site original.
2. A página /ritmo recebe o plano no link, permite criar conta ou entrar e exibe a ficha protegida. Os dados de saúde opcionais são guardados no Neon PostgreSQL, nunca no localStorage da vitrine nem na mensagem de WhatsApp. O cadastro usa Neon Auth.
3. O gestor acessa /ritmo, Gestão, visualiza a ficha e muda o status para "Plano em preparação" após confirmar a contratação por fora. Vincule um profissional quando necessário.
4. Abra o perfil do aluno e cadastre a ficha em Treinos e/ou Alimentação > Refeições, mais metas e orientações, de acordo com o plano contratado. Use um profissional devidamente habilitado para cada serviço. O sistema não prescreve automaticamente.
5. O gestor seleciona "Plano liberado" após revisar. O banco exige pelo menos um exercício para Treino e uma refeição para Dieta (ambos no combinado). Alunos pendentes não acessam os diários; alunos ativos podem registrar seu progresso sem reescrever a prescrição. "Acesso suspenso" revoga acesso a diário e fotos, preservando dados.
6. Gestão manual da contratação/renovação. Não há gateway, cobrança recorrente, webhook, vencimento automático ou pagamento simulado. Um pedido por conta; trocas/renovações precisam de processo administrativo. O WhatsApp serve para contato, sem informações de saúde no texto.

## Configuração Neon (preview)
- Projeto `shiny-tree-49578507`, organização `org-aged-union-27681714`, branch `tecno-ritmo-preview`. A branch padrão não foi alterada.
- No Neon, habilite Auth antes de aplicar `neon/001_ritmo.sql` e `neon/002_validation.sql` na ordem. A branch preview indicada já recebeu ambas. Não reaplique a 002 se o trigger existir. As migrations Supabase permanecem apenas como referência legada; não as execute no Neon.
- Copie .env.example para .env.local e configure DATABASE_URL (conexão pooled da branch), NEON_AUTH_BASE_URL (URL do Auth da mesma branch), NEON_AUTH_COOKIE_SECRET (gere um segredo aleatório de pelo menos 32 caracteres, por exemplo openssl rand -hex 32). USDA_API_KEY é opcional, exclusivamente servidor. Não publique o arquivo local.
- Execute npm ci, npm run dev; vitrine em /, área protegida em /ritmo. Para publicar na Vercel, importe o repositório, Next.js, raiz ".", adicione as mesmas variáveis de ambiente em Preview antes de uma implantação de produção.
- Cadastre a conta do primeiro gestor, faça login e acesse /ritmo para criar o perfil. Verifique o UUID correto no Auth e eleve SOMENTE esse perfil via SQL Editor: `UPDATE ritmo.members SET role='admin' WHERE id='UUID-REAL-DO-GESTOR';`. Entre novamente.
- Configure domínios confiáveis no Neon Auth; habilite confirmação de e-mail e teste recuperação OTP e entrega de e-mails. O servidor valida sessão, função, vínculo e estado da consultoria em cada operação. Tabelas privadas sem acesso público; não expor DATABASE_URL. Não há políticas RLS nesta versão Neon: o isolamento está nas consultas autenticadas do servidor, e deve ser auditado antes de uso real.
- Fotos privadas em PostgreSQL (até 6 por usuário, cada uma até 3 MiB): Object Storage Neon não está disponível na região São Paulo deste projeto. Monitorar espaço e quota; migrar a armazenamento privado dedicado se necessário.
- Não foram migrados dados de usuários de outro banco; se existentes, exporte com autorização e planeje migração com preservação de vínculos, consentimento e backup antes da promoção para produção. A planilha e o catálogo do projeto não foram removidos.
- Antes de publicar: teste cadastro, recuperação, login, aprovação e suspensão, edição de treino/dieta, isolamento entre dois alunos e profissional, fotos e restauração de backup. Revise LGPD, retenção e acesso de dados pessoais/sensíveis. Pagamento e liberação são manuais. Catálogo USDA inicial, busca remota depende da chave.

## Vitrine comercial TecnoSaúde
A nova vitrine é estática e não depende de Neon, login, coleta de anamnese ou framework para navegação/contratação. A cópia publicada pelo Next está em public/site/index.html e o index.html da raiz usa os mesmos CSS/JS/assets com caminhos relativos para GitHub Pages. Ao editar o template, regenere a raiz com `sed 's#="/site/#="./public/site/#g' public/site/index.html > index.html`. O RITMO continua no Next/Vercel com Neon; o link estático fora da Vercel leva ao domínio configurado em public/site/config.js (só ficará funcional após aprovação e publicação do backend).
- Preços, benefícios, WhatsApp, portal e conteúdo autorizado da equipe/redes/depoimentos são definidos em public/site/config.js.
- Formulário comercial em 3 etapas: plano, identificação mínima/assunto e resumo. Não armazena campos, não coleta telefone redundante, nem envia anamnese. Só gera mensagem ao WhatsApp mediante aceite.
- Profissionais e redes sociais não identificados no material original: os arrays permanecem vazios. Inclua apenas credenciais reais verificadas e depoimentos com autorização. A foto de academia já integrava o projeto; confirmar direitos de distribuição comercial do ativo original antes de publicar. Fontes locais Barlow Condensed e Inter, licenças OFL incluídas.
- Revisar política de privacidade e condições com responsável, incluir identificação jurídica e condições contratuais reais antes da operação comercial. Não há gateway, comprovante, cobrança, promessa de resultado ou confirmação automática.
- A integração Neon precisa de verificação de autenticação, isolamento/auditoria e aprovação. Vercel Preview não é publicação definitiva; não envie a branch principal antes dos testes e configuração de produção.

Teste funcional da vitrine (DOM simulado): npm install --no-save jsdom; node test-vitrine.cjs. Testa os três planos, validação, retorno, aceite e destino WhatsApp simulado. Não substitui inspeção visual e teste em aparelho real.
