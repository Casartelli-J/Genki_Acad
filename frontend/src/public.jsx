import React, { useEffect, useId, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { login } from "./api.js";
import { useAuth } from "./auth.jsx";
import {
  Logo,
  ErrorBox,
  Form,
  Field,
  Pending,
  useData,
  DataState,
} from "./components.jsx";
import "./home.css";

/* ---------- Dados de contato e conteúdo ---------- */

const CONTACT = {
  phone: "(51) 3502-4203",
  tel: "+555135024203",
  wa: "555135024203",
  email: "genki@acad.com",
};
const wa = (text) =>
  `https://wa.me/${CONTACT.wa}?text=${encodeURIComponent(text)}`;

const HOURS = [
  ["2ª à 6ª", "das 6h às 22h", "e-mail, WhatsApp e telefone"],
  ["Sábados", "das 8h às 18h", "e-mail e WhatsApp"],
  ["Domingos e feriados", "das 10h às 14h", "e-mail e WhatsApp"],
];

const BUSINESS = [
  ["一", "Academia", "Alunos, equipe e treinos organizados em um só lugar."],
  [
    "二",
    "Studio",
    "Acompanhamento próximo para turmas e atendimentos menores.",
  ],
  [
    "三",
    "Academia de Lutas",
    "Alunos, professores e a evolução de cada turma.",
  ],
  ["四", "Escola de Natação", "Turmas e professores sempre organizados."],
  ["五", "Beach Tennis", "Alunos e professores do seu espaço esportivo."],
  ["六", "Box de CrossFit", "Alunos, treinadores e treinos do box."],
];

// Marcas ilustrativas (nomes fictícios), apenas para demonstrar o layout.
const LOGOS = [
  "Bioritmu",
  "Blufit",
  "Bodytek",
  "Panobianko",
  "Selfyt",
  "Skyfyt",
  "Workaut Studio",
  "Inspyre Pilates",
  "Vol Pilatis",
  "Tecfyt",
  "Slim Fyt",
  "Kross Kore",
];

const FEATURES = [
  [
    "一",
    "Gestão da academia",
    [
      "Cadastro e vínculo de alunos",
      "Equipe com permissões por cargo",
      "Convites para novos membros",
      "Ambiente próprio para cada academia",
    ],
  ],
  [
    "二",
    "Treinos e acompanhamento",
    [
      "Biblioteca de exercícios",
      "Treinos montados pelos professores",
      "Alunos vinculados a cada professor",
      "Consulta da matrícula pelo aluno",
    ],
  ],
  [
    "三",
    "Operação e gestão",
    [
      "Financeiro e cobranças",
      "Controle de acesso",
      "Relatórios e indicadores",
      "Área da recepção",
    ],
  ],
];

const PROFILES = [
  ["Administração", "Gestão de alunos, funcionários e da organização."],
  ["Professores", "Alunos vinculados, exercícios e treinos em um só lugar."],
  ["Recepção", "Atendimento e cadastros do dia a dia."],
  ["Alunos", "Matrícula e treinos em uma área própria, após o login."],
];

const ADVANTAGES = [
  [
    "Menos planilhas",
    "Centralize cadastros, equipe e treinos em um único sistema.",
  ],
  [
    "Cada pessoa no seu espaço",
    "Permissões por cargo: cada perfil vê somente o que precisa.",
  ],
  [
    "Dados separados por academia",
    "Cada organização tem o seu próprio ambiente.",
  ],
  [
    "Cresce com você",
    "Do personal trainer à academia, o mesmo sistema atende portes diferentes.",
  ],
  [
    "Treino organizado",
    "Professores montam e acompanham o treino dos seus alunos.",
  ],
  [
    "Comece com apoio",
    "Demonstração gratuita e acompanhamento da nossa equipe.",
  ],
];

const FAQ = [
  [
    "Para quais tipos de negócio o Genki serve?",
    "Academias, studios, academias de lutas, escolas de natação, espaços de beach tennis e boxes de CrossFit. Fale com a equipe para ver como adaptar à sua operação.",
  ],
  [
    "A demonstração é gratuita?",
    "Sim. Ela é feita pela nossa equipe e solicitada pelo formulário desta página ou pelos canais de contato.",
  ],
  [
    "Meus alunos também usam o sistema?",
    "Sim. Cada aluno tem uma área própria, acessada com login depois de ser convidado pela academia.",
  ],
  [
    "Uma academia enxerga os dados de outra?",
    "Não. Cada organização tem o seu ambiente, e cada pessoa acessa apenas o que o seu cargo permite.",
  ],
  [
    "Preciso instalar algum programa?",
    "Não. O Genki funciona no navegador, no computador ou no celular.",
  ],
  [
    "Quanto custa?",
    "O valor depende do porte da operação. Entre em contato e receba uma proposta.",
  ],
];

/* ---------- Utilidades ---------- */

const reduceMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// HashRouter usa o "#" nas rotas, então a rolagem entre seções é feita por JS.
function scrollToId(id) {
  const behavior = reduceMotion() ? "auto" : "smooth";
  if (id === "top") return window.scrollTo({ top: 0, behavior });
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior, block: "start" });
  el.focus({ preventScroll: true });
}

function Hours() {
  return (
    <dl className="hours">
      {HOURS.map(([d, h, c]) => (
        <div key={d}>
          <dt>
            {d}, {h}
          </dt>
          <dd>{c}</dd>
        </div>
      ))}
    </dl>
  );
}

function Disclosure({ label, children }) {
  const [open, setOpen] = useState(false),
    ref = useRef(null),
    btn = useRef(null),
    id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div className="disc" ref={ref}>
      <button
        ref={btn}
        type="button"
        className="nav-link"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div
          id={id}
          className="disc-panel"
          onClick={(e) => {
            if (e.target.closest("a,button")) setOpen(false);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/* ---------- Cabeçalho fixo ---------- */

function SiteHeader({ pickType }) {
  const [menu, setMenu] = useState(false);
  const go = (id) => (e) => {
    e.preventDefault();
    setMenu(false);
    scrollToId(id);
  };
  return (
    <header className="site-header">
      <nav className="public-nav" aria-label="Principal">
        <Link className="logo" to="/" aria-label="Genki, voltar ao topo">
          <span>元</span> Genki <small>元気</small>
        </Link>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menu}
          aria-controls="site-links"
          onClick={() => setMenu((m) => !m)}
        >
          Menu
        </button>
        <div id="site-links" className={"nav-links" + (menu ? " open" : "")}>
          <Link to="/modalidades" onClick={() => setMenu(false)}>
            Modalidades
          </Link>
          <Link to="/planos" onClick={() => setMenu(false)}>
            Planos
          </Link>
          <Link to="/sobre" onClick={() => setMenu(false)}>
            Sobre
          </Link>
          <Disclosure label="Tipos de negócio">
            {BUSINESS.map(([, name, desc]) => (
              <button
                type="button"
                className="disc-item"
                key={name}
                onClick={() => {
                  setMenu(false);
                  pickType(name);
                }}
              >
                <strong>{name}</strong>
                <small>{desc}</small>
              </button>
            ))}
          </Disclosure>
          <a href="#/" onClick={go("vantagens")}>
            Vantagens
          </a>
          <Disclosure label="Contato">
            <a
              className="disc-item"
              href={wa("Olá! Gostaria de conhecer o Genki. Podemos conversar?")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <strong>Vendas</strong>
              <small>WhatsApp {CONTACT.phone}</small>
            </a>
            <a
              className="disc-item"
              href={wa("Olá! Gostaria de falar com a equipe do Genki.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <strong>Suporte</strong>
              <small>WhatsApp {CONTACT.phone}</small>
            </a>
            <a className="disc-item" href={`mailto:${CONTACT.email}`}>
              <strong>E-mail</strong>
              <small>{CONTACT.email}</small>
            </a>
            <a className="disc-item" href={`tel:${CONTACT.tel}`}>
              <strong>Telefone</strong>
              <small>{CONTACT.phone}</small>
            </a>
            <Hours />
          </Disclosure>
          <Link className="button" to="/login">
            Entrar
          </Link>
          <Link className="button primary" to="/cadastro">Criar conta</Link>
        </div>
      </nav>
    </header>
  );
}

/* ---------- Formulário de demonstração ---------- */

function DemoForm({ type, setType }) {
  const [sent, setSent] = useState(null);
  function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const lines = [
      "Olá! Quero solicitar uma demonstração gratuita do Genki.",
      "",
      `Nome: ${d.nome}`,
      `Academia: ${d.empresa}`,
      `Tipo de negócio: ${type}`,
      `Alunos: ${d.alunos}`,
      `E-mail: ${d.email}`,
      `Telefone: ${d.telefone}`,
    ];
    if (d.mensagem?.trim()) lines.push("", `Mensagem: ${d.mensagem.trim()}`);
    const text = lines.join("\n");
    setSent({
      wa: wa(text),
      mail: `mailto:${CONTACT.email}?subject=${encodeURIComponent("Solicitação de demonstração — Genki")}&body=${encodeURIComponent(text)}`,
    });
    window.open(wa(text), "_blank", "noopener,noreferrer");
  }
  if (sent)
    return (
      <div className="demo-form" role="status">
        <h3>Solicitação pronta</h3>
        <p>
          Abrimos o WhatsApp com os seus dados. Basta enviar a mensagem e nossa
          equipe retorna para combinar a demonstração.
        </p>
        <div className="actions">
          <a
            className="button primary"
            href={sent.wa}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir WhatsApp novamente
          </a>
          <a className="button" href={sent.mail}>
            Enviar por e-mail
          </a>
          <button
            type="button"
            className="text-button"
            onClick={() => setSent(null)}
          >
            Nova solicitação
          </button>
        </div>
      </div>
    );
  return (
    <form className="demo-form" onSubmit={submit}>
      <h3>Faça uma demonstração gratuita</h3>
      <label className="field">
        NOME COMPLETO
        <input name="nome" autoComplete="name" required />
      </label>
      <label className="field">
        E-MAIL
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="field">
        TELEFONE / WHATSAPP
        <input name="telefone" type="tel" autoComplete="tel" required />
      </label>
      <label className="field">
        NOME DA ACADEMIA
        <input name="empresa" autoComplete="organization" required />
      </label>
      <label className="field">
        TIPO DE NEGÓCIO
        <select value={type} onChange={(e) => setType(e.target.value)} required>
          <option value="" disabled>
            Selecione
          </option>
          {BUSINESS.map(([, n]) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        NÚMERO DE ALUNOS
        <select name="alunos" defaultValue="" required>
          <option value="" disabled>
            Selecione
          </option>
          {[
            "Ainda vou abrir",
            "Até 100",
            "101 a 300",
            "301 a 600",
            "Mais de 600",
          ].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
      <label className="field">
        MENSAGEM (OPCIONAL)
        <textarea name="mensagem" rows="3" />
      </label>
      <label className="consent">
        <input type="checkbox" name="consent" required /> Autorizo a equipe do
        Genki a entrar em contato sobre esta demonstração.
      </label>
      <button type="submit" className="primary">
        Solicitar demonstração gratuita
      </button>
      <p className="muted">
        A demonstração é gratuita e agendada pela nossa equipe após o seu
        contato.
      </p>
    </form>
  );
}

/* ---------- Rodapé e botão do WhatsApp ---------- */

function SiteFooter({ pickType }) {
  const go = (id) => (e) => {
    e.preventDefault();
    scrollToId(id);
  };
  return (
    <footer className="public-footer site-footer">
      <div>
        <section>
          <h2>Genki 元気</h2>
          <p>Sistema de gestão para academias e negócios fitness.</p>
        </section>
        <section>
          <h3>Tipos de negócio</h3>
          <ul>
            {BUSINESS.map(([, n]) => (
              <li key={n}>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => pickType(n)}
                >
                  {n}
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Contato</h3>
          <ul>
            <li>
              <a
                href={wa(
                  "Olá! Gostaria de conhecer o Genki. Podemos conversar?",
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                Vendas
              </a>
            </li>
            <li>
              <a
                href={wa("Olá! Gostaria de falar com a equipe do Genki.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Suporte
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </li>
            <li>
              <a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
            </li>
          </ul>
          <Hours />
        </section>
        <section>
          <h3>Acesso</h3>
          <ul>
            <li>
              <Link to="/login">Entrar</Link>
            </li>
            <li>
              <a href="#/" onClick={go("demo")}>
                Solicitar demonstração
              </a>
            </li>
            <li>
              <Link to="/modalidades" onClick={() => setMenu(false)}>
                Modalidades
              </Link>
              <Link to="/planos" onClick={() => setMenu(false)}>
                Planos
              </Link>
              <Link to="/sobre" onClick={() => setMenu(false)}>
                Sobre
              </Link>
            </li>
          </ul>
        </section>
      </div>
      <hr />
      <small>© Genki</small>
    </footer>
  );
}

function WhatsAppFloat() {
  return (
    <a
      className="wa-float"
      href={wa("Olá! Gostaria de conhecer o Genki.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com o Genki pelo WhatsApp"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d="M12 3.2a8.8 8.8 0 0 0-7.55 13.3L3.2 20.8l4.4-1.15A8.8 8.8 0 1 0 12 3.2Z"
          strokeWidth="1.5"
        />
        <g transform="translate(6.2 6.2) scale(.52)">
          <path
            strokeWidth="2.2"
            d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
          />
        </g>
      </svg>
    </a>
  );
}

/* ---------- Home institucional (B2B) ---------- */

function CatalogPage({ page }) {
  const slug = import.meta.env.VITE_PUBLIC_ORG_SLUG,
    data = useData(
      slug && page !== "sobre"
        ? "/public/organizations/" + encodeURIComponent(slug) + "/catalog"
        : null,
    );
  const [type, setType] = useState("Academia");
  const title =
    page === "modalidades"
      ? "Modalidades"
      : page === "planos"
        ? "Planos"
        : "Sobre a Genki";
  return (
    <>
      <header className="site-header">
        <nav className="public-nav">
          <Logo />
          <div className="actions">
            <Link to="/">Home</Link>
            <Link to="/modalidades">Modalidades</Link>
            <Link to="/planos">Planos</Link>
            <Link to="/sobre">Sobre</Link>
            <Link className="button primary" to="/login">
              Entrar
            </Link>
          </div>
        </nav>
      </header>
      <main className="public-main">
        <section className="public-section">
          <p className="eyebrow">元気 · MADE FOR MOVEMENT</p>
          <h1>{title}</h1>
          {page === "sobre" ? (
            <>
              <p>
                Genki é uma plataforma de gestão de academias e espaços
                esportivos, criada para integrar administração, recepção,
                professores e alunos.
              </p>
              <div className="three">
                {ADVANTAGES.map(([t, d]) => (
                  <article className="rule-card" key={t}>
                    <h3>{t}</h3>
                    <p>{d}</p>
                  </article>
                ))}
              </div>
              <h2>Contato</h2>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> ·{" "}
              <a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
            </>
          ) : slug ? (
            <DataState state={data}>
              {(r) => (
                <>
                  <h2>{r.name}</h2>
                  <div className="three">
                    {(page === "planos" ? r.gymPlans : r.modalities).map(
                      (p) => (
                        <article className="rule-card" key={p.id}>
                          <h3>{p.name}</h3>
                          {page === "planos" && (
                            <p>
                              {(p.priceCents / 100).toLocaleString("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                              })}{" "}
                              / {p.durationDays} dias
                            </p>
                          )}
                          <a
                            className="button primary"
                            href={wa(
                              `Olá! Tenho interesse em ${p.name} da ${r.name}.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Tenho interesse
                          </a>
                        </article>
                      ),
                    )}
                  </div>
                  {!(page === "planos" ? r.gymPlans : r.modalities).length && (
                    <p>Nenhum item ativo cadastrado.</p>
                  )}
                </>
              )}
            </DataState>
          ) : page === "modalidades" ? (
            <div className="three">
              {BUSINESS.map(([k, t, d]) => (
                <article className="rule-card" key={t}>
                  <span className="kanji">{k}</span>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </article>
              ))}
            </div>
          ) : (
            <>
              <p>
                Os valores dos planos são definidos por cada academia. Entre em
                contato para conhecer as opções e realizar sua matrícula com a
                recepção.
              </p>
              <a
                className="button primary"
                href={wa("Olá! Quero conhecer os planos disponíveis.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar planos
              </a>
            </>
          )}
        </section>
        <section className="public-section">
          <DemoForm type={type} setType={setType} />
        </section>
      </main>
      <SiteFooter pickType={setType} />
    </>
  );
}
function PublicPage({ page }) {
  const [type, setType] = useState("");
  useEffect(() => {
    document.title = "Genki — Sistema de gestão para academias";
  }, []);
  if (page && page !== "home") return <CatalogPage page={page} />;
  const pickType = (name) => {
    setType(name);
    scrollToId("demo");
  };
  const go = (id) => (e) => {
    e.preventDefault();
    scrollToId(id);
  };
  return (
    <>
      <SiteHeader pickType={pickType} />
      <main className="public-main">
        <section className="hero" id="inicio">
          <div>
            <p className="eyebrow">元気 · GESTÃO PARA ACADEMIAS</p>
            <h1>
              Sua academia sob controle.
              <br />
              Em um só sistema.
            </h1>
            <p>
              O Genki reúne administração, professores e alunos em uma
              plataforma simples, para academias que querem organizar a operação
              sem complicação.
            </p>
            <div className="actions">
              <Link className="button primary" to="/cadastro">Criar minha conta</Link>
              <a className="button" href="#/" onClick={go("demo")}>
                Solicitar demonstração gratuita
              </a>
              <a className="button" href="#/" onClick={go("funcionalidades")}>
                Conhecer funcionalidades
              </a>
            </div>
          </div>
          <div
            className="hero-art"
            role="img"
            aria-label="Ilustração de academia com equipamentos de musculação"
          >
            <span>
              元<br />気
            </span>
            <small>GENKI · MADE FOR MOVEMENT</small>
            <svg viewBox="0 0 400 280" aria-hidden="true">
              <circle cx="220" cy="92" r="68" fill="#c4a88b" />
              <path
                d="M0 235L124 114 191 180 270 95 400 230V280H0"
                fill="#9a9d84"
              />
              <path
                d="M0 260L120 185 210 245 320 160 400 220V280H0"
                fill="#777b60"
              />
              <g stroke="#49382c" strokeWidth="8" fill="none">
                <path d="M105 250V80H300V250M105 100H300M135 250H270M135 160H270" />
                <path d="M115 160H290" strokeWidth="5" />
              </g>
              <g fill="#49382c">
                <rect x="140" y="135" width="15" height="50" rx="3" />
                <rect x="250" y="135" width="15" height="50" rx="3" />
              </g>
            </svg>
          </div>
        </section>

        <section className="public-section" aria-labelledby="clientes-t">
          <p className="eyebrow">ACADEMIAS LICENCIADAS</p>
          <h2 id="clientes-t">Academias que usam o Genki</h2>
          <ul className="wordmarks">
            {LOGOS.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <p className="muted">
            Marcas ilustrativas: nomes fictícios usados apenas para demonstrar o
            layout.
          </p>
        </section>

        <section className="public-section" id="funcionalidades" tabIndex={-1}>
          <p className="eyebrow">FUNCIONALIDADES</p>
          <h2>Tudo o que a sua academia precisa para operar.</h2>
          <div className="three">
            {FEATURES.map(([k, t, items], i) => (
              <article className="rule-card" key={t}>
                <span className="kanji">{k}</span>
                <h3>{t}</h3>
                <ul className="ticks">
                  {items.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="public-section" id="tipos" tabIndex={-1}>
          <p className="eyebrow">TIPOS DE NEGÓCIO</p>
          <h2>Feito para diferentes negócios fitness.</h2>
          <div className="three">
            {BUSINESS.map(([k, n, d]) => (
              <button
                type="button"
                className="rule-card biz"
                key={n}
                onClick={() => pickType(n)}
              >
                <span className="kanji">{k}</span>
                <h3>{n}</h3>
                <p>{d}</p>
                <span className="go">Quero para o meu negócio →</span>
              </button>
            ))}
          </div>
        </section>

        <section className="public-section" id="perfis" tabIndex={-1}>
          <p className="eyebrow">PERFIS</p>
          <h2>Um espaço para cada perfil.</h2>
          <p className="muted">
            Todos os acessos acontecem depois do login, de acordo com o cargo de
            cada pessoa.
          </p>
          <div className="four">
            {PROFILES.map(([t, d]) => (
              <article className="rule-card" key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-section" id="vantagens" tabIndex={-1}>
          <p className="eyebrow">VANTAGENS</p>
          <h2>Por que escolher o Genki.</h2>
          <div className="three">
            {ADVANTAGES.map(([t, d]) => (
              <article className="rule-card" key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="public-section" id="faq" tabIndex={-1}>
          <p className="eyebrow">PERGUNTAS FREQUENTES</p>
          <h2>Respostas rápidas.</h2>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details className="faq-item" key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="demo" id="demo" tabIndex={-1}>
          <div className="demo-info">
            <p className="eyebrow">DEMONSTRAÇÃO GRATUITA</p>
            <h2>Veja o Genki na prática.</h2>
            <p>
              A demonstração é gratuita e acontece somente mediante contato com
              a nossa equipe. Preencha o formulário ou fale com a gente pelos
              canais abaixo.
            </p>
            <ul className="contact-list">
              <li>
                <strong>WhatsApp</strong>
                <a
                  href={wa(
                    "Olá! Gostaria de conhecer o Genki. Podemos conversar?",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {CONTACT.phone}
                </a>
              </li>
              <li>
                <strong>Telefone</strong>
                <a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
              </li>
              <li>
                <strong>E-mail</strong>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </li>
            </ul>
            <Hours />
          </div>
          <DemoForm type={type} setType={setType} />
        </section>
      </main>
      <SiteFooter pickType={pickType} />
      <WhatsAppFloat />
    </>
  );
}

/* ---------- Login por perfil ---------- */

function Login() {
  const a = useAuth(),
    nav = useNavigate(),
    [params, setParams] = useSearchParams(),
    [forgot, setForgot] = useState(false),
    [submitting, setSubmitting] = useState(false);
  const tabs = [["Equipe", "TEAM", "equipe"], ["Aluno", "STUDENT", "aluno"], ["Personal", "PERSONAL", "personal"]];
  const selected = tabs.find(t => t[2] === params.get("perfil")) || tabs[0];
  if (a.user) return <Navigate to={a.destination} replace />;
  return (
    <main className="login">
      <aside>
        <Logo />
        <div className="big-kanji">
          元<br />気
        </div>
        <div>
          Movimento é vida.
          <br />
          <small>© Genki</small>
        </div>
      </aside>
      <section>
        <div className="login-form">
          <h1>Entrar</h1>
          <p>Acesse sua conta para continuar.</p>
          <div className="tabs">
            {tabs.map(([label, profile, slug]) => (
              <button
                className={selected[1] === profile ? "active" : ""}
                key={profile}
                type="button"
                aria-pressed={selected[1] === profile}
                disabled={submitting}
                onClick={() => { setParams({ perfil: slug }, { replace: true }); setForgot(false); }}
              >
                {label}
              </button>
            ))}
          </div>
          <ErrorBox error={a.error} />
          <Form
            key={selected[1]}
            label="Entrar"
            onSave={async (d) => {
              setSubmitting(true);
              try {
                await login(d.email, d.password, false, selected[1]);
                const destination = await a.load();
                nav(destination, { replace: true });
              } finally { setSubmitting(false); }
            }}
          >
            <Field
              label="E-MAIL"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="nome@exemplo.com"
            />
            <Field
              label="SENHA"
              name="password"
              type="password"
              autoComplete="current-password"
            />
            <div className="login-options">
              <button
                type="button"
                className="text-button"
                onClick={() => setForgot(!forgot)}
              >
                Esqueci a senha
              </button>
            </div>
            {forgot && (
              <Pending text="A recuperação de senha ainda não está disponível. Procure a recepção." />
            )}
          </Form>
          <p className="login-note">Tem uma academia ou trabalha como personal independente? <Link to="/cadastro">Criar conta →</Link></p>
          <Link to="/">← Voltar ao site</Link>
        </div>
      </section>
    </main>
  );
}

export { PublicPage, Login };
