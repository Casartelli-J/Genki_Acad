import test from 'node:test';
import assert from 'node:assert/strict';
import { membershipDestination, isPublicPath } from '../src/config.js';
const m = (type, ...roles) => ({organization:{type},roles:roles.map(role=>({role}))});
test('academia e personal proprietário têm destinos específicos, aluno e equipe permanecem restritos',()=>{
  assert.equal(membershipDestination(m('GYM','OWNER')),'/admin/dashboard');
  assert.equal(membershipDestination(m('PERSONAL_TRAINER','OWNER','TRAINER')),'/personal/dashboard');
  assert.equal(membershipDestination(m('GYM','STUDENT')),'/aluno/dashboard');
  assert.equal(membershipDestination(m('PERSONAL_TRAINER','STUDENT')),'/aluno/dashboard');
  assert.equal(membershipDestination(m('GYM','TRAINER')),'/professor/dashboard');
  assert.equal(membershipDestination(m('GYM','RECEPTIONIST')),'/recepcao/dashboard');
  assert.equal(membershipDestination(undefined),'/painel');
});
test('cadastro faz parte do site público e ativa a política de logout',()=>{
  assert.equal(isPublicPath('/cadastro'),true);assert.equal(isPublicPath('/cadastro/'),true);assert.equal(isPublicPath('/personal/dashboard'),false);
});
