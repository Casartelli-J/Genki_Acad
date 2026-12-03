const base = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');
let tokens = null, persistent = false, pending = null, expired = () => { };
try {
    const saved = sessionStorage.getItem('genki-session') || localStorage.getItem('genki-session');
    tokens = saved ? JSON.parse(saved) : null;
    persistent = !!localStorage.getItem('genki-session');
}
catch {
    tokens = null;
}
export const hasSession = () => !!tokens;
export const onExpired = fn => { expired = fn; };
export function saveSession(value, remember = persistent) {
    tokens = value; persistent = remember; sessionStorage.removeItem('genki-session'); localStorage.removeItem('genki-session'); if (value)
        (remember ? localStorage : sessionStorage).setItem('genki-session', JSON.stringify(value));
}
async function raw(path, method, body, token) {
    const res = await fetch(base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }); const data = res.status === 204 ? null : await res.json().catch(() => null); if (!res.ok) {
        const err = new Error(Array.isArray(data?.message) ? data.message.join(' • ') : data?.message || `Erro HTTP ${res.status}`);
        err.status = res.status;
        throw err;
    } if (res.status !== 204 && data === null)
        throw new Error('Resposta inválida da API. Verifique o servidor.'); return data;
}
async function refresh() {
    if (!pending) {
        const original = tokens;
        pending = raw('/auth/refresh', 'POST', { refreshToken: original.refreshToken }).then(t => {
            if (tokens === original)
                saveSession(t);
        }).catch(e => {
            if (tokens === original) {
                saveSession(null);
                expired();
            } throw e;
        }).finally(() => pending = null);
    } return pending;
}
export async function api(path, method = 'GET', body, auth = true) {
    const used = tokens?.accessToken; try {
        return await raw(path, method, body, auth ? used : null);
    }
        catch (e) {
            if (e.status === 401 && auth && tokens?.refreshToken) {
                if (used === tokens.accessToken)
                    await refresh();
                return raw(path, method, body, tokens?.accessToken);
            }
            throw e;
        }
}
export const login = (email, password, remember) => api('/auth/login', 'POST', { email, password }, false).then(t => saveSession(t, remember));
export async function logout() {
    try {
        await api('/auth/logout', 'POST');
    }
    finally {
        saveSession(null);
    }
}
