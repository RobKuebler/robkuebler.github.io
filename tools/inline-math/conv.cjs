
const fs=require('fs');
const R=require('path').join(__dirname,'..','..');
const katex=require(R+'/assets/vendor/katex-0.16.11/katex.min.js');
const dec=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#x27;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const SUP={'²':'2','³':'3','¹':'1','⁰':'0','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','ⁿ':'n','ᵈ':'d','ᵀ':'T','ᴬ':'A','ᴮ':'B','ᶜ':'C','ᴸ':'L','ᴿ':'R','⁺':'+','⁻':'-'};
const SUB={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','ₐ':'a','ₙ':'n','ᵢ':'i','ⱼ':'j','ₖ':'k','ₜ':'t','ₘ':'m','ₓ':'x','ₕ':'h','ᵧ':'y'};
const GREEK={'α':'\\alpha','ɛ':'\\varepsilon','ℝ':'\\mathbb{R}','β':'\\beta','γ':'\\gamma','δ':'\\delta','ε':'\\varepsilon','θ':'\\theta','λ':'\\lambda','µ':'\\mu','μ':'\\mu','π':'\\pi','σ':'\\sigma','τ':'\\tau','φ':'\\varphi','ω':'\\omega','ρ':'\\rho','η':'\\eta','ν':'\\nu','κ':'\\kappa','ξ':'\\xi','ψ':'\\psi','χ':'\\chi','ζ':'\\zeta','Δ':'\\Delta','Σ':'\\Sigma','Ω':'\\Omega','Θ':'\\Theta','Π':'\\Pi','Φ':'\\Phi','Γ':'\\Gamma','Λ':'\\Lambda'};
const SYM={'·':'\\cdot ','⋅':'\\cdot ','×':'\\times ','≈':'\\approx ','≤':'\\leq ','≥':'\\geq ','≠':'\\neq ','~':'\\sim ','−':'-','–':'-','∑':'\\sum ','∞':'\\infty ','…':'\\ldots ','√':'\\sqrt ','→':'\\to ','∈':'\\in ','±':'\\pm ','{':'\\{ ','}':'\\} ','’':"'",'′':"'",'∂':'\\partial ','∇':'\\nabla ','|':'|','∣':'|'};
const FUN=new Set(['log','ln','exp','min','max','sin','cos','tan','argmax','argmin','lim','sup','inf','lg']);
const GL='α-ωΑ-Ω';
// convert plain string (tags already removed, entities decoded) to TeX
function toTex(s){
  const lit=[];const L=t=>{lit.push(t);return String.fromCharCode(0xE200+lit.length-1);};
  s=s.replace(/([A-Za-z])̂/g,(m,x)=>L('\\hat{'+x+'}')).replace(/ŷ/g,()=>L('\\hat{y}')).replace(/([A-Za-z])̅/g,(m,x)=>L('\\bar{'+x+'}')).replace(new RegExp(String.fromCharCode(0xE0F0),'g'),()=>L('^{*}')).replace(/\*/g,()=>L('\\cdot '));
  s=s.replace(/\s+/g,' ').trim().replace(/(?<=\d)x(?=\d)/g,'×');
  const angle=/<([^<>]*,[^<>]*)>/.exec(s);if(angle){return toTex(s.slice(0,angle.index))+'\\langle '+toTex(angle[1])+'\\rangle '+toTex(s.slice(angle.index+angle[0].length));}
  let out='',i=0;
  const sc=/[²³¹⁰⁴-⁹ⁿᴸᴿ⁺⁻]/;
  while(i<s.length){
    const ch=s[i];
    // superscript run
    if(SUP[ch]!==undefined){let j=i,t='';while(j<s.length&&SUP[s[j]]!==undefined){t+=SUP[s[j]];j++;}out+='^{'+t+'}';i=j;continue;}
    if(SUB[ch]!==undefined){let j=i,t='';while(j<s.length&&SUB[s[j]]!==undefined){t+=SUB[s[j]];j++;}out+='_{'+t+'}';i=j;continue;}
    if(GREEK[ch]){out+=GREEK[ch]+' ';i++;continue;}
    if(SYM[ch]!==undefined){out+=SYM[ch];i++;continue;}
    if(/[A-Za-z]/.test(ch)){
      let j=i;while(j<s.length&&/[A-Za-z]/.test(s[j]))j++;
      const w=s.slice(i,j);
      if(w.length===1){out+=w;i=j;continue;}
      if(FUN.has(w)){out+='\\'+(w==='lg'?'lg':w)+' ';i=j;continue;}
      // prose words: absorb following words/digits separated by single spaces
      let k=j;while(k<s.length){const m=/^ ([A-Za-z]+|[0-9]+)(?![A-Za-z0-9²³])/.exec(s.slice(k));if(!m)break;if(m[1].length===1&&/[A-Za-z]/.test(m[1]))break;k+=m[0].length;}
      out+='\\text{'+s.slice(i,k)+'}';i=k;continue;}
    if(ch===' '){out+=' ';i++;continue;}
    out+=ch;i++;
  }
  return out.replace(new RegExp('['+String.fromCharCode(0xE200)+'-'+String.fromCharCode(0xE2FF)+']','g'),ch=>lit[ch.charCodeAt(0)-0xE200]).replace(/\(([^()|]*)\|([^()|]*)\)/g,(m,a,b)=>'('+a+'\\mid '+b+')').replace(/ +/g,' ').trim().replace(/\\(cdot|times|approx|leq|geq|neq|sim|sum|infty|to|in|pm|log|ln|exp|min|max|sin|cos|tan|lim|sup|inf|lg|mu|alpha|beta|gamma|delta|theta|lambda|pi|sigma|tau|varphi|omega|rho|eta|nu|kappa|xi|psi|chi|zeta|varepsilon|Delta|Sigma|Omega|Theta|Pi|Phi|Gamma|Lambda) (?=[\\^_{}(),.|])/g,'\\$1');
}
function render(tex,display){return katex.renderToString(tex,{throwOnError:true,displayMode:!!display});}
module.exports={dec,esc,toTex,render,katex,R};
