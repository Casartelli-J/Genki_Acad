import React, { useState, useEffect, useContext, createContext } from 'react';
import { api, logout, hasSession, onExpired } from './api.js';

const Context = createContext(null), useAuth = () => useContext(Context);

function AuthProvider({ children }) {
    const [user, setUser] = useState(null), [orgs, setOrgs] = useState([]), [orgId, setOrgId] = useState(''), [loading, setLoading] = useState(hasSession()), [error, setError] = useState(null); async function load() {
        setLoading(true); setError(null); try {
            const u = await api('/auth/me');
            const o = await api('/organizations');
            setUser(u);
            setOrgs(o);
            setOrgId(old => o.some(x => x.organization.id === old && x.organization.status === 'ACTIVE') ? old : o.find(x => x.organization.status === 'ACTIVE')?.organization.id || '');
        }
            catch (e) {
                setError(e);
                throw e;
            }
            finally {
            setLoading(false);
        }
    } useEffect(() => {
        onExpired(() => { setUser(null); setOrgs([]); setOrgId(''); }); if (hasSession())
            load().catch(() => { });
    }, []); const org = orgs.find(x => x.organization.id === orgId); return <Context.Provider value={{
        user, org, orgs, setOrgId, loading, error, load, signOut: async () => {
            try {
                await logout();
            }
            finally {
                setUser(null);
                setOrgs([]);
                setOrgId('');
            }
        }, prefix: org ? `/organizations/${org.organization.id}` : null, roles: org?.roles.map(r => r.role) || []
    }}>{children}</Context.Provider>;
}

export { AuthProvider, useAuth };
