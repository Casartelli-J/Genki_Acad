import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import { statusName } from './config.js';

function Logo() { return <Link className="logo" to="/"><span>元</span> Genki <small>元気</small></Link>; }

function Notice({ children }) { return <div className="notice" role="status">{children}</div>; }

function ErrorBox({ error }) { return error ? <div className="error" role="alert">{error.message || error}</div> : null; }

function Pending({ text = 'Esta funcionalidade ainda não possui uma rota disponível no backend atual.' }) { return <Notice><strong>Integração pendente</strong><p>{text}</p></Notice>; }

function Title({ title, jp = '元気', sub, children }) { return <header className="page-title"><div><h1>{title} <small>{jp}</small></h1>{sub && <p>{sub}</p>}</div><div className="actions">{children}</div></header>; }

function Panel({ title, children }) { return <section className="panel"><h2>{title}</h2>{children}</section>; }

function Field({ label, name, type = 'text', options, value, required = true, ...rest }) { return <label className="field">{label}{options ? <select name={name} defaultValue={value ?? ''} required={required} {...rest}>{!required && <option value="">—</option>}{options.map(o => <option key={Array.isArray(o) ? o[0] : o} value={Array.isArray(o) ? o[0] : o}>{Array.isArray(o) ? o[1] : o}</option>)}</select> : type === 'textarea' ? <textarea name={name} defaultValue={value ?? ''} required={required} {...rest} /> : <input name={name} type={type} defaultValue={value ?? ''} required={required} {...rest} />}</label>; }

function Form({ children, onSave, label = 'Salvar', done }) {
    const [busy, setBusy] = useState(false), [error, setError] = useState(null); return <form onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError(null); try {
            await onSave(Object.fromEntries(new FormData(e.currentTarget)));
            done?.();
        }
            catch (err) {
                setError(err);
            }
            finally {
            setBusy(false);
        }
    }}><ErrorBox error={error} />{children}<button className="primary" disabled={busy}>{busy ? 'Salvando…' : label}</button></form>;
}

function Modal({ title, close, children }) {
    useEffect(() => {
        const fn = e => {
            if (e.key === 'Escape')
                close();
        }; window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn);
    }, [close]); return <div className="overlay" onClick={close}><section className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}><div className="modal-title"><h2>{title}</h2><button onClick={close} aria-label="Fechar">×</button></div>{children}</section></div>;
}

function useData(path) {
    const [state, setState] = useState({ data: null, error: null, loading: !!path }), [tick, setTick] = useState(0); useEffect(() => {
        let live = true; setState({ data: null, error: null, loading: !!path }); if (path)
            api(path).then(data => live && setState({ data, error: null, loading: false })).catch(error => live && setState({ data: null, error, loading: false })); return () => { live = false; };
    }, [path, tick]); return { ...state, reload: () => setTick(x => x + 1) };
}

function DataState({ state, children }) { return state.loading ? <p className="muted">Carregando…</p> : state.error ? <><ErrorBox error={state.error} /><button onClick={state.reload}>Tentar novamente</button></> : children(state.data); }

function Status({ v }) { return <span className={'status ' + v}>{statusName[v] || v || '—'}</span>; }

export { Logo, Notice, ErrorBox, Pending, Title, Panel, Field, Form, Modal, useData, DataState, Status };
