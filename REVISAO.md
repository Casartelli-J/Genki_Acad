# Genki — auditoria e alterações

Base: ZIP Genki_Acad e Genki_Planejamento_Atualizado. A revisão trabalha sobre o projeto enviado, não sobre uma implementação nova. A identidade visual do código existente é creme/marrom, tipografia serifada e elementos japoneses; foi preservada mesmo com a referência a verde-floresta/terracota no planejamento.

## Inventário (revisão de código, não homologação)

| # | Tela | Situação original | Alteração |
|---|---|---|---|
| 1 | Home | Institucional SaaS | Preservada, atualizados links e funcionalidades |
| 2 | Modalidades | Redirecionava para Home | Nova tela pública, catálogo por slug opcional |
| 3 | Planos | Redirecionava para Home | Nova tela pública, catálogo ativo por slug |
| 4 | Sobre | Redirecionava para Home | Nova tela institucional e contatos existentes |
| 5 | Login | JWT integrado | Mantido; recuperação automática ainda pendente |
| 6 | Dashboard aluno | Matrícula parcial | Treinos, reservas e plano |
| 7 | Meus treinos | Placeholder | Fichas atribuídas e registro por série |
| 8 | Agenda aluno | Placeholder | Reserva e cancelamento de aulas |
| 9 | Minha evolução | Placeholder | Avaliações, peso e histórico de execução |
| 10 | Minha conta | Consulta parcial | Edição de dados, senha, plano e mensalidades |
| 11 | Dashboard recepção | Placeholder | Indicadores e eventos recentes |
| 12 | Cadastro de alunos | Placeholder | Reutilização da listagem, cadastro direto, edição, vínculo |
| 13 | Matrículas | Placeholder | Contratos/renovações e pagamentos individuais |
| 14 | Controle de acesso | Placeholder | Entrada, saída, motivo de negativa |
| 15 | Dashboard professor | Parcial | Alunos, atribuições, avaliações e aulas |
| 16 | Meus alunos | Listagem parcial | Histórico de treinos, avaliações e acessos restritos |
| 17 | Fichas | Rascunhos sem prescrição | Dias, exercícios, publicação, atribuição, versionamento |
| 18 | Avaliações físicas | Placeholder | Cadastro e histórico de alunos vinculados |
| 19 | Agenda professor | Placeholder | Agendamento de aulas e presença |
| 20 | Dashboard admin | Parcial | Indicadores de alunos, contratos, receita e acessos |
| 21 | Gestão de alunos | Parcial | Cadastro direto, detalhes financeiros, acessos |
| 22 | Funcionários | Convites e cargos | Recepção, ativação/desativação de funcionários |
| 23 | Financeiro | Placeholder | Recebimentos, despesas, estorno e gráfico mensal |
| 24 | Planos e modalidades | Placeholder | Criação, edição e ativação/desativação |
| 25 | Relatórios e auditoria | Placeholder | Exportação CSV e histórico das novas operações |

## API

Preservadas as rotas existentes e acrescentado módulo `src/modules/gym/` (controller + service + PrismaService). As rotas ficam sob `/api/v1/organizations/:organizationId/gym` e requerem JWT e TenantGuard. O serviço valida perfis, identificadores, dados numéricos e relacionamentos no escopo da organização. Escritas novas usam transações serializáveis e auditoria. Foi adicionada migration incremental em vez de reescrever a migration original; o enum Role inclui RECEPTIONIST.

| Método | Caminho relativo | Uso |
|---|---|---|
| POST | /students | Cadastro direto de aluno novo |
| GET/POST/PATCH | /plans, /plans/:id | Gestão de planos da academia |
| GET/POST/PATCH | /modalities, /modalities/:id | Modalidades |
| GET/POST | /contracts | Contratos; recepção exige enrollmentId na consulta |
| GET | /contract-stats | Indicadores operacionais sem valores |
| POST | /invoices/:id/pay, /invoices/:id/refund | Registro e estorno lógico |
| GET/POST | /finance, /expenses | Financeiro/admin |
| GET/POST | /access | Histórico e controle |
| GET/POST | /assessments | Avaliações |
| GET/POST | /classes | Agenda |
| POST | /classes/:id/book, /classes/:id/cancel | Reservas |
| PATCH | /bookings/:id | Presença |
| GET | /audit | Auditoria das operações novas |
| PATCH | /employees/:id | Situação de funcionário |
| PATCH/POST | /profile, /password | Dados próprios e senha |
| POST | /versions/:id/days | Adicionar dia |
| POST/DELETE | /versions/:id/days/:day/exercises[/:exercise] | Prescrição em rascunho |
| POST | /versions/:id/publish, /versions/:id/assign | Publicar e atribuir |
| GET/POST | /assignments, /assignments/:id/execute | Histórico e execução |

`GET /api/v1/public/organizations/:slug/catalog` retorna somente nome, planos e modalidades ativos. O interesse é encaminhado pelo fluxo existente de WhatsApp/e-mail (contatos precisam ser confirmados pelo projeto).

## Decisões e limites

- Planos de academia são separados da assinatura do SaaS (`SubscriptionPlan`/`Subscription`). O fluxo implementado cria uma cobrança por contrato/período e registra pagamento presencial. Não há cobrança automática/parcelada recorrente nem integração bancária real. Renovação cria novo período sem sobreposição. Cancelamento de contratos ainda não tem operação própria na UI/API.
- Entrada exige vínculo ativo, contrato vigente e pagamento registrado não estornado. Saída exige entrada anterior. Datas de contrato usam referência UTC; antes do deploy, definir timezone oficial por unidade.
- Recepção não acessa `/finance`, despesas, auditoria, preços editáveis ou avaliações físicas. Alunos e professores consultam dados próprios/vinculados. Administração não consulta avaliações ou fichas pela área administrativa. Perfis simultâneos acumulam permissões; validar cenários de múltiplos cargos no E2E.
- Fichas publicadas são imutáveis; ajuste por nova versão. Adição/remoção de exercícios no rascunho e nova atribuição implementadas; edição direta dos parâmetros de exercício pode ser feita removendo e inserindo novamente. Não há encerramento de atribuição por botão nesta revisão.
- Avaliação inicial: peso, altura, cintura, observações, IMC calculado. Medidas adicionais, agendamento específico de avaliação e encaminhamento pela recepção precisam ser complementados. A API permite reserva pela recepção, mas não existe uma tela dedicada para isso ainda.
- Auditoria cobre escritas do módulo novo. Os endpoints legados ainda não possuem registro integral de todas as ações; não apresentar como auditoria completa. Consultas de acesso e auditoria mostram até 200 e 500 registros recentes, respectivamente; relatórios completos paginados são trabalho adicional.
- A recuperação de senha por e-mail não foi implementada: depende de serviço de e-mail e tokens de recuperação. Alteração de senha autenticada implementada com revogação de sessões. A área personal adicional já existente não faz parte das 25 páginas e permanece com carteira profissional, taxas/cobranças e envio de documentos parciais; não inventei regras comerciais ou regulatórias. O modo de demonstração local e a prévia de recepção foram removidos na revisão de sessão.
- O modelo de permissões usa cargos (OWNER mantém controle de cargos elevados), não permissões personalizadas por usuário. Dados de saúde devem passar por revisão de LGPD e segurança antes de uso real.
- Sem deploy, sem alteração do ZIP original, sem dados pessoais fictícios gravados no banco. Não copie `.env` ou arquivos gerados para GitHub. A chave JWT deve ser gerada localmente.

## Validação da revisão full stack anterior

Para a validação incremental de sessão e navegação, consulte `ALTERACOES_SESSAO.md`.

- Geração do Prisma Client a partir do schema atualizado: sucesso (geração via CLI/WASM; engine nativo Linux indisponível).
- TypeScript: `tsc --noEmit --incremental false` sem erros.
- NestJS: `nest build` retornou 0.
- Todos os arquivos JS/JSX analisados pelo parser Babel sem erro de sintaxe.
- Testes Jest: specs de injeção dos usuários corrigidos e novos testes de escopo/perfil escritos; execução bloqueada por ausência de `@unrs/resolver-binding-linux-x64-gnu` e rede indisponível para instalar.
- Vite build: bloqueado por ausência de `@rollup/rollup-linux-x64-gnu` nas dependências Windows incluídas no ZIP; não houve teste visual ou E2E.
- Migration: escrita incremental revisada estaticamente, não aplicada contra PostgreSQL real (servidor não disponível). É obrigatória a validação local antes de homologar.

## Checklist de homologação local

- [ ] Backup e migration em banco de testes; criar usuário e organização; login/refresh/logout.
- [ ] Criar 4 perfis; conferir menus e impedir acesso cruzado a rotas; usuário de organização B não pode ler/modificar registros de A, inclusive passando IDs de A.
- [ ] Cadastro de aluno novo, convite de conta existente, vínculo com professor e consulta somente dos vinculados.
- [ ] Criar plano/modalidade; matrícula, cobrança, pagamento, entrada, saída, estorno e negativa de acesso.
- [ ] Professor criar exercício e ficha, adicionar dia e exercício REPS/TIME/DISTANCE, publicar, atribuir, criar nova versão.
- [ ] Aluno registrar séries/cargas, verificar histórico; tentar alterar prescrição de outro usuário (deve negar).
- [ ] Avaliação e agenda; reserva/cancelamento; concorrência de reservas para última vaga; presença pelo professor correto.
- [ ] Administração consultar financeiro/CSV; recepção não pode acessar faturamento geral; professor não pode consultar mensalidades.
- [ ] Aluno editar conta e alterar senha; sessões antigas revogadas.
- [ ] Testar interfaces em desktop e celular, erros de rede, listas vazias, botão voltar e estados de carregamento.
