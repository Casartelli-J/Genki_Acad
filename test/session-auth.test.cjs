// Run after npm run build: node --test test/session-auth.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { JwtService } = require('@nestjs/jwt');
const { AuthService } = require('../dist/modules/auth/auth.service.js');
const { AuthController } = require('../dist/modules/auth/auth.controller.js');
const { OrganizationsService } = require('../dist/modules/organizations/organizations.service.js');
const { isPlatformAdmin } = require('../dist/modules/auth/platform-admin.js');
const { createHash } = require('node:crypto');
const U = '11111111-1111-4111-8111-111111111111';
const S = '22222222-2222-4222-8222-222222222222';
const R = 'refresh-example';
const hash = x => createHash('sha256').update(x).digest('hex');
function fixture() {
  const opts = {secret:'a'.repeat(64), signOptions:{algorithm:'HS256',issuer:'gym-api',audience:'gym-api-client'},verifyOptions:{algorithms:['HS256'],issuer:'gym-api',audience:'gym-api-client'}};
  const jwt = new JwtService(opts);
  let revoked = false, revokedCalls = 0, refreshHash = hash(R);
  const repository = {
    findActiveSession: async (sid,uid) => !revoked && sid===S && uid===U ? {id:S,user:{id:U,name:'Test',email:'test@example.test'}} : null,
    revokeSession: async (sid,uid) => { if(sid===S && uid===U) {revoked=true; revokedCalls++;} },
    rotateRefreshToken: async (old,newHash) => {if(revoked||old!==refreshHash) return null; refreshHash=newHash; return {id:S,userId:U};},
  };
  const auth = new AuthService({}, repository, jwt);
  return {auth,jwt,controller:new AuthController(auth),revokedCalls:()=>revokedCalls, sign:(expiresIn=900)=>jwt.signAsync({sub:U,sid:S,kind:'access'},{expiresIn})};
}
test('logout revoga a sessão e recusa access e refresh token anteriores', async () => {
  const f = fixture(), token = await f.sign();
  assert.equal((await f.auth.authenticateAccessToken(token)).sessionId,S);
  await f.controller.logout({headers:{authorization:'Bearer '+token}});
  await assert.rejects(f.auth.authenticateAccessToken(token), e=>e.getStatus()===401);
  await assert.rejects(f.auth.refresh(R), e=>e.getStatus()===401);
  await f.controller.logout({headers:{authorization:'Bearer '+token}}); // idempotent contract
});
test('token vencido pode revogar sua própria sessão, mas não autenticar', async () => {
  const f=fixture(), expired=await f.sign(-10), live=await f.sign();
  await assert.rejects(f.auth.authenticateAccessToken(expired), e=>e.getStatus()===401);
  await f.auth.revokeAccessToken(expired);
  await assert.rejects(f.auth.authenticateAccessToken(live), e=>e.getStatus()===401);
  await assert.rejects(f.auth.refresh(R), e=>e.getStatus()===401);
});
test('logout rejeita assinatura inválida, token de outro tipo e header ausente', async () => {
  const f=fixture(), other = await f.jwt.signAsync({sub:U,sid:S,kind:'refresh'},{expiresIn:900});
  await assert.rejects(f.auth.revokeAccessToken('fake.token.invalid'), e=>e.getStatus()===401);
  await assert.rejects(f.auth.revokeAccessToken(other), e=>e.getStatus()===401);
  await assert.rejects(f.controller.logout({headers:{}}), e=>e.getStatus()===401);
  assert.equal(f.revokedCalls(),0);
});
test('somente UUID autorizado no servidor pode criar organização', async () => {
  const old=process.env.PLATFORM_ADMIN_USER_IDS;
  let created=0;
  try {
    process.env.PLATFORM_ADMIN_USER_IDS='';
    const service=new OrganizationsService({create:async()=>++created});
    await assert.rejects(service.create(U,{name:'Gym',slug:'gym',type:'GYM'}),e=>e.getStatus()===403);
    assert.equal(created,0);
    process.env.PLATFORM_ADMIN_USER_IDS=' '+U+' , 33333333-3333-4333-8333-333333333333';
    assert.equal(isPlatformAdmin(U),true); assert.equal(isPlatformAdmin(S),false);
    assert.equal(await service.create(U,{name:'Gym',slug:'gym',type:'GYM'}),1);
    await assert.rejects(service.create(S,{name:'Gym',slug:'gym',type:'GYM'}),e=>e.getStatus()===403);
    const f=fixture(); assert.equal((await f.auth.authenticateAccessToken(await f.sign())).user.isPlatformAdmin,true);
  } finally {if(old===undefined) delete process.env.PLATFORM_ADMIN_USER_IDS; else process.env.PLATFORM_ADMIN_USER_IDS=old;}
});
