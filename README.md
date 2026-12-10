# Genki — Frontend React/Vite

Consulte o `README.md` da raiz para instalação, variáveis, migrations e primeiro acesso. Consulte `REVISAO.md` da raiz para inventário atualizado e limitações.

```bash
npm ci
npm run dev
```

O Vite encaminha `/api/v1` para a API local em `http://127.0.0.1:3000`. Configure `.env` a partir de `.env.example`. `VITE_PUBLIC_ORG_SLUG` ativa catálogo público para a organização escolhida. O modo de demonstração local foi removido; a autenticação usa exclusivamente a API real. As rotas usam HashRouter. Telas novas reutilizam o layout, componentes de formulário, tabela, painel e identidade visual existentes.
