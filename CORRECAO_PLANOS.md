# V03.1 — Vincular plano ao aluno

Correção pontual em `src/modules/gym/gym.service.ts`, método `contract()`.
O Prisma rejeitava `organizationId` dentro de `invoices.create`, pois a FK composta do contrato já fornece `organizationId` e `contractId`. Foi removido apenas o campo redundante da criação aninhada. O vínculo da organização no contrato, a transação, a auditoria e a prevenção de contratos sobrepostos continuam intactos.

Validação: reproduzida a exceção PrismaClientValidationError/Unknown argument organizationId na versão anterior com o cliente real; após a correção, o cliente ultrapassou essa validação e tentou conectar ao banco (P1001 no endereço de teste sem PostgreSQL). TypeScript e build NestJS passaram. Duas verificações com repositório simulado passaram (criação e sobreposição); foram acrescentados casos equivalentes ao spec Jest, cuja suíte não foi executada nesta revisão. A persistência real em PostgreSQL e o fluxo no navegador ainda precisam ser verificados.

Não é necessária migration nova. Se o aluno já possuir um contrato no período escolhido, a API continuará retornando 409: selecione uma data de início a partir do vencimento do contrato existente. Troca imediata/cancelamento não foram implementados nesta correção.
