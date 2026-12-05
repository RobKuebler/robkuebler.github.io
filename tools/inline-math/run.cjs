
const fs=require('fs');
const {dec,esc,toTex,render,R}=require('./conv.cjs');
const APPLY=process.argv.includes('--apply');
const ONLY=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
const escAttr=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const FUNW=new Set(['log','ln','exp','min','max','sin','cos','tan']);
const SKIP_W=/^(ambridge|ondon|xford)$/;
const OPS=new Set('+-=·⋅×/^~≈≤≥<>|−–∣'.split(''));
const SUPS='ᴬᴮᶜᵧᵀₕᵈ²³¹⁰⁴⁵⁶⁷⁸⁹ⁿᴸᴿ⁺⁻₀₁₂₃₄₅₆₇₈₉ₐₙᵢⱼₖₜₘₓ';
const GREEKRE=/[α-ωΑ-Ωµ]/;
const isLetter=c=>/[A-Za-z]/.test(c)||GREEKRE.test(c);
// em content that is math: letters (single) with scripts, digits, operators, brackets, commas
function mathEm(t){
  t=dec(t).trim().replace(/[,.;:_—–?!]+$/,'').trim(); if(!t) return null;
  // no two adjacent ASCII letters (words), unless function word
  const stripped=t.replace(/\b(log|ln|exp|min|max|sin|cos)\b/g,'');
  if(/[A-Za-z]{2,}/.test(stripped)) return null;
  if(!new RegExp('[A-Za-z]|[α-ωΑ-Ωµɛ]|'+String.fromCharCode(0x177)+'|['+SUPS+']').test(t)) return null;
  {let d=0;for(const ch of t){if('([{'.includes(ch))d++;if(')]}'.includes(ch)){d--;if(d<0)return null;}}if(d!==0)return null;}
  if(!new RegExp('^[A-Za-z0-9ℝ…{}α-ωΑ-Ωµɛ̂̅ŷ*\\s,()\\[\\]+\\-−=·⋅×/^~≈≤≥<>|’′\'_'+SUPS+']+$').test(t)) return null;
  return t;
}
function processRegion(reg,file,cands){
  reg=reg.replace(/<em>p\(<\/em>data<em> \| θ\) p\(θ\)<\/em>/g,'<em>p</em>(data | <em>θ</em>) <em>p</em>(<em>θ</em>)').replace(/<em>p\(<\/em>data<em>\)<\/em>/g,'<em>p</em>(data)').replace(/<strong>×\s*<\/strong>/g,'×').replace(/<em>([A-Za-z]) <\/em>×\s*<em>([A-Za-z])<\/em>/g,'<em>$1 × $2</em>');
  const re=/<span class="tf"(?: data-t="([^"]*)"| data-tf="[^"]*")>[\s\S]*?<!--\/tf-->|<figure class="formula"[\s\S]*?<\/figure>|<figure class="table[\s\S]*?<\/figure>|<table[\s\S]*?<\/table>|<pre[\s\S]*?<\/pre>|<code[^>]*>[\s\S]*?<\/code>|<em>([^<]*)<\/em>|<[^>]+>|[^<]+/g;
  const U=[];let m;
  while((m=re.exec(reg))){
    const raw=m[0];
    if(raw.startsWith('<span class="tf"')){
      const am=raw.match(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/);if(!am){console.log('NOANN',file,raw.slice(0,200));process.exit(2);}const tex=dec(am[1]);
      U.push({k:'M',raw,tex:tex,html:m[1]!==undefined?dec(m[1]):tex});
    } else if(raw.startsWith('<em>')&&m[2]!==undefined){
      const t=mathEm(m[2]);
      if(t===null){ if(true){U.push({k:'T',raw:'<em>',html:'',tag:'<em>'});const ur2=/&(?:amp|lt|gt|quot|#x27);|[\s\S]/g;let m2;while((m2=ur2.exec(m[2])))U.push({k:'c',c:dec(m2[0]).replace(/[   ]/g,' '),raw:m2[0],html:m2[0]});U.push({k:'T',raw:'</em>',html:'',tag:'</em>'});} else U.push({k:'B',raw}); continue;}
      const lead=dec(m[2]).match(/^[\s,.;:]*/)[0], trail=dec(m[2]).match(/[\s,.;:?!]*$/)[0];
      for(const ch of lead)U.push({k:'c',c:ch,raw:'',html:'',ps:true});
      U.push({k:'E',raw:'<em>'+m[2]+'</em>',text:t.replace(/\*(?![A-Za-z0-9])/g,String.fromCharCode(0xE0F0)),html:'<em>'+m[2]+'</em>'});
      for(const ch of trail)U.push({k:'c',c:ch,raw:'',html:'',ps:true});
    } else if(raw==='<em>'||raw==='</em>'||raw==='<strong>'||raw==='</strong>'){U.push({k:'T',raw,html:raw,tag:raw});}
    else if(raw.startsWith('<')) {U.push({k:'B',raw});}
    else {
      const ur=/&(?:amp|lt|gt|quot|#x27);|[\s\S]/g;let mm;
      while((mm=ur.exec(raw)))U.push({k:'c',c:dec(mm[0]).replace(/[   ]/g,' '),raw:mm[0],html:mm[0]});
    }
  }
  // tidy: em-lead/trail pseudo chars carry no raw; handle by marking
  // promotion pass for plain O( , Ω(, Θ(, and letters/digits followed by superscripts
  for(let i=0;i<U.length;i++){
    const u=U[i];if(u.k!=='c')continue;
    const nx=U[i+1];
    if(/[OΩΘ]/.test(u.c)&&nx&&nx.k==='c'&&nx.c==='('&&!(U[i-1]&&U[i-1].k==='c'&&isLetter(U[i-1].c))){u.k='V';u.text=u.c;}
    else if(/[A-Za-z0-9]/.test(u.c)&&nx&&nx.k==='c'&&SUPS.includes(nx.c)&&!(U[i-1]&&U[i-1].k==='c'&&/[A-Za-z0-9]/.test(U[i-1].c))){u.k='V';u.text=u.c;}
  }
  const isCh=(u,f)=>u&&u.k==='c'&&f(u.c);
  const OPSP=new Set('=·×≈∪∩∈→≠⋅'.split(''));
  for(let i=0;i<U.length;i++){
    const u=U[i];if(u.k!=='c')continue;
    if(GREEKRE.test(u.c)&&!isCh(U[i-1],isLetter)&&!isCh(U[i+1],isLetter)){u.k='V';u.text=u.c;continue;}
    if(u.c==='∞'){u.k='V';u.text=u.c;continue;}
    if(OPSP.has(u.c)){
      let l=i-1;while(isCh(U[l],c=>c===' '))l--;
      if(isCh(U[l],c=>/[A-Za-z]/.test(c))&&!isCh(U[l-1],isLetter)){U[l].k='V';U[l].text=U[l].c;}
      let r=i+1;while(isCh(U[r],c=>c===' '))r++;
      if(isCh(U[r],c=>/[A-Za-z]/.test(c))&&!isCh(U[r+1],isLetter)){U[r].k='V';U[r].text=U[r].c;}
    }
  }
  // collapse plain words followed by sub/superscripts (rel_i, trend^2) into W
  for(let i=0;i<U.length;i++){
    const u=U[i];
    if(!(u.k==='c'&&/[A-Za-z]/.test(u.c)))continue;
    if(U[i-1]&&U[i-1].k==='c'&&/[A-Za-z]/.test(U[i-1].c))continue;
    let j=i;while(U[j]&&U[j].k==='c'&&/[A-Za-z]/.test(U[j].c))j++;
    if(j-i<2||j-i>12)continue;
    const nx=U[j];
    const subOnly=nx&&((nx.k==='E'&&/^[ₐ-ₜᵢⱼₖₘₙₓ₀-₉]+$/.test(nx.text))||(nx.k==='c'&&/[ₐ-ₜᵢⱼₖₘₙₓ₀-₉²³]/.test(nx.c)));
    if(!subOnly)continue;
    if(j-i<=3&&nx.k==='c'&&/[²³]/.test(nx.c))continue;
    const word=U.slice(i,j).map(x=>x.c).join('');
    const html=U.slice(i,j).map(x=>x.html).join('');
    U.splice(i,j-i,{k:'W',raw:html,html,text:word,tex:'\\text{'+word+'}'});
  }
  // function-call style X(...) with prose words inside
  for(let i=0;i<U.length;i++){
    const u=U[i];
    if(u.k!=='E'||!/^[A-Za-z]$/.test(u.text))continue;
    const op=U[i+1];if(!op||op.k!=='c'||op.c!=='(')continue;
    let d=0,j=i+1,bad=false;
    for(;j<U.length&&j<i+70;j++){const x=U[j];if(x.k==='B'){bad=true;break;}if(x.k==='c'){if(x.c==='(')d++;else if(x.c===')'){d--;if(d===0)break;}else if('.;?!'.includes(x.c)){bad=true;break;}}}
    if(bad||!(U[j]&&U[j].k==='c'&&U[j].c===')'&&d===0))continue;
    // find plain words
    let words=[],k=i+2;
    while(k<j){
      if(U[k].k==='c'&&/[A-Za-z]/.test(U[k].c)&&!(U[k-1]&&U[k-1].k==='c'&&/[A-Za-z]/.test(U[k-1].c))){let e=k;while(e<j&&U[e].k==='c'&&/[A-Za-z]/.test(U[e].c))e++;if(e-k>=2)words.push([k,e]);k=e;}else k++;
    }
    if(!words.length||words.length>3)continue;
    const wtxt=words.map(([s,e])=>U.slice(s,e).map(x=>x.c).join(''));
    if(wtxt.some(w=>SKIP_W.test(w)||FUNW.has(w)))continue;
    for(let t=words.length-1;t>=0;t--){const [s,e]=words[t];const word=U.slice(s,e).map(x=>x.c).join('');const html=U.slice(s,e).map(x=>x.html).join('');U.splice(s,e-s,{k:'W',raw:html,html,text:word,tex:'\\text{'+word+'}'});}
  }
  // run detection
  const okChar=(c,idx)=>{
    if(/[0-9]/.test(c))return true;
    if(OPS.has(c))return true;
    if('()[]{},.'.includes(c))return true;
    if(c==='…')return true;
    if(c==="'"||c==='’'||c==='′'){const n=U[idx+1];return !(n&&n.k==='c'&&isLetter(n.c));}
    if(SUPS.includes(c))return true;
    
    return false;
  };
  const words=['log','ln','exp','min','max','sin','cos'];
  // find function words in c-streams and merge to F units
  for(let i=0;i<U.length;i++){
    if(U[i].k!=='c')continue;
    for(const w of words){
      let ok=true;for(let t=0;t<w.length;t++){if(!(U[i+t]&&U[i+t].k==='c'&&U[i+t].c===w[t])){ok=false;break;}}
      if(!ok)continue;
      const before=U[i-1],after=U[i+w.length];
      if(before&&before.k==='c'&&isLetter(before.c))continue;
      if(after&&after.k==='c'&&isLetter(after.c))continue;
      const html=U.slice(i,i+w.length).map(x=>x.html).join('');
      U.splice(i,w.length,{k:'F',raw:html,html,text:w});
      break;
    }
  }
  const isMathUnit=(u,idx)=>{
    if(u.k==='M'||u.k==='E'||u.k==='V'||u.k==='W'||u.k==='F'||u.k==='T')return true;
    if(u.k==='B')return false;
    if(u.c===' ')return true; // handled by trimming/neighbor checks
    if(isLetter(u.c)){ // plain single letter: not adjacent to another letter, prev not space
      const p=U[idx-1],n=U[idx+1];
      if(n&&n.k==='c'&&isLetter(n.c))return false;
      if(p&&p.k==='c'&&isLetter(p.c))return false;
      let pi=idx-1,sawSp=false;while(U[pi]&&(U[pi].k==='T'||(U[pi].k==='c'&&U[pi].c===' '))){if(U[pi].k==='c')sawSp=true;pi--;}
      const pp=U[pi];if(!pp)return false;
      if(['E','M','V','W'].includes(pp.k))return !sawSp;
      if(pp.k==='F')return true;
      if(pp.k==='c'&&(/[0-9]/.test(pp.c)||OPS.has(pp.c)||'()[]{}*'.includes(pp.c)))return true;
      return false;
    }
    if(u.c==='*'){let a2=idx-1;while(U[a2]&&U[a2].k==='c'&&U[a2].c===' ')a2--;let b2=idx+1;while(U[b2]&&U[b2].k==='c'&&U[b2].c===' ')b2++;const okL=U[a2]&&(['E','M','V','F','W'].includes(U[a2].k)||(U[a2].k==='c'&&(/[0-9]/.test(U[a2].c)||U[a2].c===')')));const okR=U[b2]&&(['E','M','V','F','W'].includes(U[b2].k)||(U[b2].k==='c'&&(/[0-9]/.test(U[b2].c)||U[b2].c==='(')));return !!(okL&&okR);}
    if(u.c==='!'){const p2=U[idx-1];let n2=idx+1;while(U[n2]&&U[n2].k==='c'&&U[n2].c===' ')n2++;const nx2=U[n2];const cap=nx2&&nx2.k==='c'&&/[A-Z]/.test(nx2.c);const e2=p2&&p2.k==='E'&&/^e$/.test(p2.text);let st=idx-1;return !!(p2&&!cap&&!e2&&(['E','M','V'].includes(p2.k)||(p2.k==='c'&&(p2.c===')'||/[0-9]/.test(p2.c)))));}
    return okChar(u.c,idx);
  };
  const runs=[];let i=0;
  while(i<U.length){
    if(!isMathUnit(U[i],i)){i++;continue;}
    let s=i,depth=0,j=i;
    while(j<U.length&&isMathUnit(U[j],j)){
      const u=U[j];
      if(u.k==='c'){
        if(u.c==='('||u.c==='['||u.c==='{')depth++;
        else if(u.c===')'||u.c===']'||u.c==='}'){depth--;if(depth<0){break;}}
        else if(u.c===','&&depth===0)break;
        else if(u.c==='.'){if(!(U[j-1]&&U[j-1].k==='c'&&/[0-9]/.test(U[j-1].c)&&U[j+1]&&U[j+1].k==='c'&&/[0-9]/.test(U[j+1].c)))break;}
        else if(u.c===';')break;
      }
      j++;
    }
    // window s..j-1 ; trim
    let a=s,b=j-1;
    const bad=(u)=>u.k==='c'&&(u.c===' '||u.c===','||u.c==='.'||OPS.has(u.c)&&!'-−+'.includes(u.c)&&false);
    const trimmable=u=>u.k==='c'&&(u.c===' '||u.c===','||u.c==='.'||u.c==='+'||u.c==='-'||u.c==='−'||u.c==='='||u.c==='/'||u.c==='·'||u.c==='⋅'||u.c==='×'||u.c==='~'||u.c==='_'||u.c==='^'||u.c==='|'||u.c==='<'||u.c==='>'||u.c==='≈'||u.c==='≤'||u.c==='≥');
    const trimU=u=>trimmable(u)||u.k==='T';
    const barPair=()=>U[a]&&U[b]&&U[a].k==='c'&&U[b].k==='c'&&U[a].c==='|'&&U[b].c==='|'&&a<b;
    while(a<=b&&!barPair()&&(trimU(U[a])||U[a].k==='c'&&')]}'.includes(U[a].c)))a++;
    while(b>=a&&!barPair()&&(trimU(U[b])))b--;
    // balance brackets: drop unmatched
    function balance(){
      const st=[];const drop=new Set();
      for(let t=a;t<=b;t++){const u=U[t];if(u.k!=='c')continue;if('([{'.includes(u.c))st.push(t);else if(')]}'.includes(u.c)){if(st.length)st.pop();else drop.add(t);}}
      for(const t of st)drop.add(t);
      return drop;
    }
    let drop=balance();
    // if first/last unit unmatched, shrink
    let changed=true;
    while(changed&&a<=b){changed=false;if(drop.has(a)){a++;changed=true;}else if(drop.has(b)){b--;changed=true;}if(changed){while(a<=b&&trimU(U[a]))a++;while(b>=a&&trimU(U[b]))b--;drop=balance();}}
    if(drop.size&&a<=b){ // interior unmatched: split not attempted; skip run
      i=j+(j===i?1:0);continue;
    }
    if(a<=b&&U[a].k==='c'&&U[a].c==='('&&U[a-1]&&U[a-1].k==='c'&&/[A-Za-z]/.test(U[a-1].c)){let k=a-1;while(k>0&&U[k-1].k==='c'&&/[A-Za-z]/.test(U[k-1].c))k--;if(!(U[k-1]&&U[k-1].k==='c'&&/[A-Za-z0-9]/.test(U[k-1].c))&&a-k<=12){a=k;}else{i=Math.max(j,i+1);continue;}}
    if(a<=b){
      const balT=()=>{const st={em:[],strong:[]};let negs=[];for(let t=a;t<=b;t++){const u=U[t];if(u.k==='T'){const nm=u.tag.replace(/[<\/>]/g,'');if(u.tag[1]!=='/')st[nm].push(t);else{if(st[nm].length)st[nm].pop();else negs.push(nm);}}}return {negs,pos:[...st.em.map(()=>'em'),...st.strong.map(()=>'strong')]};};
      for(let g=0;g<6;g++){const bt=balT();if(!bt.negs.length&&!bt.pos.length)break;
        if(bt.negs.length&&U[a-1]&&U[a-1].k==='T'&&U[a-1].tag==='<'+bt.negs[0]+'>')a--;
        else if(bt.pos.length&&U[b+1]&&U[b+1].k==='T'&&U[b+1].tag==='</'+bt.pos[0]+'>')b++;
        else break;}
      {const bt=balT();if(bt.negs.length||bt.pos.length){i=Math.max(j,i+1);continue;}}
      if(b>a&&(U[a].k==='E'||U[a].k==='V')&&/^[OΩΘ]$/.test(U[a].text)&&U[b].k==='c'&&U[b].c==='!')b--;
      const seg=U.slice(a,b+1);
      const hasE=seg.some(u=>u.k==='E'||u.k==='W'||u.k==='V');
      const nM=seg.filter(u=>u.k==='M').length;
      const hasOther=seg.some(u=>u.k==='F'||(u.k==='c'&&u.c!==' '&&!'()[]{}'.includes(u.c)));
      if((hasE)||(nM>=1&&hasOther&&seg.length>1)) runs.push({a,b});
    }
    i=Math.max(j,i+1);
    if(j===s)i=s+1;
  }
  // render
  const edits=[];
  for(const r of runs){
    const seg=U.slice(r.a,r.b+1);
    let str='';const ph=[];
    for(const u of seg){
      if(u.k==='M'){str+=String.fromCharCode(0xE100+ph.length);ph.push(u.tex);}
      else if(u.k==='W'){str+=String.fromCharCode(0xE100+ph.length);ph.push(u.tex);}
      else if(u.k==='T'){}
      else if(u.k==='E'||u.k==='V'||u.k==='F'){str+=u.text;if(u.k==='F')str+=' ';}
      else str+=u.c;
    }
    let tex=toTex(str).replace(/[-]/g,ch=>ph[ch.charCodeAt(0)-0xE100]);
    const html=seg.map(u=>u.k==='M'?u.html:u.k==='c'?(u.html||''):u.html||u.raw).join('');
    const enclosed=U[r.a-1]&&U[r.a-1].tag&&U[r.a-1].tag[1]!=='/'&&U[r.b+1]&&U[r.b+1].tag&&U[r.b+1].tag==='</'+U[r.a-1].tag.slice(1);
    let k;
    try{k=render(tex,false);}catch(e){cands.push({file,err:String(e.message).slice(0,100),tex,html});continue;}
    // sanity: nothing interesting if tex equals a single M
    const out='<span class="tf" data-t="'+escAttr(html)+'">'+k+'</span><!--/tf-->';
    edits.push({a:enclosed?r.a-1:r.a,b:enclosed?r.b+1:r.b,out});
    const ctxB=U.slice(Math.max(0,r.a-4),r.a).map(u=>u.html||'').join('').replace(/<[^>]+>/g,'').slice(-30);
    const ctxA=U.slice(r.b+1,r.b+6).map(u=>u.html||'').join('').replace(/<[^>]+>/g,'').slice(0,30);
    cands.push({file,ctx:ctxB+' ⟨'+html.replace(/<\/?em>/g,'_')+'⟩ '+ctxA,tex,merged:seg.filter(u=>u.k==='M').length});
  }
  // rebuild
  let out='',cur=0;
  const rawOf=u=>u.k==='c'||u.k==='F'||u.k==='W'?(u.raw??''):u.raw;
  const em=new Map(edits.map(e=>[e.a,e]));
  let prevRep=false;
  for(let t=0;t<U.length;t++){
    const e=em.get(t);
    if(U[t].ps&&(prevRep||em.has(t+1))){out+=U[t].c;prevRep=false;continue;}
    prevRep=false;
    if(e){
      // preserve whitespace that came from em-trailing / leading pseudo-chars: these have raw '' so they vanish; re-emit
      out+=e.out;t=e.b;prevRep=true;continue;
    }
    out+=U[t].raw;
  }
  return out;
}
function processFile(p,cands){
  let s=fs.readFileSync(p,'utf8');
  const i0=s.indexOf('<div class="prose">');
  const i1=s.indexOf('</article>');
  if(i0<0)return null;
  const body=s.slice(i0,i1);
  const nb=processRegion(body,p.split('/').slice(-2)[0],cands);
  return s.slice(0,i0)+nb+s.slice(i1);
}
const files=fs.readdirSync(R+'/writing').filter(d=>fs.existsSync(R+'/writing/'+d+'/index.html')).filter(d=>!ONLY||d.includes(ONLY));
const cands=[];
for(const d of files){
  const p=R+'/writing/'+d+'/index.html';
  const ns=processFile(p,cands);
  if(APPLY&&ns!==null)fs.writeFileSync(p,ns);
}
fs.writeFileSync(process.argv.find(a=>a.startsWith('--out='))?.slice(6)||'/dev/null',cands.map(c=>JSON.stringify(c)).join('\n'));
console.log('candidates',cands.length,'errors',cands.filter(c=>c.err).length);
