#!/usr/bin/env node
/* Puts a second app together: this repository's engine + another repository's language pack (docs/engine.md).
   Usage: node tools/build-app.mjs <pack repo folder> <output folder>
   The German app itself needs no build: the repository is served as it is. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPack} from './check-engine.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [,,srcArg,outArg]=process.argv;
if(!srcArg||!outArg){console.error('Usage: node tools/build-app.mjs <pack repo folder> <output folder>');process.exit(1)}
const src=path.resolve(srcArg),out=path.resolve(outArg);
if(out===root||out===src||root.startsWith(out+path.sep)||src.startsWith(out+path.sep)){console.error('The output folder must be separate from both sources.');process.exit(1)}
if(fs.existsSync(out)&&fs.readdirSync(out).length){console.error('The output folder is not empty: '+out);process.exit(1)}
const L=loadPack(src);const ix=L.app.index||{};

const ENGINE=['index.html','sw.js','css','js','icons'],OWN=['pack','audio','dict','yt','icons','manifest.webmanifest'];
fs.mkdirSync(out,{recursive:true});
for(const f of ENGINE)fs.cpSync(path.join(root,f),path.join(out,f),{recursive:true});
for(const f of OWN)if(fs.existsSync(path.join(src,f)))fs.cpSync(path.join(src,f),path.join(out,f),{recursive:true});

/* lessons and banks the pack does not have (yet) are not loaded */
const missing=f=>f.startsWith('pack/')&&!fs.existsSync(path.join(out,f));
const attr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
let html=fs.readFileSync(path.join(out,'index.html'),'utf8');
const put=(re,val,name)=>{if(val==null)return;if(!re.test(html))throw new Error('index.html: no place for '+name);html=html.replace(re,(m,a,b)=>a+attr(val)+b)};
html=html.replace(/<script src="(pack\/[^"]+)"><\/script>\n/g,(m,f)=>missing(f)?'':m);
put(/(<title>)[^<]*(<\/title>)/,ix.title||L.app.title,'title');
put(/(<meta name="description" content=")[^"]*(")/,ix.description||L.app.title,'description');
put(/(<meta property="og:site_name" content=")[^"]*(")/,L.app.title,'og:site_name');
put(/(<meta property="og:title" content=")[^"]*(")/,ix.ogTitle||L.app.title,'og:title');
put(/(<meta property="og:description" content=")[^"]*(")/,ix.ogDescription||ix.description||L.app.title,'og:description');
put(/(<meta property="og:image" content=")[^"]*(")/,L.app.site+'icons/og.png','og:image');
put(/(<meta name="theme-color" content=")[^"]*(")/,ix.themeColor,'theme-color');
put(/(<p class="tag">)[^<]*(<\/p>)/,ix.tag||L.app.tagline,'tag');
put(/(<h1>)[^<]*(<\/h1>)/,L.app.title,'h1');
put(/(<textarea id="input"[^>]* placeholder=")[^"]*(")/,ix.writePlaceholder||'','chat placeholder');
put(/(<input id="gr-in"[^>]* placeholder=")[^"]*(")/,ix.graphPlaceholder||'','graph placeholder');
put(/(<input id="aw-de"[^>]* placeholder=")[^"]*(")/,ix.wordPlaceholder||'','word placeholder');
if(ix.fonts)html=html.replace(/(family=IBM\+Plex\+Sans:wght@400;600;700)/,(m)=>m+'&family='+ix.fonts); // extra Google Fonts of the taught script
if(L.uiText)html=html.replace(/ aria-label="([^"]*)"/g,(m,t)=>` aria-label="${attr(L.uiText(t,'ar'))}"`); // fields in the taught language are skipped by the live conversion
if(L.rtl)html=html.replace(/<[^>]* lang="de"[^>]*>/g,t=>t.replace(' dir="ltr"',' dir="rtl"'));
html=html.replace(/ lang="de"/g,` lang="${L.code}" data-tl=""`);
fs.writeFileSync(path.join(out,'index.html'),html);

/* the cache name follows the engine's version and the pack's own */
let sw=fs.readFileSync(path.join(out,'sw.js'),'utf8');
const engine=sw.match(/const C='dt-v(\d+)'/)[1];
sw=sw.replace(/const C='[^']+'/,`const C='${L.app.store}-v${engine}.${L.app.version||0}'`).replace(/'(pack\/[^']+)',/g,(m,f)=>missing(f)?'':m);
fs.writeFileSync(path.join(out,'sw.js'),sw);
if(!fs.existsSync(path.join(src,'manifest.webmanifest')))fs.writeFileSync(path.join(out,'manifest.webmanifest'),JSON.stringify({...JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8')),name:L.app.title,short_name:L.name,description:ix.description||L.app.title,theme_color:ix.themeColor||'#ffcc00'},null,2));
console.log(`${L.app.id}: engine v${engine}, pack ${L.app.version||0} → ${out}`);
