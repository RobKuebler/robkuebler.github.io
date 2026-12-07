
const fs=require('fs');
const {dec,render,R}=require('./conv.cjs');
const escAttr=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const TAG='(?:<\\/?(?:em|strong)>)*';
const reEsc=s=>s.replace(/[.*+?^$()|{}[\]\\]/g,'\\$&');
const TFRE='<span class="tf"(?: data-t="[^"]*"| data-tf="[^"]*")>[\\s\\S]*?<!--\\/tf-->';
function chRe(ch){
  if(ch==='&')return '&amp;';
  if(ch==='<')return '&lt;';
  if(ch==='>')return '&gt;';
  if(ch===' ')return '\\s';
  return reEsc(ch);
}
function build(vis){
  const parts=vis.split('⟦K⟧');
  return parts.map(p=>[...p].map(chRe).join(TAG)).join(TAG+'('+TFRE+')'+TAG);
}
function inTf(str,off){TFRANGE.lastIndex=0;let x;const from=Math.max(0,str.lastIndexOf('<span class="tf"',off));TFRANGE.lastIndex=from;x=TFRANGE.exec(str);return !!x&&x.index<off&&off<x.index+x[0].length}
const TFRANGE=/<span class="tf"(?: data-t="[^"]*"| data-tf="[^"]*")>[\s\S]*?<!--\/tf-->/g;
module.exports=function apply(patches,log){
  const byFile={};
  for(const p of patches)(byFile[p.slug]??=[]).push(p);
  for(const [slug,list] of Object.entries(byFile)){
    const dir=fs.readdirSync(R+'/writing').find(d=>d.startsWith(slug));
    if(!dir){log('NO FILE '+slug);continue;}
    const f=R+'/writing/'+dir+'/index.html';
    let s=fs.readFileSync(f,'utf8');
    for(const p of list){
      const re=new RegExp(build(p.vis),'g');
      let n=0;
      s=s.replace(re,(m,...a)=>{
        const off=a[a.length-2],str=a[a.length-1];
        if(str.lastIndexOf('<',off)>str.lastIndexOf('>',off))return m;
        if(inTf(str,off))return m;  // inside an already converted formula (its KaTeX markup or annotation)  // inside a tag/attribute (e.g. data-t of an already converted span): leave it, keeps re-runs idempotent
        n++;
        const mm=[...m.matchAll(new RegExp(TFRE,'g'))].map(x=>x[0]);
        let tex=typeof p.tex==='function'?'':p.tex;const texs=mm.map(t=>dec(t.match(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/)[1]));if(typeof p.tex==='function')tex=p.tex(texs);
        mm.forEach((t,i)=>{const a=dec(t.match(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/)[1]);tex=tex.split('@'+(i+1)).join(a);});
        const html=m.replace(new RegExp(TFRE,'g'),t=>{const d=t.match(/data-t="([^"]*)"/);return d?dec(d[1]):'';});
        return '<span class="tf" data-t="'+escAttr(html)+'">'+render(tex,false)+'</span><!--/tf-->'+(p.post||'');
      });
      log((n?'OK  ':'MISS')+' '+slug+' | '+p.vis.slice(0,50)+' x'+n);
    }
    fs.writeFileSync(f,s);
  }
};
