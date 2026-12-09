import './mock.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth.jsx';
import { spaces } from './config.js';
import { PublicPage, Login } from './public.jsx';
import { Workspace, Shell } from './workspace.jsx';
import { ReceptionPreview } from './pending.jsx';
import { PersonalLogin, PersonalShell } from './personal.jsx';
import './style.css';

function App() { const a = useAuth(); return <Routes><Route path="/" element={<PublicPage page="home" />} />{['modalidades', 'planos', 'sobre'].map(p => <Route key={p} path={'/' + p} element={<PublicPage page={p} />} />)}<Route path="/login" element={a.loading ? <div className="workspace">Carregando sessão…</div> : <Login />} /><Route path="/painel" element={a.loading ? <div className="workspace">Carregando sessão…</div> : <Workspace />} />{Object.keys(spaces).map(s => <Route key={s} path={`/${s}/:page?/:id?`} element={a.loading ? <div className="workspace">Carregando sessão…</div> : <Shell space={s} />} />)}<Route path="/personal" element={a.loading ? <div className="workspace">Carregando sessão…</div> : <PersonalLogin />} /><Route path="/personal/:page?/:id?" element={a.loading ? <div className="workspace">Carregando sessão…</div> : <PersonalShell />} /><Route path="/preview/recepcao/:page?" element={<ReceptionPreview />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>; }

createRoot(document.getElementById('root')).render(<HashRouter><AuthProvider><App /></AuthProvider></HashRouter>);
