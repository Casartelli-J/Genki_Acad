import React, { useState, useEffect } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";
import { api } from "./api.js";
import { useAuth } from "./auth.jsx";
import { roleName, menus, spaces, statusName, person } from "./config.js";
import {
  Logo,
  Title,
  Panel,
  Field,
  Form,
  ErrorBox,
  useData,
  DataState,
  Notice,
} from "./components.jsx";
import { Students, StudentDetail, Members } from "./students.jsx";
import { Workouts } from "./workouts.jsx";
import { Account } from "./student-account.jsx";
import {
  Plans,
  Finance,
  Contracts,
  Access,
  Assessments,
  Agenda,
  Assignments,
  Reports,
  GymDashboard,
} from "./gym.jsx";

function Workspace() {
  const a = useAuth(),
    inv = useData(a.user ? "/memberships/invitations" : null),
    nav = useNavigate(),
    [error, setError] = useState(null),
    [setup, setSetup] = useState(false);
  if (!a.user) return <Navigate to="/login" replace />;
  return (
    <main className="workspace">
      <Logo />
      <Title
        title="Seu espaço"
        sub={`Olá, ${a.user.name}. Escolha a unidade e o ambiente.`}
      />
      <button onClick={() => a.signOut().catch(setError)}>Sair</button>
      <ErrorBox error={error} />
      <Panel title="Organizações">
        <select
          value={a.org?.organization.id || ""}
          onChange={(e) => a.setOrgId(e.target.value)}
        >
          <option value="">Escolha uma unidade</option>
          {a.orgs.map((o) => (
            <option
              disabled={o.organization.status !== "ACTIVE"}
              key={o.id}
              value={o.organization.id}
            >
              {o.organization.name}
            </option>
          ))}
        </select>
        <div className="three">
          {Object.entries(spaces)
            .filter(([k, roles]) => roles.some((r) => a.roles.includes(r)))
            .map(([k]) => (
              <Link className="button primary" key={k} to={`/${k}/dashboard`}>
                {k === "admin"
                  ? "Administração"
                  : k === "aluno"
                    ? "Aluno"
                    : k === "professor"
                      ? "Professor"
                      : "Recepção"}
              </Link>
            ))}
        </div>
      </Panel>
      {a.roles.includes("PERSONAL_TRAINER") && <p><Link className="button primary" to="/personal/dashboard">Área do personal</Link></p>}
      <Panel title="Convites recebidos">
        <DataState state={inv}>
          {(rows) =>
            rows?.length ? (
              rows.map((r) => (
                <div className="line row" key={r.id}>
                  <span>
                    {r.organization?.name} ·{" "}
                    {r.roles?.map((x) => roleName[x.role]).join(", ")}
                  </span>
                  <button
                    onClick={async () => {
                      try {
                        await api(`/memberships/${r.id}/accept`, "POST");
                        await a.load();
                        inv.reload();
                      } catch (e) {
                        setError(e);
                      }
                    }}
                  >
                    Aceitar
                  </button>
                </div>
              ))
            ) : (
              <p>Nenhum convite pendente.</p>
            )
          }
        </DataState>
      </Panel>
      {import.meta.env.DEV && (
        <Panel title="Prévia de desenvolvimento">
          <p>Visualize o layout da recepção sem acesso a dados reais.</p>
          <Link className="button" to="/preview/recepcao/dashboard">
            Prévia da recepção
          </Link>
        </Panel>
      )}
      <Panel title="Configuração inicial">
        <button onClick={() => setSetup(!setup)}>
          Criar organização (proprietário)
        </button>
        {setup && (
          <Form
            onSave={async (d) => {
              await api("/organizations", "POST", { ...d, type: "GYM" });
              await a.load();
              setSetup(false);
            }}
          >
            <Field label="Nome" name="name" minLength={2} />
            <Field
              label="Identificador (slug)"
              name="slug"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              minLength={3}
            />
          </Form>
        )}
      </Panel>
    </main>
  );
}

function Shell({ space }) {
  const a = useAuth(),
    { page = "dashboard", id } = useParams(),
    nav = useNavigate(),
    loc = useLocation(),
    [search, setSearch] = useState(""),
    [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [loc.pathname]);
  if (!a.user) return <Navigate to="/login" replace />;
  if (!a.org || !spaces[space].some((r) => a.roles.includes(r)))
    return <Navigate to="/painel" replace />;
  if (!menus[space].some((x) => x[1] === page))
    return <Navigate to={`/${space}/dashboard`} replace />;
  return (
    <div className="shell">
      <aside className={"sidebar " + (open ? "open" : "")}>
        <Logo />
        <p className="side-label">
          {space === "admin"
            ? "Administração"
            : space === "professor"
              ? "Professor"
              : space === "aluno"
                ? "Aluno"
                : "Recepção"}
        </p>
        <nav>
          {menus[space].map(([t, p]) => (
            <NavLink key={p} to={`/${space}/${p}`}>
              {t}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <Link to="/painel">Trocar ambiente</Link>
          <button
            onClick={() =>
              a
                .signOut()
                .catch(() => {})
                .finally(() => nav("/login"))
            }
          >
            Sair
          </button>
        </div>
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            ☰
          </button>
          {["admin", "professor", "recepcao"].includes(space) ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                nav(`/${space}/alunos?q=${encodeURIComponent(search)}`);
              }}
            >
              <input
                aria-label="Buscar aluno"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar aluno por nome ou e-mail"
              />
            </form>
          ) : (
            <span>{a.org.organization.name}</span>
          )}
          <div className="top-right">
            {["admin", "recepcao"].includes(space) && (
              <Link
                className="button"
                to={
                  space === "recepcao" ? "/recepcao/acessos" : "/admin/alunos"
                }
              >
                Check-in rápido
              </Link>
            )}
            <span>{a.org.organization.name}</span>
            <span className="avatar">{a.user.name?.[0] || "G"}</span>
          </div>
        </header>
        <main
          className="content"
          key={a.org.organization.id + space + page + id}
        >
          {page === "dashboard" ? (
            <GymDashboard space={space} />
          ) : page === "alunos" ? (
            id ? (
              <StudentDetail id={id} space={space} />
            ) : (
              <Students space={space} />
            )
          ) : page === "funcionarios" ? (
            <Members />
          ) : page === "treinos" ? (
            space === "professor" ? (
              <Workouts />
            ) : (
              <Assignments />
            )
          ) : page === "conta" ? (
            <Account />
          ) : page === "financeiro" ? (
            <Finance />
          ) : page === "planos" ? (
            <Plans />
          ) : page === "relatorios" ? (
            <Reports />
          ) : page === "matriculas" ? (
            <Contracts />
          ) : page === "acessos" ? (
            <Access />
          ) : page === "avaliacoes" ? (
            <Assessments />
          ) : page === "agenda" ? (
            <Agenda space={space} />
          ) : page === "evolucao" ? (
            <>
              <Assessments readOnly />
              <Assignments readOnly />
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

export { Workspace, Shell };
