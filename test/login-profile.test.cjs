// Run after npm run build: node --test test/login-profile.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const argon2 = require('argon2');
const { JwtService } = require('@nestjs/jwt');
const { AuthService } = require('../dist/modules/auth/auth.service.js');
const { AuthRepository } = require('../dist/modules/auth/auth.repository.js');
const { LoginDto } = require('../dist/modules/auth/dto/login.dto.js');
const { validate } = require('class-validator');
const USER = '11111111-1111-4111-8111-111111111111';
const PASSWORD = 'test-password-long-enough';
const member = (type, ...roles) => ({ organization: { type }, roles: roles.map(role => ({ role })) });
const passwordHash = argon2.hash(PASSWORD, {memoryCost: 8192, timeCost: 2, parallelism: 1});
async function fixture(memberships, platform = false) {
    const old = process.env.PLATFORM_ADMIN_USER_IDS;
    process.env.PLATFORM_ADMIN_USER_IDS = platform ? USER : '';
    const user = { id: USER, isActive: true, passwordHash: await passwordHash };
    let created = 0, lookedUp = 0;
    const repo = {
        findLoginMemberships: async id => { assert.equal(id, USER); lookedUp++; return memberships; },
        createSession: async () => { created++; return { id: 'session' }; },
    };
    const service = new AuthService({findByEmailForAuth: async () => user}, repo, new JwtService({secret:'a'.repeat(64)}));
    return { service, created: () => created, lookedUp: () => lookedUp, restore: () => { if (old === undefined) delete process.env.PLATFORM_ADMIN_USER_IDS; else process.env.PLATFORM_ADMIN_USER_IDS = old; } };
}
const dto = profile => ({email:'test@example.test',password:PASSWORD,profile});
const forbidden = e => e.getStatus() === 403 && /perfil selecionado/.test(e.message);
for (const [name,membership,allowed] of [
    ['Proprietário de academia',member('GYM','OWNER'),'TEAM'],
    ['Administrador',member('GYM','ADMIN'),'TEAM'],
    ['Professor contratado',member('GYM','TRAINER'),'TEAM'],
    ['Recepção',member('GYM','RECEPTIONIST'),'TEAM'],
    ['Aluno',member('GYM','STUDENT'),'STUDENT'],
    ['Aluno de personal',member('PERSONAL_TRAINER','STUDENT'),'STUDENT'],
    ['Personal independente',member('PERSONAL_TRAINER','OWNER','TRAINER'),'PERSONAL'],
]) {
    test(name + ': apenas aba compatível emite tokens', async () => {
        const f=await fixture([membership]);
        try {
            for (const p of ['TEAM','STUDENT','PERSONAL'].filter(p=>p!==allowed)) await assert.rejects(f.service.login(dto(p)),forbidden);
            assert.equal(f.created(),0);
            const result=await f.service.login(dto(allowed));
            assert.ok(result.accessToken && result.refreshToken);assert.equal(f.created(),1);
        } finally {f.restore();}
    });
}
test('conta sem vínculo válido não cria sessão pelo site', async () => {
    const f=await fixture([]);try {for(const p of ['TEAM','STUDENT','PERSONAL']) await assert.rejects(f.service.login(dto(p)),forbidden);assert.equal(f.created(),0);}finally{f.restore();}
});
test('admin da plataforma sem vínculo entra em Equipe, não nas outras abas',async()=>{
    const f=await fixture([],true);try{await assert.rejects(f.service.login(dto('STUDENT')),forbidden);await assert.rejects(f.service.login(dto('PERSONAL')),forbidden);assert.equal(f.created(),0);assert.ok((await f.service.login(dto('TEAM'))).accessToken);}finally{f.restore();}
});
test('conta com vínculos legítimos em duas organizações aceita os dois perfis',async()=>{
    const f=await fixture([member('GYM','OWNER'),member('GYM','STUDENT')]);try{assert.ok((await f.service.login(dto('STUDENT'))).accessToken);assert.ok((await f.service.login(dto('TEAM'))).accessToken);assert.equal(f.created(),2);}finally{f.restore();}
});
test('senha inválida não consulta os perfis nem cria sessão',async()=>{
    const f=await fixture([member('GYM','OWNER')]);try{await assert.rejects(f.service.login({...dto('TEAM'),password:'errada'}),e=>e.getStatus()===401);assert.equal(f.lookedUp(),0);assert.equal(f.created(),0);}finally{f.restore();}
});
test('consulta os vínculos somente do usuário, ativos ou convidados de organizações ativas',async()=>{
    let args;const repo=new AuthRepository({membership:{findMany:async a=>{args=a;return [];}}});
    await repo.findLoginMemberships(USER);
    assert.deepEqual(args.where,{userId:USER,status:{in:['ACTIVE','INVITED']},organization:{status:'ACTIVE'}});
});
test('DTO rejeita perfil desconhecido ou privilégio arbitrário', async()=>{
    for(const profile of ['OWNER','PLATFORM_ADMIN','anything',{},42]){
        const obj=Object.assign(new LoginDto(),dto(profile));
        assert.ok((await validate(obj)).some(x=>x.property==='profile'));
    }
    assert.equal((await validate(Object.assign(new LoginDto(),dto('TEAM')))).length,0);
});
test('login legado sem perfil continua compatível com clientes existentes',async()=>{
    const f=await fixture([]);try{assert.ok((await f.service.login(dto(undefined))).accessToken);assert.equal(f.created(),1);}finally{f.restore();}
});
