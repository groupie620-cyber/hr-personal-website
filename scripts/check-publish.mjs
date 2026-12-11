import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
const allowed=['src/','public/','scripts/','templates/','docs/','tests/','.github/'];
const rootFiles=['README.md','index.html','package.json','package-lock.json','pnpm-lock.yaml','pnpm-workspace.yaml','vite.config.js','netlify.toml','.gitignore'];
const files=execFileSync('git',['diff','--cached','--name-only','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
for(const file of files){if(!allowed.some(folder=>file.startsWith(folder))&&!rootFiles.includes(file))throw Error(`提交范围之外的文件：${file}`);if(/(?:^|\/)(?:\.env|node_modules|\.DS_Store)/.test(file))throw Error(`不应提交的文件：${file}`);}
const app=await readFile(new URL('../src/App.jsx',import.meta.url),'utf8');
if(/https?:\/\/holalilyliu-portfolio\.pages\.dev/.test(app))throw Error('页面不应请求参考站资源');
console.log(`提交范围检查通过：${files.length} 个网站文件。`);
