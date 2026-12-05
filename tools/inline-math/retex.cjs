// Fix TeX inside already-rendered inline formulas: prose words that KaTeX would read as products of letters, bare log.
const fs=require('fs');
const {dec,render,R}=require('./conv.cjs');
const TF=/<span class="tf"( data-t="[^"]*"| data-tf="[^"]*")>([\s\S]*?)<!--\/tf-->/g;
const fix=t=>t.replace(/\(step 3\)/,'(\\text{step 3})').replace(/\\text\{step\} 3/g,'\\text{step 3}').replace(/(?<![\\a-zA-Z])log(?![a-zA-Z])/g,'\\log').replace(/\\cdot(?=[^\s\\])/g,'\\cdot ').replace(/\\log\^\{2\}n/,'\\log^{2} n').replace(/^R\(Alice\)$/,'R(\\text{Alice})');
let n=0;
for(const d of fs.readdirSync(R+'/writing')){
  const f=R+'/writing/'+d+'/index.html';
  if(!fs.existsSync(f))continue;
  let s=fs.readFileSync(f,'utf8');
  const o=s;
  s=s.replace(TF,(m,attr,inner)=>{
    const a=inner.match(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/);
    if(!a)return m;
    const tex=dec(a[1]);const nt=fix(tex);
    if(nt===tex)return m;
    n++;
    return '<span class="tf"'+attr+'>'+render(nt,false)+'</span><!--/tf-->';
  });
  if(s!==o)fs.writeFileSync(f,s);
}
console.log('retex: fixed '+n+' formulas');
