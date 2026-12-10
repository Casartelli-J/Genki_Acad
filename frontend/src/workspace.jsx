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
    inv = useData(a.user && (a.isPlatformAdmin || !a.org) ? "/memberships/invitations" : null),
    nav = useNavigate(),
    [error, setError] = useState(null),
    [setup, setSetup] = useState(false);
  if (!a.user) return <Navigate to="/login" replace />;
  if (!a.isPlatformAdmin && a.destination !== "/painel") return <Navigate to={a.destination} replace />;
  return (
    <main className="workspace">
      <Logo />
      <Title
        title={a.isPlatformAdmin ? "Administração da plataforma" : "Ativação de acesso"}
        sub={a.isPlatformAdmin ? `Olá, ${a.user.name}. Escolha a unidade e o ambiente.` : `Olá, ${a.user.name}. Aceite seu convite para acessar a academia.`}
      />
      <button onClick={() => a.signOut().catch(setError)}>Sair</button>
      <ErrorBox error={error} />
      {a.isPlatformAdmin && <Panel title="Organizações">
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
      </Panel>}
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
      {a.isPlatformAdmin && <Panel title="Configuração inicial">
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
      </Panel>}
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
  if ((a.profile === "STUDENT" && space !== "aluno") || !a.org || !spaces[space].some((r) => a.roles.includes(r)))
    return <Navigate to={a.destination} replace />;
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
          {space !== "aluno" && a.org.organization.type === "PERSONAL_TRAINER" && a.roles.includes("OWNER") && a.roles.includes("TRAINER") && <>
            <Link to="/personal/dashboard">Área do personal</Link>
            {space === "admin" ? <Link to="/professor/dashboard">Área de treinamento</Link> : <Link to="/admin/dashboard">Gestão do meu negócio</Link>}
          </>}
          {a.isPlatformAdmin && <Link to="/painel">Trocar instituição / ambiente</Link>}
          <button
            onClick={() => {
              a.signOut().catch(() => {});
              nav("/login", { replace: true });
            }}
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
          {["professor", "recepcao"].includes(space) ? (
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
            <span>{space === "admin" ? "Administração" : a.org.organization.name}</span>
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
