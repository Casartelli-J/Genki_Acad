import {PersonalAdmin} from "./personal-admin.jsx";
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Contracts, Access, Assessments, Assignments } from "./gym.jsx";
import { api } from "./api.js";
import { useAuth } from "./auth.jsx";
import { roleName, statusName, date, person } from "./config.js";
import {
  Title,
  Panel,
  Field,
  Form,
  Modal,
  Notice,
  Pending,
  Status,
  ErrorBox,
  useData,
  DataState,
} from "./components.jsx";

function Students({ space }) {
  const a = useAuth(),
    s = useData(
      a.prefix +
        (space === "professor" ? "/trainers/me/students" : "/students"),
    ),
    loc = useLocation(),
    [q, setQ] = useState(new URLSearchParams(loc.search).get("q") || ""),
    [tab, setTab] = useState("Todos"),
    [modal, setModal] = useState(
      new URLSearchParams(loc.search).get("novo") === "1" &&
        ["admin", "recepcao"].includes(space),
    );
  useEffect(
    () => setQ(new URLSearchParams(loc.search).get("q") || ""),
    [loc.search],
  );
  const rows = (s.data || []).filter(
    (r) =>
      `${person(r).name} ${person(r).email}`
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (tab === "Todos" || statusName[r.status] === tab),
  );
  function exportCsv() {
    const safe = (v) =>
      '"' +
      String(v ?? "")
        .replace(/^[=+\-@\t\r]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const csv = [
      "Nome;E-mail;Status;Ingresso",
      ...rows.map((r) =>
        [
          person(r).name,
          person(r).email,
          statusName[r.status],
          date(r.enrolledAt),
        ]
          .map(safe)
          .join(";"),
      ),
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const el = document.createElement("a");
    el.href = url;
    el.download = "alunos-genki.csv";
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <Title title={space === "professor" ? "Meus alunos" : "Alunos"} jp="会員">
        {space === "admin" && (
          <button onClick={exportCsv} disabled={!s.data}>
            Exportar
          </button>
        )}
        {["admin", "recepcao"].includes(space) && (
          <button className="primary" onClick={() => setModal(true)}>
            Novo aluno
          </button>
        )}
      </Title>
      <div className="tabs">
        {["Todos", "Ativo", "Pausado", "Inativo"].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="filters">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filtrar por nome ou e-mail"
          aria-label="Filtrar alunos"
        />
      </div>
      <DataState state={s}>
        {() => (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>E-mail</th>
                    <th>Status</th>
                    <th>Ingresso</th>
                    <th>Objetivo</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="person">
                          <span className="avatar">{person(r).name?.[0]}</span>
                          {person(r).name}
                        </div>
                      </td>
                      <td>{person(r).email}</td>
                      <td>
                        <Status v={r.status} />
                      </td>
                      <td>{date(r.enrolledAt)}</td>
                      <td>{r.objective || "—"}</td>
                      <td>
                        <Link to={`/${space}/alunos/${r.id}`}>Detalhes →</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!rows.length && <p className="empty">Nenhum aluno encontrado.</p>}
            <p className="muted">
              Exibindo {rows.length} de {s.data?.length || 0} alunos
            </p>
          </>
        )}
      </DataState>
      {modal && (
        <InviteModal
          role="STUDENT"
          close={() => setModal(false)}
          reload={s.reload}
        />
      )}
    </>
  );
}

function InviteModal({ role, close, reload }) {
  const a = useAuth(),
    [created, setCreated] = useState(null),
    [existing, setExisting] = useState(false),
    [success, setSuccess] = useState(false);
  return (
    <Modal
      title={role === "STUDENT" ? "Novo aluno" : "Convidar membro"}
      close={close}
    >
      {success ? (
        <>
          <Notice>
            Convite registrado. O usuário precisa entrar na própria conta e
            aceitar o convite em “Seu espaço”.
          </Notice>
          <button
            onClick={() => {
              reload();
              close();
            }}
          >
            Concluir
          </button>
        </>
      ) : (
        <>
          <p className="muted">
            Novos alunos são cadastrados e ativados pela equipe. Contas já
            existentes precisam aceitar o convite.
          </p>
          {!created && !existing && (
            <Form
              label={role === "STUDENT" ? "Cadastrar aluno" : "Criar conta"}
              onSave={async (d) =>
                role === "STUDENT"
                  ? (await api(a.prefix + "/gym/students", "POST", d),
                    reload(),
                    close())
                  : setCreated(await api("/users", "POST", d, false))
              }
            >
              <Field label="Nome" name="name" minLength={2} maxLength={100} />
              <Field label="E-mail" name="email" type="email" />
              <Field
                label="Senha inicial (mínimo 15 caracteres)"
                name="password"
                type="password"
                minLength={15}
                maxLength={128}
              />
            </Form>
          )}
          {!created && (
            <button
              className="text-button"
              onClick={() => setExisting(!existing)}
            >
              {existing ? "Criar nova conta" : "Já possui conta? Usar ID"}
            </button>
          )}
          {(created || existing) && (
            <Form
              label="Enviar convite"
              onSave={async (d) => {
                await api(a.prefix + "/memberships", "POST", {
                  userId: created?.id || d.userId,
                  role: role || d.role,
                });
                setSuccess(true);
              }}
            >
              {created ? (
                <Notice>
                  Conta criada para {created.name}. ID: {created.id}
                </Notice>
              ) : (
                <Field label="ID do usuário (UUID)" name="userId" />
              )}
              {!role && (
                <Field
                  label="Cargo"
                  name="role"
                  options={
                    a.roles.includes("OWNER")
                      ? [
                          ["TRAINER", "Professor"],
                          ["ADMIN", "Administrador"],
                          ["RECEPTIONIST", "Recepção"],
                          ["STUDENT", "Aluno"],
                        ]
                      : [
                          ["TRAINER", "Professor"],
                          ["RECEPTIONIST", "Recepção"],
                          ["STUDENT", "Aluno"],
                        ]
                  }
                />
              )}
            </Form>
          )}
        </>
      )}
    </Modal>
  );
}

function StudentDetail({ id, space }) {
  const a = useAuth(),
    s = useData(a.prefix + "/students/" + id),
    links = useData(a.prefix + "/students/" + id + "/trainers"),
    trainers = useData(
      ["admin", "recepcao"].includes(space) ? a.prefix + "/trainers" : null,
    ),
    [modal, setModal] = useState(""),
    [tab, setTab] = useState("Resumo"),
    [err, setErr] = useState(null);
  const reload = () => {
    s.reload();
    links.reload();
    setModal("");
  };
  return (
    <>
      <Link to={`/${space}/alunos`}>← Voltar aos alunos</Link>
      <DataState state={s}>
        {(r) => (
          <>
            <Title title={person(r).name} sub={person(r).email}>
              {["admin", "recepcao"].includes(space) && (
                <button onClick={() => setModal("edit")}>Editar</button>
              )}
              {["admin", "recepcao"].includes(space) && (
                <button className="primary" onClick={() => setModal("trainer")}>
                  Vincular professor
                </button>
              )}
            </Title>
            <Status v={r.status} />
            <div className="tabs">
              {[
                "Resumo",
                ...(space === "professor"
                  ? ["Treinos", "Avaliações", "Acessos"]
                  : ["Financeiro", "Acessos", "Contratos"]),
              ].map((t) => (
                <button
                  key={t}
                  className={tab === t ? "active" : ""}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "Resumo" ? (
              <div className="dashboard-grid">
                <Panel title="Cadastro">
                  <p className="line">
                    Ingresso <span>{date(r.enrolledAt)}</span>
                  </p>
                  <p className="line">
                    Nascimento <span>{date(r.birthDate)}</span>
                  </p>
                  <p>Objetivo: {r.objective || "Não informado"}</p>
                  {["admin", "recepcao"].includes(space) && (
                    <button onClick={() => setModal("status")}>
                      Alterar situação
                    </button>
                  )}
                </Panel>
                <Panel title="Professores vinculados">
                  <ErrorBox error={err} />
                  <DataState state={links}>
                    {(ls) => (
                      <>
                        {ls?.map((l) => (
                          <div className="line row" key={l.id}>
                            <span>{l.trainer?.user?.name}</span>
                            {["admin", "recepcao"].includes(space) && (
                              <button
                                onClick={async () => {
                                  if (
                                    !confirm(
                                      "Encerrar vínculo com este professor?",
                                    )
                                  )
                                    return;
                                  try {
                                    await api(
                                      a.prefix +
                                        `/students/${id}/trainers/${l.trainerMembershipId}`,
                                      "DELETE",
                                    );
                                    links.reload();
                                  } catch (e) {
                                    setErr(e);
                                  }
                                }}
                              >
                                Desvincular
                              </button>
                            )}
                          </div>
                        ))}
                        {!ls?.length && <p>Nenhum professor vinculado.</p>}
                      </>
                    )}
                  </DataState>
                </Panel>
                <Panel title="Acompanhamento">
                  <p>
                    Consulte as abas acima para os dados disponíveis ao seu
                    perfil.
                  </p>
                </Panel>
              </div>
            ) : tab === "Treinos" ? (
              <Assignments studentId={id} readOnly />
            ) : tab === "Avaliações" ? (
              <Assessments studentId={id} />
            ) : tab === "Acessos" ? (
              <Access studentId={id} readOnly={space === "professor"} />
            ) : (
              <Contracts studentId={id} />
            )}
            {modal && (
              <Modal
                title={
                  modal === "edit"
                    ? "Editar aluno"
                    : modal === "status"
                      ? "Alterar situação"
                      : "Vincular professor"
                }
                close={() => setModal("")}
              >
                <Form
                  done={reload}
                  onSave={(d) =>
                    modal === "edit"
                      ? api(a.prefix + "/students/" + id, "PATCH", {
                          ...(["admin", "recepcao"].includes(space)
                            ? { birthDate: d.birthDate || null }
                            : {}),
                          objective: d.objective || null,
                        })
                      : modal === "status"
                        ? api(
                            a.prefix + "/students/" + id + "/status",
                            "PATCH",
                            d,
                          )
                        : api(
                            a.prefix + "/students/" + id + "/trainers",
                            "POST",
                            d,
                          )
                  }
                >
                  {modal === "edit" ? (
                    <>
                      {["admin", "recepcao"].includes(space) && (
                        <Field
                          label="Nascimento"
                          name="birthDate"
                          type="date"
                          value={r.birthDate?.slice(0, 10)}
                          required={false}
                        />
                      )}
                      <Field
                        label="Objetivo"
                        name="objective"
                        type="textarea"
                        value={r.objective}
                        required={false}
                        maxLength={500}
                      />
                    </>
                  ) : modal === "status" ? (
                    <Field
                      label="Situação"
                      name="status"
                      value={r.status}
                      options={["ACTIVE", "PAUSED", "INACTIVE"].map((x) => [
                        x,
                        statusName[x],
                      ])}
                    />
                  ) : (
                    <>
                      <ErrorBox error={trainers.error} />
                      <Field
                        label="Professor"
                        name="trainerMembershipId"
                        options={(trainers.data || []).map((t) => [
                          t.id,
                          t.user.name + (t.roles?.some(x=>x.role==='PERSONAL_TRAINER') ? " (Personal)" : ""),
                        ])}
                      />
                    </>
                  )}
                </Form>
              </Modal>
            )}
          </>
        )}
      </DataState>
    </>
  );
}

function Members() {
  const a = useAuth(),
    s = useData(a.prefix + "/memberships"),
    [open, setOpen] = useState(false),
    [selected, setSelected] = useState(null),
    [err, setErr] = useState(null);
  return (
    <>
      <ErrorBox error={err} />
      <Title title="Gestão de funcionários" jp="職員">
        <button className="primary" onClick={() => setOpen(true)}>
          Convidar membro
        </button>
      </Title>
      <DataState state={s}>
        {(rows) => (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Cargo</th>
                  <th>Situação</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows
                  ?.filter((r) => r.roles.some((x) => x.role !== "STUDENT"))
                  .map((r) => (
                    <tr key={r.id}>
                      <td>{r.user.name}</td>
                      <td>{r.user.email}</td>
                      <td>{r.roles.map((x) => roleName[x.role]).join(", ")}</td>
                      <td>
                        <Status v={r.status} />
                      </td>
                      <td>
                        {a.roles.includes("OWNER") &&
                          r.status === "ACTIVE" &&
                          !r.roles.some(x => x.role === "PERSONAL_TRAINER") &&
                          ["ADMIN", "TRAINER", "RECEPTIONIST", "STUDENT"].some(
                            (role) => !r.roles.some((x) => x.role === role),
                          ) && (
                            <button onClick={() => setSelected(r)}>
                              Adicionar cargo
                            </button>
                          )}
                        {r.id !== a.org.id &&
                          r.status !== "INVITED" &&
                          !r.roles.some(
                            (x) =>
                              x.role === "OWNER" ||
                              (x.role === "ADMIN" &&
                                !a.roles.includes("OWNER")),
                          ) && (
                            <button
                              onClick={async () => {
                                try {
                                  await api(
                                    a.prefix + `/gym/employees/${r.id}`,
                                    "PATCH",
                                    { active: r.status !== "ACTIVE" },
                                  );
                                  s.reload();
                                } catch (e) {
                                  setErr(e);
                                }
                              }}
                            >
                              {r.status === "ACTIVE" ? "Desativar" : "Reativar"}
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </DataState>
      <PersonalAdmin onChange={s.reload} />
      {open && <InviteModal close={() => setOpen(false)} reload={s.reload} />}
      {selected && (
        <Modal title="Adicionar cargo" close={() => setSelected(null)}>
          <Form
            done={() => {
              setSelected(null);
              s.reload();
            }}
            onSave={(d) =>
              api(a.prefix + `/memberships/${selected.id}/roles`, "POST", d)
            }
          >
            <Field
              label="Cargo"
              name="role"
              options={["ADMIN", "TRAINER", "RECEPTIONIST", "STUDENT"]
                .filter((r) => !selected.roles.some((x) => x.role === r))
                .map((r) => [r, roleName[r]])}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}

export { Students, StudentDetail, Members };
