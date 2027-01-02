/* 숙제 사진에서 문제를 한 문제씩 나눔. 인터넷이나 AI 없이 기기 안에서만 계산함.
   splitPage(image) → {canvas: 바로 세운 사진, boxes: [{x,y,w,h,n}] (canvas 좌표), sure} */
{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const med=a=>{if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
const inkOf=c=>{const W=c.width,H=c.height,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,g=new Uint8Array(W*H),I=new Float64Array((W+1)*(H+1));
 for(let y=0,i=0;y<H;y++){let s=0;for(let x=0;x<W;x++,i++){const v=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;g[i]=v;s+=v;I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+s}}
 const R=Math.round(W/45),o=new Uint8Array(W*H);
 for(let y=0,i=0;y<H;y++){const y0=Math.max(0,y-R),y1=Math.min(H,y+R+1);for(let x=0;x<W;x++,i++){const x0=Math.max(0,x-R),x1=Math.min(W,x+R+1),m=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((y1-y0)*(x1-x0));o[i]=g[i]<m*.82-4?1:0}}
 return{W,H,o,g}};
/* 이어진 잉크 덩어리 */
const comps=({W,H,o})=>{const par=[],A=[],find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};let prev=[];
 for(let y=0;y<H;y++){const row=[];let x=0,j=0;while(x<W){if(!o[y*W+x]){x++;continue}const s=x;while(x<W&&o[y*W+x])x++;const id=par.length;par.push(id);A.push([s,y,x,y+1,x-s]);
   while(j<prev.length&&prev[j][1]<s)j++;for(let k=j;k<prev.length&&prev[k][0]<=x;k++){const a=find(prev[k][2]),b=find(id);if(a!==b){const[u,v]=a<b?[a,b]:[b,a];par[v]=u;const P=A[u],Q=A[v];P[0]=Math.min(P[0],Q[0]);P[1]=Math.min(P[1],Q[1]);P[2]=Math.max(P[2],Q[2]);P[3]=Math.max(P[3],Q[3]);P[4]+=Q[4]}}row.push([s,x,id])}prev=row}
 const out=[];for(let i=0;i<par.length;i++)if(par[i]===i){const[a,b,c,d,n]=A[i];if(n>=5)out.push({x0:a,y0:b,x1:c,y1:d,w:c-a,h:d-b,n})}return out};
const skew=(C,W)=>{const P=C.map(c=>[(c.x0+c.x1)/2,c.y1]);let best=0,bs=-1;const sc=a=>{const t=Math.tan(a*Math.PI/180),h=new Map();for(const[x,y]of P){const k=Math.round((y-x*t)/3);h.set(k,(h.get(k)||0)+1)}let s=0;for(const v of h.values())s+=v*v;return s};
 for(let a=-6;a<=6;a+=.5){const s=sc(a);if(s>bs){bs=s;best=a}}const b0=best;for(let a=b0-.4;a<=b0+.4;a+=.1){const s=sc(a);if(s>bs){bs=s;best=a}}return best};
/* 숫자 모양 본보기 */
const GW=12,GH=16;let T=null;
const grid=(get,x0,y0,w,h)=>{const v=new Float32Array(GW*GH);let m=0;for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const a=x0+i*w/GW,b=Math.max(a+1,x0+(i+1)*w/GW),c=y0+j*h/GH,d=Math.max(c+1,y0+(j+1)*h/GH);let s=0,n=0;for(let y=Math.floor(c);y<d&&y<y0+h;y++)for(let x=Math.floor(a);x<b&&x<x0+w;x++){s+=get(x,y);n++}v[j*GW+i]=n?s/n:0;m+=v[j*GW+i]}
 m/=v.length;let q=0;for(let i=0;i<v.length;i++){v[i]-=m;q+=v[i]*v[i]}q=Math.sqrt(q)||1;for(let i=0;i<v.length;i++)v[i]/=q;return v};
const temps=()=>{if(T)return T;T=[];for(const f of['sans-serif','bold |sans-serif','serif','bold |serif','bold |"IBM Plex Sans KR",sans-serif','Georgia,serif','bold |"Arial Black",Impact,sans-serif','"Times New Roman",serif'])for(let n=0;n<10;n++){const c=mk(70,70),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,70,70);x.fillStyle='#000';const[w,ff]=f.includes('|')?f.split('|'):['',f];x.font=w+'48px '+ff;x.fillText(n,18,54);
  const d=x.getImageData(0,0,70,70).data,on=(a,b)=>d[(b*70+a)*4]<128?1:0;let x0=70,y0=70,x1=0,y1=0;for(let b=0;b<70;b++)for(let a=0;a<70;a++)if(on(a,b)){x0=Math.min(x0,a);x1=Math.max(x1,a+1);y0=Math.min(y0,b);y1=Math.max(y1,b+1)}
  if(x1>x0)T.push({n,r:(x1-x0)/(y1-y0),v:grid(on,x0,y0,x1-x0,y1-y0)})}return T};
/* 서로 붙은 숫자는 가장 얇은 곳에서 나눔 */
const cutWide=(K,c)=>{const k=Math.round(c.w/c.h/.72);if(c.w<c.h*1.1||k<2||k>4)return[c];const sum=x=>{let s=0;for(let y=c.y0;y<c.y1;y++)s+=K.o[y*K.W+x];return s},X=[c.x0];for(let i=1;i<k;i++){const m=c.x0+c.w*i/k,d=c.w/k*.25;let b=Math.round(m),v=1e9;for(let x=Math.round(m-d);x<=m+d;x++){const s=sum(x)+Math.abs(x-m)*.05;if(s<v){v=s;b=x}}X.push(b)}X.push(c.x1);
 return X.slice(1).map((e,i)=>{let a=X[i],b=e,t=c.y0,u=c.y1;const row=y=>{for(let x=a;x<b;x++)if(K.o[y*K.W+x])return true;return false};while(a<b-2&&!sum(a))a++;while(b>a+2&&!sum(b-1))b--;while(t<u-2&&!row(t))t++;while(u>t+2&&!row(u-1))u--;return{x0:a,x1:b,y0:t,y1:u,w:b-a,h:u-t}})};
const dscore=(K,c)=>{if(c.w>c.h*.88)return Array(10).fill(-1);/* ①처럼 동그란 것은 숫자가 아님 */const v=grid((x,y)=>K.o[y*K.W+x],c.x0,c.y0,c.w,c.h),r=c.w/c.h,s=Array(10).fill(-1);for(const t of temps()){if(Math.abs(Math.log(r/t.r))>.55)continue;let q=0;for(let i=0;i<v.length;i++)q+=v[i]*t.v[i];q-=Math.abs(Math.log(r/t.r))*.25;if(q>s[t.n])s[t.n]=q}
 return s};
const digit=(K,c)=>dscore(K,c).map((q,n)=>({n,q})).filter(a=>a.q>.5).sort((a,b)=>b.q-a.q).slice(0,2);
/* 색 상자나 검은 동그라미 안의 흰 번호 */
const badge=(K,f)=>{if(f.bg!==undefined)return f.bg;f.bg=null;if(f.n<f.w*f.h*.42)return null;const W=f.w,H=f.h,o=new Uint8Array(W*H);let m=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)o[y*W+x]=K.o[(f.y0+y)*K.W+f.x0+x]?0:1;
 const D=comps({W,H,o}).filter(c=>c.x0>0&&c.y0>0&&c.x1<W&&c.y1<H);for(const c of D)m=Math.max(m,c.h);const d=D.filter(c=>c.h>m*.75).sort((a,b)=>a.x0-b.x0);if(!d.length||d.length>4||m<H*.3||m<7)return null;return f.bg={K:{W,H,o},d}};
/* 줄 맨 앞에서 번호 후보 읽기 */
const numAt=(K,L,mh)=>{const S=L.c.filter(c=>c.h>mh*.3||c.w>mh*.3).sort((a,b)=>a.x0-b.x0);let q=num1(K,L,mh,S);
 /* 종이 가장자리나 낙서가 앞에 붙은 줄은 그다음 글자부터 다시 봄 */
 for(let o=1;o<4&&!q.length&&o<S.length;o++)if(S[o].x0-S[o-1].x1>mh*.7)q=num1(K,L,mh,S.slice(o)).map(a=>({...a,q:a.q-.05}));return q};
const num1=(K,L,mh,S)=>{const f=S[0];if(!f||f.h<mh*.6||f.h>mh*4)return[];
 const mix=(k,E,add)=>{if(!E.length||E.length>4)return[];let R=[{n:0,q:0}];for(const c of E){const g=digit(k,c);if(!g.length)return[];R=R.flatMap(a=>g.map(b=>({n:a.n*10+b.n,q:a.q+b.q})))}return R.map(a=>({n:a.n,q:a.q/E.length+add})).filter(a=>a.n>0&&a.q>.55)};
 if(f.h>mh*.95&&f.w<f.h*4.5){const g=badge(K,f);if(g){const q=mix(g.K,g.d.flatMap(c=>cutWide(g.K,c)),.2);if(q.length)return q}}
 const D=[f];let i=1;for(;i<S.length&&D.length<5;i++){const c=S[i],p=D[D.length-1];if(c.x0-p.x1>f.h*.42||c.h<f.h*.75||c.h>f.h*1.3||Math.abs(c.y1-f.y1)>f.h*.3)break;D.push(c)}
 const e=D[D.length-1].x1,nx=L.c.filter(c=>c.x0>=e-1).sort((a,b)=>a.x0-b.x0)[0],dot=nx&&nx.h<f.h*.4&&nx.w<f.h*.4&&nx.x0-e<f.h*.4&&nx.y1>f.y1-f.h*.3,gap=nx?nx.x0-e:99;
 return mix(K,D.flatMap(c=>cutWide(K,c)),(dot?.18:gap>f.h*.35?.06:-.2)+(f.h>mh*1.15?.08:0))};
/* 줄 맨 앞이 번호 n처럼 보이는 정도 */
const like=(K,L,mh,n)=>{const s=String(n),S=L.c.filter(c=>c.h>mh*.55&&c.h<mh*3).sort((a,b)=>a.x0-b.x0);let b=0;for(let o=0;o<3;o++){if(S.length<o+s.length)break;let q=0;for(let i=0;i<s.length;i++)q+=Math.max(0,dscore(K,S[o+i])[+s[i]]);b=Math.max(b,q/s.length-o*.1)}return b};
const colLines=(C,x0,x1,mh)=>{const w=x1-x0,In=C.filter(c=>c.x0>=x0-2&&(c.x0+c.x1)/2<x1),txt=In.filter(c=>c.h<mh*4&&c.h>mh*.25),lf=txt.filter(c=>c.x0<x0+w*.4).sort((a,b)=>a.y0-b.y0),L=[];
 for(const c of lf){const l=L[L.length-1];if(l&&c.y0<l.y1-mh*.12){l.c.push(c);l.y1=Math.max(l.y1,c.y1)}else L.push({y0:c.y0,y1:c.y1,c:[c]})}
 return{In,L:L.filter(l=>l.y1-l.y0>mh*.55&&l.c.some(c=>c.h>mh*.55)).map(l=>({...l,x:Math.min(...l.c.filter(c=>c.h>mh*.4).map(c=>c.x0))}))}};
const analyse=(src,turn)=>{const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height,f=Math.min(1,3000/Math.max(sw,sh)),tw=turn%2?sh:sw,th=turn%2?sw:sh;let big=mk(tw*f,th*f),x=big.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,big.width,big.height);x.translate(big.width/2,big.height/2);x.rotate(turn*Math.PI/2);x.drawImage(src,-sw*f/2,-sh*f/2,sw*f,sh*f);x.setTransform(1,0,0,1,0,0);
 const small=c=>{const z=Math.min(1,1500/Math.min(c.width,c.height)),s=mk(c.width*z,c.height*z);s.getContext('2d').drawImage(c,0,0,s.width,s.height);return{s,z}};
 let{s,z}=small(big),K=inkOf(s),C=comps(K);const tx=()=>C.filter(c=>c.h>=8&&c.h<K.H*.05&&c.w<K.H*.06);
 const a=skew(tx(),K.W);if(Math.abs(a)>=.3){const c=mk(big.width,big.height),y=c.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,c.width,c.height);y.translate(c.width/2,c.height/2);y.rotate(-a*Math.PI/180);y.drawImage(big,-c.width/2,-c.height/2);y.setTransform(1,0,0,1,0,0);big=c;({s,z}=small(big));K=inkOf(s);C=comps(K)}
 const none={canvas:big,boxes:[],sure:false,gut:0,v:0},t0=tx();if(t0.length<12)return none;const m0=med(t0.map(c=>c.h)),mh=med(t0.filter(c=>c.h>m0*.6).map(c=>c.h));
 C=C.filter(c=>!(c.w>K.W*.45&&c.h<mh*3)&&!(c.h>K.H*.25)&&!(c.w>K.W*.6)&&!(c.h>mh*5&&c.w<mh*.5)&&!(c.w>mh*9&&c.h<mh*.5)&&!(c.x0<3||c.y0<3||c.x1>K.W-3||c.y1>K.H-3));
 const txt=C.filter(c=>c.h>mh*.4&&c.h<mh*2.5&&c.w<mh*6);if(txt.length<8)return none;
 const pct=(k,p)=>{const q=txt.map(c=>c[k]).sort((a,b)=>a-b);return q[Math.min(q.length-1,Math.floor(q.length*p))]},PX0=Math.max(0,pct('x0',.004)-mh*2),TX1=Math.min(K.W,pct('x1',.996)+mh*2),PY1=Math.min(K.H,pct('y1',.998)+mh*2);
 /* 글보다 오른쪽으로 나온 그림은 살리고, 종이 가장자리 얼룩은 뺌 */
 const figR=c=>c.x1>TX1&&c.x0<TX1+mh*4&&c.w>mh*2.5&&c.h>mh*2.5&&c.x1<TX1+K.W*.3&&c.n<c.w*c.h*.3,big1=C.filter(figR),PX1=Math.min(K.W,Math.max(TX1,...big1.map(c=>c.x1+mh*1.6)));
 C=C.filter(c=>c.x0>=PX0&&c.y1<=PY1+mh*6&&(c.x1<=TX1||big1.some(f=>c===f||c.x1<=f.x1+mh*1.6&&c.y1>f.y0-mh*1.5&&c.y0<f.y1+mh*1.5)));
 /* 세로 빈 띠: 단 사이, 옆쪽과의 경계 후보 */
 const col=Array.from({length:Math.ceil(K.W/4)+1},()=>new Set());for(const c of txt)for(let i=c.x0>>2;i<=(c.x1>>2);i++)col[i].add((c.y0+c.y1)>>1>>5);
 const rows=new Set(txt.map(c=>(c.y0+c.y1)>>1>>5)).size,G=[],i0=Math.round(PX0/4)+3,i1=Math.round(PX1/4)-3;
 for(const lim of[0,.02,.05,.09])for(let i=i0,st=-1;i<=i1+1;i++){const free=i<=i1&&col[i].size<=rows*lim;if(free&&st<0)st=i;if(!free&&st>=0){if((i-st)*4>mh*.9){const at=i*4-4,l=txt.filter(c=>c.x0<at).length/txt.length;if(l>.03&&l<.9&&!G.some(g=>Math.abs(g.at-at)<mh*.5))G.push({at,w:(i-st)*4,l,lim})}st=-1}}
 const mid=G.filter(g=>g.l>.15&&g.l<.87).sort((a,b)=>a.lim-b.lim||Math.abs(a.at-K.W/2)-Math.abs(b.at-K.W/2)).slice(0,9).map(g=>g.at),side=G.filter(g=>g.l<.5).sort((a,b)=>a.lim-b.lim||a.at-b.at).slice(0,6).map(g=>g.at);
 const memo=new Map(),num=l=>{const k=l.c.reduce((a,c)=>a.x0<c.x0?a:c),q=k.x0+','+k.y0+','+l.c.length;if(!memo.has(q))memo.set(q,numAt(K,l,mh));return memo.get(q)};
 /* 나누는 위치를 모두 시험해 번호가 가장 길게 이어지는 쪽을 고름 */
 const X0=Math.max(0,PX0),X1=PX1,tryG=gs=>{const E=[X0,...gs,X1],cols=E.slice(1).map((b,i)=>colLines(C,E[i],b,mh)),all=[];
  cols.forEach((q,ci)=>{const xs=q.L.map(l=>l.x),lo=(s=>{const need=Math.min(3,Math.ceil(s.length/2));for(const x of s)if(s.filter(v=>v>=x&&v<x+mh*1.2).length>=need)return x;return s[0]||0})([...xs].sort((a,b)=>a-b));q.L.forEach((l,i)=>{l.ci=ci;l.i=i;l.gap=i?l.y0-q.L[i-1].y1:99;l.at=l.x<lo+mh*2.2;all.push(l)})});
  const N=[];all.forEach((l,k)=>{if(l.at)for(const a of num(l))N.push({...a,q:a.q-(l.i&&l.gap>mh*4.5&&!cols[l.ci].L.slice(l.i+2).length?1.2:0),k,l})});
  let best=null;N.forEach((a,i)=>{a.s=a.q;a.p=null;a.len=1;for(let j=0;j<i;j++){const b=N[j],d=a.n-b.n;if(b.k<a.k&&d>=1&&d<=3){const v=b.s+a.q+(d===1?1:b.len<2?-1:d===2?-.1:-.9);if(v>a.s){a.s=v;a.p=b;a.len=b.len+1}}}if(!best||a.s>best.s)best=a});
  return{gs,cols,all,best,v:best&&best.len>1?best.s:0}};
 const sets=[[],...mid.map(a=>[a])];for(const a of side)for(const b of mid)if(b>a+mh*6)sets.push([a,b]);for(const a of side)if(!mid.includes(a))sets.push([a]);
 let t=null;for(const g of sets.slice(0,60)){const q=tryG(g);if(!t||q.v>t.v+.45)t=q}
 if(!t.v&&mid.length&&rows>=12&&G.find(g=>g.at===mid[0]).lim<=.02)t=tryG([mid[0]]);
 const{gs,cols,all,best}=t;let st=[],sure=false;
 if(best&&(best.len>1||best.q>.95)){for(let a=best;a;a=a.p)st.unshift({l:a.l,n:a.n});sure=best.len>1;
  /* 가려지거나 잘못 읽은 번호는 앞뒤 번호, 줄 간격, 모양으로 채움 */
  for(let i=st.length-1;i>0;i--)for(let miss=st[i].n-1;miss>st[i-1].n;miss--){const a=all.indexOf(st[i-1].l),b=all.indexOf(st[i].l);let m=null,bs=.75;for(const l of all.slice(a+1,b)){if(!l.at)continue;const v=Math.min(l.gap/mh,3)*.22+like(K,l,mh,miss)-(l.gap>mh*4.5&&l===all.filter(q=>q.ci===l.ci).pop()?.6:0);if(v>bs){bs=v;m=l}}if(!m)break;st.splice(i,0,{l:m,n:miss})}
  /* 맨 앞과 맨 뒤에서 놓친 번호 */
  const more=(L,n)=>{let m=null,bs=.8;for(const l of L){if(!l.at||l.gap>mh*4.5&&l.i)continue;const sm=st.filter(s=>s.l.ci===l.ci);if(sm.length&&!sm.some(s=>Math.abs(s.l.x-l.x)<mh*.8))continue;const q=like(K,l,mh,n),v=q+Math.min(l.gap/mh,3)*.12;if(q>(n<10?.82:n<100?.66:.55)&&v>bs){bs=v;m=l}}return m};
  for(let g=0;sure&&g<4;g++){const n=st[0].n-1,m=n>0&&more(all.slice(0,all.indexOf(st[0].l)),n);if(!m)break;st.unshift({l:m,n})}
  for(let g=0;sure&&g<4;g++){const a=st[st.length-1],m=more(all.slice(all.indexOf(a.l)+1),a.n+1);if(!m)break;st.push({l:m,n:a.n+1})}}
 else{const g=med(all.filter(l=>l.i).map(l=>l.gap));st=all.filter(l=>l.at&&(!l.i||l.gap>Math.max(g*2.2,mh*1.5))).map(l=>({l,n:0}))}
 /* 유형 제목처럼 바탕색이 깔린 줄인지 */
 const tone=(x0,x1,y0,y1)=>{const q=[];for(let y=Math.max(0,Math.round(y0));y<Math.min(K.H,y1);y+=2)for(let x=Math.round(x0);x<x1;x+=5)if(!K.o[y*K.W+x])q.push(K.g[y*K.W+x]);return med(q)};
 const pad=mh*.55,boxes=[],E=[X0,...gs,X1];cols.forEach((q,ci)=>{const S=st.filter(a=>a.l.ci===ci),right=E[ci+1];S.forEach((a,i)=>{const top=a.l.y0-pad,lim=S[i+1]?S[i+1].l.y0-pad*.6:PY1;let M=q.In.filter(c=>c.y0>=top&&(c.y0+c.y1)/2<lim&&(c.h>mh*.3||c.w>mh*.3)).sort((u,v)=>u.y0-v.y0);
  /* 가로 띠로 묶어 아래쪽에 붙은 제목 줄과 쪽 번호를 뗌 */
  const B=[];for(const c of M){const l=B[B.length-1];if(l&&c.y0<l.y1+mh*.1){l.y1=Math.max(l.y1,c.y1);l.c.push(c)}else B.push({y0:c.y0,y1:c.y1,c:[c]})}
  for(let k=0;k<2&&B.length>1;k++){const l=B[B.length-1],p=B[B.length-2],gap=l.y0-p.y1,one=l.y1-l.y0<mh*2.4;if(!one)break;const x0=Math.min(...l.c.map(c=>c.x0)),x1=Math.min(right,x0+(right-E[ci])*.6),on=tone(x0,x1,l.y0,l.y1),off=tone(x0,x1,p.y1+gap*.15,p.y1+Math.max(3,gap*.45)),ny=S[i+1]?S[i+1].l.y0:l.y1+mh*3,bel=tone(x0,x1,ny-Math.max(4,(ny-l.y1)*.3),ny);
   if((on&&off&&on<off*.95&&(!bel||on<bel*.97)&&gap>mh*.5)||(!S[i+1]&&gap>mh*3.2)||(l.c.length<3&&gap>mh*1.5&&l.c.every(c=>c.h<mh*.8)))B.pop();else break}
  M=B.flatMap(l=>l.c);if(!M.length)return;const x0=Math.max(0,Math.min(...M.map(c=>c.x0))-pad),x1=Math.min(right+pad,Math.max(...M.map(c=>c.x1))+pad),y1=Math.min(K.H,Math.max(...M.map(c=>c.y1))+pad);if(y1-top<mh*1.2)return;
  boxes.push({x:x0/z,y:Math.max(0,top)/z,w:(x1-x0)/z,h:(y1-Math.max(0,top))/z,n:a.n})})});
 return{canvas:big,boxes,sure,gut:gs.length?gs[gs.length-1]/z:0,v:t.v}};
self.splitPage=src=>{let a=analyse(src,0);if(a.v<4){/* 누워 있거나 거꾸로 찍힌 사진 */for(const t of[1,3,2]){const b=analyse(src,t);if(b.v>a.v+1.5&&b.v>3.4){a.canvas.width=1;a=b}else b.canvas.width=1;if(a.v>=6)break}}return a};
/* 그늘지거나 누런 종이를 하얗게, 글자는 진하게 */
self.scanClean=c=>{const W=c.width,H=c.height,x=c.getContext('2d',{willReadFrequently:true}),n=40,bw=Math.max(2,Math.ceil(W/n)),bh=Math.max(2,Math.ceil(H/n)),im=x.getImageData(0,0,W,H),d=im.data,B=new Float32Array(bw*bh*3);
 for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)for(let k=0;k<3;k++){const h=new Uint16Array(256);let t=0;for(let y=Math.floor(j*H/bh);y<(j+1)*H/bh&&y<H;y+=2)for(let u=Math.floor(i*W/bw);u<(i+1)*W/bw&&u<W;u+=2){h[d[(y*W+u)*4+k]]++;t++}let s=0,v=255;while(v>0&&(s+=h[v])<t*.15)v--;B[(j*bw+i)*3+k]=v}
 /* 그림 안쪽처럼 어두운 칸은 둘레의 밝은 값으로 */
 const S=new Float32Array(B.length);for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)for(let k=0;k<3;k++){let m=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const y=j+a,u=i+b;if(y>=0&&u>=0&&y<bh&&u<bw)m=Math.max(m,B[(y*bw+u)*3+k])}S[(j*bw+i)*3+k]=Math.max(60,m)}
 for(let y=0;y<H;y++){const gy=Math.max(0,Math.min(bh-1,(y+.5)*bh/H-.5)),j=Math.min(bh-2,Math.floor(gy)),fy=gy-j;for(let u=0;u<W;u++){const gx=Math.max(0,Math.min(bw-1,(u+.5)*bw/W-.5)),i=Math.min(bw-2,Math.floor(gx)),fx=gx-i,o=(y*W+u)*4;for(let k=0;k<3;k++){const q=(a,b)=>S[((j+a)*bw+i+b)*3+k],b=(q(0,0)*(1-fx)+q(0,1)*fx)*(1-fy)+(q(1,0)*(1-fx)+q(1,1)*fx)*fy,v=d[o+k]/b;d[o+k]=v>=.94?255:Math.max(0,(v-.12)/.82*255)}}}
 x.putImageData(im,0,0);return c};
}
