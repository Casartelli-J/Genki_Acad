# Genki 元気 — Frontend

Frontend React + Vite do sistema Genki. O layout segue o arquivo **Genki — Wireframe.pdf**: marrom, creme, tipografia serifada, traços finos, navegação lateral e caracteres japoneses. A página inicial usa uma ilustração SVG local provisória; substitua por uma foto própria da academia quando disponível. Os textos, planos e contatos sem dados do servidor são identificados como ilustrativos ou a definir.

## Estrutura no repositório

Copie a pasta `frontend/` inteira para a raiz de `Genki_Acad`, ao lado de `src/`, `prisma/` e `package.json` do NestJS. Não substitua esses arquivos do backend. O frontend possui seu próprio `package.json` e suas próprias dependências.

## Executar localmente

Use Node.js 22 ou 24. Com o PostgreSQL configurado e as migrações/client Prisma do backend já preparados, execute na raiz do repositório:

```bash
npm run start:dev
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`. O proxy de desenvolvimento do Vite encaminha `/api/v1` a `http://127.0.0.1:3000`, sem precisar modificar o CORS do backend para o desenvolvimento local. Caso use outra porta, copie `.env.example` para `.env` dentro de `frontend` e altere `GENKI_BACKEND`.

Se o backend ainda não estiver preparado, revise as variáveis de `.env.example` da raiz e configure `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` e `JWT_SECRET`. O projeto usa PostgreSQL no Docker na porta 5433 e o arquivo Prisma `prisma7.config.ts`; a configuração do servidor é independente do frontend.

### Primeiro acesso

Se já possui uma conta, use o login normal. A API atual exige e-mail, não número de matrícula. Caso o banco esteja vazio, crie a primeira conta com `POST /api/v1/users` usando Postman/Insomnia ou curl. O DTO exige `name`, `email` e `password` de 15 a 128 caracteres. Exemplo de corpo (substitua por seus dados e uma senha própria; não versione a senha):

```json
{"name":"Administrador Genki","email":"admin@example.com","password":"SUBSTITUA_POR_SENHA_FORTE"}
```

Entre pelo frontend, abra **Seu espaço**, crie a organização com nome Genki e slug genki (tipo GYM), caso ainda não exista. O backend atribui OWNER à conta que cria a organização. Escolha o ambiente Administração.

### Criar e testar outros perfis

Na administração, use Gestão de alunos > Novo aluno ou Funcionários > Convidar membro. Crie a conta e em seguida envie o convite. Se a conta já existe, use seu UUID. Entre na conta convidada (após sair da conta atual) e aceite o convite em Seu espaço; só então o vínculo de aluno ou professor fica ativo. O proprietário pode adicionar cargos. Não existe cadastro público de alunos no frontend. O backend tem endpoint público de criação de contas, mas o vínculo à academia depende de convite e aceite.

Na área administrativa, abra os detalhes de um aluno e vincule um professor ativo. Na conta do professor, consulte os alunos vinculados e crie exercícios e rascunhos de treino. Para visualizar o layout da recepção sem autenticação e sem dados reais, use `http://localhost:5173/#/preview/recepcao/dashboard` (somente desenvolvimento).

## Inventário das 25 páginas previstas

| # | Página | Situação |
|---|---|---|
| 1 | Home | Implementada, institucional |
| 2 | Modalidades | Implementada, conteúdo estático |
| 3 | Planos | Implementada, conteúdo ilustrativo, sem preço/API |
| 4 | Sobre | Implementada, contatos a definir |
| 5 | Login | Integrada às rotas de autenticação; recuperação pendente |
| 6 | Dashboard aluno | Integração parcial: matrícula |
| 7 | Meus treinos | Estrutura visual, API pendente |
| 8 | Agenda aluno | Estrutura visual, API pendente |
| 9 | Minha evolução | Estrutura visual, API pendente |
| 10 | Minha conta | Consulta integrada; edição/senha/mensalidade pendentes |
| 11 | Dashboard recepção | Estrutura visual; cargo não existe |
| 12 | Cadastro de alunos recepção | Estrutura visual; cargo não existe |
| 13 | Matrículas e renovações | Estrutura visual; cargo e API pendentes |
| 14 | Controle de acesso | Estrutura visual; cargo e API pendentes |
| 15 | Dashboard professor | Integração parcial: alunos e fichas |
| 16 | Meus alunos professor | Listagem, detalhe e edição de objetivo quando autorizado |
| 17 | Fichas de treinamento | Criação e consulta de fichas, edição de rascunhos próprios, nova versão quando permitida; catálogo de exercícios |
| 18 | Avaliações físicas | Estrutura visual, API pendente |
| 19 | Agenda professor | Estrutura visual, API pendente |
| 20 | Dashboard administração | Integração parcial: alunos ativos e vínculos |
| 21 | Gestão de alunos | Lista, busca, CSV, cadastro por convite, edição, status e vínculo de professor |
| 22 | Gestão de funcionários | Lista, convites, adição de cargo pelo proprietário |
| 23 | Gestão financeira | Estrutura visual, API pendente |
| 24 | Planos e modalidades administração | Estrutura visual, API pendente |
| 25 | Relatórios e auditoria | Estrutura visual, API pendente |

Há ainda seleção de organização/perfil, aceitação de convites, detalhes de aluno e prévia de recepção como telas complementares.

## Contratos usados da API

Prefixo `/api/v1`. Nas rotas abaixo, `{org}` é o UUID obtido de `GET /organizations`, nunca um valor fixo. As chamadas autenticadas usam Bearer JWT, renovação por refresh token e encerramento da sessão.

- `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh`, `POST /auth/logout`
- `POST /users`, `GET /organizations`, `POST /organizations`
- `GET/POST /organizations/{org}/memberships`, `POST /organizations/{org}/memberships/{id}/roles`
- `GET /memberships/invitations`, `POST /memberships/{id}/accept`
- `GET /organizations/{org}/students`, `GET /organizations/{org}/students/me`, `GET/PATCH /organizations/{org}/students/{id}`, `PATCH /organizations/{org}/students/{id}/status`
- `GET /organizations/{org}/trainers`, `GET /organizations/{org}/trainers/me/students`
- `GET/POST /organizations/{org}/students/{id}/trainers`, `DELETE /organizations/{org}/students/{id}/trainers/{trainerId}`
- `GET/POST /organizations/{org}/exercises`, `PATCH /organizations/{org}/exercises/{id}`, `PATCH /organizations/{org}/exercises/{id}/status`
- `GET/POST /organizations/{org}/workouts`, `GET /organizations/{org}/workouts/{id}`, `POST /organizations/{org}/workouts/{id}/versions`, `PATCH /organizations/{org}/workouts/{id}/versions/{versionId}`

## Decisões e limites

- Não alterei o backend. Os papéis existentes são OWNER, ADMIN, TRAINER e STUDENT. RECEPTIONIST é apenas a futura chave reservada no frontend; a API precisa definir o papel e suas permissões antes de habilitá-lo.
- A criação de usuários e envio de convite são operações distintas. Se o envio falhar após criar a conta, o modal mantém o ID da conta criada para tentar novamente. Não há matrícula financeira nem confirmação de pagamento por enquanto.
- Não há endpoints para agenda, avaliações, check-in, mensalidades, planos comerciais, auditoria, publicação/atribuição de treino ou edição de dias/exercícios da ficha. Não há recuperação de senha nem atualização de conta do aluno. Não simulei dados reais nem enviei requisições para rotas inexistentes.
- O frontend usa armazenamento de sessão do navegador e, se o usuário marcar manter conectado, localStorage. Para produção, considere cookies HttpOnly/Secure e controles de segurança no backend. Guardas do frontend não substituem autorização do servidor.
- Rotas por hash permitem hospedagem estática sem reescrita de URLs. Em produção, configure `VITE_API_URL` com a URL HTTPS completa da API, incluindo `/api/v1`, ou um proxy de mesma origem. O Nest atual precisa de configuração de CORS adequada se frontend e backend tiverem origens diferentes, além de configuração de bind/porta compatível com a hospedagem. Não houve deploy nem integração externa nesta entrega.
- Verificação: os arquivos JSX/JS passaram pela análise e transpilações sintáticas do TypeScript; o npm install foi bloqueado por erro de DNS EAI_AGAIN neste ambiente. Não foi possível executar o Vite, gerar dist, abrir o navegador ou testar contra PostgreSQL/NestJS. Execute `npm install` e `npm run build` na sua máquina para validar a integração completa. O package-lock do frontend será criado pela instalação; mantenha-o versionado.

## Organização do código

`src/main.jsx`: rotas e inicialização; `auth.jsx`: sessão e organizações; `api.js`: cliente REST; `config.js`: menus e perfis; `components.jsx`: elementos reutilizáveis; `public.jsx`: site público/login; `workspace.jsx`: painéis; `students.jsx`: alunos e membros; `workouts.jsx`: treinos/exercícios; `student-account.jsx`: conta do aluno; `pending.jsx`: módulos pendentes e prévia; `style.css`: tema responsivo.
