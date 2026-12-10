import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import { api, login } from './api.js';
import { useAuth } from './auth.jsx';
import { date, person } from './config.js';
import { Logo, Title, Panel, ErrorBox, Pending, Status, Form, Field, useData, DataState } from './components.jsx';
import { Workouts } from './workouts.jsx';
import { Assessments, Assignments } from './gym.jsx';

const money = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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

/* ---------- Login do personal ---------- */

function PersonalLogin() {
    const a = useAuth(), nav = useNavigate(), [forgot, setForgot] = useState(false);
    if (a.user) return <Navigate to="/personal/dashboard" replace />;
    return <main className="login"><aside><Logo /><div className="big-kanji">元<br />気</div><div>Movimento é vida.<br /><small>© Genki</small></div></aside><section><div className="login-form"><h1>Área do personal</h1><p>Acesse seus alunos, treinos e carteira.</p><ErrorBox error={a.error} /><Form label="Entrar" onSave={async (d) => { await login(d.email, d.password, d.remember === 'on'); await a.load(); nav('/personal/dashboard'); }}><Field label="E-MAIL" name="email" type="email" autoComplete="username" placeholder="nome@exemplo.com" /><Field label="SENHA" name="password" type="password" autoComplete="current-password" /><div className="login-options"><label><input type="checkbox" name="remember" /> Manter conectado</label><button type="button" className="text-button" onClick={() => setForgot(!forgot)}>Esqueci a senha</button></div>{forgot && <Pending text="A recuperação de senha ainda não está disponível. Procure a administração da academia." />}</Form><p className="login-note">Primeiro acesso? A administração da academia cadastra você, envia o convite e valida a sua carteira.</p><p className="login-note"><Link to="/login">É aluno ou equipe? Entrar aqui</Link></p><Link to="/">← Voltar ao site</Link></div></section></main>;
}

/* ---------- Estrutura da área ---------- */

const MENU = [['Dashboard', 'dashboard'], ['Meus alunos', 'alunos'], ['Fichas de treinamento', 'treinos'], ['Minha carteira', 'carteira'], ['Taxa e cobrança', 'taxa'], ['Avaliações físicas', 'avaliacoes'], ['Histórico de treinos', 'historico'], ['Minha senha', 'senha']];

function PersonalShell() {
    const a = useAuth(), nav = useNavigate(), loc = useLocation(), { page = 'dashboard' } = useParams(), [open, setOpen] = useState(false);
    const mine = a.orgs.filter(o => o.organization.status === 'ACTIVE' && o.roles.some(r => r.role === 'PERSONAL_TRAINER'));
    const current = a.org?.organization.id;
    const wrongOrg = mine.length > 0 && !mine.some(o => o.organization.id === current);
    useEffect(() => setOpen(false), [loc.pathname]);
    useEffect(() => { if (wrongOrg) a.setOrgId(mine[0].organization.id); }, [wrongOrg]);
    if (!a.user) return <Navigate to="/personal" replace />;
    if (!MENU.some(x => x[1] === page)) return <Navigate to="/personal/dashboard" replace />;
    if (!mine.length) return <main className="workspace"><Logo /><Title title="Área do personal" jp="個人" sub={`Olá, ${a.user.name}.`} /><Pending text="Esta área é exclusiva para personais terceirizados com cadastro ativo em uma academia. Peça o convite à administração." /><p><Link className="button" to="/painel">Ir para o meu espaço</Link> <button onClick={() => a.signOut().catch(() => { }).finally(() => nav('/personal'))}>Sair</button></p></main>;
    if (wrongOrg) return <div className="workspace">Carregando…</div>;
    return <div className="shell"><aside className={'sidebar ' + (open ? 'open' : '')}><Logo /><p className="side-label">Personal trainer</p><nav>{MENU.map(([t, p]) => <NavLink key={p} to={'/personal/' + p}>{t}</NavLink>)}</nav><div className="side-bottom"><Link to="/painel">Trocar ambiente</Link><button onClick={() => a.signOut().catch(() => { }).finally(() => nav('/personal'))}>Sair</button></div></aside><div className="shell-main"><header className="topbar"><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Menu">☰</button><span>{a.org.organization.name}</span><div className="top-right">{mine.length > 1 && <select aria-label="Unidade" value={current} onChange={e => a.setOrgId(e.target.value)}>{mine.map(o => <option key={o.id} value={o.organization.id}>{o.organization.name}</option>)}</select>}<span className="avatar">{a.user.name?.[0] || 'G'}</span></div></header><main className="content" key={current + page}>{page === 'dashboard' ? <PDashboard /> : page === 'alunos' ? <PStudents /> : page === 'treinos' ? <Workouts /> : page === 'carteira' ? <PCredential /> : page === 'avaliacoes' ? <Assessments /> : page === 'historico' ? <Assignments readOnly /> : page === 'senha' ? <PPassword /> : <PFee />}</main></div></div>;
}

/* ---------- Páginas ---------- */

function useMyStudents() {
    const a=useAuth(), s=useData(a.prefix+'/trainers/me/students'), summary=useData(a.prefix+'/gym/personal/me');
    return {s,summary,rows:s.data||[]};
}
function PDashboard(){
 const a=useAuth(), {s,summary}=useMyStudents();
 return <><Title title={`Olá, ${a.user.name}`} jp="今日" sub="Seu resumo como personal"/><DataState state={summary}>{r=><div className="metrics">{[['Alunos ativos',r.activeStudents],['Taxa mensal',money(r.amountCents/100)],['Carteira',credState(r.personalCredential).label]].map(([k,v])=><div key={k}><p>{k}</p><strong>{v}</strong></div>)}</div>}</DataState><Panel title="Alunos acompanhados"><DataState state={s}>{rows=>rows.length?rows.map(x=><p className="line" key={x.id}>{person(x).name}<Status v={x.status}/></p>):<p>Nenhum aluno vinculado.</p>}</DataState></Panel></>;
}
function PStudents(){const {s}=useMyStudents();return <><Title title="Meus alunos" jp="生徒"/><DataState state={s}>{rows=><div className="table-wrap"><table><thead><tr><th>Aluno</th><th>E-mail</th><th>Situação</th><th>Objetivo</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{person(r).name}</td><td>{person(r).email}</td><td><Status v={r.status}/></td><td>{r.objective||'—'}</td></tr>)}</tbody></table>{!rows.length&&<p>Nenhum aluno vinculado.</p>}</div>}</DataState></>}
function PCredential(){const a=useAuth(), s=useData(a.prefix+'/gym/personal/me');return <><Title title="Minha carteira" jp="資格"/><DataState state={s}>{r=>{const c=r.personalCredential;return <Panel title="Carteira profissional"><p className="line">Número <span>{c?.number||'—'}</span></p><p className="line">Conselho <span>{c?.issuer||'—'}</span></p><p className="line">Validade <span>{date(c?.validUntil)}</span></p><p className="line">Situação <CredBadge s={credState(c)}/></p><p>Cadastro e validação realizados pela administração.</p></Panel>}}</DataState></>}
function PFee(){const a=useAuth(),s=useData(a.prefix+'/gym/personal/me');return <><Title title="Taxa e cobrança" jp="料金"/><DataState state={s}>{r=><><Panel title="Taxa atual"><p>{r.activeStudents} alunos ativos · {money(r.amountCents/100)} por mês</p><p>Valor calculado pela API. Cobranças emitidas preservam o valor do mês.</p></Panel><Panel title="Histórico de cobranças">{r.personalCharges.map(c=><p className="line" key={c.id}>{c.month} · {money(c.amountCents/100)}<span>{c.paidAt?'Pago':'Pendente'}</span></p>)}{!r.personalCharges.length&&<p>Nenhuma cobrança emitida.</p>}</Panel></>}</DataState></>}
function PPassword(){const a=useAuth();return <Panel title="Alterar senha"><Form onSave={async d=>{await api(a.prefix+'/gym/password','POST',d); await a.signOut().catch(()=>{});}}><Field name="currentPassword" label="Senha atual" type="password"/><Field name="newPassword" label="Nova senha" type="password" minLength={15} maxLength={128}/></Form></Panel>}
export { PersonalLogin, PersonalShell };
