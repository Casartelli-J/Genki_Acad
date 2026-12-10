// Run after npm run build: node --test test/business-registration.test.cjs
require('reflect-metadata');
const test = require('node:test');
const assert = require('node:assert/strict');
const argon2 = require('argon2');
const { ValidationPipe } = require('@nestjs/common');
const { Prisma } = require('../dist/generated/prisma/client.js');
const { RegisterBusinessDto } = require('../dist/modules/auth/dto/register-business.dto.js');
const { RegistrationRepository } = require('../dist/modules/auth/registration.repository.js');
const { RegistrationService } = require('../dist/modules/auth/registration.service.js');
const { isPlatformAdmin } = require('../dist/modules/auth/platform-admin.js');
const input = {name:'Responsável', email:'owner@example.test', password:'uma-senha-longa-123', organizationName:'Academia São João', type:'GYM'};
const pipe = new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true});
const validate = body => pipe.transform(body,{type:'body',metatype:RegisterBusinessDto});
function fixture({fail,duplicate}={}) {
  const calls=[]; const saved=[];
  const db={$transaction:async fn=>{
    const staged=[];
    const tx={
      user:{create:async x=>{calls.push(['user',x]);if(duplicate) throw new Prisma.PrismaClientKnownRequestError('unique',{code:'P2002',clientVersion:'test',meta:{target:['email']}});staged.push('user');return {id:'u-new',name:x.data.name,email:x.data.email};}},
      organization:{create:async x=>{calls.push(['organization',x]);staged.push('organization');return {id:'org-new',...x.data};}},
      membership:{create:async x=>{calls.push(['membership',x]);staged.push('membership');return {id:'m-new'};}},
      membershipRole:{createMany:async x=>{calls.push(['roles',x]);if(fail) throw Error('simulated write failure');staged.push('roles');return {count:x.data.length};}}
    };
    const result=await fn(tx);saved.push(...staged);return result;
  }};
  return {service:new RegistrationService(new RegistrationRepository(db)),calls,saved};
}
test('DTO normaliza dados e rejeita cargos, IDs, campos extras e senhas curtas',async()=>{
  const d=await validate({...input,email:' OWNER@EXAMPLE.TEST ',name:' Responsável '});assert.equal(d.email,input.email);assert.equal(d.name,input.name);
  for(const extra of [{role:'ADMIN'},{isPlatformAdmin:true},{organizationId:'other'},{userId:'other'},{type:'STUDENT'},{password:'curta'}]) await assert.rejects(validate({...input,...extra}),e=>e.getStatus()===400);
});
test('academia cria usuário, organização, vínculo ativo e apenas OWNER em uma transação',async()=>{
  const f=fixture();const r=await f.service.register(input,'a');assert.deepEqual(r.roles,['OWNER']);assert.deepEqual(f.saved,['user','organization','membership','roles']);assert.equal(r.user.id,'u-new');assert.equal(r.user.passwordHash,undefined);assert.equal(r.password,undefined);assert.match(r.organization.slug,/^academia-sao-joao-[a-f0-9]{16}$/);assert.equal(await argon2.verify(f.calls[0][1].data.passwordHash,input.password),true);assert.deepEqual(f.calls[2][1].data,{userId:'u-new',organizationId:'org-new',status:'ACTIVE'});assert.deepEqual(f.calls[3][1].data,[{membershipId:'m-new',organizationId:'org-new',role:'OWNER'}]);assert.equal(isPlatformAdmin(r.user.id),false);
});
test('personal recebe OWNER e TRAINER da mesma organização, sem cargo global',async()=>{
  const f=fixture();const r=await f.service.register({...input,type:'PERSONAL_TRAINER'},'b');assert.deepEqual(r.roles,['OWNER','TRAINER']);assert.ok(f.calls[3][1].data.every(x=>x.organizationId==='org-new'&&x.membershipId==='m-new'));assert.equal(isPlatformAdmin(r.user.id),false);
});
test('e-mail duplicado retorna 409 sem criar organização ou reutilizar conta',async()=>{
  const f=fixture({duplicate:true});await assert.rejects(f.service.register(input,'c'),e=>e.getStatus()===409);assert.equal(f.calls.length,1);assert.deepEqual(f.saved,[]);
});
test('falha ao criar papel não confirma cadastro parcial (transação simulada)',async()=>{
  const f=fixture({fail:true});await assert.rejects(f.service.register(input,'d'),/simulated write failure/);assert.deepEqual(f.saved,[]);
});
test('limite local rejeita a sexta tentativa antes de nova gravação',async()=>{
  const f=fixture();for(let i=0;i<5;i++) await f.service.register(input,'e');await assert.rejects(f.service.register(input,'e'),e=>e.getStatus()===429);assert.equal(f.calls.length,20);
});
