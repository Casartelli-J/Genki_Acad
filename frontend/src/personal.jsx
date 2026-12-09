import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import { api, login } from './api.js';
import { useAuth } from './auth.jsx';
import { date, person } from './config.js';
import { Logo, Title, Panel, ErrorBox, Pending, Status, Form, Field, useData, DataState } from './components.jsx';
import { Workouts } from './workouts.jsx';

/* ---------- Taxa por quantidade de alunos (valores provisórios, a rever) ---------- */
// Conta apenas alunos ATIVOS vinculados ao personal. A cobrança oficial deve vir do backend.
const FEE_TIERS = [
    { min: 1, max: 5, price: 165 },
    { min: 6, max: 10, price: 250 },
    { min: 11, max: 15, price: 375 },
    { min: 16, max: Infinity, price: 500 },
];
const tierFor = n => FEE_TIERS.find(t => n >= t.min && n <= t.max) || null;
const tierLabel = t => t.max === Infinity ? `Acima de ${t.min - 1} alunos` : t.min === 1 ? `Até ${t.max} alunos` : `${t.min} a ${t.max} alunos`;
const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---------- Carteira (cadastrada e validada pela administração) ---------- */
const CRED = { APPROVED: ['Aprovada', 'ACTIVE'], PENDING: ['Em análise', 'PAUSED'], EXPIRED: ['Vencida', 'INACTIVE'], REJECTED: ['Reprovada', 'INACTIVE'] };
function credState(c) {
    if (!c) return { label: 'Não cadastrada', cls: 'INACTIVE', apt: false };
    const today = new Date().toISOString().slice(0, 10);
    const key = c.status === 'APPROVED' && c.validUntil && c.validUntil.slice(0, 10) < today ? 'EXPIRED' : c.status;
    const [label, cls] = CRED[key] || [c.status, 'PAUSED'];
    return { label, cls, apt: key === 'APPROVED' };
}
const CredBadge = ({ s }) => <span className={'status ' + s.cls}>{s.label}</span>;

// Como o backend ainda não tem rota para a carteira, 404 vira "não cadastrada" em vez de erro.
function useOptional(path) {
    const [s, set] = useState({ loading: !!path, data: null, missing: false, error: null });
    useEffect(() => {
        let live = true; if (!path) return;
        set({ loading: true, data: null, missing: false, error: null });
        api(path).then(data => live && set({ loading: false, data, missing: false, error: null }))
            .catch(e => live && set({ loading: false, data: null, missing: e.status === 404, error: e.status === 404 ? null : e }));
        return () => { live = false; };
    }, [path]);
    return s;
}

/* ---------- Login do personal ---------- */

function PersonalLogin() {
    const a = useAuth(), nav = useNavigate(), [forgot, setForgot] = useState(false);
    if (a.user) return <Navigate to="/personal/dashboard" replace />;
    return <main className="login"><aside><Logo /><div className="big-kanji">元<br />気</div><div>Movimento é vida.<br /><small>© Genki</small></div></aside><section><div className="login-form"><h1>Área do personal</h1><p>Acesse seus alunos, treinos e carteira.</p><ErrorBox error={a.error} /><Form label="Entrar" onSave={async (d) => { await login(d.email, d.password, d.remember === 'on'); await a.load(); nav('/personal/dashboard'); }}><Field label="E-MAIL" name="email" type="email" autoComplete="username" placeholder="nome@exemplo.com" /><Field label="SENHA" name="password" type="password" autoComplete="current-password" /><div className="login-options"><label><input type="checkbox" name="remember" /> Manter conectado</label><button type="button" className="text-button" onClick={() => setForgot(!forgot)}>Esqueci a senha</button></div>{forgot && <Pending text="A recuperação de senha ainda não está disponível. Procure a administração da academia." />}</Form><p className="login-note">Primeiro acesso? A administração da academia cadastra você, envia o convite e valida a sua carteira.</p><p className="login-note"><Link to="/login">É aluno ou equipe? Entrar aqui</Link></p><Link to="/">← Voltar ao site</Link></div></section></main>;
}

/* ---------- Estrutura da área ---------- */

const MENU = [['Dashboard', 'dashboard'], ['Meus alunos', 'alunos'], ['Fichas de treinamento', 'treinos'], ['Minha carteira', 'carteira'], ['Taxa e cobrança', 'taxa']];

function PersonalShell() {
    const a = useAuth(), nav = useNavigate(), loc = useLocation(), { page = 'dashboard' } = useParams(), [open, setOpen] = useState(false);
    const mine = a.orgs.filter(o => o.organization.status === 'ACTIVE' && o.roles.some(r => r.role === 'TRAINER'));
    const current = a.org?.organization.id;
    const wrongOrg = mine.length > 0 && !mine.some(o => o.organization.id === current);
    useEffect(() => setOpen(false), [loc.pathname]);
    useEffect(() => { if (wrongOrg) a.setOrgId(mine[0].organization.id); }, [wrongOrg]);
    if (!a.user) return <Navigate to="/personal" replace />;
    if (!MENU.some(x => x[1] === page)) return <Navigate to="/personal/dashboard" replace />;
    if (!mine.length) return <main className="workspace"><Logo /><Title title="Área do personal" jp="個人" sub={`Olá, ${a.user.name}.`} /><Pending text="Esta área é exclusiva para personais e professores com cadastro ativo em uma academia. Peça o convite à administração." /><p><Link className="button" to="/painel">Ir para o meu espaço</Link> <button onClick={() => a.signOut().catch(() => { }).finally(() => nav('/personal'))}>Sair</button></p></main>;
    if (wrongOrg) return <div className="workspace">Carregando…</div>;
    return <div className="shell"><aside className={'sidebar ' + (open ? 'open' : '')}><Logo /><p className="side-label">Personal trainer</p><nav>{MENU.map(([t, p]) => <NavLink key={p} to={'/personal/' + p}>{t}</NavLink>)}</nav><div className="side-bottom"><Link to="/painel">Trocar ambiente</Link><button onClick={() => a.signOut().catch(() => { }).finally(() => nav('/personal'))}>Sair</button></div></aside><div className="shell-main"><header className="topbar"><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Menu">☰</button><span>{a.org.organization.name}</span><div className="top-right">{mine.length > 1 && <select aria-label="Unidade" value={current} onChange={e => a.setOrgId(e.target.value)}>{mine.map(o => <option key={o.id} value={o.organization.id}>{o.organization.name}</option>)}</select>}<span className="avatar">{a.user.name?.[0] || 'G'}</span></div></header><main className="content" key={current + page}>{page === 'dashboard' ? <PDashboard /> : page === 'alunos' ? <PStudents /> : page === 'treinos' ? <Workouts /> : page === 'carteira' ? <PCredential /> : <PFee />}</main></div></div>;
}

/* ---------- Páginas ---------- */

function useMyStudents() {
    const a = useAuth(), s = useData(a.prefix + '/trainers/me/students');
    const rows = Array.isArray(s.data) ? s.data : [], active = rows.filter(x => x.status === 'ACTIVE').length;
    return { s, rows, active, tier: tierFor(active) };
}

function PDashboard() {
    const a = useAuth(), { s, rows, active, tier } = useMyStudents(), c = useOptional(a.prefix + '/trainers/me/credential'), cs = credState(c.data);
    const next = FEE_TIERS.find(t => t.min > active);
    const cards = [
        ['Alunos ativos', s.data ? active : '—'],
        ['Faixa atual', s.data ? (tier ? tierLabel(tier) : 'Sem alunos') : '—'],
        ['Taxa mensal', s.data ? money(tier ? tier.price : 0) : '—'],
        ['Carteira', c.loading ? '—' : cs.label],
    ];
    return <><Title title={`Olá, ${a.user.name?.split(' ')[0] || 'Genki'}`} jp="今日" sub="Seu resumo como personal" />
        <ErrorBox error={s.error || c.error} />
        <div className="metrics">{cards.map(([t, v]) => <div key={t}><p>{t}</p><strong>{v}</strong><small>{v === '—' ? 'Dados indisponíveis' : t === 'Taxa mensal' ? 'Valor provisório' : 'Dados da API'}</small></div>)}</div>
        <div className="dashboard-grid">
            <Panel title="Alunos acompanhados"><DataState state={s}>{r => <>{r?.slice(0, 5).map(x => <p className="line" key={x.id}>{person(x).name}<Status v={x.status} /></p>)}{!r?.length && <p>Nenhum aluno vinculado.</p>}{r?.length > 5 && <p className="muted">e mais {r.length - 5}…</p>}<p><Link to="/personal/alunos">Ver todos →</Link></p></>}</DataState></Panel>
            <Panel title="Faixa de cobrança">{!s.data ? <p className="muted">Carregando…</p> : active === 0 ? <p>Sem alunos ativos: nenhuma taxa no momento.</p> : <><p className="line">Faixa <span>{tierLabel(tier)}</span></p><p className="line">Taxa mensal <span>{money(tier.price)}</span></p>{next ? <p className="muted">Com mais {plural(next.min - active, 'aluno', 'alunos')} a taxa passa para {money(next.price)} ({tierLabel(next)}).</p> : <p className="muted">Você está na última faixa.</p>}</>}<p><Link to="/personal/taxa">Ver tabela de faixas →</Link></p></Panel>
            <Panel title="Minha carteira">{c.loading ? <p className="muted">Carregando…</p> : <><p className="line">Situação <CredBadge s={cs} /></p><p className="line">Apto a dar aulas <span>{cs.apt ? 'Sim' : 'Não'}</span></p>{!cs.apt && <p className="muted">Procure a administração para regularizar a carteira.</p>}</>}<p><Link to="/personal/carteira">Ver detalhes →</Link></p></Panel>
            <Panel title="Aulas de hoje"><p className="muted">Agenda ainda não integrada.</p></Panel>
        </div></>;
}

function PStudents() {
    const { s, rows, active, tier } = useMyStudents();
    return <><Title title="Meus alunos" jp="生徒" sub="Alunos vinculados a você" />
        <DataState state={s}>{() => <><div className="table-wrap"><table><thead><tr><th>Aluno</th><th>E-mail</th><th>Situação</th><th>Ingresso</th><th>Objetivo</th></tr></thead><tbody>{rows.map(r => <tr key={r.id}><td><div className="person"><span className="avatar">{person(r).name?.[0]}</span>{person(r).name}</div></td><td>{person(r).email}</td><td><Status v={r.status} /></td><td>{date(r.enrolledAt)}</td><td>{r.objective || '—'}</td></tr>)}</tbody></table></div>{!rows.length && <p className="empty">Nenhum aluno vinculado.</p>}<p className="muted">{plural(rows.length, 'aluno', 'alunos')} · {plural(active, 'ativo', 'ativos')}{tier ? ` · taxa atual ${money(tier.price)}` : ''}</p></>}</DataState></>;
}

function PCredential() {
    const a = useAuth(), c = useOptional(a.prefix + '/trainers/me/credential'), cs = credState(c.data);
    return <><Title title="Minha carteira" jp="資格" sub="Cadastro e validade, mantidos pela administração" />
        <ErrorBox error={c.error} />
        {c.loading ? <p className="muted">Carregando…</p> : c.missing || !c.data ? <><Panel title="Carteira profissional"><p className="line">Situação <CredBadge s={cs} /></p><p className="line">Apto a dar aulas <span>Não</span></p><p className="muted">A administração da academia registra e valida a sua carteira. Enquanto ela não estiver cadastrada, você pode ficar impedido de dar aulas.</p></Panel><Pending text="A consulta da carteira depende da rota /trainers/me/credential, que ainda não existe no backend." /></> : <Panel title="Carteira profissional"><p className="line">Número <span>{c.data.number || '—'}</span></p><p className="line">Órgão emissor <span>{c.data.issuer || '—'}</span></p><p className="line">Validade <span>{date(c.data.validUntil)}</span></p><p className="line">Situação <CredBadge s={cs} /></p><p className="line">Apto a dar aulas <span>{cs.apt ? 'Sim' : 'Não'}</span></p>{c.data.notes && <p className="muted">Observações: {c.data.notes}</p>}{!cs.apt && <p className="muted">Procure a administração da academia para regularizar a carteira.</p>}</Panel>}
        <Panel title="Documento"><Pending text="O envio de documentos pelo personal ainda não está disponível." /></Panel></>;
}

function PFee() {
    const { s, active, tier } = useMyStudents();
    return <><Title title="Taxa e cobrança" jp="料金" sub="Valor mensal conforme a quantidade de alunos ativos" />
        <div className="dashboard-grid">
            <Panel title="Sua faixa"><DataState state={s}>{() => !tier ? <p>Sem alunos ativos: nenhuma taxa no momento.</p> : <><p className="line">Alunos ativos <span>{active}</span></p><p className="line">Faixa <span>{tierLabel(tier)}</span></p><p className="line">Taxa mensal <strong>{money(tier.price)}</strong></p></>}</DataState></Panel>
            <Panel title="Tabela de faixas"><div className="table-wrap"><table><thead><tr><th>Alunos</th><th>Taxa mensal</th><th /></tr></thead><tbody>{FEE_TIERS.map(t => <tr key={t.min} style={t === tier ? { fontWeight: 700 } : undefined}><td>{tierLabel(t)}</td><td>{money(t.price)}</td><td>{t === tier ? 'Sua faixa' : ''}</td></tr>)}</tbody></table></div><p className="muted">Valores provisórios, sujeitos a revisão pela academia.</p></Panel>
        </div>
        <Panel title="Cobranças"><Pending text="Histórico de pagamentos e emissão de cobranças ainda não possuem rotas no backend." /></Panel></>;
}

export { PersonalLogin, PersonalShell };
