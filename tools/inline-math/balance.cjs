
const fs=require('fs');
const R=require('path').join(__dirname,'..','..');
const dirs=fs.readdirSync(R+'/writing').filter(d=>fs.existsSync(R+'/writing/'+d+'/index.html'));
const report=[];
for(const d of dirs){
  const f=R+'/writing/'+d+'/index.html';
  let s=fs.readFileSync(f,'utf8');
  const i0=s.indexOf('<div class="prose">'),i1=s.indexOf('</article>');
  if(i0<0)continue;
  let body=s.slice(i0,i1);
  const re=/<span class="tf"[^>]*>[\s\S]*?<!--\/tf-->|<figure class="formula"[\s\S]*?<\/figure>|<pre[\s\S]*?<\/pre>|<code[^>]*>[\s\S]*?<\/code>|<\/?(?:em|strong)>|<\/?(?:p|li|ul|ol|h[1-6]|blockquote|figure|figcaption|div|table|tr|td|th)\b[^>]*>/g;
  let stack=[];const del=[];let m;
  const flush=(pos)=>{for(const t of stack)del.push(t);stack=[];};
  while((m=re.exec(body))){
    const t=m[0];
    if(t==='<em>'||t==='<strong>'){stack.push({name:t.slice(1,-1),idx:m.index,len:t.length});}
    else if(t==='</em>'||t==='</strong>'){
      const nm=t.slice(2,-1);
      let k=stack.length-1;while(k>=0&&stack[k].name!==nm)k--;
      if(k<0){del.push({idx:m.index,len:t.length,stray:true});}
      else{ // pop to k ; mismatched opens above k are unclosed
        for(let q=stack.length-1;q>k;q--)del.push(stack[q]);
        stack.length=k;
      }
    }
    else if(t.startsWith('<span class="tf"')||t.startsWith('<figure')||t.startsWith('<pre')||t.startsWith('<code')){}
    else { flush(m.index); }
  }
  flush();
  if(!del.length)continue;
  del.sort((a,b)=>b.idx-a.idx);
  for(const x of del){report.push(d.slice(0,30)+' | '+(x.stray?'stray close':'unclosed open')+' | '+body.slice(Math.max(0,x.idx-40),x.idx).replace(/<[^>]+>/g,'').replace(/\s+/g,' ')+' ⟨'+body.slice(x.idx,x.idx+x.len)+'⟩ '+body.slice(x.idx+x.len,x.idx+x.len+40).replace(/<[^>]+>/g,'').replace(/\s+/g,' '));
    body=body.slice(0,x.idx)+body.slice(x.idx+x.len);}
  if(process.argv.includes('--apply'))fs.writeFileSync(f,s.slice(0,i0)+body+s.slice(i1));
}
console.log(report.join('\n'));
