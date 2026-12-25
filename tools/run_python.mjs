import { spawnSync } from 'node:child_process';

const executable=process.env.PYTHON || (process.platform==='win32' ? 'python' : 'python3');
const result=spawnSync(executable,process.argv.slice(2),{stdio:'inherit'});
if(result.error) {
  console.error('Không thể chạy Python. Cài Python 3 hoặc đặt biến môi trường PYTHON.');
  process.exit(1);
}
process.exit(result.status ?? 1);
