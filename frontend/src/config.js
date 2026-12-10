

const roleName = { OWNER: 'Proprietário', ADMIN: 'Administração', TRAINER: 'Professor', PERSONAL_TRAINER: 'Personal terceirizado', STUDENT: 'Aluno', RECEPTIONIST: 'Recepção' };

const menus = { admin: [['Dashboard', 'dashboard'], ['Gestão de alunos', 'alunos'], ['Funcionários', 'funcionarios'], ['Financeiro', 'financeiro'], ['Planos e modalidades', 'planos'], ['Relatórios e auditoria', 'relatorios']], professor: [['Dashboard', 'dashboard'], ['Meus alunos', 'alunos'], ['Fichas de treinamento', 'treinos'], ['Avaliações físicas', 'avaliacoes'], ['Agenda', 'agenda']], aluno: [['Dashboard', 'dashboard'], ['Meus treinos', 'treinos'], ['Agenda', 'agenda'], ['Minha evolução', 'evolucao'], ['Minha conta', 'conta']], recepcao: [['Dashboard', 'dashboard'], ['Cadastro de alunos', 'alunos'], ['Matrículas e renovações', 'matriculas'], ['Controle de acesso', 'acessos']] };

const spaces = { admin: ['OWNER', 'ADMIN'], professor: ['TRAINER'], aluno: ['STUDENT'], recepcao: ['RECEPTIONIST'] };

const statusName = { ACTIVE: 'Ativo', PAUSED: 'Pausado', INACTIVE: 'Inativo', INVITED: 'Convidado', DRAFT: 'Rascunho', PUBLISHED: 'Publicado', ARCHIVED: 'Arquivado' };

const date = v => v ? new Date(v).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

const person = r => r?.membership?.user || r?.user || {};

export { roleName, menus, spaces, statusName, date, person };
