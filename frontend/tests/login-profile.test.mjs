import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { profileMatches, profileDestination, selectLoginMembership } from '../src/config.js';
const member=(type,roles,status='ACTIVE',id='org')=>({organization:{type,status,id},roles:roles.map(role=>({role}))});
test('abas correspondem aos cargos reais e aos destinos esperados',()=>{
  const cases=[['GYM',['OWNER'],'TEAM','/admin/dashboard'],['GYM',['ADMIN'],'TEAM','/admin/dashboard'],['GYM',['TRAINER'],'TEAM','/professor/dashboard'],['GYM',['RECEPTIONIST'],'TEAM','/recepcao/dashboard'],['GYM',['STUDENT'],'STUDENT','/aluno/dashboard'],['PERSONAL_TRAINER',['OWNER','TRAINER'],'PERSONAL','/personal/dashboard'],['PERSONAL_TRAINER',['STUDENT'],'STUDENT','/aluno/dashboard']];
  for(const [type,roles,profile,destination] of cases){const m=member(type,roles);for(const p of ['TEAM','STUDENT','PERSONAL'])assert.equal(profileMatches(m,p),p===profile);assert.equal(profileDestination(m,profile),destination);}
});
test('seleciona organização correspondente à aba, sem usar vínculo incompatível ou suspenso',()=>{
  const gym=member('GYM',['OWNER'],'ACTIVE','gym'), paused=member('GYM',['STUDENT'],'SUSPENDED','paused'), student=member('GYM',['STUDENT'],'ACTIVE','student');
  assert.equal(selectLoginMembership([gym,paused,student],'STUDENT'),student);
  assert.equal(selectLoginMembership([gym,paused],'STUDENT'),undefined);
  assert.equal(selectLoginMembership([gym,student],'TEAM'),gym);
  assert.equal(profileDestination(member('GYM',['OWNER','STUDENT']),'STUDENT'),'/aluno/dashboard');
});
const source=(await readFile(new URL('../src/api.js',import.meta.url),'utf8')).replace('import.meta.env.VITE_API_URL','undefined');
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const response=(body,status=200)=>new Response(status===204?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
let i=0;
async function setup(fetcher){globalThis.sessionStorage=storage();globalThis.localStorage=storage();globalThis.fetch=fetcher;return import('data:text/javascript;base64,'+Buffer.from(source+'\n// '+(++i)).toString('base64'));}
test('login envia perfil escolhido e rejeição 403 não armazena tokens',async()=>{
  let body;const a=await setup(async(url,init)=>{assert.ok(url.endsWith('/auth/login'));body=JSON.parse(init.body);return response({message:'perfil selecionado'},403);});
  await assert.rejects(a.login('test@example.test','pass',false,'STUDENT'),e=>e.status===403);
  assert.equal(body.profile,'STUDENT');assert.equal(a.hasSession(),false);assert.equal(sessionStorage.getItem('genki-session'),null);
});
test('perfil escolhido é preservado após refresh e removido no logout',async()=>{
  const a=await setup(async(url,init)=>{
    if(url.endsWith('/auth/login'))return response({accessToken:'a',refreshToken:'r'});
    if(url.endsWith('/auth/refresh'))return response({accessToken:'a2',refreshToken:'r2'});
    if(url.endsWith('/auth/logout'))return response(null,204);
    return init.headers.Authorization==='Bearer a2'?response({ok:true}):response({message:'expired'},401);
  });
  await a.login('test@example.test','pass',false,'PERSONAL');assert.equal(a.getLoginProfile(),'PERSONAL');
  await a.api('/auth/me');assert.equal(a.getLoginProfile(),'PERSONAL');assert.equal(JSON.parse(sessionStorage.getItem('genki-session')).loginProfile,'PERSONAL');
  await a.logout();assert.equal(a.getLoginProfile(),null);assert.equal(a.hasSession(),false);
});
