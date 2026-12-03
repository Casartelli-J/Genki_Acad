import React from 'react';
import { Link, NavLink, Navigate, useParams } from 'react-router-dom';
import { menus } from './config.js';
import { Logo, Title, Panel, Notice, Pending } from './components.jsx';

const pendingInfo = {
    financeiro: { title: 'Gestão financeira', jp: '会計', metrics: ['Receitas do mês', 'Despesas', 'Mensalidades em atraso'], columns: ['Aluno', 'Competência', 'Vencimento', 'Valor', 'Situação'], action: 'Registrar pagamento', panel: 'Mensalidades' },
    planos: { title: 'Planos e modalidades', metrics: ['Planos ativos', 'Modalidades', 'Assinaturas'], columns: ['Nome', 'Duração', 'Valor', 'Situação'], action: 'Novo plano', panel: 'Planos da academia' },
    relatorios: { title: 'Relatórios e auditoria', metrics: ['Receita', 'Frequência', 'Ações registradas'], columns: ['Data', 'Responsável', 'Ação', 'Descrição'], action: 'Exportar relatório', panel: 'Histórico de ações' },
    avaliacoes: { title: 'Avaliações físicas', jp: '測定', metrics: ['Avaliações realizadas', 'Avaliações pendentes', 'Alunos avaliados'], columns: ['Aluno', 'Data', 'Peso', 'Altura', 'IMC'], action: 'Nova avaliação', panel: 'Histórico de avaliações' },
    agenda: { title: 'Agenda', jp: '予定', metrics: ['Aulas de hoje', 'Reservas', 'Vagas'], columns: ['Horário', 'Modalidade', 'Professor', 'Vagas', 'Situação'], action: 'Agendar aula', panel: 'Programação semanal' },
    evolucao: { title: 'Minha evolução', metrics: ['Peso', 'Cargas', 'Frequência'], columns: ['Data', 'Peso', 'Medidas', 'Observações'], panel: 'Histórico de evolução' },
    treinos: { title: 'Meus treinos', jp: '鍛錬', metrics: ['Ficha atual', 'Exercícios', 'Sessões concluídas'], columns: ['Exercício', 'Séries', 'Repetições', 'Carga', 'Descanso'], panel: 'Ficha prescrita pelo professor' },
    alunos: { title: 'Cadastro de alunos', jp: '会員', metrics: ['Alunos ativos', 'Cadastros pendentes'], columns: ['Aluno', 'E-mail', 'Plano', 'Situação', 'Vencimento'], action: 'Novo aluno', panel: 'Alunos cadastrados' },
    matriculas: { title: 'Matrículas e renovações', metrics: ['Matrículas ativas', 'A vencer', 'Vencidas'], columns: ['Aluno', 'Plano', 'Vencimento', 'Pagamento'], action: 'Nova matrícula', panel: 'Matrículas' },
    acessos: { title: 'Controle de acesso', metrics: ['Entradas hoje', 'Saídas hoje', 'Acessos negados'], columns: ['Aluno', 'Horário', 'Tipo de acesso', 'Situação'], action: 'Registrar check-in', panel: 'Últimos acessos' },
    dashboard: { title: 'Dashboard da recepção', jp: '今日', metrics: ['Atendimentos', 'Entradas hoje', 'Matrículas pendentes', 'Renovações'], columns: ['Aluno', 'Horário', 'Atendimento', 'Situação'], action: 'Novo aluno', panel: 'Atendimentos recentes' }
};

function Placeholder({ space, page }) { const config = pendingInfo[page]; const { title, jp, metrics, columns, action, panel } = config; return <><Title title={title} jp={jp} sub="Estrutura visual · aguardando integração">{action && <button className="primary" disabled>{action}</button>}</Title><Pending text={space === 'recepcao' ? 'O cargo de recepção e suas permissões não existem no backend atual. Tela reservada para a próxima etapa.' : undefined} /><div className="metrics">{metrics.map(f => <div key={f}><p>{f}</p><strong>—</strong><small>Sem integração</small></div>)}</div><Panel title={panel}><div className="table-wrap"><table><thead><tr>{columns.map(f => <th key={f}>{f}</th>)}</tr></thead><tbody><tr><td colSpan={columns.length} className="empty">Aguardando implementação da API.</td></tr></tbody></table></div></Panel></>; }

function ReceptionPreview() {
    const { page = 'dashboard' } = useParams(); if (!import.meta.env.DEV)
        return <Navigate to="/" replace />; if (!menus.recepcao.some(x => x[1] === page))
        return <Navigate to="/preview/recepcao/dashboard" replace />; return <div className="shell"><aside className="sidebar preview-sidebar"><Logo /><p className="side-label">Prévia · Recepção</p><nav>{menus.recepcao.map(([t, p]) => <NavLink key={p} to={'/preview/recepcao/' + p}>{t}</NavLink>)}</nav><div className="side-bottom"><Link to="/painel">Voltar ao painel</Link></div></aside><div className="shell-main"><header className="topbar"><span>Prévia local de desenvolvimento</span><Link className="button" to="/">Sair da prévia</Link></header><main className="content"><Notice>Esta prévia não autentica usuários, não lê dados pessoais e não envia requisições à API.</Notice><div className="preview-nav">{menus.recepcao.map(([t, p]) => <Link className="button" key={p} to={'/preview/recepcao/' + p}>{t}</Link>)}</div><Placeholder space="recepcao" page={page} /></main></div></div>;
}

export { Placeholder, ReceptionPreview };
