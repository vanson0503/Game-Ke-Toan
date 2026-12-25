import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { scryptSync } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { WebSocket } from 'ws';
import { createAuthService } from '../server/auth.js';
import { createGameServer } from '../server/game-server.js';

test('existing account databases migrate without changing users or progress',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'office-auth-migrate-')),accountFile=join(dir,'accounts.sqlite');
  const old=new DatabaseSync(accountFile);
  old.exec('CREATE TABLE users (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at TEXT NOT NULL)');
  old.prepare('INSERT INTO users VALUES (?,?,?,?,?,?,?)').run('old-id','olduser','Tên cũ','user',scryptSync('old-password','salt',64).toString('hex'),'salt','2025-01-01');old.close();
  const auth=await createAuthService({accountFile});
  try {const {user}=await auth.login({username:'olduser',password:'old-password'});assert.equal(user.id,'old-id');assert.equal(auth.listPlayers()[0].locked,false);}
  finally {auth.close();await rm(dir,{recursive:true,force:true});}
});

test('admins can reset passwords and lock accounts with immediate session and websocket revocation',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'office-admin-accounts-')),dataFile=join(dir,'game.json'),accountFile=join(dir,'accounts.sqlite');
  const setup=await createAuthService({accountFile});const admin=await setup.createAdmin({username:'admin',password:'admin-password-123'});setup.close();
  let game=await createGameServer({dataFile,accountFile});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');
  let host='127.0.0.1:'+game.server.address().port,base='http://'+host;
  const request=(path,body,cookie)=>fetch(base+path,{method:'POST',headers:{'content-type':'application/json',...(cookie ? {cookie} : {})},body:JSON.stringify(body)});
  const cookieOf=response=>response.headers.get('set-cookie').split(';')[0];
  const openSocket=async cookie=>{const ws=new WebSocket('ws://'+host,{headers:{cookie}});await once(ws,'open');return ws;};
  try {
    const registration=await request('/api/auth/register',{username:'player',displayName:'Người chơi',password:'old-password'});
    const player=(await registration.json()).user,playerCookie=cookieOf(registration);
    const adminLogin=await request('/api/auth/login',{username:'admin',password:'admin-password-123'});const adminCookie=cookieOf(adminLogin);
    const adminPage=await (await fetch(base+'/admin',{headers:{cookie:adminCookie}})).text();
    assert.ok(adminPage.includes('"username":"player"'));assert.ok(!adminPage.includes('password_hash'));assert.ok(!adminPage.includes('old-password'));
    const lock='/api/admin/accounts/'+player.id+'/lock',reset='/api/admin/accounts/'+player.id+'/password';
    assert.equal((await request(lock,{locked:true},playerCookie)).status,403);
    assert.equal((await request('/api/admin/accounts/'+admin.id+'/lock',{locked:true},adminCookie)).status,404);
    assert.equal((await request(reset,{password:'short'},adminCookie)).status,400);
    const socket=await openSocket(playerCookie),closed=once(socket,'close');
    assert.equal((await request(lock,{locked:true},adminCookie)).status,200);
    assert.equal((await closed)[0],4003);
    assert.equal((await (await fetch(base+'/api/auth/me',{headers:{cookie:playerCookie}})).json()).authenticated,false);
    assert.equal((await request('/api/auth/login',{username:'player',password:'old-password'})).status,403);
    await game.close();
    game=await createGameServer({dataFile,accountFile});game.server.listen(0,'127.0.0.1');await once(game.server,'listening');host='127.0.0.1:'+game.server.address().port;base='http://'+host;
    assert.equal((await request('/api/auth/login',{username:'player',password:'old-password'})).status,403);
    const newAdmin=await request('/api/auth/login',{username:'admin',password:'admin-password-123'}),newAdminCookie=cookieOf(newAdmin);
    assert.equal((await request(lock,{locked:false},newAdminCookie)).status,200);
    const playerLogin=await request('/api/auth/login',{username:'player',password:'old-password'});assert.equal(playerLogin.status,200);
    const currentCookie=cookieOf(playerLogin),socket2=await openSocket(currentCookie),closed2=once(socket2,'close');
    assert.equal((await request(reset,{password:'new-password-456'},newAdminCookie)).status,200);
    assert.equal((await closed2)[0],4004);
    assert.equal((await (await fetch(base+'/api/auth/me',{headers:{cookie:currentCookie}})).json()).authenticated,false);
    assert.equal((await request('/api/auth/login',{username:'player',password:'old-password'})).status,401);
    assert.equal((await request('/api/auth/login',{username:'player',password:'new-password-456'})).status,200);
  } finally {
    await game.close();
    const saved=await readFile(dataFile,'utf8');assert.ok(!saved.includes('new-password-456'));assert.ok(!saved.includes('old-password'));
    await rm(dir,{recursive:true,force:true});
  }
});
