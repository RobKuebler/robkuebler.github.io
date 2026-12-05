// Make every inline formula span end with <!--/tf--> (the old data-tf="tfN" spans have no end marker), so later passes can find where they stop.
const fs=require('fs');
const R=require('path').join(__dirname,'..','..');
let n=0;
for(const d of fs.readdirSync(R+'/writing')){
  const f=R+'/writing/'+d+'/index.html';
  if(!fs.existsSync(f))continue;
  let s=fs.readFileSync(f,'utf8');
  let out='',pos=0;
  const open='<span class="tf" data-tf="';
  while(true){
    const i=s.indexOf(open,pos);
    if(i<0)break;
    const re=/<(\/?)span\b[^>]*>/g;re.lastIndex=i;let depth=0,m,e=-1;
    while((m=re.exec(s))){depth+=m[1]?-1:1;if(depth===0){e=re.lastIndex;break;}}
    out+=s.slice(pos,e);
    if(!s.startsWith('<!--/tf-->',e)){out+='<!--/tf-->';n++;}
    pos=e;
  }
  out+=s.slice(pos);
  if(out!==s)fs.writeFileSync(f,out);
}
console.log('norm: added '+n+' end markers');
