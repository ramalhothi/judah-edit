// Limpeza de voz (DeepFilterNet3) e aprimoramento (eco, timbre, sibilância e nível).
import {DeepFilter} from './df.js';
const N=2048,H=512,M=N/2,cosT=new Float32Array(M),sinT=new Float32Array(M),rev=new Uint16Array(N),win=new Float32Array(N);
for(let i=0;i<M;i++){cosT[i]=Math.cos(2*Math.PI*i/N);sinT[i]=Math.sin(2*Math.PI*i/N)}
for(let i=0;i<N;i++){let r=0;for(let b=0;b<11;b++)if(i>>b&1)r|=1<<(10-b);rev[i]=r;win[i]=Math.sqrt(.5-.5*Math.cos(2*Math.PI*i/N))}
function fft(a,b){for(let i=0;i<N;i++){const j=rev[i];if(j>i){let t=a[i];a[i]=a[j];a[j]=t;t=b[i];b[i]=b[j];b[j]=t}}
 for(let s=2;s<=N;s*=2){const h=s/2,q=N/s;for(let i=0;i<N;i+=s)for(let k=0;k<h;k++){const c=cosT[k*q],d=-sinT[k*q],x=i+k,y=x+h,r=a[y]*c-b[y]*d,m=a[y]*d+b[y]*c;a[y]=a[x]-r;b[y]=b[x]-m;a[x]+=r;b[x]+=m}}}
const db=x=>10*Math.log10(x+1e-14),hz=48000/N,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

let engine=null;
async function getEngine(onP){if(engine)return engine;const TOTAL=34135648,parts=[];let got=0;
 for(const f of['voz-continua-1.wasm','voz-continua-2.wasm']){const r=await fetch(new URL(f,import.meta.url));if(!r.ok)throw Error('modelo '+r.status);const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onP(got/TOTAL)}}
 const all=new Uint8Array(got);let o=0;for(const p of parts){all.set(p,o);o+=p.length}
 const real=globalThis.fetch;globalThis.fetch=async()=>new Response(all,{headers:{'content-type':'application/wasm'}});
 try{await(await DeepFilter.create({wasmUrl:'https://modelo.invalid/df.wasm'})).destroy()}finally{globalThis.fetch=real}
 return engine=()=>DeepFilter.create()}

export async function clean(x,create,onP=()=>{}){const d=await create(),n=d.frameLength,D=1440,o=new Float32Array(x.length),f=new Float32Array(n);
 for(let i=0,j=0;i<x.length+D;i+=n,j++){f.fill(0);if(i<x.length)f.set(x.subarray(i,Math.min(x.length,i+n)));const y=d.process(f);for(let k=0;k<n;k++){const p=i+k-D;if(p>=0&&p<o.length)o[p]=y[k]}if(j%100==0)onP(i/x.length)}
 d.destroy();return protect(o,x)}

// Mantém um fio do som original: maior enquanto há fala (a voz o encobre), quase nada nas pausas. Evita buracos e liga-desliga.
export function protect(v,x){const h=480,n=Math.ceil(v.length/h)+1,e=new Float32Array(n);for(let j=0;j<n;j++){let s=0;for(let i=j*h,z=Math.min(v.length,i+h);i<z;i++)s+=v[i]*v[i];e[j]=s/h}
 const top=e.slice().sort()[Math.floor(n*.95)],on=new Float32Array(n);for(let j=0;j<n;j++)if(e[j]>top*4e-4&&e[j]>1e-7)for(let k=Math.max(0,j-20);k<Math.min(n,j+30);k++)on[k]=1;
 let r=0;const R=new Float32Array(n);for(let j=0;j<n;j++){r+=((on[j]?FLOOR:.012)-r)*(on[j]?.12:.05);R[j]=r}
 for(let i=0;i<v.length;i++){const p=i/h,j=p|0,w=p-j,g=R[j]*(1-w)+R[Math.min(n-1,j+1)]*w;v[i]+=g*(x[i]-v[i])}return v}
const FLOOR=.1;

// Espectro médio de fala usado como alvo do timbre (terços de oitava, dB), com leve presença.
const F3=[80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000];
const T3=[43.5,54.4,57.7,56.8,60.2,60.3,58.5,60.8,60.8,59.5,56.8,54,53.5,53,50.2,50.1,49,48,47,46.3,45.7,45.4,43.3,41.7];
export function enhance(den,onP=()=>{}){const len=den.length,F=Math.ceil((len+N)/H),A=new Float32Array(N),B=new Float32Array(N),P=new Float32Array(M+1);
 const load=j=>{const o=(j+1)*H-N;for(let i=0;i<N;i++){const p=o+i,k=p>=0&&p<len;A[i]=k?den[p]*win[i]:0;B[i]=0}fft(A,B);for(let k=0;k<=M;k++)P[k]=A[k]*A[k]+B[k]*B[k];return o};
 const band=F3.map(f=>[Math.max(1,Math.floor(f/1.122/hz)),Math.max(2,Math.ceil(f*1.122/hz))]);
 const E=new Float32Array(F);for(let j=0;j<F;j++){const o=(j+1)*H-N;let s=0;for(let i=0;i<N;i+=2){const p=o+i;if(p>=0&&p<len)s+=den[p]**2}E[j]=s/(N/2)}
 const srt=E.slice().sort(),top=srt[Math.floor(F*.95)],gate=Math.max(1e-7,top*.01);   // fala = até 20 dB abaixo do topo
 const L=new Float64Array(M+1);let n=0;for(let j=0;j<F;j+=2){if(E[j]<gate)continue;load(j);for(let k=0;k<=M;k++)L[k]+=P[k]/E[j];n++;if(j%400==0)onP(j/F*.3)}
 const eq=new Float32Array(M+1).fill(1);let sib=1;
 if(n>8){const m=band.map(([a,b])=>{let s=0;for(let k=a;k<b;k++)s+=L[k]/n;return db(s)}),ref=i=>i>=4&&i<=12,cnt=9;let off=0;m.forEach((v,i)=>{if(ref(i))off+=(T3[i]-v)/cnt});
  const mx=Math.max(...m);let g=m.map((v,i)=>v<mx-55?0:clamp((T3[i]-v-off)*.7,-7,7));g=g.map((v,i)=>(g[Math.max(0,i-1)]+2*v+g[Math.min(g.length-1,i+1)])/4);
  for(let k=0;k<=M;k++){const f=k*hz;let v;if(f<=F3[0])v=f<60?-24:g[0]-6*(1-(f-60)/20);else if(f>=16000)v=g.at(-1);else{let i=0;while(F3[i+1]<f)i++;const w=Math.log(f/F3[i])/Math.log(F3[i+1]/F3[i]);v=g[i]*(1-w)+g[i+1]*w}eq[k]=10**(v/20)}
  let a=0,b=0;for(let k=1;k<M;k++){const p=L[k]/n*eq[k]**2;if(k*hz>5000&&k*hz<10000)a+=p;b+=p}sib=a/b}
 // nível por quadro: segue a fala devagar e segura nas pausas
 const lv=new Float32Array(F);let env=0,cur=0;{const first=E.findIndex(e=>e>gate);env=first>=0?E[first]:1e-4;let s=0,c=0;for(const e of E)if(e>gate){s+=e;c++}if(c)env=s/c}
 for(let j=0;j<F;j++){if(E[j]>gate)env+=(E[j]-env)*.03;const want=clamp(-20-db(env),-12,14);cur=j?cur+(want-cur)*.05:want;lv[j]=10**(cur/20)}
 const oD=new Float32Array(len),DL=5,ring=Array.from({length:DL},()=>new Float32Array(M+1)),S=new Float32Array(M+1),G=new Float32Array(M+1),pg=new Float32Array(M+1).fill(1);
 const decay=Math.exp(-13.8/.5*(DL*H/48000));let ds=1;
 for(let j=0;j<F;j++){const o=load(j),R=ring[j%DL];let hi=0,al=0;
  for(let k=0;k<=M;k++){const late=R[k]*decay*1.6;S[k]=.55*S[k]+.45*P[k];R[k]=S[k];const w=Math.max(.3,1-late/(P[k]+1e-14));pg[k]=.5*pg[k]+.5*Math.sqrt(w);const e=P[k]*eq[k]**2;if(k*hz>5000&&k*hz<10000)hi+=e;al+=e}
  const over=db(hi/(al+1e-14))-db(sib)-7,want=over>0&&E[j]>gate*.3?10**(-Math.min(8,over*.7)/20):1;ds+=(want-ds)*(want<ds?.8:.3);
  for(let k=0;k<=M;k++){const f=k*hz;G[k]=pg[k]*eq[k]*lv[j]*(f>4500?(f<5500?1+(ds-1)*(f-4500)/1000:ds):1)}
  for(let k=0;k<=M;k++){A[k]*=G[k];B[k]*=G[k];if(k&&k<M){A[N-k]*=G[k];B[N-k]*=G[k]}}
  for(let i=0;i<N;i++)B[i]=-B[i];fft(A,B);for(let i=0;i<N;i++){const p=o+i;if(p>=0&&p<len){const s=win[i]/N/2;oD[p]+=A[i]*s}}
  if(j%200==0)onP(.3+j/F*.7)}
 return oD}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){let q=Promise.resolve();
 onmessage=e=>q=q.then(async()=>{const{id,x}=e.data,say=(step,p)=>postMessage({id,step,p});try{const c=await getEngine(p=>say('load',p));say('clean',0);const den=await clean(x,c,p=>say('clean',p));say('enh',0);const enh=enhance(den,p=>say('enh',p));postMessage({id,den,enh},[den.buffer,enh.buffer])}catch(err){postMessage({id,err:String(err&&err.message||err)})}})}
