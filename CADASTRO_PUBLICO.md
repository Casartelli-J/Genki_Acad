# V04 — Cadastro público de negócios

Base: Genki_Acad_V03_1_Correcao_Planos.zip. Mantém a correção dos contratos, a revogação de sessão e a restrição da criação administrativa de organizações.

## Fluxo
- Home, Login e login do personal oferecem Criar conta (/#/cadastro).
- O visitante seleciona Academia/Studio/Empresa (GYM) ou Personal independente (PERSONAL_TRAINER), informa nome do negócio, nome do responsável, e-mail, senha (15–128 caracteres) e confirmação.
- POST /api/v1/auth/register recebe somente name, email, password, organizationName, type. O servidor cria usuário, organização ativa, vínculo ativo e cargos em uma transação. O slug recebe sufixo aleatório. A senha utiliza Argon2id e nunca retorna na resposta.
- Academia: OWNER da própria organização; destino /admin/dashboard. Personal: OWNER + TRAINER da própria organização; destino /personal/dashboard, com links para gestão e treinamento da mesma unidade.
- Após cadastrar, a tela confirma a criação; o usuário entra pelo login existente. Não há autenticação automática, e-mail de confirmação ou cobrança.
- Alunos e funcionários continuam recebendo acesso pela academia. Não existe seleção pública de cargos nem de organização existente. E-mails já registrados não podem ser reutilizados nesse fluxo; procure suporte para abrir uma nova organização com uma conta existente.
- PLATFORM_ADMIN_USER_IDS continua exclusivo do servidor; /organizations POST permanece restrito aos administradores da plataforma. O cadastro novo não concede acesso global nem acesso ao seletor de instituições. A visibilidade do administrador máximo continua limitada aos vínculos já autorizados na V03.1.
- /cadastro é uma rota pública e mantém a política de logout da V03.
- Limite local de cinco tentativas por IP em 15 minutos para a nova rota. Não é uma proteção distribuída; atrás de proxy configure confiança no proxy corretamente e limite no gateway, sem confiar em cabeçalhos arbitrários. O endpoint antigo /users permanece como antes para o fluxo interno de criação de contas/convites; não concede vínculo ou papel por si só.

## Atualização
Preserve o .env, o banco e o lockfile. Não há nova migration ou mudança no schema. Se necessário, instale as dependências e gere o Prisma Client conforme README. Reinicie backend e frontend. Abra http://localhost:5173/#/cadastro.

## Validação efetuada
- TypeScript sem emissão e NestJS build: aprovados.
- Todos os arquivos JS/JSX do frontend: sintaxe aprovada.
- 17 testes Node (8 novos, 9 regressão): aprovados. Os testes de transação usam banco simulado; Argon2 real foi testado. Comando após build: `node --test test/business-registration.test.cjs test/session-auth.test.cjs frontend/tests/*.mjs` (execute na raiz).
- Vite build: bloqueado pela ausência de @rollup/rollup-linux-x64-gnu nas dependências do ambiente Windows reaproveitadas. Não houve homologação de navegador nem PostgreSQL real.

## Testes manuais
1. Crie uma academia nova com e-mail exclusivo, entre e confira /admin/dashboard. Crie um plano e um aluno; confira a organização no banco.
2. Crie um personal com outro e-mail, entre e confira /personal/dashboard. Use Gestão do meu negócio para cadastrar um aluno e Área de treinamento para prescrever treinos.
3. Tente entrar no /painel com ambos e acessar uma organização diferente. Não deve exibir seletor nem autorizar acesso a dados alheios.
4. Repita o e-mail no cadastro: deve receber 409; senha curta ou confirmação divergente: formulário não deve enviar cadastro válido.
5. Retorne à Home ou /cadastro e confirme o logout. Entre com aluno e professor existentes e confira seus destinos.

## Limitações antes de produção
O cadastro é imediato (MVP), sem verificação de e-mail, aprovação manual, assinatura paga, verificação de CREF ou cobrança. A área de carteira e taxa do personal ainda tem limitações anteriores. Antes de abrir o serviço a clientes reais, implementar verificação de e-mail/recuperação de senha, políticas de aceite e privacidade, controles antispam distribuídos, revisão do endpoint legado de criação de usuários e homologar o isolamento e o fluxo completo em banco real. A API é utilizada internamente pelo navegador: segurança é garantida pela autorização do servidor, não por esconder os endpoints.
