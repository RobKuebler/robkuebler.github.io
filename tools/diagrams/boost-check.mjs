// node tools/diagrams/boost-check.mjs  (server on :8001 must be running)
// Renders every figure at normal and phone text size (--dg-boost: 1.35), counts clipped/overlapping text, and writes boost.json:
// the figures whose text can safely be enlarged on phones. Others just shrink.
import { writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { render } from '../lib/diagrams-render.mjs';
import { specs } from './specs/index.mjs';

const BOOST = 1.35;
const figs = (b) => specs.map((s, i) => '<figure class="diagram" data-k="' + s.old.join(',') + '" style="margin:0 0 8px;width:640px;--dg-boost:' + b + '">' + render(s.spec) + '</figure>').join('');
const script = 'document.fonts.ready.then(()=>{const res={};document.querySelectorAll("figure").forEach(fg=>{const svg=fg.querySelector("svg"),vb=svg.viewBox.baseVal,iss=[];' +
  'const T=[...svg.querySelectorAll("text")].filter(t=>t.textContent.trim()&&!t.closest("[transform]")&&getComputedStyle(t.closest(".dg-frame")||t).opacity!="0");const B=T.map(t=>{const b=t.getBBox();return{t:t.textContent.trim().slice(0,18),x:b.x,y:b.y,w:b.width,h:b.height}});' +
  'B.forEach(b=>{if(b.x<-2||b.y<-2||b.x+b.w>vb.width+2||b.y+b.h>vb.height+2)iss.push("clip:"+b.t)});' +
  'for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],c=B[j],ox=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x),oy=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);if(ox>2&&oy>2)iss.push("overlap:"+a.t+"|"+c.t)}res[fg.dataset.k]=iss});document.getElementById("o").textContent=JSON.stringify(res)})';
const run = (b) => {
  const f = 'tools/diagrams/_bc.html';
  writeFileSync(f, '<!doctype html><meta charset=utf-8><link rel=stylesheet href=/assets/fonts/fonts.css><link rel=stylesheet href=/shared.css><link rel=stylesheet href=/writing/diagrams.css><link rel=stylesheet href=/assets/vendor/katex-0.16.11/katex.min.css><body>' + figs(b) + '<pre id=o></pre><script>' + script + '</script>');
  try { const dom = execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--virtual-time-budget=8000', '--dump-dom', 'http://localhost:8001/' + f], { maxBuffer: 1 << 28 }).toString(); const m = dom.match(/<pre id="o">([\s\S]*?)<\/pre>/); return JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')); } finally { rmSync(f); }
};
const base = run(1), big = run(BOOST), ok = [];
for (const k of Object.keys(base)) if (big[k].length <= base[k].length) ok.push(k);
writeFileSync(new URL('boost.json', import.meta.url), JSON.stringify(ok));
console.log(ok.length + ' of ' + Object.keys(base).length + ' figures can boost text on phones');
