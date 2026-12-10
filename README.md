# Genki — revisão full stack

Projeto original mantido: NestJS + Prisma 7 + PostgreSQL, React + Vite, JWT, isolamento por organização e fichas versionadas. A revisão implementa o núcleo funcional das 25 páginas do planejamento. Leia `REVISAO.md` para conferir as ressalvas e testes pendentes.

## Instalação no Windows (PowerShell)

Use Node 22.12+ ou 24 e Docker Desktop com o engine iniciado. Trabalhe em uma cópia ou branch separada. Se já tiver banco de dados, faça backup antes de aplicar a nova migration; não execute `prisma migrate reset`.

```powershell
npm ci
Copy-Item .env.example .env  # somente se ainda não existir .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edite o `.env`: configure `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL` (mesmos dados de conexão e porta 5433) e cole a chave gerada em `JWT_SECRET`. Se estiver usando o banco original, mantenha seu `.env` anterior. Não versione credenciais.

```powershell
docker compose up -d
npx prisma migrate deploy --config prisma7.config.ts
npx prisma generate --config prisma7.config.ts
npm run build
npm run start:dev
```

Em outro terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env  # somente se não existir
npm run build
npm run dev
```

Abra http://localhost:5173. Para mostrar os planos e modalidades reais no site público, configure `VITE_PUBLIC_ORG_SLUG` com o slug da organização no `.env` do frontend e reinicie o Vite. O front usa o proxy `/api/v1` local. Para produção, configure HTTPS, proxy de mesma origem, armazenamento de sessão e políticas de segurança antes de publicar.

Se o `npm ci` falhar por dependências nativas ausentes, tente `npm install` e confira eventuais mudanças no lockfile antes de commitar. O ZIP não inclui `node_modules`, `.env`, `.git`, `dist` nem Prisma Client gerado. Regerar o cliente é obrigatório.

## Primeiro acesso

1. Se não tiver conta, crie a primeira com `POST http://localhost:3000/api/v1/users` e JSON `{ "name": "Administrador Genki", "email": "admin@example.test", "password": "SUA_SENHA_FORTE_AQUI" }` (troque pela senha real, 15–128 caracteres). Esse endpoint já existia.
2. Configure os UUIDs das contas de administração máxima no `.env` do backend, em `PLATFORM_ADMIN_USER_IDS` (veja `ALTERACOES_SESSAO.md`). Reinicie a API. Faça login com uma dessas contas; no painel da plataforma, crie uma organização GYM se necessário. O criador recebe OWNER.
3. Em Funcionários, crie conta e convide um professor e uma recepcionista; quem ainda não tem vínculo ativo deve aceitar o convite no próprio login. O proprietário pode adicionar cargos. A equipe pode cadastrar um aluno novo diretamente; conta existente continua pelo fluxo de convite por UUID.
4. Crie plano de academia e modalidade no painel administrativo. Cadastre aluno, vincule professor, registre matrícula e pagamento. A recepção pode consultar mensalidades de um aluno por vez, sem faturamento geral.
5. Professor: crie exercício, ficha, dias e exercícios, publique e atribua ao aluno. Aluno: registre séries e cargas; professor consulte o histórico.
6. Professor: registre avaliação e agende aula; aluno reserve/cancele; professor marque presença após o horário.
7. Recepção: registre entrada e saída; confira os eventos. Administração: consulte financeiro, despesas, estornos e relatórios.

## Testes

```powershell
npm test -- --runInBand
npm run build
cd frontend
npm run build
```

A cobertura é inicial, não substitui validação E2E com um banco de testes. Não use dados reais nos testes. O arquivo `REVISAO.md` contém o checklist detalhado, decisões e limites.

## Alterações de sessão e navegação

Veja `ALTERACOES_SESSAO.md` para configurar a administração máxima e executar os testes de logout e navegação. Não há migration nova nesta etapa.

## Cadastro público de academias e personal (V04)
Veja [CADASTRO_PUBLICO.md](CADASTRO_PUBLICO.md) para fluxo, permissões e testes. Abra `/#/cadastro` no front-end. Não há nova migration.

## Deploy no Vercel

Veja [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md) para configurar os dois projetos, o banco PostgreSQL hospedado, as migrations e as variáveis de ambiente.
