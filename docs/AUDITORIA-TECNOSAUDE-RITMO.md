# Auditoria e melhoria — TecnoSaúde + RITMO
24/12/2026 — ambiente de integração, sem promover para produção.

## Escopo e preservação
Referência de restauração: commit 342fc5317cf4eee7923bd573764cceaed63f885a. Base: TECNOSAUDE2, branch integracao-ritmo-consultoria. A vitrine continua compatível com GitHub Pages; o portal usa Next.js e Neon. Mantidos preços R$95, R$95 e R$180, número de WhatsApp, arquivos e conteúdo de treino, catálogo inicial e registros existentes. As migrations 003/004 são incrementais (nenhum DELETE, DROP TABLE ou atualização dos registros reais); aplicadas apenas na branch Neon tecno-ritmo-preview. A produção segue bloqueada para o RITMO até revisão e configuração separada. Não houve cobrança nem mensagem real. Os registros fictícios de autenticação permanecem na prévia, para posterior limpeza autorizada.

## Referências e decisões originais
- [Hevy](https://www.hevyapp.com/features/): rotinas, registro de séries, descanso, histórico, desempenho; aproveitar a prioridade do registro rápido e seleção por grupo muscular. Não reproduzir interface, exercícios ilustrados ou marca.
- [MyFitnessPal](https://www.myfitnesspal.com/): diário, metas, busca, alimentos e receitas; priorizar porções, macros identificados e dados ausentes explícitos. Catálogo inicial com 21 alimentos e busca USDA opcional; não foi ampliado com dados não verificados.
- [Trainerize](https://www.trainerize.com/online-fitness-coaching-software/): entrega de programas, evolução e gestão do acompanhamento. Usar fluxo de pedido privado, profissional vinculado, preparação, liberação e suspensão. Sem automatizar prescrição ou pagamento.
- A vitrine já apresentava identidade visual própria em preto/vermelho/branco; preservada. Melhorias no portal seguem essa linguagem. Sem provas sociais ou credenciais inventadas.

## Correções e funcionalidades
| Prioridade | Achado | Alteração |
|---|---|---|
| Crítica | Isolamento dependia somente do servidor | RLS em membros, diário, consultoria, marca e fotos; role NOLOGIN restrita, transações por identidade autenticada e autorização independente de campos de prescrição |
| Crítica | Inicialização do diário pendente bloqueada na RLS | Função restrita inicializa apenas o diário próprio sem permitir sua leitura antes da liberação |
| Alta | Anamnese recebia campos arbitrários; consentimento insuficientemente verificável | Validação centralizada, campos por plano, limites, versão de consentimento, tamanho efetivo do corpo e rejeição de extras |
| Alta | Mensagem comercial expunha UUID interno | Removido identificador; preservada separação comercial/clínica |
| Alta | Busca de alimentos não verificava acesso ao plano e valores negativos | Verificação de sessão/plano e filtro de valores inválidos; deduplicação e macros rotulados |
| Média | Jornada fragmentada | Link do resumo comercial para RITMO com apenas código de plano; preço e WhatsApp preservados |
| Média | Cadastro de exercícios trabalhoso | Biblioteca inicial de 26 exercícios, busca, filtros de grupo/equipamento e modelos editáveis; sem demonstrações não autorizadas |
| Média | Gestão de alunos pouco prática | Pesquisa e filtros de situação; contadores |
| Média | Estado antigo após sessão encerrada; carga zero incorreta | Limpeza de estado e tratamento de zero; ajustes responsivos |

## Testes executados
- DOM simulado das duas vitrines: três planos, navegação, validação, retorno, aceite, link WhatsApp sem envio real, nenhum dado comercial armazenado: aprovado.
- Nutrição: 21 alimentos, fontes, porções, conversão, dados ausentes e zeros reais: aprovado.
- Anamnese: consentimento, limites, tipos, campos e plano: aprovado.
- PGlite descartável, cinco perfis fictícios: aluno isolado, alteração de prescrição recusada, profissional vinculado, admin, aluno pendente, foto de terceiros recusada, ausência de identidade e inicialização repetida: aprovado.
- Neon real de prévia: migrations aplicadas; role restrita confirmada. Cadastro e login HTTP retornaram sucesso, sessão Secure exigiu simulação de cookies; identificada falha RLS na inicialização do diário, corrigida em 004. O reteste SQL no Neon confirmou duas inicializações consecutivas e zero diários visíveis ao aluno pendente; reteste HTTP bem-sucedido: cadastro 200, login 200, painel 200, um perfil próprio e zero diários visíveis. Os POSTs locais foram rejeitados por verificação de origem (403); a mutação autenticada ainda precisa de homologação no HTTPS da Vercel. A validação de consentimento e a elevação indevida de função foram verificadas separadamente nos testes unitários e RLS.
- Build e verificação de tipos: npm run build concluído com sucesso após as mudanças.
- Não equivale a certificação de segurança, conformidade ou teste exaustivo. Recuperação de senha, entrega de e-mail, navegação gráfica e comportamento em aparelhos reais, fluxo E2E de CRUD, gráficos, relógio/cronômetro e persistência completa precisam de homologação. Teste visual remoto limitado pelo ambiente de prévia protegido.

## Configuração/pendências
- Vercel Preview: DATABASE_URL e NEON_AUTH_BASE_URL da branch de prévia, segredo privado e confiança no domínio. Não usar URL de produção para teste.
- Antes de promover: backup protegido do banco, verificar migrações 003/004 em produção e credenciais por ambiente; validar RLS, SMTP, recuperação, identidade do primeiro gestor, consentimento e autorização dos profissionais, retenção/exclusão e política contratual. Habilitar RITMO_PRODUCTION_READY só ao final.
- USDA_API_KEY para pesquisa remota; catálogo licenciado de códigos de barras; licenças de demonstrações/imagens; armazenamento privado escalável. Confirmar direitos da fotografia de academia existente. Não inventar informações de alimentos ou clientes.
- Acompanhamento comercial manual; não há pagamentos, cobrança recorrente, webhook ou renovação automática. Integração independente preservada: vitrine sem banco e portal protegido.
