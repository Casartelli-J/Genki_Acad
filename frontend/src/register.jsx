import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import { Logo, Field, Form, Notice } from './components.jsx';

export function Register() {
    const [type, setType] = useState('GYM');
    const [created, setCreated] = useState(null);
    useEffect(() => { document.title = 'Criar conta — Genki'; }, []);
    return <main className="login register">
        <aside><Logo /><div className="big-kanji">元<br />気</div><div>Seu negócio em movimento.<br /><small>© Genki</small></div></aside>
        <section><div className="login-form">
            {created ? <>
                <h1>Conta criada!</h1>
                <Notice>Seu ambiente <strong>{created.organization.name}</strong> está pronto para o primeiro acesso.</Notice>
                <p>Entre com o e-mail e a senha que você acabou de cadastrar.</p>
                <Link className="button primary register-cta" to={type === 'PERSONAL_TRAINER' ? '/login?perfil=personal' : '/login?perfil=equipe'}>Entrar no Genki</Link>
            </> : <>
                <p className="eyebrow">元気 · SEU NEGÓCIO</p>
                <h1>Criar conta</h1>
                <p>Comece a organizar sua academia ou seus atendimentos como personal trainer.</p>
                <Form label="Criar minha conta" onSave={async d => {
                    if (d.password !== d.confirmPassword) throw new Error('As senhas precisam ser iguais.');
                    const result = await api('/auth/register', 'POST', { name: d.name, email: d.email, password: d.password, organizationName: d.organizationName, type: d.type }, false);
                    setCreated(result);
                }}>
                    <label className="field">TIPO DE NEGÓCIO<select name="type" value={type} onChange={e => setType(e.target.value)}><option value="GYM">Academia / Studio / Empresa esportiva</option><option value="PERSONAL_TRAINER">Personal trainer independente</option></select></label>
                    <Field label={type === 'GYM' ? 'NOME DA ACADEMIA / EMPRESA' : 'NOME PROFISSIONAL / NEGÓCIO'} name="organizationName" minLength={2} maxLength={100} autoComplete="organization" placeholder={type === 'GYM' ? 'Ex.: Academia Movimento' : 'Ex.: Ana Personal'} />
                    <Field label="SEU NOME" name="name" minLength={2} maxLength={100} autoComplete="name" />
                    <Field label="E-MAIL" name="email" type="email" maxLength={254} autoComplete="email" />
                    <Field label="SENHA (MÍNIMO DE 15 CARACTERES)" name="password" type="password" minLength={15} maxLength={128} autoComplete="new-password" />
                    <Field label="CONFIRMAR SENHA" name="confirmPassword" type="password" minLength={15} maxLength={128} autoComplete="new-password" />
                    <p className="muted">O cadastro cria um espaço próprio para seu negócio. Alunos e funcionários recebem acesso pela instituição.</p>
                </Form>
                <p className="login-note">Já tem uma conta? <Link to="/login">Entrar</Link></p>
            </>}
            <p><Link to="/">← Voltar ao site</Link></p>
        </div></section>
    </main>;
}
