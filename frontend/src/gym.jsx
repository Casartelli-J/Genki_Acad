import {PersonalAdmin} from "./personal-admin.jsx";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api.js";
import { useAuth } from "./auth.jsx";
import {
  Title,
  Panel,
  Field,
  Form,
  Modal,
  Status,
  Notice,
  ErrorBox,
  useData,
  DataState,
} from "./components.jsx";
import { person, date } from "./config.js";
const money = (c) =>
  ((c || 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
const when = (v) => (v ? new Date(v).toLocaleString("pt-BR") : "—");
const today = () => new Date().toISOString().slice(0, 10);
const name = (r) => person(r?.enrollment).name || "—";
const options = (rows) => (rows || []).map((r) => [r.id, person(r).name]);
const number = (v) => (v === "" ? null : Number(v));
const cents = (v) => Math.round(Number(v) * 100);
const stateInvoice = (r) =>
  r.refundedAt
    ? "Estornada"
    : r.paidAt
      ? "Paga"
      : new Date(r.dueAt) < new Date()
        ? "Atrasada"
        : "Pendente";
const activeContract = (r) =>
  !r.canceledAt &&
  new Date(r.startsAt) <= new Date() &&
  new Date(r.endsAt) > new Date();
function useGym(path) {
  const a = useAuth();
  return useData(path ? a.prefix + "/gym" + path : null);
}
function useAction() {
  const a = useAuth(),
    [error, setError] = useState(null),
    [busy, setBusy] = useState(false);
  return {
    error,
    busy,
    run: async (path, method, body, done) => {
      setBusy(true);
      setError(null);
      try {
        const r = await api(a.prefix + "/gym" + path, method, body);
        done?.(r);
      } catch (e) {
        setError(e);
      } finally {
        setBusy(false);
      }
    },
  };
}
function GridTable({ headers, rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td className="empty" colSpan={headers.length}>
                Nenhum registro encontrado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
function Metrics({ items }) {
  return (
    <div className="metrics">
      {items.map(([label, value]) => (
        <div key={label}>
          <p>{label}</p>
          <strong>{value}</strong>
          <small>Dados da API</small>
        </div>
      ))}
    </div>
  );
}
function Download({ headers, rows }) {
  return (
    <button
      onClick={() => {
        const safe = (v) =>
          '"' +
          String(v ?? "")
            .replace(/^[=+\-@\t\r]/, "'$&")
            .replaceAll('"', '""') +
          '"';
        const url = URL.createObjectURL(
          new Blob(
            [
              "\ufeff" +
                [headers, ...rows].map((r) => r.map(safe).join(";")).join("\n"),
            ],
            { type: "text/csv;charset=utf-8" },
          ),
        );
        const el = document.createElement("a");
        el.href = url;
        el.download = "genki-relatorio.csv";
        el.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }}
    >
      Exportar CSV
    </button>
  );
}
function Plans() {
  const a = useAuth(),
    p = useGym("/plans"),
    m = useGym("/modalities"),
    [edit, setEdit] = useState(null);
  return (
    <>
      <Title title="Planos e modalidades" jp="会費">
        <button className="primary" onClick={() => setEdit({ kind: "plans" })}>
          Novo plano
        </button>
        <button onClick={() => setEdit({ kind: "modalities" })}>
          Nova modalidade
        </button>
      </Title>
      <Panel title="Planos da academia">
        <DataState state={p}>
          {(rows) => (
            <GridTable
              headers={["Nome", "Valor", "Duração", "Situação", ""]}
              rows={rows.map((r) => [
                r.name,
                money(r.priceCents),
                `${r.durationDays} dias`,
                r.isActive ? "Ativo" : "Inativo",
                <button onClick={() => setEdit({ kind: "plans", r })}>
                  Editar
                </button>,
              ])}
            />
          )}
        </DataState>
      </Panel>
      <Panel title="Modalidades">
        <DataState state={m}>
          {(rows) => (
            <GridTable
              headers={["Nome", "Situação", ""]}
              rows={rows.map((r) => [
                r.name,
                r.isActive ? "Ativa" : "Inativa",
                <button onClick={() => setEdit({ kind: "modalities", r })}>
                  Editar
                </button>,
              ])}
            />
          )}
        </DataState>
      </Panel>
      {edit && (
        <Modal
          title={edit.kind === "plans" ? "Plano" : "Modalidade"}
          close={() => setEdit(null)}
        >
          <Form
            done={() => {
              setEdit(null);
              p.reload();
              m.reload();
            }}
            onSave={(d) =>
              api(
                a.prefix +
                  "/gym/" +
                  edit.kind +
                  (edit.r ? "/" + edit.r.id : ""),
                edit.r ? "PATCH" : "POST",
                {
                  name: d.name,
                  isActive: d.isActive === "true",
                  ...(edit.kind === "plans"
                    ? {
                        priceCents: cents(d.price),
                        durationDays: Number(d.durationDays),
                      }
                    : {}),
                },
              )
            }
          >
            <Field label="Nome" name="name" value={edit.r?.name} />
            {edit.kind === "plans" && (
              <>
                <Field
                  label="Valor (R$)"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={edit.r?.priceCents / 100 || 0}
                />
                <Field
                  label="Duração em dias"
                  name="durationDays"
                  type="number"
                  min="1"
                  value={edit.r?.durationDays || 30}
                />
              </>
            )}
            <Field
              label="Situação"
              name="isActive"
              options={[
                ["true", "Ativo"],
                ["false", "Inativo"],
              ]}
              value={String(edit.r?.isActive ?? true)}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
function InvoiceTable({
  rows,
  reload,
  canPay = false,
  canRefund = false,
  showStudent = true,
}) {
  const a = useAuth(),
    [pay, setPay] = useState(null),
    action = useAction();
  return (
    <>
      <ErrorBox error={action.error} />
      <GridTable
        headers={[
          ...(showStudent ? ["Aluno"] : []),
          "Vencimento",
          "Valor",
          "Situação",
          "Ação",
        ]}
        rows={rows.map((r) => [
          ...(showStudent ? [name(r)] : []),
          date(r.dueAt),
          money(r.amountCents),
          stateInvoice(r),
          <>
            {canPay && !r.paidAt && !r.refundedAt && (
              <button onClick={() => setPay(r)}>Registrar pagamento</button>
            )}
            {canRefund && r.paidAt && !r.refundedAt && (
              <button
                disabled={action.busy}
                onClick={() => {
                  if (confirm("Registrar estorno deste pagamento?"))
                    action.run(
                      `/invoices/${r.id}/refund`,
                      "POST",
                      undefined,
                      reload,
                    );
                }}
              >
                Estornar
              </button>
            )}
          </>,
        ])}
      />
      {pay && (
        <Modal
          title="Registrar pagamento presencial"
          close={() => setPay(null)}
        >
          <Form
            done={() => {
              setPay(null);
              reload();
            }}
            onSave={(d) =>
              api(a.prefix + `/gym/invoices/${pay.id}/pay`, "POST", d)
            }
          >
            <p>Valor: {money(pay.amountCents)}</p>
            <Field
              label="Forma de pagamento"
              name="paymentMethod"
              options={[
                ["PIX", "Pix"],
                ["CASH", "Dinheiro"],
                ["CARD", "Cartão"],
                ["OTHER", "Outro"],
              ]}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
function Contracts({ studentId, readOnly = false }) {
  const a = useAuth(),
    [open, setOpen] = useState(false),
    [selected, setSelected] = useState(""),
    receipt =
      !a.roles.some((r) => ["OWNER", "ADMIN"].includes(r)) &&
      a.roles.includes("RECEPTIONIST"),
    target = studentId || selected,
    s = useGym(
      receipt && !target
        ? null
        : "/contracts" + (target ? "?enrollmentId=" + target : ""),
    ),
    students = useData(!readOnly ? a.prefix + "/students" : null),
    plans = useGym(!readOnly ? "/plans" : null);
  const rows = s.data || [];
  return (
    <>
      <Title
        title={readOnly ? "Plano e mensalidades" : "Matrículas e renovações"}
      >
        {!readOnly && (
          <button className="primary" onClick={() => setOpen(true)}>
            Nova matrícula / renovação
          </button>
        )}
      </Title>
      {receipt && !readOnly && !studentId && <PersonalAdmin billing />}
      {!readOnly && !studentId && (
        <Field
          label="Consultar aluno"
          name="filter"
          required={false}
          options={options(students.data)}
          onChange={(e) => setSelected(e.target.value)}
        />
      )}
      {receipt && !target && (
        <Notice>
          Selecione um aluno para consultar as mensalidades individuais.
        </Notice>
      )}
      <DataState state={s}>
        {() => {
          const filtered = rows.filter(
            (r) => !selected || r.enrollmentId === selected,
          );
          return (
            <>
              <Panel title="Contratos">
                <GridTable
                  headers={[
                    "Aluno",
                    "Plano",
                    "Início",
                    "Vencimento",
                    "Valor",
                    "Situação",
                  ]}
                  rows={filtered.map((r) => [
                    name(r),
                    r.plan.name,
                    date(r.startsAt),
                    date(r.endsAt),
                    money(r.priceCents),
                    activeContract(r)
                      ? "Ativo"
                      : r.canceledAt
                        ? "Cancelado"
                        : new Date(r.startsAt) > new Date()
                          ? "Futuro"
                          : "Vencido",
                  ])}
                />
              </Panel>
              <Panel title="Mensalidades">
                <InvoiceTable
                  rows={filtered.flatMap((r) =>
                    r.invoices.map((i) => ({ ...i, enrollment: r.enrollment })),
                  )}
                  reload={s.reload}
                  canPay={!readOnly}
                  showStudent={!readOnly}
                />
              </Panel>
            </>
          );
        }}
      </DataState>
      {open && (
        <Modal
          title="Registrar matrícula / renovação"
          close={() => setOpen(false)}
        >
          <Form
            done={() => {
              s.reload();
              setOpen(false);
            }}
            onSave={async (d) => {
              await api(a.prefix + "/gym/contracts", "POST", {
                ...d,
                ...(d.discount ? { discountCents: cents(d.discount) } : {}),
                discount: undefined,
              });
              setSelected(d.enrollmentId);
            }}
          >
            <ErrorBox error={students.error || plans.error} />
            <Field
              label="Aluno"
              name="enrollmentId"
              options={options(students.data)}
              value={studentId || selected}
            />
            <Field
              label="Plano"
              name="planId"
              options={(plans.data || [])
                .filter((r) => r.isActive)
                .map((r) => [r.id, `${r.name} · ${money(r.priceCents)}`])}
            />
            <Field label="Início" name="startsAt" type="date" value={today()} />
            {a.roles.some((r) => ["OWNER", "ADMIN"].includes(r)) && (
              <Field
                label="Desconto (R$)"
                name="discount"
                type="number"
                min="0"
                step="0.01"
                required={false}
              />
            )}
          </Form>
        </Modal>
      )}
    </>
  );
}
function Finance() {
  const a = useAuth(),
    s = useGym("/finance"),
    [open, setOpen] = useState(false);
  return (
    <>
      <Title title="Gestão financeira" jp="会計">
        <button className="primary" onClick={() => setOpen(true)}>
          Registrar despesa
        </button>
        <Link className="button" to="/admin/alunos">
          Matrículas por aluno
        </Link>
      </Title>
      <PersonalAdmin billing />
      <DataState state={s}>
        {({ invoices, expenses }) => {
          const month = new Date().toISOString().slice(0, 7),
            paid = invoices.filter(
              (r) => r.paidAt?.startsWith(month) && !r.refundedAt,
            ),
            out = expenses.filter((r) => r.occurredAt.startsWith(month)),
            sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0),
            income = sum(paid, "amountCents"),
            cost = sum(out, "amountCents");
          return (
            <>
              <Metrics
                items={[
                  ["Receita do mês", money(income)],
                  ["Despesas do mês", money(cost)],
                  ["Saldo", money(income - cost)],
                  [
                    "Em atraso",
                    invoices.filter((r) => stateInvoice(r) === "Atrasada")
                      .length,
                  ],
                ]}
              />
              <Panel title="Receitas e despesas do mês">
                <div className="finance-bars">
                  {[
                    ["Receitas", income],
                    ["Despesas", cost],
                  ].map(([label, v]) => (
                    <div key={label}>
                      <p>
                        {label} · {money(v)}
                      </p>
                      <progress value={v} max={Math.max(income, cost, 1)} />
                    </div>
                  ))}
                </div>
              </Panel>
              <Panel title="Mensalidades">
                <InvoiceTable
                  rows={invoices}
                  reload={s.reload}
                  canPay
                  canRefund
                />
              </Panel>
              <Panel title="Despesas">
                <GridTable
                  headers={["Data", "Descrição", "Valor"]}
                  rows={expenses.map((r) => [
                    date(r.occurredAt),
                    r.description,
                    money(r.amountCents),
                  ])}
                />
              </Panel>
            </>
          );
        }}
      </DataState>
      {open && (
        <Modal title="Nova despesa" close={() => setOpen(false)}>
          <Form
            done={() => {
              setOpen(false);
              s.reload();
            }}
            onSave={(d) =>
              api(a.prefix + "/gym/expenses", "POST", {
                description: d.description,
                occurredAt: d.occurredAt,
                amountCents: cents(d.amount),
              })
            }
          >
            <Field label="Descrição" name="description" />
            <Field
              label="Valor (R$)"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
            />
            <Field label="Data" name="occurredAt" type="date" value={today()} />
          </Form>
        </Modal>
      )}
    </>
  );
}
function Access({ studentId, readOnly = false }) {
  const a = useAuth(),
    s = useGym("/access" + (studentId ? "?enrollmentId=" + studentId : "")),
    students = useData(!readOnly ? a.prefix + "/students" : null),
    [result, setResult] = useState(null);
  return (
    <>
      <Title title="Controle de acesso" jp="入場" />
      {!readOnly && (
        <Panel title="Registrar entrada ou saída">
          <Form
            onSave={async (d) => {
              setResult(await api(a.prefix + "/gym/access", "POST", d));
              s.reload();
            }}
            label="Registrar"
          >
            <ErrorBox error={students.error} />
            <Field
              label="Aluno"
              name="enrollmentId"
              options={options(students.data)}
              value={studentId}
            />
            <Field
              label="Operação"
              name="kind"
              options={[
                ["IN", "Entrada"],
                ["OUT", "Saída"],
              ]}
            />
          </Form>
          {result && (
            <Notice>
              {result.allowed
                ? "Acesso registrado e autorizado."
                : `Acesso negado: ${result.reason}`}
            </Notice>
          )}
        </Panel>
      )}
      <Panel title="Histórico de acessos">
        <DataState state={s}>
          {(rows) => (
            <GridTable
              headers={["Aluno", "Horário", "Tipo", "Situação"]}
              rows={rows.map((r) => [
                name(r),
                when(r.occurredAt),
                r.kind === "IN" ? "Entrada" : "Saída",
                r.allowed ? "Autorizado" : `Negado · ${r.reason}`,
              ])}
            />
          )}
        </DataState>
      </Panel>
    </>
  );
}
function Assessments({ studentId, readOnly = false }) {
  const a = useAuth(),
    s = useGym(
      "/assessments" + (studentId ? "?enrollmentId=" + studentId : ""),
    ),
    students = useData(!readOnly ? a.prefix + "/trainers/me/students" : null),
    [open, setOpen] = useState(false);
  return (
    <>
      <Title
        title={readOnly ? "Minha evolução" : "Avaliações físicas"}
        jp="測定"
      >
        {!readOnly && (
          <button className="primary" onClick={() => setOpen(true)}>
            Nova avaliação
          </button>
        )}
      </Title>
      <DataState state={s}>
        {(rows) => (
          <>
            <Panel title="Histórico de avaliações">
              <GridTable
                headers={[
                  "Aluno",
                  "Data",
                  "Peso",
                  "Altura",
                  "Cintura",
                  "IMC",
                  "Observações",
                ]}
                rows={rows.map((r) => [
                  name(r),
                  date(r.assessedAt),
                  `${r.weightKg} kg`,
                  `${r.heightCm} cm`,
                  r.waistCm ? `${r.waistCm} cm` : "—",
                  (r.weightKg / (r.heightCm / 100) ** 2).toFixed(1),
                  r.notes || "—",
                ])}
              />
            </Panel>
            {readOnly && rows.length > 0 && (
              <Panel title="Evolução do peso">
                {[...rows].reverse().map((r) => (
                  <div key={r.id}>
                    <p>
                      {date(r.assessedAt)} · {r.weightKg} kg
                    </p>
                    <progress
                      value={r.weightKg}
                      max={Math.max(...rows.map((x) => x.weightKg), 1)}
                    />
                  </div>
                ))}
              </Panel>
            )}
          </>
        )}
      </DataState>
      {open && (
        <Modal title="Avaliação física" close={() => setOpen(false)}>
          <Form
            done={() => {
              setOpen(false);
              s.reload();
            }}
            onSave={(d) =>
              api(a.prefix + "/gym/assessments", "POST", {
                ...d,
                weightKg: Number(d.weightKg),
                heightCm: Number(d.heightCm),
                waistCm: number(d.waistCm),
              })
            }
          >
            <ErrorBox error={students.error} />
            <Field
              label="Aluno"
              name="enrollmentId"
              options={options(students.data)}
              value={studentId}
            />
            <Field
              label="Peso (kg)"
              name="weightKg"
              type="number"
              min="1"
              step="0.1"
            />
            <Field
              label="Altura (cm)"
              name="heightCm"
              type="number"
              min="30"
              step="0.1"
            />
            <Field
              label="Cintura (cm)"
              name="waistCm"
              type="number"
              min="10"
              step="0.1"
              required={false}
            />
            <Field
              label="Observações"
              name="notes"
              type="textarea"
              required={false}
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
function Agenda({ space }) {
  const a = useAuth(),
    s = useGym("/classes"),
    m = useGym(space === "professor" ? "/modalities" : null),
    action = useAction(),
    [open, setOpen] = useState(false);
  return (
    <>
      <Title title="Agenda" jp="予定">
        {space === "professor" && (
          <button className="primary" onClick={() => setOpen(true)}>
            Agendar aula
          </button>
        )}
      </Title>
      <ErrorBox error={action.error} />
      <DataState state={s}>
        {(rows) => (
          <>
            {!rows.length && (
              <Panel title="Programação">
                <p>Nenhuma aula cadastrada.</p>
              </Panel>
            )}
            {rows.map((r) => (
              <Panel
                key={r.id}
                title={`${r.modality.name} · ${when(r.startsAt)}`}
              >
                <p>
                  {r.trainer.user.name} · {r._count.bookings}/{r.capacity} vagas
                  ocupadas
                </p>
                {space === "aluno" && new Date(r.startsAt) > new Date() && (
                  <button
                    disabled={
                      action.busy ||
                      (!r.bookings.length && r._count.bookings >= r.capacity)
                    }
                    onClick={() =>
                      action.run(
                        `/classes/${r.id}/${r.bookings.length ? "cancel" : "book"}`,
                        "POST",
                        {},
                        s.reload,
                      )
                    }
                  >
                    {r.bookings.length ? "Cancelar reserva" : "Reservar aula"}
                  </button>
                )}
                {space === "professor" && (
                  <GridTable
                    headers={["Aluno", "Presença"]}
                    rows={r.bookings.map((b) => [
                      name(b),
                      <button
                        disabled={
                          action.busy || new Date(r.startsAt) > new Date()
                        }
                        onClick={() =>
                          action.run(
                            `/bookings/${b.id}`,
                            "PATCH",
                            { attended: !b.attended },
                            s.reload,
                          )
                        }
                      >
                        {b.attended ? "Presente · desfazer" : "Marcar presença"}
                      </button>,
                    ])}
                  />
                )}
              </Panel>
            ))}
          </>
        )}
      </DataState>
      {open && (
        <Modal title="Agendar aula" close={() => setOpen(false)}>
          <Form
            done={() => {
              setOpen(false);
              s.reload();
            }}
            onSave={(d) =>
              api(a.prefix + "/gym/classes", "POST", {
                ...d,
                startsAt: new Date(d.startsAt).toISOString(),
                capacity: Number(d.capacity),
              })
            }
          >
            <ErrorBox error={m.error} />
            <Field
              label="Modalidade"
              name="modalityId"
              options={(m.data || []).map((r) => [r.id, r.name])}
            />
            <Field label="Data e hora" name="startsAt" type="datetime-local" />
            <Field
              label="Vagas"
              name="capacity"
              type="number"
              min="1"
              value="20"
            />
          </Form>
        </Modal>
      )}
    </>
  );
}
function Assignments({ studentId, readOnly = false }) {
  const a = useAuth(),
    s = useGym(
      "/assignments" + (studentId ? "?enrollmentId=" + studentId : ""),
    ),
    [selected, setSelected] = useState(null);
  return (
    <>
      <Title
        title={readOnly ? "Treinos prescritos" : "Meus treinos"}
        jp="鍛錬"
      />
      <DataState state={s}>
        {(rows) => (
          <>
            {!rows.length && (
              <Panel title="Fichas">
                <p>Nenhuma ficha atribuída.</p>
              </Panel>
            )}
            {rows.map((r) => (
              <Panel
                key={r.id}
                title={`${r.version.name} · v${r.version.version}`}
              >
                <p>
                  {name(r)} · {date(r.startDate)} a {date(r.endDate)} ·{" "}
                  {r.status}
                </p>
                <p>{r.version.description}</p>
                {r.version.days.map((d) => (
                  <div className="rule-card" key={d.id}>
                    <h3>{d.name}</h3>
                    <GridTable
                      headers={[
                        "Exercício",
                        "Séries",
                        "Meta",
                        "Descanso",
                        "Orientações",
                      ]}
                      rows={d.exercises.map((x) => [
                        x.exerciseNameSnapshot,
                        x.sets,
                        x.trackingTypeSnapshot === "REPS"
                          ? `${x.minReps}–${x.maxReps} rep · ${x.targetLoadKg ?? "—"} kg`
                          : x.trackingTypeSnapshot === "TIME"
                            ? `${x.durationSeconds} s`
                            : `${x.targetDistanceMeters} m`,
                        `${x.restSeconds} s`,
                        x.notes || "—",
                      ])}
                    />
                    {!readOnly &&
                      r.status === "ACTIVE" &&
                      r.startDate.slice(0, 10) <= today() &&
                      (!r.endDate || r.endDate.slice(0, 10) >= today()) && (
                        <button
                          className="primary"
                          onClick={() => setSelected({ r, d })}
                        >
                          Registrar treino
                        </button>
                      )}
                  </div>
                ))}
                <p>Sessões registradas: {r.sessions.length}</p>
                {r.sessions.map((x) => (
                  <details key={x.id}>
                    <summary>{when(x.finishedAt || x.startedAt)}</summary>
                    {x.exerciseLogs.map((l) => (
                      <div key={l.id}>
                        <strong>
                          {r.version.days
                            .flatMap((d) => d.exercises)
                            .find((e) => e.id === l.workoutExerciseId)
                            ?.exerciseNameSnapshot || "Exercício"}
                        </strong>
                        <p>
                          {l.sets
                            .map(
                              (z) =>
                                `S${z.setNumber}: ${z.completed ? `${z.repetitions ?? ""} rep ${z.loadKg ?? ""} kg ${z.durationSeconds ?? ""} ${z.distanceMeters ?? ""}` : "não concluída"}`,
                            )
                            .join(" · ")}
                        </p>
                      </div>
                    ))}
                  </details>
                ))}
              </Panel>
            ))}
          </>
        )}
      </DataState>
      {selected && (
        <Modal title={selected.d.name} close={() => setSelected(null)}>
          <Form
            label="Salvar execução"
            done={() => {
              setSelected(null);
              s.reload();
            }}
            onSave={(d) =>
              api(
                a.prefix + `/gym/assignments/${selected.r.id}/execute`,
                "POST",
                {
                  dayId: selected.d.id,
                  logs: selected.d.exercises.map((x) => ({
                    exerciseId: x.id,
                    sets: Array.from({ length: x.sets }, (_, i) => {
                      const k = x.id + "-" + i;
                      return {
                        completed: d[k + "-done"] === "on",
                        repetitions: number(d[k + "-reps"] ?? ""),
                        loadKg: number(d[k + "-load"] ?? ""),
                        durationSeconds: number(d[k + "-time"] ?? ""),
                        distanceMeters: number(d[k + "-distance"] ?? ""),
                      };
                    }),
                  })),
                },
              )
            }
          >
            {selected.d.exercises.map((x) => (
              <section key={x.id}>
                <h3>{x.exerciseNameSnapshot}</h3>
                {Array.from({ length: x.sets }, (_, i) => {
                  const k = x.id + "-" + i;
                  return (
                    <div key={k} className="rule-card">
                      <label>
                        <input
                          type="checkbox"
                          name={k + "-done"}
                          defaultChecked
                        />{" "}
                        Série {i + 1} concluída
                      </label>
                      {x.trackingTypeSnapshot === "REPS" ? (
                        <>
                          <Field
                            label="Repetições"
                            name={k + "-reps"}
                            type="number"
                            min="1"
                            value={x.minReps}
                          />
                          <Field
                            label="Carga (kg)"
                            name={k + "-load"}
                            type="number"
                            min="0"
                            step="0.01"
                            value={x.targetLoadKg ?? 0}
                          />
                        </>
                      ) : x.trackingTypeSnapshot === "TIME" ? (
                        <Field
                          label="Segundos"
                          name={k + "-time"}
                          type="number"
                          min="1"
                          value={x.durationSeconds}
                        />
                      ) : (
                        <Field
                          label="Distância (m)"
                          name={k + "-distance"}
                          type="number"
                          min="1"
                          step="0.01"
                          value={x.targetDistanceMeters}
                        />
                      )}
                    </div>
                  );
                })}
              </section>
            ))}
          </Form>
        </Modal>
      )}
    </>
  );
}
function VersionTools({ v, exercises, done }) {
  const a = useAuth(),
    students = useData(
      v.status === "PUBLISHED" ? a.prefix + "/trainers/me/students" : null,
    ),
    [modal, setModal] = useState(null),
    [exercise, setExercise] = useState(
      exercises?.find((x) => x.isActive)?.id || "",
    ),
    action = useAction();
  const path = `/versions/${v.id}`;
  const ex = exercises?.find((x) => x.id === exercise);
  return (
    <>
      <ErrorBox error={action.error} />
      {v.status === "DRAFT" && (
        <>
          <button onClick={() => setModal({ kind: "day" })}>
            Adicionar dia
          </button>{" "}
          <button
            disabled={action.busy}
            onClick={() =>
              action.run(path + "/publish", "POST", undefined, done)
            }
          >
            Publicar ficha
          </button>
          {v.days.map((d) => (
            <div key={d.id} className="rule-card">
              <strong>{d.name}</strong>
              {d.exercises.map((x) => (
                <p key={x.id}>
                  {x.exerciseNameSnapshot} · {x.sets} séries{" "}
                  <button
                    disabled={action.busy}
                    onClick={() =>
                      action.run(
                        path + `/days/${d.id}/exercises/${x.id}`,
                        "DELETE",
                        undefined,
                        done,
                      )
                    }
                  >
                    Remover
                  </button>
                </p>
              ))}
              <button
                onClick={() => {
                  setExercise(exercises?.find((x) => x.isActive)?.id || "");
                  setModal({ kind: "exercise", d });
                }}
              >
                Adicionar exercício
              </button>
            </div>
          ))}
        </>
      )}
      {v.status === "PUBLISHED" && (
        <button
          className="primary"
          onClick={() => setModal({ kind: "assign" })}
        >
          Atribuir ao aluno
        </button>
      )}
      {modal && (
        <Modal
          title={
            modal.kind === "day"
              ? "Novo dia"
              : modal.kind === "assign"
                ? "Atribuir ficha"
                : "Prescrever exercício"
          }
          close={() => setModal(null)}
        >
          <Form
            done={() => {
              setModal(null);
              done();
            }}
            onSave={(d) =>
              api(
                a.prefix +
                  "/gym" +
                  path +
                  (modal.kind === "day"
                    ? "/days"
                    : modal.kind === "assign"
                      ? "/assign"
                      : `/days/${modal.d.id}/exercises`),
                "POST",
                modal.kind === "exercise"
                  ? {
                      ...d,
                      exerciseId: exercise,
                      sets: Number(d.sets),
                      restSeconds: Number(d.restSeconds),
                      reps: number(d.reps ?? ""),
                      loadKg: number(d.loadKg ?? ""),
                      durationSeconds: number(d.durationSeconds ?? ""),
                      distanceMeters: number(d.distanceMeters ?? ""),
                    }
                  : d,
              )
            }
          >
            {modal.kind === "day" ? (
              <Field label="Nome do dia" name="name" />
            ) : modal.kind === "assign" ? (
              <>
                <ErrorBox error={students.error} />
                <Field
                  label="Aluno"
                  name="enrollmentId"
                  options={options(students.data)}
                />
                <Field
                  label="Início"
                  name="startDate"
                  type="date"
                  value={today()}
                />
                <Field
                  label="Término"
                  name="endDate"
                  type="date"
                  required={false}
                />
              </>
            ) : (
              <>
                <label className="field">
                  Exercício
                  <select
                    value={exercise}
                    onChange={(e) => setExercise(e.target.value)}
                    required
                  >
                    {exercises
                      .filter((x) => x.isActive)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                </label>
                <Field
                  label="Séries"
                  name="sets"
                  type="number"
                  min="1"
                  max="30"
                  value="3"
                />
                {ex?.trackingType === "REPS" ? (
                  <>
                    <Field
                      label="Repetições"
                      name="reps"
                      type="number"
                      min="1"
                      value="12"
                    />
                    <Field
                      label="Carga (kg)"
                      name="loadKg"
                      type="number"
                      min="0"
                      step="0.01"
                      required={false}
                    />
                  </>
                ) : ex?.trackingType === "TIME" ? (
                  <Field
                    label="Duração (s)"
                    name="durationSeconds"
                    type="number"
                    min="1"
                  />
                ) : (
                  <Field
                    label="Distância (m)"
                    name="distanceMeters"
                    type="number"
                    min="1"
                    step="0.01"
                  />
                )}
                <Field
                  label="Descanso (s)"
                  name="restSeconds"
                  type="number"
                  min="0"
                  value="60"
                />
                <Field
                  label="Orientações"
                  name="notes"
                  type="textarea"
                  required={false}
                />
              </>
            )}
          </Form>
        </Modal>
      )}
    </>
  );
}
function Reports() {
  const s = useGym("/audit"),
    f = useGym("/finance"),
    a = useGym("/access");
  return (
    <>
      <Title title="Relatórios e auditoria" jp="記録" />
      <Panel title="Histórico de ações">
        <DataState state={s}>
          {(rows) => {
            const headers = ["Data", "Responsável", "Ação", "Registro"],
              data = rows.map((r) => [
                when(r.occurredAt),
                r.actor.user.name,
                r.action,
                r.targetId || "—",
              ]);
            return (
              <>
                <Download headers={headers} rows={data} />
                <GridTable headers={headers} rows={data} />
              </>
            );
          }}
        </DataState>
      </Panel>
      <Panel title="Relatório financeiro">
        <DataState state={f}>
          {(r) => (
            <>
              <Download
                headers={["Aluno", "Vencimento", "Valor (R$)", "Situação"]}
                rows={r.invoices.map((i) => [
                  name(i),
                  date(i.dueAt),
                  i.amountCents / 100,
                  stateInvoice(i),
                ])}
              />
              <p>
                {r.invoices.length} mensalidades · {r.expenses.length} despesas.
              </p>
              <Download
                headers={["Descrição", "Data", "Valor (R$)"]}
                rows={r.expenses.map((i) => [
                  i.description,
                  date(i.occurredAt),
                  i.amountCents / 100,
                ])}
              />
            </>
          )}
        </DataState>
      </Panel>
      <Panel title="Relatório operacional">
        <DataState state={a}>
          {(rows) => (
            <>
              <Download
                headers={["Aluno", "Data", "Tipo", "Autorizado"]}
                rows={rows.map((r) => [
                  name(r),
                  when(r.occurredAt),
                  r.kind,
                  r.allowed ? "Sim" : "Não",
                ])}
              />
              <p>{rows.length} eventos recentes.</p>
            </>
          )}
        </DataState>
      </Panel>
    </>
  );
}
function GymDashboard({ space }) {
  const a = useAuth(),
    desk = ["admin", "recepcao"].includes(space),
    s = useData(
      a.prefix +
        (desk
          ? "/students"
          : space === "professor"
            ? "/trainers/me/students"
            : "/students/me"),
    ),
    c = useGym(space === "aluno" ? "/contracts" : null),
    stats = useGym(desk ? "/contract-stats" : null),
    access = useGym(desk ? "/access" : null),
    fin = useGym(space === "admin" ? "/finance" : null),
    ass = useGym(space === "professor" ? "/assessments" : null),
    work = useGym(!desk ? "/assignments" : null),
    classes = useGym("/classes");
  const active = (c.data || []).filter(activeContract),
    upcoming = (classes.data || []).filter(
      (x) => new Date(x.startsAt) > new Date(),
    ),
    ins = (access.data || []).filter(
      (x) => x.allowed && x.kind === "IN" && x.occurredAt.startsWith(today()),
    ),
    invoices = fin.data?.invoices || [];
  const items = desk
    ? [
        [
          "Alunos ativos",
          s.data ? s.data.filter((x) => x.status === "ACTIVE").length : "—",
        ],
        ["Entradas hoje", access.data ? ins.length : "—"],
        ["Contratos ativos", stats.data ? stats.data.active : "—"],
        ...(space === "admin"
          ? [
              [
                "Receita do mês",
                fin.data
                  ? money(
                      invoices
                        .filter(
                          (x) =>
                            x.paidAt?.startsWith(today().slice(0, 7)) &&
                            !x.refundedAt,
                        )
                        .reduce((n, x) => n + x.amountCents, 0),
                    )
                  : "—",
              ],
            ]
          : [["Matrículas a vencer", stats.data ? stats.data.expiring : "—"]]),
      ]
    : space === "professor"
      ? [
          ["Meus alunos", s.data ? s.data.length : "—"],
          ["Fichas atribuídas", work.data ? work.data.length : "—"],
          ["Avaliações", ass.data ? ass.data.length : "—"],
          ["Próximas aulas", classes.data ? upcoming.length : "—"],
        ]
      : [
          ["Matrícula", s.data ? s.data.status : "—"],
          ["Treinos", work.data ? work.data.length : "—"],
          [
            "Próximas reservas",
            classes.data
              ? upcoming.filter((x) => x.bookings.length).length
              : "—",
          ],
          ["Plano atual", c.data ? active[0]?.plan.name || "Sem plano" : "—"],
        ];
  return (
    <>
      <Title
        title={`Olá, ${a.user.name.split(" ")[0]}`}
        jp="今日"
        sub="Resumo da unidade"
      >
        {desk && (
          <Link className="button primary" to={`/${space}/alunos?novo=1`}>
            Novo aluno
          </Link>
        )}
      </Title>
      <ErrorBox
        error={
          s.error ||
          c.error ||
          stats.error ||
          access.error ||
          fin.error ||
          ass.error ||
          work.error ||
          classes.error
        }
      />
      <Metrics items={items} />
      <div className="dashboard-grid">
        <Panel title="Próximas aulas">
          <DataState state={classes}>
            {() => {
              const rows =
                space === "aluno"
                  ? upcoming.filter((x) => x.bookings.length)
                  : upcoming;
              return rows.length ? (
                rows.slice(0, 5).map((x) => (
                  <p className="line" key={x.id}>
                    {x.modality.name} · {when(x.startsAt)}
                  </p>
                ))
              ) : (
                <p>Nenhuma aula próxima.</p>
              );
            }}
          </DataState>
        </Panel>
        {desk ? (
          <Panel title="Acessos recentes">
            <DataState state={access}>
              {(rows) =>
                rows.slice(0, 8).map((r) => (
                  <p key={r.id} className="line">
                    {name(r)} · {r.kind === "IN" ? "Entrada" : "Saída"} ·{" "}
                    {r.allowed ? "OK" : "Negado"}
                  </p>
                ))
              }
            </DataState>
            <Link
              className="button"
              to={space === "recepcao" ? "/recepcao/acessos" : "/admin/alunos"}
            >
              Controle de acesso
            </Link>
          </Panel>
        ) : (
          <Panel title="Fichas recentes">
            <DataState state={work}>
              {(rows) =>
                rows.length ? (
                  rows.slice(0, 5).map((r) => (
                    <p key={r.id}>
                      {r.version.name} · {r.status}
                    </p>
                  ))
                ) : (
                  <p>Nenhum treino.</p>
                )
              }
            </DataState>
            <Link className="button" to={`/${space}/treinos`}>
              Ver treinos
            </Link>
          </Panel>
        )}
      </div>
    </>
  );
}
export {
  Plans,
  Finance,
  Contracts,
  Access,
  Assessments,
  Agenda,
  Assignments,
  VersionTools,
  Reports,
  GymDashboard,
};
