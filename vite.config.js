import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {readFileSync} from 'node:fs';
const escape=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const metadata={name:'editable-site-metadata',transformIndexHtml(html){
 const {site}=JSON.parse(readFileSync(new URL('./src/content/site.json',import.meta.url),'utf8'));
 return {html:html.replace(/<title>[^<]*<\/title>/,`<title>${escape(site.title)}</title>`).replace(/<meta name="description"[^>]*\/>/,`<meta name="description" content="${escape(site.description)}"/>`),tags:[
  {tag:'meta',attrs:{property:'og:title',content:site.title}},
  {tag:'meta',attrs:{property:'og:description',content:site.description}},
  {tag:'meta',attrs:{property:'og:type',content:'website'}},
  ...(site.shareImage&&site.url?[{tag:'meta',attrs:{property:'og:image',content:new URL(site.shareImage.replace(/^\//,''),site.url).href}}]:[])
 ]};
}};
export default defineConfig({base:process.env.VITE_BASE_PATH||"/",plugins:[react(),metadata],css:{postcss:{plugins:[]}},server:{port:5174,host:'127.0.0.1'}});
