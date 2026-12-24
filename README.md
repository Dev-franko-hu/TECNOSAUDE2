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
