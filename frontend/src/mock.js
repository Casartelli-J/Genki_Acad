// Modo demonstração: simula a API dentro do navegador, sem backend e sem banco de dados.
// Só é ativado quando VITE_MOCK=true (arquivo .env.local). Nada é salvo.
if (import.meta.env.DEV && import.meta.env.VITE_MOCK === 'true') {
    const base = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');
    const realFetch = window.fetch.bind(window);
    const ORG = 'org-demo';

    // O perfil é escolhido pelo e-mail digitado no login.
    const WHO = {
        aluno: { role: 'STUDENT', name: 'Aluno Demo' },
        professor: { role: 'TRAINER', name: 'Professor Demo' },
        personal: { role: 'TRAINER', name: 'Personal Demo' },
        recepcao: { role: 'RECEPTIONIST', name: 'Recepção Demo' },
        admin: { role: 'OWNER', name: 'Administrador Demo' },
    };
    const kindOf = (email = '') => /recep/i.test(email) ? 'recepcao' : /personal/i.test(email) ? 'personal' : /prof/i.test(email) ? 'professor' : /admin|dono|owner/i.test(email) ? 'admin' : 'aluno';

    const STUDENTS = [
        { id: 'st-1', status: 'ACTIVE', enrolledAt: '2026-03-02', birthDate: '1998-05-14', objective: 'Hipertrofia', user: { name: 'Ana Souza', email: 'ana@exemplo.com' } },
        { id: 'st-2', status: 'ACTIVE', enrolledAt: '2026-05-18', birthDate: '1990-11-03', objective: 'Emagrecimento', user: { name: 'Bruno Lima', email: 'bruno@exemplo.com' } },
        { id: 'st-3', status: 'PAUSED', enrolledAt: '2026-01-12', birthDate: '2001-02-27', objective: '', user: { name: 'Carla Dias', email: 'carla@exemplo.com' } },
    ];
    const PERSONAL_STUDENTS = ['Ana Souza', 'Bruno Lima', 'Carla Dias', 'Diego Alves', 'Elisa Rocha', 'Fábio Costa', 'Gabi Nunes'].map((name, i) => ({
        id: 'ps-' + (i + 1), status: i === 6 ? 'PAUSED' : 'ACTIVE', enrolledAt: '2026-0' + (i + 1) + '-10', birthDate: '1995-01-1' + i, objective: i % 2 ? 'Emagrecimento' : 'Hipertrofia',
        user: { name, email: name.split(' ')[0].toLowerCase() + '@exemplo.com' },
    }));
    // personal.pendente@... e personal.vencida@... mostram os outros estados da carteira.
    const credential = (email) => ({ number: '000000-G/RS', issuer: 'CREF', validUntil: /vencida/i.test(email) ? '2026-01-31' : '2027-06-30', status: /pendente/i.test(email) ? 'PENDING' : 'APPROVED', notes: '' });
    const EXERCISES = [
        { id: 'ex-1', name: 'Supino reto', muscleGroup: 'CHEST', trackingType: 'REPS', isActive: true, description: '', videoUrl: null, createdById: 'm-2' },
        { id: 'ex-2', name: 'Agachamento livre', muscleGroup: 'LEGS', trackingType: 'REPS', isActive: true, description: '', videoUrl: null, createdById: 'm-2' },
        { id: 'ex-3', name: 'Prancha', muscleGroup: 'CORE', trackingType: 'TIME', isActive: false, description: '', videoUrl: null, createdById: 'm-2' },
    ];
    const MEMBERS = [
        { id: 'm-1', status: 'ACTIVE', roles: [{ role: 'OWNER' }], user: { name: 'Administrador Demo', email: 'admin@genki.demo' } },
        { id: 'm-2', status: 'ACTIVE', roles: [{ role: 'TRAINER' }], user: { name: 'Professor Demo', email: 'professor@genki.demo' } },
        { id: 'm-3', status: 'ACTIVE', roles: [{ role: 'STUDENT' }], user: { name: 'Ana Souza', email: 'ana@exemplo.com' } },
    ];

    const json = (data, status = 200) => new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
    const tokens = (email) => { const t = 'demo.' + encodeURIComponent(email); return { accessToken: t, refreshToken: t, tokenType: 'Bearer', expiresIn: 900 }; };
    const emailFrom = (token = '') => token.startsWith('demo.') ? decodeURIComponent(token.slice(5)) : '';
    const membership = (email) => ({ id: 'm-me', status: 'ACTIVE', roles: [{ role: WHO[kindOf(email)].role }], organization: { id: ORG, name: 'Genki Academia (demo)', slug: 'genki-demo', type: 'GYM', status: 'ACTIVE' } });

    function route(path, method, body, email) {
        if (path === '/auth/login' && method === 'POST') {
            if (!body?.email || body.password === 'errada') return json({ statusCode: 401, message: 'E-mail ou senha incorretos.' }, 401);
            return json(tokens(body.email));
        }
        if (path === '/auth/refresh' && method === 'POST') {
            const e = emailFrom(body?.refreshToken);
            return e ? json(tokens(e)) : json({ statusCode: 401, message: 'Sessão expirada.' }, 401);
        }
        if (path === '/users' && method === 'POST') return json({ id: 'u-demo', name: body?.name, email: body?.email }, 201);
        if (!email) return json({ statusCode: 401, message: 'Não autenticado.' }, 401);

        if (path === '/auth/logout') return json(null, 204);
        if (path === '/auth/me') return json({ id: 'u-demo', name: WHO[kindOf(email)].name, email });
        if (path === '/organizations') return json(method === 'GET' ? [membership(email)] : membership(email));
        if (path === '/memberships/invitations') return json([]);

        const org = '/organizations/' + ORG;
        if (!path.startsWith(org + '/')) return json({ statusCode: 404, message: 'Rota não simulada no modo demonstração.' }, 404);
        const p = path.slice(org.length);

        if (method !== 'GET') return method === 'DELETE' ? json(null, 204) : json({ ...(body || {}), id: 'novo-demo' });

        if (p === '/students/me') return json({ id: 'st-me', status: 'ACTIVE', enrolledAt: '2026-02-10', birthDate: '1999-08-21', objective: 'Condicionamento e saúde', user: { name: WHO[kindOf(email)].name, email } });
        if (p === '/students') return json(STUDENTS);
        if (p === '/trainers/me/students') return json(kindOf(email) === 'personal' ? PERSONAL_STUDENTS : STUDENTS.slice(0, 2));
        if (p === '/trainers/me/credential') return json(credential(email));
        if (p === '/trainers') return json([{ id: 'tr-1', user: { name: 'Professor Demo', email: 'professor@genki.demo' } }]);
        if (p === '/memberships') return json(MEMBERS);
        if (p === '/exercises') return json(EXERCISES);
        if (p === '/workouts') return json([]);
        let m;
        if ((m = p.match(/^\/students\/([^/]+)\/trainers$/))) return json([{ id: 'l-1', trainerMembershipId: 'tr-1', trainer: { user: { name: 'Professor Demo' } } }]);
        if ((m = p.match(/^\/students\/([^/]+)$/))) return json(STUDENTS.find(s => s.id === m[1]) || STUDENTS[0]);
        return json({ statusCode: 404, message: 'Rota não simulada no modo demonstração.' }, 404);
    }

    window.fetch = async (input, init = {}) => {
        const url = typeof input === 'string' ? input : input.url;
        if (!url.startsWith(base + '/')) return realFetch(input, init);
        const path = url.slice(base.length).split('?')[0];
        const method = (init.method || 'GET').toUpperCase();
        const body = init.body ? JSON.parse(init.body) : undefined;
        const auth = init.headers?.Authorization || '';
        await new Promise(r => setTimeout(r, 250));
        return route(path, method, body, emailFrom(auth.replace(/^Bearer /, '')));
    };

    const banner = () => {
        const el = document.createElement('div');
        el.textContent = 'Modo demonstração · dados fictícios · nada é salvo';
        el.setAttribute('role', 'status');
        Object.assign(el.style, { position: 'fixed', left: '14px', bottom: '14px', zIndex: '100', background: '#4a3426', color: '#fff', font: '12px/1.2 system-ui, sans-serif', padding: '8px 12px', borderRadius: '2px' });
        document.body.appendChild(el);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner); else banner();
}
