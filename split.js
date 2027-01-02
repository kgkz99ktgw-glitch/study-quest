/* 숙제 사진에서 문제를 한 문제씩 나눔. 인터넷이나 AI 없이 기기 안에서만 계산함.
   splitPage(image) → {canvas: 바로 세운 사진, boxes: [{x,y,w,h,n}] (canvas 좌표), sure} */
{
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const med=a=>{if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
const inkOf=c=>{const W=c.width,H=c.height,d=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data,g=new Uint8Array(W*H),I=new Float64Array((W+1)*(H+1));
 for(let y=0,i=0;y<H;y++){let s=0;for(let x=0;x<W;x++,i++){const v=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;g[i]=v;s+=v;I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+s}}
 const R=Math.round(W/45),o=new Uint8Array(W*H);
 for(let y=0,i=0;y<H;y++){const y0=Math.max(0,y-R),y1=Math.min(H,y+R+1);for(let x=0;x<W;x++,i++){const x0=Math.max(0,x-R),x1=Math.min(W,x+R+1),m=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/((y1-y0)*(x1-x0));o[i]=g[i]<m*.82-4?1:0}}
 return{W,H,o}};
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
const digit=(K,c)=>{const v=grid((x,y)=>K.o[y*K.W+x],c.x0,c.y0,c.w,c.h),r=c.w/c.h,s=Array(10).fill(-1);for(const t of temps()){if(Math.abs(Math.log(r/t.r))>.55)continue;let q=0;for(let i=0;i<v.length;i++)q+=v[i]*t.v[i];q-=Math.abs(Math.log(r/t.r))*.25;if(q>s[t.n])s[t.n]=q}
 return s.map((q,n)=>({n,q})).filter(a=>a.q>.5).sort((a,b)=>b.q-a.q).slice(0,2)};
/* 줄 맨 앞에서 번호 후보 읽기 */
const numAt=(K,L,mh)=>{const S=L.c.filter(c=>c.h>mh*.3||c.w>mh*.3).sort((a,b)=>a.x0-b.x0),f=S[0];if(!f||f.h<mh*.6||f.h>mh*4)return[];
 const D=[f];let i=1;for(;i<S.length&&D.length<5;i++){const c=S[i],p=D[D.length-1];if(c.x0-p.x1>f.h*.42||c.h<f.h*.75||c.h>f.h*1.3||Math.abs(c.y1-f.y1)>f.h*.3)break;D.push(c)}
 const E=D.flatMap(c=>cutWide(K,c));
 const all=L.c.filter(c=>c.x0>=D[D.length-1].x1-1).sort((a,b)=>a.x0-b.x0),nx=all[0],e=D[D.length-1].x1,dot=nx&&nx.h<f.h*.4&&nx.w<f.h*.4&&nx.x0-e<f.h*.4&&nx.y1>f.y1-f.h*.3;
 const gap=nx?nx.x0-e:99;if(E.length>4)return[];let R=[{n:0,q:0}];for(const c of E){const g=digit(K,c);if(!g.length)return[];R=R.flatMap(a=>g.map(b=>({n:a.n*10+b.n,q:a.q+b.q})))}
 return R.map(a=>({n:a.n,q:a.q/E.length+(dot?.18:gap>f.h*.35?.06:-.2)+(f.h>mh*1.15?.08:0)})).filter(a=>a.n>0&&a.q>.55)};
const colLines=(C,x0,x1,mh)=>{const w=x1-x0,In=C.filter(c=>c.x0>=x0-2&&(c.x0+c.x1)/2<x1),txt=In.filter(c=>c.h<mh*4&&c.h>mh*.25),lf=txt.filter(c=>c.x0<x0+w*.4).sort((a,b)=>a.y0-b.y0),L=[];
 for(const c of lf){const l=L[L.length-1];if(l&&c.y0<l.y1-mh*.12){l.c.push(c);l.y1=Math.max(l.y1,c.y1)}else L.push({y0:c.y0,y1:c.y1,c:[c]})}
 return{In,L:L.filter(l=>l.y1-l.y0>mh*.55&&l.c.some(c=>c.h>mh*.55)).map(l=>({...l,x:Math.min(...l.c.filter(c=>c.h>mh*.4).map(c=>c.x0))}))}};
self.splitPage=src=>{const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height,f=Math.min(1,3000/Math.max(sw,sh));let big=mk(sw*f,sh*f),x=big.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,big.width,big.height);x.drawImage(src,0,0,big.width,big.height);
 const small=c=>{const z=Math.min(1,1500/Math.min(c.width,c.height)),s=mk(c.width*z,c.height*z);s.getContext('2d').drawImage(c,0,0,s.width,s.height);return{s,z}};
 let{s,z}=small(big),K=inkOf(s),C=comps(K);const tx=()=>{const t=C.filter(c=>c.h>=8&&c.h<K.H*.05&&c.w<K.H*.06);return t};
 const a=skew(tx(),K.W);if(Math.abs(a)>=.3){const c=mk(big.width,big.height),y=c.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,c.width,c.height);y.translate(c.width/2,c.height/2);y.rotate(-a*Math.PI/180);y.drawImage(big,-c.width/2,-c.height/2);y.setTransform(1,0,0,1,0,0);big=c;({s,z}=small(big));K=inkOf(s);C=comps(K)}
 const none={canvas:big,boxes:[],sure:false},t0=tx();if(t0.length<12)return none;const mh=med(t0.filter(c=>c.h>med(t0.map(c=>c.h))*.6).map(c=>c.h));
 C=C.filter(c=>!(c.w>K.W*.45&&c.h<mh*3)&&!(c.h>K.H*.25)&&!(c.w>K.W*.6)&&!(c.h>mh*5&&c.w<mh*.5)&&!(c.x0<3||c.y0<3||c.x1>K.W-3||c.y1>K.H-3));
 const txt=C.filter(c=>c.h>mh*.4&&c.h<mh*2.5&&c.w<mh*6);if(txt.length<8)return none;
 /* 두 단인지 */
 const col=Array.from({length:Math.ceil(K.W/4)},()=>new Set());for(const c of txt)for(let i=c.x0>>2;i<=(c.x1>>2)&&i<col.length;i++)col[i].add((c.y0+c.y1)>>1>>5);
 const rows=new Set(txt.map(c=>(c.y0+c.y1)>>1>>5)).size;const G=new Set();
 for(const lim of[0,.02,.05,.09])for(let i=Math.round(col.length*.3),st=-1;i<=col.length*.7+1;i++){const free=i<=col.length*.7&&col[i].size<=rows*lim;if(free&&st<0)st=i;if(!free&&st>=0){if((i-st)*4>mh*.9){const at=i*4-4,lt=txt.filter(c=>c.x0<at).length;if(lt>txt.length*.2&&lt<txt.length*.85&&![...G].some(g=>Math.abs(g-at)<mh*.5))G.add(at)}st=-1}}
 /* 나누는 위치 후보를 모두 시험해 번호가 가장 길게 이어지는 쪽을 고름 */
 const tryG=gut=>{const X0=Math.min(...txt.map(c=>c.x0)),X1=K.W,cols=(gut?[[X0,gut],[gut,X1]]:[[X0,X1]]).map(([a,b])=>colLines(C,a,b,mh));
 const all=[];cols.forEach((q,ci)=>{const xs=q.L.map(l=>l.x),lo=xs.length?[...xs].sort((a,b)=>a-b)[Math.floor(xs.length*.08)]:0;q.lo=lo;q.L.forEach((l,i)=>{l.ci=ci;l.i=i;l.gap=i?l.y0-q.L[i-1].y1:99;l.at=l.x<lo+mh*2.2;all.push(l)})});
 /* 1씩 커지는 번호의 가장 긴 줄기 */
 const N=[];all.forEach((l,k)=>{if(l.at)for(const a of numAt(K,l,mh))N.push({...a,k,l})});
 let best=null;N.forEach((a,i)=>{a.s=a.q;a.p=null;a.len=1;for(let j=0;j<i;j++){const b=N[j],d=a.n-b.n;if(b.k<a.k&&d>=1&&d<=2){const v=b.s+a.q+(d===1?1:-.1);if(v>a.s){a.s=v;a.p=b;a.len=b.len+1}}}if(!best||a.s>best.s)best=a});
 return{gut,X1,cols,all,best,v:best&&best.len>1?best.s:0}};
 const tr=[0,...[...G].slice(0,10)].map(tryG);let t=tr[0];for(const q of tr)if(q.v>t.v+.5)t=q;
 if(!t.v&&tr.length>1&&rows>=12)t=tr[1];
 const{gut,X1,cols,all,best}=t;
 let st=[],sure=false;if(best&&(best.len>1||best.q>.95)){for(let a=best;a;a=a.p)st.unshift({l:a.l,n:a.n});sure=best.len>1;
  /* 가려지거나 잘못 읽은 번호 하나는 앞뒤 번호와 줄 간격으로 채움 */
  for(let i=st.length-1;i>0;i--)if(st[i].n-st[i-1].n===2){const a=all.indexOf(st[i-1].l),b=all.indexOf(st[i].l),m=all.slice(a+1,b).filter(l=>l.at&&(l.gap>mh*.7)).sort((u,v)=>v.gap-u.gap)[0];if(m)st.splice(i,0,{l:m,n:st[i].n-1})}}
 else{const g=med(all.filter(l=>l.i).map(l=>l.gap));st=all.filter(l=>l.at&&(!l.i||l.gap>Math.max(g*1.7,mh*.9))).map(l=>({l,n:0}))}
 const pad=mh*.55,boxes=[];cols.forEach((q,ci)=>{const S=st.filter(a=>a.l.ci===ci),right=ci===0&&gut?gut:X1;S.forEach((a,i)=>{const top=a.l.y0-pad,lim=S[i+1]?S[i+1].l.y0-pad*.6:K.H;let M=q.In.filter(c=>c.y0>=top&&(c.y0+c.y1)/2<lim&&(c.h>mh*.3||c.w>mh*.3)).sort((u,v)=>u.y0-v.y0);
  if(!S[i+1]){let b=0,cutAt=-1;for(let k=0;k<M.length;k++){if(k&&M[k].y0-b>mh*7&&M.length-k<25){cutAt=k;break}b=Math.max(b,M[k].y1)}if(cutAt>0)M=M.slice(0,cutAt)}
  if(!M.length)return;const x0=Math.max(0,Math.min(...M.map(c=>c.x0))-pad),x1=Math.min(right,Math.max(...M.map(c=>c.x1))+pad),y1=Math.min(K.H,Math.max(...M.map(c=>c.y1))+pad);if(y1-top<mh*1.2)return;
  boxes.push({x:x0/z,y:Math.max(0,top)/z,w:(x1-x0)/z,h:(y1-Math.max(0,top))/z,n:a.n})})});
 return{canvas:big,boxes,sure,gut:gut/z}};
/* 그늘지거나 누런 종이를 하얗게, 글자는 진하게 */
self.scanClean=c=>{const W=c.width,H=c.height,x=c.getContext('2d',{willReadFrequently:true}),n=40,bw=Math.max(2,Math.ceil(W/n)),bh=Math.max(2,Math.ceil(H/n)),im=x.getImageData(0,0,W,H),d=im.data,B=new Float32Array(bw*bh*3);
 for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)for(let k=0;k<3;k++){const h=new Uint16Array(256);let t=0;for(let y=Math.floor(j*H/bh);y<(j+1)*H/bh&&y<H;y+=2)for(let u=Math.floor(i*W/bw);u<(i+1)*W/bw&&u<W;u+=2){h[d[(y*W+u)*4+k]]++;t++}let s=0,v=255;while(v>0&&(s+=h[v])<t*.15)v--;B[(j*bw+i)*3+k]=v}
 /* 그림 안쪽처럼 어두운 칸은 둘레의 밝은 값으로 */
 const S=new Float32Array(B.length);for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)for(let k=0;k<3;k++){let m=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const y=j+a,u=i+b;if(y>=0&&u>=0&&y<bh&&u<bw)m=Math.max(m,B[(y*bw+u)*3+k])}S[(j*bw+i)*3+k]=Math.max(60,m)}
 for(let y=0;y<H;y++){const gy=Math.max(0,Math.min(bh-1,(y+.5)*bh/H-.5)),j=Math.min(bh-2,Math.floor(gy)),fy=gy-j;for(let u=0;u<W;u++){const gx=Math.max(0,Math.min(bw-1,(u+.5)*bw/W-.5)),i=Math.min(bw-2,Math.floor(gx)),fx=gx-i,o=(y*W+u)*4;for(let k=0;k<3;k++){const q=(a,b)=>S[((j+a)*bw+i+b)*3+k],b=(q(0,0)*(1-fx)+q(0,1)*fx)*(1-fy)+(q(1,0)*(1-fx)+q(1,1)*fx)*fy,v=d[o+k]/b;d[o+k]=v>=.94?255:Math.max(0,(v-.12)/.82*255)}}}
 x.putImageData(im,0,0);return c};
}
