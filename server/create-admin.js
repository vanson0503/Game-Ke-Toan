import { resolve } from 'node:path';
import { createAuthService } from './auth.js';
const username=process.env.ADMIN_USERNAME,password=process.env.ADMIN_PASSWORD;
if(!username || !password){console.error('Đặt ADMIN_USERNAME và ADMIN_PASSWORD trước khi chạy lệnh.');process.exit(1);}
const auth=await createAuthService({accountFile:resolve(process.env.GAME_DATA_DIR || 'server-data','accounts.sqlite')});
try {const user=await auth.createAdmin({username,password,displayName:'Quản trị viên'});console.log('Đã tạo quản trị viên '+user.username);}
finally {auth.close();}
