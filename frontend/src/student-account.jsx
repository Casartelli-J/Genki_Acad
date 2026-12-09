import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { api } from "./api.js";
import { date } from "./config.js";
import {
  Title,
  Panel,
  Status,
  Field,
  Form,
  useData,
  DataState,
} from "./components.jsx";
import { Contracts } from "./gym.jsx";
function Account() {
  const a = useAuth(),
    s = useData(a.prefix + "/students/me"),
    nav = useNavigate();
  return (
    <>
      <Title title="Minha conta" />
      <Panel title="Dados pessoais">
        <p>E-mail: {a.user.email}</p>
        <DataState state={s}>
          {(r) => (
            <>
              <Status v={r.status} />
              <Form
                onSave={async (d) => {
                  await api(a.prefix + "/gym/profile", "PATCH", d);
                  await a.load();
                  s.reload();
                }}
              >
                <Field label="Nome" name="name" value={a.user.name} />
                <Field
                  label="Nascimento"
                  name="birthDate"
                  type="date"
                  value={r.birthDate?.slice(0, 10)}
                  required={false}
                />
                <Field
                  label="Objetivo"
                  name="objective"
                  value={r.objective}
                  required={false}
                />
              </Form>
            </>
          )}
        </DataState>
      </Panel>
      <Contracts readOnly />
      <Panel title="Alterar senha">
        <Form
          label="Alterar e entrar novamente"
          onSave={async (d) => {
            if (d.newPassword !== d.confirm)
              throw new Error("As senhas não coincidem");
            await api(a.prefix + "/gym/password", "POST", {
              currentPassword: d.currentPassword,
              newPassword: d.newPassword,
            });
            await a.signOut().catch(() => {});
            nav("/login");
          }}
        >
          <Field
            label="Senha atual"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
          />
          <Field
            label="Nova senha (mín. 15 caracteres)"
            name="newPassword"
            type="password"
            minLength={15}
            autoComplete="new-password"
          />
          <Field
            label="Confirmar nova senha"
            name="confirm"
            type="password"
            minLength={15}
          />
        </Form>
      </Panel>
    </>
  );
}
export { Account };
