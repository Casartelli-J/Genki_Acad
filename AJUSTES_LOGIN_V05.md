# Genki V05 — login por perfil e cabeçalho administrativo

Base: Genki_Acad_V04_Cadastro_Publico.zip. Não há alterações no schema Prisma, migrations ou dependências. Mantenha o `.env` existente e reinicie backend e frontend.

## Comportamento

- Login unificado com três abas: Equipe (proprietários de academias, administradores, professores contratados, recepcionistas e administradores máximos), Aluno (vínculo STUDENT), Personal (proprietário e professor de organização PERSONAL_TRAINER, tal como criado pelo cadastro público V04).
- A API recebe `profile: TEAM | STUDENT | PERSONAL` em POST /api/v1/auth/login e, após verificar a senha, valida o perfil antes de criar uma sessão. Incompatibilidade retorna 403 com mensagem em português. Nenhum token é emitido nesse caso. Vínculos inativos e instituições não ativas são desconsiderados; convites válidos preservam o fluxo de ativação.
- Se a conta possui vínculos distintos e legítimos, o site escolhe o vínculo ativo correspondente à aba, e não simplesmente o primeiro vínculo. Aluno abre somente suas telas; personal mantém acesso às áreas de gestão e treinamento já autorizadas. O perfil selecionado é preservado no armazenamento da sessão e durante a renovação dos tokens.
- O campo `profile` continua opcional para compatibilidade com clientes antigos da API. O site sempre o envia. A escolha da aba não concede cargos nem substitui os guards de autorização existentes. A sessão JWT continua associada ao usuário, não a um único cargo de backend.
- A antiga rota pública `/personal` redireciona para `/login?perfil=personal`. A opção isolada no rodapé do login e a mensagem sobre solicitação de acesso/perfil definido pela API foram removidas. O botão Criar conta permanece; cadastro concluído leva à aba correspondente.
- A barra de busca no cabeçalho de todas as páginas de Administração foi removida; o filtro por nome/e-mail permanece em Gestão de alunos. As buscas existentes de Professor e Recepção foram preservadas, por não fazerem parte da alteração solicitada.

## Validação

- Compilação TypeScript (`tsc --noEmit -p tsconfig.build.json`) e build NestJS concluídos utilizando as dependências disponíveis e o Prisma Client gerado anteriormente (schema inalterado).
- 35 testes Node passaram, incluindo 18 novos testes de login, seleção de vínculo, validação de DTO e preservação de perfil/renovação de tokens (repositórios/HTTP simulados, hash e JWT reais nos testes de login backend).
- Todos os JS/JSX do frontend foram analisados sintaticamente pelo Babel.
- Build Vite bloqueado pela ausência de `@rollup/rollup-linux-x64-gnu` nas dependências disponíveis (originárias do ZIP Windows). Sem homologação em navegador ou PostgreSQL real.

Com dependências instaladas corretamente, gere o Prisma Client caso necessário (`npx prisma generate --config prisma7.config.ts`), execute `npm run build` e `node --test test/*.test.cjs frontend/tests/*.test.mjs` na raiz. No frontend, `npm run build`.

## Roteiro manual

1. Entre com conta de academia na aba Aluno: deve ocorrer 403 sem redirecionamento; tente na Equipe: deve entrar.
2. Entre com aluno na Equipe e Personal: deve bloquear; na aba Aluno: deve abrir o dashboard correto.
3. Entre com personal independente em Personal: deve abrir `/personal/dashboard`. As demais abas devem bloquear se ele não possui outros vínculos compatíveis.
4. Professor e recepção entram pela Equipe. Admin máximo entra pela Equipe e mantém o painel de instituições.
5. Na Administração, confirme que o cabeçalho não possui campo de pesquisa; em Gestão de alunos, filtre por nome ou e-mail.
6. Saia para a Home e volte ao dashboard: deve pedir autenticação novamente. Teste também a criação de uma nova academia e um personal pela página de cadastro.
