

const roleName = { OWNER: 'Proprietário', ADMIN: 'Administração', TRAINER: 'Professor', STUDENT: 'Aluno', RECEPTIONIST: 'Recepção' };

const menus = { admin: [['Dashboard', 'dashboard'], ['Gestão de alunos', 'alunos'], ['Funcionários', 'funcionarios'], ['Financeiro', 'financeiro'], ['Planos e modalidades', 'planos'], ['Relatórios e auditoria', 'relatorios']], professor: [['Dashboard', 'dashboard'], ['Meus alunos', 'alunos'], ['Fichas de treinamento', 'treinos'], ['Avaliações físicas', 'avaliacoes'], ['Agenda', 'agenda']], aluno: [['Dashboard', 'dashboard'], ['Meus treinos', 'treinos'], ['Agenda', 'agenda'], ['Minha evolução', 'evolucao'], ['Minha conta', 'conta']], recepcao: [['Dashboard', 'dashboard'], ['Cadastro de alunos', 'alunos'], ['Matrículas e renovações', 'matriculas'], ['Controle de acesso', 'acessos']] };

const spaces = { admin: ['OWNER', 'ADMIN'], professor: ['TRAINER'], aluno: ['STUDENT'], recepcao: ['RECEPTIONIST'] };

// Deterministic landing page for accounts with more than one assigned role.
const defaultSpace = roles => ['admin', 'recepcao', 'professor', 'aluno'].find(space => spaces[space].some(r => roles.includes(r)));

// Independent personal owners have both operational and training access.
const membershipDestination = membership => {
    const roles = membership?.roles.map(r => r.role) || [];
    if (membership?.organization.type === 'PERSONAL_TRAINER' && roles.includes('OWNER') && roles.includes('TRAINER')) return '/personal/dashboard';
    const home = defaultSpace(roles);
    return home ? `/${home}/dashboard` : '/painel';
};

const publicPaths = new Set(['/', '/modalidades', '/planos', '/sobre', '/login', '/cadastro', '/personal']);
const isPublicPath = pathname => publicPaths.has((pathname.replace(/\/+$/, '') || '/').toLowerCase());

const statusName = { ACTIVE: 'Ativo', PAUSED: 'Pausado', INACTIVE: 'Inativo', INVITED: 'Convidado', DRAFT: 'Rascunho', PUBLISHED: 'Publicado', ARCHIVED: 'Arquivado' };

const date = v => v ? new Date(v).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

const person = r => r?.membership?.user || r?.user || {};

export { roleName, menus, spaces, defaultSpace, membershipDestination, isPublicPath, statusName, date, person };
