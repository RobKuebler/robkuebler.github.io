#!/usr/bin/env node
// Audit fixes for the Writing pages (idempotent; run by apply.sh after the other inline-math steps).
//  - plain-text math the detector missed -> KaTeX: merged formulas, sub/superscript tokens, fractions, dimensions, hats
//  - single-letter initials in reference lists that turned into math -> plain text again
//  - E[...] / P[...] upright
// Every pattern matches visible text/KaTeX spans only (never attributes), and a converted span is never matched again.
const fs=require('fs');
const path=require('path');
const R=path.join(__dirname,'..','..');
const katex=require(path.join(R,'assets/vendor/katex-0.19.1/katex.min.js'));
const dec=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#x27;/g,"'").replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const escA=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const render=t=>katex.renderToString(t,{displayMode:false,throwOnError:true,strict:'ignore',trust:false});
const TFS='<span class="tf"[^>]*>(?:(?!<!--\\/tf-->)[\\s\\S])*<!--\\/tf-->';
const INVIS=String.fromCharCode(0xa0,0x202c,0x200b);
const GAP='(?:<\\/?(?:em|strong)>|<!--x-->|\\s|&nbsp;|['+INVIS+'])*';
const reEsc=c=>c.replace(/[.*+?^$()|{}[\]\\\/]/g,'\\$&');
const chRe=c=>c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':reEsc(c);
// pattern language: '@' = an existing inline-math span, '#' = a number; whitespace and <em>/<strong> in between are ignored
function buildRe(pat){const t=[];for(const c of [...pat]){if(c===' ')continue;t.push(c==='@'?'('+TFS+')':c==='#'?'(-?\\d+(?:\\.\\d+)?)(?![\\d\\w%]|\\.\\d)':chRe(c))}return new RegExp(t.join(GAP),'g')}
const annot=t=>dec(t.match(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/)[1]);
const dataT=t=>{const d=t.match(/^<span class="tf" data-t="([^"]*)"/);return d?dec(d[1]):''};
const mk=(raw,tex)=>'<span class="tf" data-t="'+escA(raw.replace(/<!--x-->/g,''))+'">'+render(tex)+'</span><!--/tf-->';
const TFR=/<span class="tf"[^>]*>(?:(?!<!--\/tf-->)[\s\S])*<!--\/tf-->/g;
function inTf(str,off){const from=str.lastIndexOf('<span class="tf"',off);if(from<0)return false;TFR.lastIndex=from;const x=TFR.exec(str);return !!x&&x.index===from&&off>from&&off<from+x[0].length}
function applyPat(prose,pat,texfn){
  return prose.replace(buildRe(pat),(m,...caps)=>{
    const off=caps[caps.length-2],str=caps[caps.length-1];
    if(str.lastIndexOf('<',off)>str.lastIndexOf('>',off)||inTf(str,off))return m;  // inside a tag/attribute or in an already converted formula
    const texs=caps.slice(0,-2).filter(x=>typeof x==='string'&&x.startsWith('<span class="tf"')).map(annot);
    const nums=caps.slice(0,-2).filter(x=>typeof x==='string'&&/^-?\d/.test(x));
    const tex=typeof texfn==='function'?texfn(texs,m,nums):typeof texfn==='object'?texfn:texfn.replace(/@(\d)/g,(_,i)=>texs[i-1]).replace(/#(\d)/g,(_,i)=>nums[i-1]);
    if(tex===null)return m;
    const vis=m.replace(new RegExp(TFS,'g'),'');
    const raw=m.replace(new RegExp(TFS,'g'),t=>dataT(t)||annot(t));
    let pre='',post='';
    for(const tag of ['em','strong']){const o=(vis.match(new RegExp('<'+tag+'>','g'))||[]).length,c=(vis.match(new RegExp('</'+tag+'>','g'))||[]).length;if(c>o)pre+=('</'+tag+'>').repeat(c-o);if(o>c)post+=('<'+tag+'>').repeat(o-c)}
    if(typeof tex==='object')return pre+tex.plain+post;
    return pre+mk(raw,tex)+post});
}
const PROT=/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<svg[\s\S]*?<\/svg>|<figure class="formula"[\s\S]*?<\/figure>|<span class="tf"(?:(?!<!--\/tf-->)[\s\S])*<!--\/tf-->|<table[\s\S]*?<\/table>|<a [^>]*>[\s\S]*?<\/a>|<[^>]+>/g;
function applyText(prose,re,texfn){let res='',last=0,m;PROT.lastIndex=0;const segs=[];
  while((m=PROT.exec(prose))){segs.push([last,m.index,false]);segs.push([m.index,PROT.lastIndex,true]);last=PROT.lastIndex}segs.push([last,prose.length,false]);
  for(const [a,b,prot] of segs){let s=prose.slice(a,b);if(!prot&&s)s=s.replace(re,(...x)=>{const tex=texfn(...x);return tex===null?x[0]:mk(x[0],tex)});res+=s}
  return res}
const GEN=[['=','='],['≈','\\approx'],['≤','\\leq'],['≥','\\geq'],['·','\\cdot'],['⋅','\\cdot'],['+','+'],[':=',':='],['←','\\leftarrow'],['×','\\times'],['∪','\\cup'],['∩','\\cap'],['→','\\to'],['—','-'],['−','-']];
const generic=p=>{for(let r=0;r<3;r++)for(const [o,l] of GEN){p=applyPat(p,'@'+o+'@','@1 '+l+' @2');p=applyPat(p,'@'+o+'#','@1 '+l+' #1');p=applyPat(p,'#'+o+'@','#1 '+l+' @1')}return p};
const SUB={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','ᵢ':'i','ⱼ':'j','ₙ':'n','ₘ':'m','ₐ':'a','ₖ':'k','ₜ':'t','ₓ':'x'};
const SUP={'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','ⁿ':'n','ᵖ':'p','ˢ':'s','ᵘ':'u'};
const SCR=new RegExp('([A-Za-z]+|ŷ)\\s?((?:['+Object.keys(SUB).join('')+Object.keys(SUP).join('')+']+))(?:\\((\\d+)\\))?','g');
const M={ // per article (slug prefix): [pattern, latex | fn(texs)]
 'derangements':[['|@∪@|','|A_{1} \\cup A_{2} \\cup \\ldots \\cup A_{n}|'],['≈@','\\approx @1'],['@[rounds]=@','\\mathrm{E}[\\text{rounds}] = @2']],
 'finding-lower':[['P(@≥@)≤@','\\mathrm{P}(@1 \\geq @2) \\leq @3'],['P(@>θE@)','\\mathrm{P}(@1 > \\theta\\,\\mathrm{E}@2)']],
 'learning-by-implementing':[['@,₁',t=>t[0].replace(/\s*_\{(\w+)\}$/,'_{$1,1}')]],
 'memory-efficient':[['3⋅20+17','\\mathbf{3} \\cdot 20 + \\mathbf{17}'],['2⋅20+17','\\mathbf{2} \\cdot 20 + \\mathbf{17}'],['(@+@)⋅@','(@1 + @2) \\cdot @3'],['@⋅ⁿ√@','@1 \\cdot \\sqrt[n]{@2}'],['@√@',t=>t[0].trim()==='^{n}'?'\\sqrt[n]{'+t[1]+'}':null],['ⁿ√N','\\sqrt[n]{N}'],['@**0.5','@1^{0.5}'],['@**0.8','@1^{0.8}']],
 'one-formula':[['@ᵖ','@1^{p}']],
 'papers-simplified-anti':[['@←@—@@','@1 \\leftarrow @2 - @3 @4'],['@=(0,@0)','@1 = (0, @2, 0)']],
 'papers-simplified-grad':[['@←@@','@1 \\leftarrow @2 @3'],['@ᵥ@','@1_{v} @2'],['Atı@ı@@üneş',{plain:'Atılım Güneş'}],['f(@+ɛv)=@@@@','f(@1 + \\varepsilon v) = @2 @3 @4 @5']],
 'solving-subset':[['O(@˙⁵ⁿ)','O(n \\cdot 2^{0.5n})'],['O(@˙²⁵ⁿ)','O(2^{0.25n})'],['numbersᵢ','\\text{numbers}_{i}']],
 'neural-networks-for-per':[['@+sin²@',t=>/S n a k e/.test(t[0])?'\\text{Snake}_{a}(x) = x + \\sin^{2}(a x) / a':null],['Snake@+sin²@','\\text{Snake}@1 + \\sin^{2}@2'],['@=-1','@1 = -1']],
 'bayesian-linear-regression-in':[['[@σ,@σ]','[@1\\sigma, @2\\sigma]']],
 'the-balls':[['@ᵐ','@1^{m}'],['@,ₙ',t=>t[0].replace(/_\{m\}$/,'_{m,n}')]],
 'theoretical-deep':[['|Γw|=0→Γ@','|\\Gamma w| = 0 \\to \\Gamma @1'],['@:=@','@1 := @2']],
 'the-probabilistic':[['cr@','\\operatorname{cr}@1'],['@=pn','@1 = pn']],
 'embrace-randomness':[['O(@·@)','O(@1 \\cdot @2)'],['@=A·@','@1 = A \\cdot @2']],
 'how-long-until':[['@[@|nextrollisnotsix]=@','@1[@2 \\mid \\text{next roll is not six}] = @3'],['@[@|nextrollissix]=@','@1[@2 \\mid \\text{next roll is six}] = @3'],['@[nextrollissix]','@1[\\text{next roll is six}]'],['@[nextrollisnotsix]','@1[\\text{next roll is not six}]'],['2·@','2 \\cdot @1']],
 'introducing-hoeffding':[['@'+String.fromCharCode(0x305)+'=@/n','\\bar{@1} = @2/n'],['140*189,216,000,000/@=','140 \\cdot 189{,}216{,}000{,}000 / @1 =']],
 'error-in-variables':[['@=(@,@,@,@,@)','@1 = (@2, @3, @4, @5, @6)'],['@=1/4','@1 = \\frac{1}{4}']],
 'building-a-simple':[['@×{0,1}×@','@1 \\times \\{0,1\\} \\times @2']],
 'hands-on-deep-q':[['@·maxₐ@',t=>t[0]+' \\cdot \\max_{a} '+t[1]]],
 'shapley':[['@!=@·@','@1! = @2 \\cdot @3'],['@!·(@—@—1)!','@1! \\cdot (@2 - @3 - 1)!']],
 'how-to-forecast':[['A:=@·@','A := \\mathbf{@1} \\cdot \\mathbf{@2}'],['@_rec=@·@·@','\\mathbf{@1}_{\\text{rec}} = \\mathbf{@2} \\cdot \\mathbf{@3} \\cdot \\mathbf{@4}'],['@·@','\\mathbf{@1} \\cdot \\mathbf{@2}']],
 'learning-to-rank':[['@(@—@)','@1(@2 - @3)'],['@—@','@1 - @2']],
 'get-uncertainty':[['ŷ=@','\\hat{y} = @1'],['(@—@)²','(@1 - @2)^{2}']],
 'rockin':[['@≈3x+2','@1 \\approx 3x + 2'],['@≈-@','@1 \\approx -@2'],['@≈@@','@1 \\approx @2\\, @3']],
 'solve-problem-a':[['Partition≤SubsetSum','\\text{Partition} \\leq \\text{Subset Sum}'],['SubsetSum≤Partition','\\text{Subset Sum} \\leq \\text{Partition}'],['@≤SubsetSum','@1 \\leq \\text{Subset Sum}'],['@≤Partition','@1 \\leq \\text{Partition}']],
 'the-need-for-causal':[['ŷ=2x+1','\\hat{y} = 2x + 1']],
 'introduction-to-autoenc':[['@=784','@1 = 784']],
 'outlier-detection':[['@σ','@1\\sigma']],
 'the-guide-to-recommender':[['relᵢ','\\text{rel}_{i}']],
 'interpretable':[['@+bias≈14','@1 + \\text{bias} \\approx 14']],
};
const FRAC=['a-practitioner','conducting-bayesian','how-long-until','introduction-to-linear','introduction-to-streaming','the-guide-to-recommender','the-probabilistic','where-machine-learning'];
const DIMS=['a-small-taste','neural-networks-for-per','hands-on-deep-q','introduction-to-autoenc'];
function fixProse(slug,p){
  const k=Object.keys(M).find(k=>slug.startsWith(k));
  if(k)for(const [pat,tex] of M[k])p=applyPat(p,pat,tex);
  if(slug.startsWith('where-machine-learning')){
    p=applyPat(p,'@=<@,@',t=>t[2]==='s>+e_{i}'?t[0]+' = \\langle '+t[1]+', s \\rangle + e_{i}':null);
    p=applyPat(p,'<@,@>+@','\\langle @1, @2 \\rangle + @3');p=applyPat(p,'@=<@,@>','@1 = \\langle @2, @3 \\rangle');p=applyPat(p,'<@,@>','\\langle @1, @2 \\rangle');
    p=applyPat(p,'@_candidate=@','@1_{\\text{candidate}} = @2');}
  if(slug.startsWith('recommender-systems-from')){
    const old='<strong><em>Note: A</em></strong>';if(p.includes(old))p=p.replace(old,'<strong><em>Note: </em></strong>'+mk('<strong><em>A</em></strong>','A'));
    p=applyText(p,/(?<=embeddings and )·(?= is the dot)/g,()=>'\\cdot');}
  if(slug.startsWith('staying-competitive'))p=applyText(p,/\(#observations-1\)²/g,()=>'(\\#\\text{observations} - 1)^{2}');
  if(slug.startsWith('shapley')){p=applyText(p,/127 miles · 3£\/mile = 381£/g,()=>'127\\text{ miles} \\cdot 3\\,\\text{£/mile} = 381\\,\\text{£}');p=applyText(p,/2! · 2! = 4/g,()=>'2! \\cdot 2! = 4')}
  if(slug.startsWith('conducting-bayesian'))p=applyText(p,/57\/100=57%/g,()=>'\\frac{57}{100} = 57\\%');
  if(slug.startsWith('get-uncertainty'))p=applyText(p,/(\d+)±(\d+)/g,(m,a,b)=>a+' \\pm '+b);
  if(slug.startsWith('memory-efficient'))p=applyText(p,/(\d)×(?= reduction)/g,(m,a)=>a+' \\times');
  if(FRAC.some(k=>slug.startsWith(k)))p=applyText(p,/(?<![\w./:,-])(\d{1,4})\/(\d{1,4})(?![\w/%])/g,(m,a,b)=>m==='0/1'?'\\{0,1\\}':'\\frac{'+a+'}{'+b+'}');
  if(DIMS.some(k=>slug.startsWith(k)))p=applyText(p,/(?<![\w])(\d+)[x×](\d+)(?![\w])/g,(m,a,b)=>a+' \\times '+b);
  p=applyText(p,SCR,(m,base,scr,arg)=>{let sub='',sup='';for(const c of scr){if(SUB[c])sub+=SUB[c];else if(SUP[c])sup+=SUP[c]}
    const b=base==='ŷ'?'\\hat{y}':(['log','sin','max'].includes(base)?'\\'+base:(base.length>1?'\\text{'+base+'}':base));
    return b+(sub?'_{'+sub+'}':'')+(sup?'^{'+sup+'}':'')+(arg?'('+arg+')':'')});
  p=applyText(p,/ŷ/g,()=>'\\hat{y}');
  p=applyText(p,/(?<![A-Za-z])trend²/g,()=>'\\text{trend}^{2}');
  p=generic(p);
  // E[...] / P[...]: upright operator letter
  p=p.replace(/(<span class="tf" data-t="[^"]*">)((?:(?!<!--\/tf-->)[\s\S])*)<!--\/tf-->/g,(m,open,inner,off,str)=>{
    const a=inner.match(/<annotation encoding="application\/x-tex">([^<]*)<\/annotation>/);if(!a)return m;const t=dec(a[1]);
    const mm=t.match(/^([EP])(\[.*)?$/s);if(!mm)return m;
    if(mm[2]===undefined&&!/^[\[(]/.test(str.slice(off+m.length)))return m;
    return open+render('\\mathrm{'+mm[1]+'}'+(mm[2]||''))+'</span><!--/tf-->'});
  // reference lists: initials ("Mitzenmacher, M.") were turned into math
  p=p.replace(/<(p|li|blockquote|figcaption)>([\s\S]*?)<\/\1>/g,(m,tag,inner)=>{
    const text=inner.replace(new RegExp(TFS,'g'),'⟦M⟧').replace(/<[^>]+>/g,'');
    const isRef=/\[\d+\]/.test(text)&&/\b(19|20)\d\d\b/.test(text)&&/⟦M⟧\./.test(text);
    const special=(slug.startsWith('advanced-time-series')&&/Data by J\./.test(text))||(slug.startsWith('an-extensible')&&/Evolutionary Computation 10/.test(text));
    if(!isRef&&!special)return m;
    return '<'+tag+'>'+inner.replace(new RegExp(TFS,'g'),sp=>{const t=dec((dataT(sp)||'')).replace(/<[^>]+>/g,'');return /^[A-Z]$/.test(t)?t:sp})+'</'+tag+'>'});
  return p}
let changed=0;
for(const d of fs.readdirSync(R+'/writing')){
  const f=R+'/writing/'+d+'/index.html';if(!fs.existsSync(f))continue;
  const h=fs.readFileSync(f,'utf8');const a=h.indexOf('<div class="prose">'),b=h.indexOf('</article>',a);if(a<0)continue;
  const np=fixProse(d,h.slice(a,b));
  if(np!==h.slice(a,b)){fs.writeFileSync(f,h.slice(0,a)+np+h.slice(b));changed++}
}
console.log('audit fixes: '+changed+' pages changed');
