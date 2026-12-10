import React, { useState, useEffect, useContext, createContext, useCallback } from 'react';
import { api, logout, hasSession, onExpired, sessionVersion, retryLogout, getLoginProfile } from './api.js';
import { profileDestination, selectLoginMembership } from './config.js';

const Context = createContext(null), useAuth = () => useContext(Context);

function AuthProvider({ children }) {
    const [user, setUser] = useState(null), [orgs, setOrgs] = useState([]), [orgId, setOrgId] = useState(''), [loading, setLoading] = useState(hasSession()), [error, setError] = useState(null), [logoutError, setLogoutError] = useState(null);
    const clear = useCallback(() => { setUser(null); setOrgs([]); setOrgId(''); setLoading(false); setError(null); }, []);
    const signOut = useCallback(() => {
        const request = logout();
        clear();
        return request.then(() => setLogoutError(null)).catch(e => { setLogoutError(e); throw e; });
    }, [clear]);
    const retrySignOut = useCallback(() => retryLogout().then(() => setLogoutError(null)).catch(setLogoutError), []);
    async function load() {
        const expected = sessionVersion();
        setLoading(true); setError(null);
        try {
            const u = await api('/auth/me');
            const o = await api('/organizations');
            if (!hasSession() || expected !== sessionVersion()) throw new Error('Sessão encerrada.');
            const active = o.filter(x => x.organization.status === 'ACTIVE');
            const profile = getLoginProfile();
            const platform = u.isPlatformAdmin && (!profile || profile === 'TEAM');
            const selected = selectLoginMembership(active, platform ? null : profile);
            setUser(u); setOrgs(o);
            // Ordinary accounts use their active membership, not a tenant selector.
            setOrgId(old => platform && active.some(x => x.organization.id === old) ? old : selected?.organization.id || '');
            return platform ? '/painel' : profileDestination(selected, profile);
        } catch (e) {
            if (expected === sessionVersion()) setError(e);
            throw e;
        } finally { if (expected === sessionVersion()) setLoading(false); }
    }
    useEffect(() => {
        onExpired(clear);
        if (hasSession()) load().catch(() => {});
        return () => onExpired(() => {});
    }, [clear]);
    const org = orgs.find(x => x.organization.id === orgId && x.organization.status === 'ACTIVE');
    const roles = org?.roles.map(r => r.role) || [];
    const profile = getLoginProfile();
    const isPlatformAdmin = user?.isPlatformAdmin === true && (!profile || profile === 'TEAM');
    const destination = isPlatformAdmin ? '/painel' : profileDestination(org, profile);
    return <Context.Provider value={{
        user, org, orgs, isPlatformAdmin, destination, profile,
        setOrgId: id => { if (isPlatformAdmin && orgs.some(x => x.organization.id === id && x.organization.status === 'ACTIVE')) setOrgId(id); },
        loading, error, load, signOut, logoutError, retrySignOut,
        prefix: org ? `/organizations/${org.organization.id}` : null, roles
    }}>{children}</Context.Provider>;
}
export { AuthProvider, useAuth };
