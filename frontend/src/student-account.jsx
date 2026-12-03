import React from 'react';
import { useAuth } from './auth.jsx';
import { date } from './config.js';
import { Title, Panel, Status, Pending, useData, DataState } from './components.jsx';

function Account() { const a = useAuth(), s = useData(a.prefix + '/students/me'); return <><Title title="Minha conta" /><Panel title="Dados pessoais"><p className="line">Nome <span>{a.user.name}</span></p><p className="line">E-mail <span>{a.user.email}</span></p><DataState state={s}>{r => <><p className="line">Situação <Status v={r.status} /></p><p className="line">Nascimento <span>{date(r.birthDate)}</span></p><p className="line">Objetivo <span>{r.objective || '—'}</span></p></>}</DataState></Panel><Panel title="Plano e mensalidades"><Pending /></Panel><Panel title="Segurança"><Pending text="Alteração de senha e edição dos dados pessoais pelo aluno ainda não estão disponíveis." /></Panel></>; }

export { Account };
