import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultSpace, isPublicPath } from '../src/config.js';
const source = (await readFile(new URL('../src/api.js', import.meta.url), 'utf8')).replace('import.meta.env.VITE_API_URL', 'undefined');
const storage = () => { const map = new Map(); return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) }; };
const response = (data, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: {'Content-Type':'application/json'} });
const creds = {accessToken:'access-old', refreshToken:'refresh-old'};
let counter = 0;
async function setup(fetcher) {
    globalThis.sessionStorage = storage(); globalThis.localStorage = storage(); globalThis.fetch = fetcher;
    const api = await import('data:text/javascript;base64,' + Buffer.from(source + '\n// ' + (++counter)).toString('base64'));
    api.saveSession(creds, true);
    return api;
}
test('destinos padrão por cargo e separação de páginas públicas', () => {
    for (const [role, space] of [['STUDENT','aluno'],['TRAINER','professor'],['RECEPTIONIST','recepcao'],['OWNER','admin'],['ADMIN','admin']]) assert.equal(defaultSpace([role]), space);
    for (const p of ['/', '/modalidades', '/planos/', '/sobre', '/login', '/personal']) assert.equal(isPublicPath(p), true);
    for (const p of ['/painel', '/aluno/dashboard', '/professor/treinos', '/admin/financeiro', '/recepcao/acessos', '/personal/dashboard']) assert.equal(isPublicPath(p), false);
});
test('logout limpa as duas armazenagens imediatamente e revoga via API, sem refresh', async () => {
    const calls = []; let finish;
    const a = await setup((url, init) => { calls.push([url, init]); return new Promise(resolve => finish = resolve); });
    const result = a.logout();
    assert.equal(a.hasSession(), false); assert.equal(localStorage.getItem('genki-session'), null); assert.equal(sessionStorage.getItem('genki-session'), null);
    assert.equal(calls.length, 1); assert.equal(calls[0][0], '/api/v1/auth/logout'); assert.equal(calls[0][1].headers.Authorization, 'Bearer access-old'); assert.equal(calls[0][1].keepalive, true);
    finish(response(null, 204)); await result;
});
test('refresh em andamento não restaura sessão encerrada', async () => {
    let finishRefresh, refreshStarted;
    const started = new Promise(resolve => refreshStarted = resolve);
    const calls = [];
    const a = await setup(async (url, init) => {
        calls.push(url);
        if (url.endsWith('/auth/refresh')) { refreshStarted(); return new Promise(resolve => finishRefresh = resolve); }
        if (url.endsWith('/auth/logout')) return response(null, 204);
        return response({message:'expired'}, 401);
    });
    const request = a.api('/auth/me'); const rejected = assert.rejects(request, /Sessão encerrada/);
    await started; await a.logout(); finishRefresh(response({accessToken:'new',refreshToken:'new-refresh'})); await rejected;
    assert.equal(a.hasSession(), false); assert.equal(calls.filter(x=>x.endsWith('/auth/me')).length, 1);
});
test('falha de rede permite tentar revogar novamente sem restaurar tokens', async () => {
    let count = 0;
    const a = await setup(async () => { if (++count === 1) throw Error('offline'); return response(null, 204); });
    await assert.rejects(a.logout(), /não foi possível confirmar/); assert.equal(a.hasSession(), false);
    await a.retryLogout(); assert.equal(count, 2); assert.equal(a.hasSession(), false);
});
test('login que termina depois de sair da página não autentica novamente', async () => {
    let finishLogin; const calls = [];
    const a = await setup(async (url, init) => {
        calls.push([url,init.headers.Authorization]);
        if (url.endsWith('/auth/login')) return new Promise(resolve => finishLogin=resolve);
        return response(null, 204);
    });
    await a.logout();
    const login = a.login('test@example.test','password'); const rejected = assert.rejects(login,/Sessão encerrada/);
    await a.logout(); finishLogin(response({accessToken:'late',refreshToken:'late-refresh'})); await rejected;
    assert.equal(a.hasSession(),false); assert.ok(calls.some(([url,auth])=>url.endsWith('/auth/logout')&&auth==='Bearer late'));
});
