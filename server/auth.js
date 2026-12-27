import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const scrypt=promisify(scryptCallback), TTL=8*60*60*1000;
const normalize=value=>String(value ?? '').trim().toLowerCase();
const publicUser=row=>({id:row.id,username:row.username,displayName:row.display_name,role:row.role,developer:!!row.developer});
export function parseCookies(header='') {
  return Object.fromEntries(String(header).split(';').map(part=>part.trim().split(/=(.*)/s)).filter(parts=>parts.length>=2).map(([key,value])=>[key,decodeURIComponent(value)]));
}
export function sessionCookie(token,maxAge=TTL/1000) {
  return `sid=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(0,Math.floor(maxAge))}`;
}
export async function createAuthService({accountFile}={}) {
  mkdirSync(dirname(accountFile),{recursive:true});
  const db=new DatabaseSync(accountFile);
  db.exec(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, display_name TEXT NOT NULL, role TEXT NOT NULL, password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at TEXT NOT NULL);`);
  const columns=db.prepare('PRAGMA table_info(users)').all().map(column=>column.name);
  if(!columns.includes('locked'))db.exec('ALTER TABLE users ADD COLUMN locked INTEGER NOT NULL DEFAULT 0');
  if(!columns.includes('developer'))db.exec('ALTER TABLE users ADD COLUMN developer INTEGER NOT NULL DEFAULT 0');
  const get=db.prepare('SELECT * FROM users WHERE username = ?');
  const byId=db.prepare('SELECT * FROM users WHERE id = ?');
  const insert=db.prepare('INSERT INTO users (id,username,display_name,role,password_hash,salt,created_at) VALUES (?,?,?,?,?,?,?)');
  const sessions=new Map();
  async function create({username,password,displayName,role='user'}) {
    username=normalize(username);password=String(password ?? '');
    if(!/^[a-z0-9._@-]{3,32}$/.test(username))throw Object.assign(Error('Tên tài khoản cần 3–32 ký tự chữ, số hoặc . _ @ -'),{status:400});
    if(password.length<8 || password.length>256)throw Object.assign(Error('Mật khẩu cần từ 8 đến 256 ký tự'),{status:400});
    if(get.get(username))throw Object.assign(Error('Tên tài khoản đã tồn tại'),{status:409});
    const salt=randomBytes(16).toString('hex'),hash=(await scrypt(password,salt,64)).toString('hex');
    const cleanName=String(displayName || username).trim();
    if(cleanName.length<2 || cleanName.length>24)throw Object.assign(Error('Tên hiển thị cần 2–24 ký tự'),{status:400});
    const row={id:randomUUID(),username,display_name:cleanName,role};
    try {insert.run(row.id,row.username,row.display_name,role,hash,salt,new Date().toISOString());}
    catch(error){if(get.get(username))throw Object.assign(Error('Tên tài khoản đã tồn tại'),{status:409});throw error;}
    return publicUser(row);
  }
  function issue(user) {const token=randomBytes(32).toString('hex');sessions.set(token,{id:user.id,expires:Date.now()+TTL});return token;}
  const register=async input=>{const user=await create({...input,role:'user'});return {user,token:issue(user)};};
  const login=async ({username,password}={})=>{
    const row=get.get(normalize(username));
    if(!row || typeof password!=='string' || password.length>256)throw Object.assign(Error('Tên tài khoản hoặc mật khẩu không đúng'),{status:401});
    const actual=await scrypt(password,row.salt,64),expected=Buffer.from(row.password_hash,'hex');
    if(actual.length!==expected.length || !timingSafeEqual(actual,expected))throw Object.assign(Error('Tên tài khoản hoặc mật khẩu không đúng'),{status:401});
    const current=byId.get(row.id);
    if(!current || current.password_hash!==row.password_hash || current.salt!==row.salt)
      throw Object.assign(Error('Tên tài khoản hoặc mật khẩu không đúng'),{status:401});
    if(current.locked)throw Object.assign(Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.'),{status:403});
    const user=publicUser(current);return {user,token:issue(user)};
  };
  const userForRequest=req=>{
    let token;try {token=parseCookies(req.headers.cookie).sid;}catch{return null;}
    const session=sessions.get(token);if(!session)return null;
    if(session.expires<=Date.now()){sessions.delete(token);return null;}
    const row=byId.get(session.id);return row && !row.locked ? publicUser(row) : null;
  };
  const revokeRequest=req=>{try {sessions.delete(parseCookies(req.headers.cookie).sid);}catch {}};
  const revokeUserSessions=id=>{for(const [token,session] of sessions)if(session.id===id)sessions.delete(token);};
  function getPlayer(id) {
    const row=byId.get(id);
    if(!row || row.role!=='user')throw Object.assign(Error('Không tìm thấy tài khoản người chơi.'),{status:404});
    return row;
  }
  const listPlayers=()=>db.prepare("SELECT id,username,display_name,locked,developer,created_at FROM users WHERE role='user' ORDER BY username")
    .all().map(row=>({id:row.id,username:row.username,displayName:row.display_name,locked:!!row.locked,developer:!!row.developer,createdAt:row.created_at}));
  const setDeveloper=(id,developer)=>{
    getPlayer(id);
    if(typeof developer!=='boolean')throw Object.assign(Error('Quyền nhà phát triển không hợp lệ.'),{status:400});
    db.prepare('UPDATE users SET developer=? WHERE id=?').run(developer ? 1 : 0,id);
  };
  const setLocked=(id,locked)=>{
    getPlayer(id);
    if(typeof locked!=='boolean')throw Object.assign(Error('Trạng thái khóa không hợp lệ.'),{status:400});
    db.prepare('UPDATE users SET locked=? WHERE id=?').run(locked ? 1 : 0,id);
    if(locked)revokeUserSessions(id);
  };
  const resetPassword=async(id,password)=>{
    getPlayer(id);
    if(typeof password!=='string' || password.length<8 || password.length>256)
      throw Object.assign(Error('Mật khẩu cần từ 8 đến 256 ký tự.'),{status:400});
    const salt=randomBytes(16).toString('hex'),hash=(await scrypt(password,salt,64)).toString('hex');
    getPlayer(id);db.prepare('UPDATE users SET password_hash=?,salt=? WHERE id=?').run(hash,salt,id);
    revokeUserSessions(id);
  };
  return {register,login,userForRequest,revokeRequest,createAdmin:input=>create({...input,role:'admin'}),
    listPlayers,setLocked,setDeveloper,resetPassword,sessionTtlSeconds:TTL/1000,close:()=>db.close()};
}
