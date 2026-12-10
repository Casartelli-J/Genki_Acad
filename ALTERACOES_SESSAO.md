# Genki — sessão, navegação e administração máxima

Base: `Genki_Acad_Revisado.zip`. Alterações incrementais; as telas e módulos anteriores foram mantidos. Não há alteração no schema Prisma ou migration nova.

## 1. Habilitar sua conta de administração máxima (obrigatório)

A permissão da plataforma não é `OWNER` nem `ADMIN` de uma academia. Para evitar que uma conta comum possa se tornar administradora máxima ou criar sua própria organização, somente UUIDs definidos no `.env` do servidor podem acessar a seleção de instituições e criar novas organizações. A lista começa vazia, por segurança; nenhum usuário é promovido automaticamente.

1. Mantenha seu `.env` existente. Com o banco iniciado, abra o PowerShell na raiz do projeto e liste os IDs das contas ativas:

```powershell
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT id, email FROM users WHERE \"isActive\" = true;"'
```

Alternativamente, consulte o campo `id` em `GET /api/v1/auth/me` usando o JWT de cada conta, ou consulte a tabela `users` pelo Prisma Studio.

2. Identifique o UUID de sua própria conta e, se necessário, das demais contas máximas de confiança. Adicione ao **.env do backend**:

```dotenv
PLATFORM_ADMIN_USER_IDS=UUID_DA_SUA_CONTA,UUID_DA_OUTRA_CONTA
```

Substitua os valores pelos UUIDs reais. Separe múltiplos UUIDs por vírgula. Não adicione essa variável ao `.env` do frontend. Não inclua credenciais em commits.

3. Reinicie o Nest e o Vite. Faça login novamente. A conta autorizada verá a seleção de organizações e o botão de criação; o administrador comum continuará tendo o dashboard administrativo da academia, mas não verá essas opções. `POST /api/v1/organizations` devolve 403 para contas fora da lista.

**Escopo de acesso:** o administrador máximo pode criar organizações (recebendo OWNER na organização criada) e selecionar aquelas em que tem vínculo ativo. O isolamento multi-tenant permanece: a lista não concede automaticamente acesso a dados de academias de terceiros. Se uma conta máxima precisar operar uma organização já existente, ela precisa possuir vínculo e cargo apropriados nela. Esta revisão não cria um painel global de gestão de todos os clientes do SaaS.

## 2. Comportamento de navegação

- Aluno com vínculo ativo: `/aluno/dashboard`, somente as cinco abas do aluno.
- Professor: `/professor/dashboard`; recepcionista: `/recepcao/dashboard`; administrador local e proprietário: `/admin/dashboard`.
- Administração máxima: `/painel`, com seleção de instituição/ambiente e criação de organizações. A autorização de cada área ainda depende do cargo naquela organização.
- Contas comuns sem vínculo ativo: somente ativação por convite, sem seletor nem criação de organizações. Para não quebrar o fluxo de convite existente, essa tela é necessária antes do primeiro acesso de um funcionário convidado.
- Em caso de vários vínculos ativos, a conta comum utiliza automaticamente o vínculo ativo mais recente (ordenação existente da API), sem seletor. Se tiver vários cargos válidos naquele vínculo, o destino padrão prioriza admin, recepção, professor, aluno. As permissões adicionais realmente atribuídas continuam válidas na API.
- A área adicional personal foi preservada e só permite acesso com TRAINER no vínculo selecionado. Não possui seletor para contas comuns.
- A rota `/preview/recepcao/...`, seus links, componentes e estilos específicos foram removidos. Também foi removido o modo de demonstração local que substituía a API, evitando logins fictícios; o formulário comercial de solicitação de demonstração do site público permanece.

## 3. Sessão e logout

Ao navegar para Home, Modalidades, Planos, Sobre ou para as telas públicas de login, inclusive pela logo, URL/hash e botão voltar do navegador, a sessão local é apagada de imediato e o frontend faz `POST /api/v1/auth/logout` com o JWT anterior. O backend valida a assinatura e marca a sessão correspondente como revogada; os access/refresh tokens dessa sessão deixam de funcionar nas próximas requisições. A revogação é idempotente e aceita um access token corretamente assinado que tenha expirado apenas para revogar a sessão; tokens vencidos continuam sendo recusados em todas as rotas protegidas. Uma resposta atrasada de refresh ou de login não pode restaurar a sessão local depois de sair. Novas sessões são armazenadas em sessionStorage e a opção Manter conectado foi removida.

Navegar entre abas autenticadas ou recarregar a própria página autenticada não faz logout. O requisito implementado é sair para o ambiente público da Genki, não fechar a aba, suspender o dispositivo ou trocar de aplicativo. Uma requisição de negócio que já tenha sido autorizada e iniciada antes do logout pode terminar normalmente; novas requisições com a sessão revogada são bloqueadas.

Se a API estiver indisponível, a sessão local é eliminada mesmo assim. O frontend exibe um aviso e permite tentar novamente a revogação enquanto a página estiver aberta. O servidor não pode confirmar uma revogação sem receber a requisição; fechar/recarregar a página após uma falha de rede pode perder essa tentativa pendente.

## 4. Testes

Com o Prisma Client já gerado (instruções do README):

```powershell
npm run build
node --test test/session-auth.test.cjs
node --test frontend/tests/session.test.mjs
cd frontend
npm run build
```

Validação nesta revisão: geração Prisma Client via CLI (sem engine nativo de migration); TypeScript e build NestJS concluídos; análise sintática JS/JSX concluída; 4 testes Node de backend com JWT real e repositório simulado e 5 testes Node de frontend com fetch/armazenamento simulados, todos aprovados. Vite build bloqueado neste ambiente Linux porque as dependências do ZIP original são Windows e faltam binários Rollup para Linux. Não houve execução em PostgreSQL real nem teste de navegação no navegador.

### Checklist manual

1. Logue como aluno. Confirme dashboard e cinco abas; não deve existir Trocar instituição, Criar organização nem Prévia. Digite `/#/admin/dashboard`; deve voltar ao próprio dashboard. `POST /api/v1/organizations` com JWT de aluno retorna 403.
2. Abra Meus treinos; volte para Minha conta; a sessão deve continuar ativa. Recarregue a página autenticada; a sessão deve continuar ativa.
3. Antes de sair, copie os tokens da sessão de teste pelo DevTools. Clique na logo Genki; confira a Home e requisição `POST /auth/logout` com status 204. Volte ao dashboard pelo botão voltar: deve pedir login. No cliente REST de testes, chame `GET /api/v1/auth/me` com o access token antigo e `POST /api/v1/auth/refresh` com o refresh token antigo: ambos devem retornar 401. Não compartilhe tokens.
4. Repita com professor, recepcionista e administrador local. Confira que nenhum deles vê a escolha de instituições ou criação de organização. Confirme também que a URL da antiga prévia não abre nenhuma tela autenticada.
5. Faça login com UUID máximo configurado e confirme o painel da plataforma. Escolha uma instituição autorizada e abra seu dashboard. Clique na logo: deve deslogar também.
6. Desligue a API durante o logout para conferir que a interface limpa a sessão e oferece retry. Reinicie a API e tente novamente antes de recarregar.

Nenhuma credencial ou dependência gerada é incluída no ZIP.
