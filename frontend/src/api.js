const base = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');
let tokens = null, persistent = false, pending = null, expired = () => {}, version = 0;
const pendingRevocations = new Set();
let revocationRequest = null;
try {
    const saved = sessionStorage.getItem('genki-session') || localStorage.getItem('genki-session');
    tokens = saved ? JSON.parse(saved) : null;
    persistent = !!localStorage.getItem('genki-session');
} catch { tokens = null; }
export const hasSession = () => !!tokens;
export const getLoginProfile = () => tokens?.loginProfile || null;
export const sessionVersion = () => version;
export const onExpired = fn => { expired = fn; };
export function saveSession(value, remember = persistent) {
    tokens = value; persistent = remember;
    sessionStorage.removeItem('genki-session'); localStorage.removeItem('genki-session');
    if (value) (remember ? localStorage : sessionStorage).setItem('genki-session', JSON.stringify(value));
}
async function raw(path, method, body, token, keepalive = false) {
    const res = await fetch(base + path, { method, keepalive, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
        const err = new Error(Array.isArray(data?.message) ? data.message.join(' • ') : data?.message || `Erro HTTP ${res.status}`);
        err.status = res.status;
        throw err;
    }
    if (res.status !== 204 && data === null) throw new Error('Resposta inválida da API. Verifique o servidor.');
    return data;
}
const sessionEnded = () => Object.assign(new Error('Sessão encerrada. Entre novamente.'), { status: 401 });
async function refresh(expected) {
    if (expected !== version || !tokens?.refreshToken) throw sessionEnded();
    if (!pending || pending.version !== expected) {
        const original = tokens;
        const task = { version: expected };
        pending = task;
        task.promise = raw('/auth/refresh', 'POST', { refreshToken: original.refreshToken }).then(t => {
            if (version !== expected || tokens !== original) throw sessionEnded();
            saveSession({ ...t, loginProfile: original.loginProfile });
        }).catch(e => {
            if (version === expected && tokens === original && [400, 401, 403].includes(e.status)) {
                version++; saveSession(null); expired();
            }
            throw e;
        }).finally(() => { if (pending === task) pending = null; });
    }
    return pending.promise;
}
export async function api(path, method = 'GET', body, auth = true) {
    const expected = version, used = tokens?.accessToken;
    try {
        const result = await raw(path, method, body, auth ? used : null);
        if (auth && expected !== version) throw sessionEnded();
        return result;
    } catch (e) {
        if (e.status === 401 && auth && expected === version && tokens?.refreshToken) {
            if (used === tokens.accessToken) await refresh(expected);
            if (expected !== version || !tokens) throw sessionEnded();
            const result = await raw(path, method, body, tokens.accessToken);
            if (expected !== version) throw sessionEnded();
            return result;
        }
        throw e;
    }
}
// Only logout uses an expired signed access token; the API checks its signature
// and revokes its session, so a refresh in flight cannot restore that session.
export async function retryLogout() {
    if (revocationRequest) {
        await revocationRequest;
        if (!pendingRevocations.size) return;
        return retryLogout();
    }
    if (!pendingRevocations.size) return;
    const batch = [...pendingRevocations];
    revocationRequest = Promise.allSettled(batch.map(async token => {
        await raw('/auth/logout', 'POST', undefined, token, true);
        pendingRevocations.delete(token);
    })).then(results => {
        if (results.some(r => r.status === 'rejected')) throw new Error('Sessão removida deste navegador, mas não foi possível confirmar o encerramento no servidor. Tente novamente.');
    });
    try { await revocationRequest; } finally { revocationRequest = null; }
}
export async function login(email, password, remember = false, profile) {
    const expected = ++version;
    const t = await api('/auth/login', 'POST', { email, password, ...(profile ? { profile } : {}) }, false);
    if (expected !== version) {
        pendingRevocations.add(t.accessToken);
        await retryLogout();
        throw sessionEnded();
    }
    saveSession({ ...t, loginProfile: profile }, remember);
}
export function logout() {
    const token = tokens?.accessToken;
    version++;
    saveSession(null, false); // synchronous: back navigation cannot restore the session
    if (token) pendingRevocations.add(token);
    return retryLogout();
}
