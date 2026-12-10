import React, { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth.jsx';
import { spaces, isPublicPath } from './config.js';
import { PublicPage, Login } from './public.jsx';
import { Register } from './register.jsx';
import { Workspace, Shell } from './workspace.jsx';
import { PersonalLogin, PersonalShell } from './personal.jsx';
import './style.css';

function App() {
    const a = useAuth(), { pathname } = useLocation();
    // Covers logo, links, direct URL and browser back/forward. Never logs out
    // when navigating between authenticated pages or merely reloading one.
    useLayoutEffect(() => {
        if (isPublicPath(pathname)) a.signOut().catch(() => {});
    }, [pathname, a.signOut]);
    const loading = <div className="workspace">Carregando sessão…</div>;
    return <>
        {a.logoutError && <div className="error" role="alert">{a.logoutError.message} <button onClick={a.retrySignOut}>Tentar novamente</button></div>}
        <Routes>
            <Route path="/" element={<PublicPage page="home" />} />
            {['modalidades', 'planos', 'sobre'].map(p => <Route key={p} path={'/' + p} element={<PublicPage page={p} />} />)}
            <Route path="/cadastro" element={<Register />} />
            <Route path="/login" element={a.loading ? loading : <Login />} />
            <Route path="/painel" element={a.loading ? loading : <Workspace />} />
            {Object.keys(spaces).map(s => <Route key={s} path={`/${s}/:page?/:id?`} element={a.loading ? loading : <Shell space={s} />} />)}
            <Route path="/personal" element={a.loading ? loading : <PersonalLogin />} />
            <Route path="/personal/:page?/:id?" element={a.loading ? loading : <PersonalShell />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    </>;
}
createRoot(document.getElementById('root')).render(<HashRouter><AuthProvider><App /></AuthProvider></HashRouter>);
