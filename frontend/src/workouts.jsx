import React, { useState } from "react";
import { VersionTools } from "./gym.jsx";
import { api } from "./api.js";
import { useAuth } from "./auth.jsx";
import {
  Title,
  Panel,
  Field,
  Form,
  Modal,
  Pending,
  Status,
  ErrorBox,
  useData,
  DataState,
} from "./components.jsx";

const groups = {
    CHEST: "Peito",
    BACK: "Costas",
    SHOULDERS: "Ombros",
    BICEPS: "Bíceps",
    TRICEPS: "Tríceps",
    LEGS: "Pernas",
    CORE: "Core",
    FULL_BODY: "Corpo inteiro",
    OTHER: "Outro",
  },
  tracking = { REPS: "Repetições", TIME: "Tempo", DISTANCE: "Distância" };

function ExerciseFields({ r = {} }) {
  return (
    <>
      <Field
        label="Nome"
        name="name"
        value={r.name}
        minLength={2}
        maxLength={100}
      />
      <Field
        label="Grupo muscular"
        name="muscleGroup"
        value={r.muscleGroup}
        options={Object.entries(groups)}
      />
      <Field
        label="Tipo de acompanhamento"
        name="trackingType"
        value={r.trackingType}
        options={Object.entries(tracking)}
      />
      <Field
        label="Descrição"
        name="description"
        type="textarea"
        value={r.description}
        required={false}
        maxLength={2000}
      />
      <Field
        label="Vídeo (HTTPS)"
        name="videoUrl"
        type="url"
        value={r.videoUrl}
        required={false}
      />
    </>
  );
}

function Workouts() {
  const a = useAuth(),
    w = useData(a.prefix + "/workouts"),
    e = useData(a.prefix + "/exercises"),
    [tab, setTab] = useState("Fichas"),
    [modal, setModal] = useState(null),
    [selected, setSelected] = useState(null),
    [err, setErr] = useState(null);
  const detail = useData(selected ? a.prefix + "/workouts/" + selected : null);
  function done() {
    setModal(null);
    w.reload();
    e.reload();
    detail.reload();
  }
  return (
    <>
      <Title title="Fichas de treinamento" jp="鍛錬">
        <button
          className="primary"
          onClick={() =>
            setModal({ kind: tab === "Fichas" ? "workout" : "exercise" })
          }
        >
          {tab === "Fichas" ? "Nova ficha" : "Novo exercício"}
        </button>
      </Title>
      <div className="tabs">
        {["Fichas", "Exercícios"].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => {
              setTab(t);
              setSelected(null);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <ErrorBox error={err} />
      {tab === "Fichas" ? (
        <>
          <DataState state={w}>
            {(rows) => (
              <>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Ficha</th>
                        <th>Versão</th>
                        <th>Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {rows?.map((r) => (
                        <tr key={r.id}>
                          <td>{r.versions?.[0]?.name || "Sem nome"}</td>
                          <td>{r.versions?.[0]?.version}</td>
                          <td>
                            <Status v={r.versions?.[0]?.status} />
                          </td>
                          <td>
                            <button onClick={() => setSelected(r.id)}>
                              Abrir
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!rows?.length && <p>Nenhuma ficha cadastrada.</p>}
              </>
            )}
          </DataState>
          {selected && (
            <Panel title="Versões da ficha">
              <DataState state={detail}>
                {(r) => (
                  <>
                    {r?.versions?.map((v) => (
                      <div className="rule-card" key={v.id}>
                        <div className="row">
                          <h3>
                            {v.name} · v{v.version}
                          </h3>
                          <Status v={v.status} />
                        </div>
                        <p>{v.description || "Sem descrição"}</p>
                        {v.days?.map((day) => (
                          <section key={day.id}>
                            <h4>{day.name}</h4>
                            {day.exercises?.map((x) => (
                              <p key={x.id}>
                                {x.exerciseNameSnapshot} · {x.sets ?? "—"}{" "}
                                séries
                              </p>
                            ))}
                          </section>
                        ))}
                        {r.createdById === a.org.id && (
                          <VersionTools
                            v={v}
                            exercises={e.data || []}
                            done={done}
                          />
                        )}
                        {v.status === "DRAFT" && r.createdById === a.org.id && (
                          <button
                            onClick={() =>
                              setModal({ kind: "version", r: v, id: r.id })
                            }
                          >
                            Editar rascunho
                          </button>
                        )}
                      </div>
                    ))}
                    {r?.versions?.[0]?.status === "PUBLISHED" &&
                      r.createdById === a.org.id && (
                        <button
                          onClick={async () => {
                            try {
                              await api(
                                a.prefix + `/workouts/${r.id}/versions`,
                                "POST",
                              );
                              done();
                            } catch (e) {
                              setErr(e);
                            }
                          }}
                        >
                          Criar nova versão
                        </button>
                      )}
                  </>
                )}
              </DataState>
            </Panel>
          )}
        </>
      ) : (
        <DataState state={e}>
          {(rows) => (
            <>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Exercício</th>
                      <th>Grupo</th>
                      <th>Tipo</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows?.map((r) => (
                      <tr key={r.id}>
                        <td>{r.name}</td>
                        <td>{groups[r.muscleGroup]}</td>
                        <td>{tracking[r.trackingType]}</td>
                        <td>{r.isActive ? "Ativo" : "Inativo"}</td>
                        <td>
                          {a.roles.includes("TRAINER") && <><button
                            onClick={() => setModal({ kind: "exercise", r })}
                          >
                            Editar
                          </button>{" "}
                          <button
                            onClick={async () => {
                              try {
                                await api(
                                  a.prefix + `/exercises/${r.id}/status`,
                                  "PATCH",
                                  { isActive: !r.isActive },
                                );
                                e.reload();
                              } catch (e) {
                                setErr(e);
                              }
                            }}
                          >
                            {r.isActive ? "Desativar" : "Ativar"}
                          </button></>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!rows?.length && <p>Nenhum exercício cadastrado.</p>}
            </>
          )}
        </DataState>
      )}
      {modal && (
        <Modal
          title={
            modal.kind === "exercise" ? "Exercício" : "Ficha de treinamento"
          }
          close={() => setModal(null)}
        >
          <Form
            done={done}
            onSave={(d) => {
              const body = { ...d, description: d.description || null };
              return modal.kind === "exercise"
                ? api(
                    a.prefix + "/exercises" + (modal.r ? "/" + modal.r.id : ""),
                    modal.r ? "PATCH" : "POST",
                    { ...body, videoUrl: d.videoUrl || null },
                  )
                : modal.kind === "version"
                  ? api(
                      a.prefix + `/workouts/${modal.id}/versions/${modal.r.id}`,
                      "PATCH",
                      body,
                    )
                  : api(a.prefix + "/workouts", "POST", body);
            }}
          >
            {modal.kind === "exercise" ? (
              <ExerciseFields r={modal.r} />
            ) : (
              <>
                <Field
                  label="Nome"
                  name="name"
                  value={modal.r?.name}
                  minLength={2}
                  maxLength={150}
                />
                <Field
                  label="Descrição"
                  name="description"
                  type="textarea"
                  value={modal.r?.description}
                  required={false}
                  maxLength={2000}
                />
              </>
            )}
          </Form>
        </Modal>
      )}
    </>
  );
}

export { Workouts };
