import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from './api.js';
import { useAuth } from './auth.jsx';
import { date, person } from './config.js';
import { Logo, Title, Panel, ErrorBox, Pending, Status, useData, DataState } from './components.jsx';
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

/* ---------- Estrutura da área ---------- */

const MENU = [['Dashboard', 'dashboard'], ['Meus alunos', 'alunos'], ['Fichas de treinamento', 'treinos'], ['Minha carteira', 'carteira'], ['Taxa e cobrança', 'taxa'], ['Avaliações físicas', 'avaliacoes'], ['Histórico de treinos', 'historico'], ['Minha senha', 'senha']];

function PersonalShell() {
    const a = useAuth(), nav = useNavigate(), loc = useLocation(), { page = 'dashboard' } = useParams(), [open, setOpen] = useState(false);
    const mine = a.orgs.filter(o => o.organization.status === 'ACTIVE' && o.roles.some(r => r.role === 'PERSONAL_TRAINER'));
    const current = a.org?.organization.id;
    useEffect(() => setOpen(false), [loc.pathname]);
    if (!a.user) return <Navigate to="/login?perfil=personal" replace />;
    if (a.profile === 'STUDENT' || !a.roles.includes('TRAINER')) return <Navigate to={a.destination} replace />;
    if (!MENU.some(x => x[1] === page)) return <Navigate to="/personal/dashboard" replace />;
    return <div className="shell"><aside className={'sidebar ' + (open ? 'open' : '')}><Logo /><p className="side-label">Personal trainer</p><nav>{MENU.map(([t, p]) => <NavLink key={p} to={'/personal/' + p}>{t}</NavLink>)}</nav><div className="side-bottom">{a.org?.organization.type === 'PERSONAL_TRAINER' && a.roles.includes('OWNER') && <><Link to="/admin/dashboard">Gestão do meu negócio</Link><Link to="/professor/dashboard">Área de treinamento</Link></>}{a.isPlatformAdmin && <Link to="/painel">Trocar instituição / ambiente</Link>}<button onClick={() => { a.signOut().catch(() => {}); nav('/login?perfil=personal', { replace: true }); }}>Sair</button></div></aside><div className="shell-main"><header className="topbar"><button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Menu">☰</button><span>{a.org.organization.name}</span><div className="top-right">{a.isPlatformAdmin && mine.length > 1 && <select aria-label="Unidade" value={current} onChange={e => a.setOrgId(e.target.value)}>{mine.map(o => <option key={o.id} value={o.organization.id}>{o.organization.name}</option>)}</select>}<span className="avatar">{a.user.name?.[0] || 'G'}</span></div></header><main className="content" key={current + page}>{page === 'dashboard' ? <PDashboard /> : page === 'alunos' ? <PStudents /> : page === 'treinos' ? <Workouts /> : page === 'carteira' ? <PCredential /> : <PFee />}</main></div></div>;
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

export { PersonalShell };
function PStudents(){const {s}=useMyStudents();return <><Title title="Meus alunos" jp="生徒"/><DataState state={s}>{rows=><div className="table-wrap"><table><thead><tr><th>Aluno</th><th>E-mail</th><th>Situação</th><th>Objetivo</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{person(r).name}</td><td>{person(r).email}</td><td><Status v={r.status}/></td><td>{r.objective||'—'}</td></tr>)}</tbody></table>{!rows.length&&<p>Nenhum aluno vinculado.</p>}</div>}</DataState></>}
function PCredential(){const a=useAuth(), s=useData(a.prefix+'/gym/personal/me');return <><Title title="Minha carteira" jp="資格"/><DataState state={s}>{r=>{const c=r.personalCredential;return <Panel title="Carteira profissional"><p className="line">Número <span>{c?.number||'—'}</span></p><p className="line">Conselho <span>{c?.issuer||'—'}</span></p><p className="line">Validade <span>{date(c?.validUntil)}</span></p><p className="line">Situação <CredBadge s={credState(c)}/></p><p>Cadastro e validação realizados pela administração.</p></Panel>}}</DataState></>}
function PFee(){const a=useAuth(),s=useData(a.prefix+'/gym/personal/me');return <><Title title="Taxa e cobrança" jp="料金"/><DataState state={s}>{r=><><Panel title="Taxa atual"><p>{r.activeStudents} alunos ativos · {money(r.amountCents/100)} por mês</p><p>Valor calculado pela API. Cobranças emitidas preservam o valor do mês.</p></Panel><Panel title="Histórico de cobranças">{r.personalCharges.map(c=><p className="line" key={c.id}>{c.month} · {money(c.amountCents/100)}<span>{c.paidAt?'Pago':'Pendente'}</span></p>)}{!r.personalCharges.length&&<p>Nenhuma cobrança emitida.</p>}</Panel></>}</DataState></>}
function PPassword(){const a=useAuth();return <Panel title="Alterar senha"><Form onSave={async d=>{await api(a.prefix+'/gym/password','POST',d); await a.signOut().catch(()=>{});}}><Field name="currentPassword" label="Senha atual" type="password"/><Field name="newPassword" label="Nova senha" type="password" minLength={15} maxLength={128}/></Form></Panel>}
export { PersonalLogin, PersonalShell };
