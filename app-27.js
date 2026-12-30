import {inicia,pode,abreConta} from './conta-27.js';
// Judah Edit celular: um motor só para as duas abas. Todos os vídeos tocam mudos e o som sai pelo Web Audio,
// porque o iPhone só deixa vários vídeos tocarem juntos quando estão sem som próprio.
import {Input,BlobSource,ALL_FORMATS,CanvasSink,Output,Mp4OutputFormat,BufferTarget,CanvasSource,AudioBufferSource as ABS,Conversion,canEncodeVideo,canEncodeAudio} from './mediabunny.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),cp=o=>JSON.parse(JSON.stringify(o));
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const n in p)n=='class'?e.className=p[n]:n=='style'?e.style.cssText=p[n]:n.startsWith('aria')?e.setAttribute(n,p[n]):e[n]=p[n];e.append(...k.filter(x=>x!=null));return e};
const fmt=t=>{t=Math.max(0,t);return Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0')};
let nid=1;const novo=()=>'i'+(nid++);
let tMsg=0;const avisa=t=>{const m=$('msg');m.textContent=t;m.hidden=false;clearTimeout(tMsg);tMsg=setTimeout(()=>m.hidden=true,3800)};

// ---------- contagem anônima: soma quantos aparelhos chegaram em cada passo no dia, sem dizer quem ----------
function marca(passo){try{if(location.hostname!='app.luztrack.com.br'&&!window.__conta||/novo/.test(location.pathname)||localStorage.getItem('judah-naoconta'))return;const dia=new Date().toDateString();let m={};try{m=JSON.parse(localStorage.getItem('judah-passos')||'{}')}catch{}if(m.dia!=dia)m={dia,p:[]};if(m.p.includes(passo))return;m.p.push(passo);localStorage.setItem('judah-passos',JSON.stringify(m));
  const u=navigator.userAgent,origem=/Instagram/i.test(u)?'instagram':/TikTok|musical_ly|Bytedance/i.test(u)?'tiktok':'outro';fetch('https://xmtuqebvisoytkzuhsqc.supabase.co/functions/v1/judah-painel/conta',{method:'POST',mode:'no-cors',keepalive:true,headers:{'content-type':'text/plain'},body:JSON.stringify({passo,origem})}).catch(()=>{})}catch{}}

// ---------- mídias ----------
const SRC=new Map();
const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
let ac=null;
function audio(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();try{navigator.audioSession.type='playback'}catch{}}return ac}
const decodifica=b=>new Promise((ok,no)=>{const o=new OC(1,48000,48000),p=o.decodeAudioData(b,ok,no);p?.then?.(ok,no)});
// o som pode começar depois (ou antes) da imagem no arquivo: devolve essa diferença
function alinha(b,ini,fi){if(Math.abs(ini)<.004||Math.abs(b.duration-(fi-ini))>Math.abs(b.duration-fi))return b;const k=Math.round(ini*b.sampleRate),n=Math.max(1,b.length+k),o=audio().createBuffer(b.numberOfChannels,n,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);o.copyToChannel(k<0?d.subarray(-k):d,c,Math.max(0,k))}return o}
async function tiraSom(s){ // copia só a trilha de áudio para um arquivinho e decodifica
  if(s.k=='v')try{const inp=new Input({source:new BlobSource(s.file),formats:ALL_FORMATS});const ta=await inp.getPrimaryAudioTrack();if(!ta)return null;const ini=await ta.getFirstTimestamp(),fi=await ta.computeDuration();
    const alvo=new BufferTarget(),out=new Output({format:new Mp4OutputFormat(),target:alvo}),cv=await Conversion.init({input:inp,output:out,video:{discard:true}});cv.onProgress=p=>{s.prog=p};await cv.execute();return alinha(await decodifica(alvo.buffer),ini,fi)}catch(e){console.warn('som pela trilha',e)}
  try{return await decodifica(await s.file.arrayBuffer())}catch(e){console.warn('som pelo arquivo',e);return null}}
const espera=(e,ev,ms)=>new Promise(r=>{let f=0;const g=()=>{if(!f){f=1;e.removeEventListener(ev,g);r()}};e.addEventListener(ev,g);setTimeout(g,ms)});
// abre com nova tentativa: com outro vídeo sendo lido ao mesmo tempo, a primeira pode falhar
async function pronta(v){for(let k=0;k<3;k++){const t=performance.now();while(!v.videoWidth&&!v.error&&performance.now()-t<9000)await new Promise(r=>setTimeout(r,60));if(v.videoWidth)return;await new Promise(r=>setTimeout(r,400));v.load()}}
let fila=Promise.resolve(),filaSom=Promise.resolve();const somNaFila=f=>{const p=filaSom.then(f);filaSom=p.catch(()=>{});return p},naFila=f=>{const p=fila.then(async()=>{let q;do{q=filaSom;await q}while(q!==filaSom);return f()});fila=p.catch(()=>{});return p};
function criaVideo(s){const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';v.src=s.leve||s.url;v.s=s;$('cofre').append(v);
  v.onseeked=()=>{if(v.alvo!=null&&Math.abs(v.alvo-v.currentTime)>.02){const a=v.alvo;v.alvo=null;v.currentTime=a}else{v.alvo=null;if(!tocando)pinta()}};v.onloadeddata=()=>{if(!tocando)pinta()};
  if(v.requestVideoFrameCallback){const f=(_,m)=>{quadro=true;v.qm={m:m.mediaTime,e:m.expectedDisplayTime};v.requestVideoFrameCallback(f)};v.requestVideoFrameCallback(f)}return v}
// instante da imagem que está mesmo na tela (o currentTime pode estar na frente dela)
const posV=v=>{const q=v.qm,n=performance.now();return q&&!v.paused&&n-q.e<250&&Math.abs(q.m-v.currentTime)<1?q.m+Math.max(0,n-q.e)/1000*v.playbackRate:v.currentTime};
// lê o vídeo direto do arquivo; só vale se a primeira imagem realmente abrir
async function direto(s){if(!window.VideoDecoder)return false;try{return await Promise.race([(async()=>{const inp=new Input({source:new BlobSource(s.file),formats:ALL_FORMATS}),v=await inp.getPrimaryVideoTrack();if(!v||!await v.canDecode())return false;s.w=v.displayWidth;s.h=v.displayHeight;s.dur=await inp.computeDuration();const r=await new CanvasSink(v,menor(s.w,s.h)).getCanvas(Math.max(0,await v.getFirstTimestamp()));if(!r||!(s.dur>0))return false;s.mo=v;return true})(),new Promise(r=>setTimeout(()=>r(false),7000))])}catch(e){console.warn('direto',e);return false}}
async function importa(file){const k=/^image/.test(file.type)?'i':/^audio/.test(file.type)?'m':'v',s={id:'s'+(nid++),k,file,url:URL.createObjectURL(file),nome:file.name,dur:4,w:0,h:0,th:[]};
  if(k=='i'){const m=new Image();m.src=s.url;await espera(m,'load',6000);if(!m.naturalWidth)throw Error('não consegui abrir '+file.name);const e=Math.min(1,2160/Math.max(m.naturalWidth,m.naturalHeight)),c=el('canvas',{width:Math.round(m.naturalWidth*e),height:Math.round(m.naturalHeight*e)});c.getContext('2d').drawImage(m,0,0,c.width,c.height);s.img=c;s.w=c.width;s.h=c.height;s.dur=1e6;s.th=[c]}
  else if(k=='v'&&await direto(s)){}
  else if(k=='v'){const v=criaVideo(s);await pronta(v);if(!v.videoWidth)throw Error('este celular não abre o vídeo '+file.name);s.w=v.videoWidth;s.h=v.videoHeight;s.dur=v.duration;if(!(s.dur>0&&s.dur<1e6))s.dur=await new Input({source:new BlobSource(file),formats:ALL_FORMATS}).computeDuration();s.v0=v;
    // o iPhone só entrega a imagem depois de um primeiro play mudo
    await Promise.race([v.play().catch(()=>{}),new Promise(r=>setTimeout(r,900))]);v.pause();v.currentTime=.01}
  marca('videos');SRC.set(s.id,s);s.som=k=='i'?Promise.resolve(null):somNaFila(()=>tiraSom(s)).then(b=>{s.buf=b;if(k=='m'&&b)s.dur=b.duration;s.pronto=true;if(tocando&&!esperando)ligaSom();return b});
  if(k=='v'){s.fz=0;naFila(async()=>{if(!await leveza(s))await miniaturas(s)}).catch(e=>console.warn('miniaturas',e)).finally(()=>{s.fz=null;diz()});diz()};
  if(k=='m'){await s.som;if(!s.buf)throw Error('não consegui abrir o áudio '+file.name)}
  return s}
// ---------- cópia leve: a prévia usa um vídeo pequeno; a exportação continua usando o original ----------
let quadro=true,exportando=false;
const fraco=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4,LADO=fraco?540:720;
const diz=()=>{const q=[...SRC.values()].filter(s=>s.fz>0&&s.fz<1),m=$('leve');m.hidden=!q.length;if(q.length)m.textContent='Deixando o vídeo leve para tocar sem travar… '+Math.round(q.reduce((a,s)=>a+s.fz,0)/q.length*100)+'%. O vídeo final sai com a qualidade original.'};
let wl=null;const ocupado=()=>tocando&&!esperando||exportando||document.hidden;
setInterval(()=>{if(wl){const o=ocupado();if(o!==wl.o)wl.postMessage({pausa:wl.o=o})}},120);
async function leveza(s){const abreQ=async f=>{const t=await new Input({source:new BlobSource(f),formats:ALL_FORMATS}).getPrimaryVideoTrack();return t&&await t.canDecode()?t:null};if(!window.VideoDecoder||!window.VideoEncoder||!window.OffscreenCanvas)return false;
  if(s.dur>1200){s.mot=await abreQ(s.file).catch(()=>null);return false}
  for(let vez=0;vez<2;vez++){let trava=null,rel=0;try{trava=await navigator.wakeLock?.request('screen').catch(()=>null);s.fz=.001;const id=nid++;wl||=new Worker('./leve-25.js',{type:'module'});
      const r=await new Promise((ok,no)=>{let v=performance.now();rel=setInterval(()=>{if(document.hidden)v=performance.now();if(performance.now()-v>25000)no(Error('parou'))},1000);wl.onerror=e=>no(Error(e.message||'não abriu'));wl.onmessage=({data:d})=>{if(d.id!=id)return;v=performance.now();if(d.ths?.length){s.tn=d.n;if(!s.novas){s.novas=1;s.th=[]}s.th.push(...d.ths);tiras(1)}if(d.p){s.fz=d.p;diz()}if(d.erro)no(Error(d.erro));else if(d.buf||d.leve||d.nao)ok(d)};wl.postMessage({id,file:s.file,dur:s.dur,lado:LADO})});
      if(r.nao){s.mot=await abreQ(s.file).catch(()=>null);return false}if(r.leve){s.mot=await abreQ(s.file);return false}
      const b=new Blob([r.buf],{type:'video/mp4'});s.leve=URL.createObjectURL(b);s.mot=await abreQ(b);if(s.mo){QUADROS.clear();if(!tocando)pinta();return true}const v=criaVideo(s);await pronta(v);if(!v.videoWidth){v.remove();URL.revokeObjectURL(s.leve);s.leve=null;return true}s.v1=v;troca();return true}
    catch(e){console.warn('cópia leve',e);wl?.terminate();wl=null;s.novas=0;s.th=[]}finally{clearInterval(rel);trava?.release?.().catch(()=>{})}}
  s.mot=await abreQ(s.file).catch(()=>null);return false}
// troca o original pela cópia só com tudo parado, e só depois que a cópia já mostra a imagem certa
let trocando=null;
function troca(){return trocando||=(async()=>{for(const s of SRC.values()){const v=s.v1;if(!v||tocando)continue;const velhos=[...$('cofre').querySelectorAll('video')].filter(x=>x!==v&&x.s===s),em=[...POOL].filter(([,x])=>x.s===s);
    await Promise.race([v.play().catch(()=>{}),new Promise(r=>setTimeout(r,900))]);v.pause();const t=em[0]?.[1].currentTime??.01;v.currentTime=Math.min(t,(v.duration||1e9)-.04);if(v.seeking)await espera(v,'seeked',1500);if(tocando)continue;
    em.forEach(([k],n)=>n?POOL.delete(k):POOL.set(k,v));s.v0=v;s.v1=null;for(const x of velhos){x.onseeked=x.onloadeddata=null;x.pause();x.removeAttribute('src');x.load();x.remove()}sincroniza(P().T);pinta()}})().finally(()=>trocando=null)}
async function miniaturas(s){const n=clamp(Math.ceil(s.dur),4,60),ts=[...Array(n)].map((_,i)=>Math.min(s.dur-.05,(i+.5)*s.dur/n));s.tn=n;
  try{const inp=new Input({source:new BlobSource(s.file),formats:ALL_FORMATS}),vt=await inp.getPrimaryVideoTrack();if(!window.VideoDecoder||!await vt.canDecode())throw 0;let i=0;for await(const r of new CanvasSink(vt,{height:88}).canvasesAtTimestamps(ts)){if(r)s.th[i]=r.canvas;if(++i%6==0||i==n)tiras(1)}}
  catch{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=s.url;$('cofre').append(v);await espera(v,'loadeddata',6000);for(let i=0;i<n;i++){v.currentTime=ts[i];await espera(v,'seeked',1500);const c=el('canvas',{height:88,width:Math.max(8,Math.round(88*s.w/s.h))});c.getContext('2d').drawImage(v,0,0,c.width,88);s.th[i]=c;if(i%4==3||i==n-1)tiras(1)}v.remove()}}

// ---------- projeto ----------
const L0={br:0,co:0,sa:0,ca:0,so:0,re:0,ni:0,vi:0,de:0,pb:0};
const FILTROS={Original:{},Vívido:{co:14,sa:34,br:3},Quente:{ca:38,sa:10,vi:10},Frio:{ca:-38,co:6,vi:10},Cinema:{co:22,sa:-14,ca:12,vi:34,so:-10},Suave:{co:-14,de:16,br:5,ca:8},Praia:{ca:14,sa:22,re:-14,so:16},Noite:{br:-10,ca:-22,co:18,vi:40},Retrô:{de:30,sa:-24,ca:24,vi:26},'P&B':{pb:100,co:16},'P&B forte':{pb:100,co:44,vi:34}};
const FMT={'9:16':[1080,1920],'4:5':[1080,1350],'1:1':[1080,1080],'16:9':[1920,1080]};
const FONTES=['Montserrat','Anton','Bebas Neue','Poppins','Playfair Display'],CORES=[['#ffffff','#000000'],['#000000','#ffffff'],['#ff6f55','#ffffff'],['#ffd9ae','#2a0d12'],['#1d9bf0','#ffffff'],['#19c37d','#06281b'],['#ffe45c','#2a0d12'],['#a53c7c','#ffffff']];
const E={it:[],f:'9:16',bg:'#000000',T:0,sel:null,todas:false,mexeu:false,p:60};
const R={frase:'DIGITE SEU TEXTO AQUI 😱',cor:'#ffffff',txt:'#000000',tam:60,alt:201,fonte:'Montserrat',up:true,tema:'',it:'URGENTE',cena:'faixa',sT:0,sB:0,vT:100,vB:100,duck:45,nr:false,en:false,T:0,top:null,bot:null};
let modo='react',tocando=false;
const base=(k,o)=>({id:novo(),k,l:0,s:0,d:3,a:0,sp:1,vol:1,duck:0,mudo:false,fi:0,fo:0,x:0,y:0,w:1080,h:1920,ox:.5,oy:.5,zm:1,cabe:false,rot:0,flip:false,op:1,raio:0,look:{...L0},ent:'',sai:'',voz:'',...o});
const texto=o=>base('t',{x:80,y:1300,w:920,h:160,tx:'Seu texto aqui',fonte:'Montserrat',tam:72,cor:'#ffffff',fundo:'#000000',est:'contorno',up:false,...o});
const fim=i=>i.s+i.d,som=i=>i.k=='m'||i.k=='v',vis=i=>i.k!='m',dentro=(i,T)=>T>=i.s-1e-6&&T<fim(i)-1e-6;
function doReact(){const H=1920,W=1080,s=[],tt=R.tema&&TEMAS[R.tema].tp,a=!tt||tt=='faixa'?R.alt:0,t=R.top,b=R.bot;let D=Math.min(t?t.dur-R.sT:1e9,b?b.dur-R.sB:1e9);if(D>1e8)D=5;D=Math.max(.5,D);
  const hT=a?Math.round((H-a)*.4206):960,v=(R.en?'en':R.nr?'nr':''),A=R.cena=='faixa'?{t:[0,0,W,hT],b:[0,hT+a,W,H-hT-a],f:[0,hT,W,a]}:R.cena=='dividida'?{t:[0,0,W,H/2],b:[0,H/2,W,H/2]}:{t:[W*.05,W*.12,W*.42,W*.54],b:[0,0,W,H]},q=([x,y,w,h])=>({x,y,w,h});
  if(b)s.push(base('v',{id:'rb',vol:R.vB/100,duck:R.duck,src:b.id,l:0,d:D,a:R.sB,...q(A.b)}));if(t)s.push(base('v',{id:'rt',src:t.id,l:1,d:D,a:R.sT,vol:R.vT/100,voz:v,raio:R.cena=='canto'?44:0,...q(A.t)}));
  s.push(texto({id:'rf',l:2,d:D,tx:R.frase,fonte:R.fonte,tam:R.tam,up:R.up,cor:R.txt,fundo:R.cor,...(R.tema?{est:'tema',tema:R.tema,it:R.it,x:0,w:W,h:a||300,y:(R.cena=='faixa'?hT+a/2:R.cena=='dividida'?H/2:H*.83)-(a||300)/2}:A.f?{est:'faixa',...q(A.f)}:{est:'caixa',x:60,w:960,h:200,y:R.cena=='dividida'?H/2-100:H*.84})}));return s}
let cacheR=null;const lista=()=>modo=='react'?(cacheR||=doReact()):E.it,P=()=>modo=='react'?R:E,total=(L=lista())=>L.reduce((m,i)=>Math.max(m,fim(i)),0),dims=()=>FMT[modo=='react'?'9:16':E.f];

// ---------- cor (WebGL próprio: o Safari não aceita filtro no canvas) ----------
class Cor{constructor(){this.c=document.createElement('canvas');this.e=document.createElement('canvas');const g=this.g=this.c.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true});if(!g)return;
  const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o},p=this.p=g.createProgram();
  g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
  g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float br,co,sa,ca,so,re,ni,vi,de,pb;
  void main(){vec4 q=texture2D(t,v);vec3 c=q.rgb;if(ni!=0.){vec3 m=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25;c+=(c-m)*ni*2.2;}
  c*=exp2(br*1.2);float y=dot(c,vec3(.2126,.7152,.0722));c+=so*.35*pow(1.-clamp(y,0.,1.),3.)*(c+.12);c+=re*.35*pow(clamp(y,0.,1.),2.)*c;c=(c-.45)*(1.+co*.9)+.45;c*=vec3(1.+ca*.22,1.+ca*.03,1.-ca*.24);
  y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,max(0.,1.+sa));c=mix(c,vec3(y),pb);c=mix(c,c*.72+.17,de);float r=distance(v,vec2(.5))*1.414;c*=1.-vi*.9*smoothstep(.35,1.05,r);gl_FragColor=vec4(clamp(c,0.,1.),q.a);}`));
  g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(p,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);g.bindTexture(g.TEXTURE_2D,g.createTexture());for(const[k,x]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,x);this.u={}}
 faz(img,sx,sy,sw,sh,w,h,K){const g=this.g;if(!g)return null;w=clamp(Math.round(w),2,2048);h=clamp(Math.round(h),2,2048);const e=this.e;if(e.width!=w||e.height!=h){e.width=w;e.height=h}if(this.c.width!=w||this.c.height!=h){this.c.width=w;this.c.height=h}const x=e.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(img,sx,sy,sw,sh,0,0,w,h);g.viewport(0,0,w,h);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,e);const U=n=>this.u[n]??=g.getUniformLocation(this.p,n);g.uniform2f(U('px'),1/w,1/h);for(const k in L0)g.uniform1f(U(k),(K[k]||0)/100);g.drawArrays(g.TRIANGLES,0,3);return this.c}}
const cor=new Cor(),temCor=K=>Object.values(K).some(Boolean);

// ---------- desenho (o mesmo na prévia e na exportação) ----------
const pq=document.createElement('canvas');pq.width=27;pq.height=48;
function ritmo(i,T){const t=T-i.s,r=fim(i)-T,q=Math.min(.45,i.d/2),o={a:1,dx:0,dy:0,e:1};const f=(n,p)=>{p=clamp(p,0,1);const z=1-(1-p)**3;if(n=='some')o.a*=p;if(n=='esq'){o.dx-=(1-z)*1.1;o.a*=Math.min(1,p*3)}if(n=='dir'){o.dx+=(1-z)*1.1;o.a*=Math.min(1,p*3)}if(n=='cima'){o.dy-=(1-z)*.6;o.a*=p}if(n=='zoom'){o.e*=.3+.7*z;o.a*=Math.min(1,p*2)}if(n=='pulo'){o.e*=p<1?1+Math.sin(p*Math.PI)*.22-(1-p)**2:1;o.a*=Math.min(1,p*3)}};f(i.ent,t/q);f(i.sai,r/q);return o}
function linhas(c,t,w){const o=[];for(const par of t.split('\n')){let l='';for(const p of par.split(/\s+/)){const n=l?l+' '+p:p;if(l&&c.measureText(n).width>w){o.push(l);l=p}else l=n}o.push(l)}return o}
const fonteDe=(i,z)=>`${/Anton|Bebas/.test(i.fonte)?400:800} ${z}px "${i.fonte}",Montserrat,"Apple Color Emoji",sans-serif`;
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
const TEMAS={'Faixa branca':{tp:'faixa',f:'Montserrat',w:500,s:74,c:'#000000',bg:'#ffffff',al:'c',mx:86},'Faixa preta':{tp:'faixa',f:'Montserrat',w:600,s:74,c:'#ffffff',bg:'#0d0d0d',al:'c',mx:86},'Manchete':{tp:'faixa',f:'Anton',w:400,s:92,c:'#111111',bg:'#ffd93b',al:'c',mx:90,up:1},'Degradê':{tp:'faixa',f:'Poppins',w:700,s:68,c:'#ffffff',bg:'#ff6f55',bg2:'#a53c7c',al:'c',mx:86},'Citação':{tp:'linhas',f:'Montserrat',w:800,s:54,c:'#111111',bg:'#ffffff',al:'e',mx:80,up:1,ic:'aspas',ib:'#e2574c',ii:'#ffffff'},'Citação escura':{tp:'linhas',f:'Montserrat',w:800,s:54,c:'#ffffff',bg:'#141414',al:'e',mx:80,up:1,ic:'aspas',ib:'#ffd93b',ii:'#141414'},'Marca-texto':{tp:'linhas',f:'Poppins',w:700,s:60,c:'#141414',bg:'#ffe45c',al:'c',mx:84,ra:14},'Notícia':{tp:'caixa',f:'Montserrat',w:800,s:58,c:'#111111',bg:'#ffffff',al:'e',mx:78,ic:'texto',it:'URGENTE',ib:'#d3232f',ii:'#ffffff',up:1},'Cartão':{tp:'caixa',f:'Montserrat',w:600,s:62,c:'#111111',bg:'#ffffff',al:'c',mx:74,ra:42,sh:1},'Contorno':{tp:'livre',f:'Montserrat',w:900,s:84,c:'#ffffff',st:'#000000',al:'c',mx:88,up:1},'Sombra':{tp:'livre',f:'Playfair Display',w:700,s:88,c:'#ffffff',al:'c',mx:84,sh:1}};
const temaDe=i=>{const T=TEMAS[i.tema]||TEMAS['Faixa branca'],o={...T,f:i.fonte,up:i.up,c:i.cor};if(T.tp!='livre'){o.bg=i.fundo;if(i.fundo!=T.bg)delete o.bg2}if(i.it!=null&&T.it)o.it=i.it;return o};
const temaEm=(o,n)=>{const T=TEMAS[n];return Object.assign(o,{tema:n,est:'tema',fonte:T.f,up:!!T.up,cor:T.c,fundo:T.bg||'#000000'})};
const fT=(T,s,w)=>`${w||T.w} ${s}px "${T.f}",Montserrat,"Apple Color Emoji",sans-serif`,MED=new Map();
function aspas(c,x,y,h,cor){c.fillStyle=cor;for(const d of[0,h*.62]){c.beginPath();c.arc(x+d+h*.24,y+h*.72,h*.25,0,7);c.fill();c.beginPath();c.moveTo(x+d-h*.01,y+h*.74);c.quadraticCurveTo(x+d-h*.03,y+h*.2,x+d+h*.42,y+h*.08);c.lineTo(x+d+h*.46,y+h*.24);c.quadraticCurveTo(x+d+h*.24,y+h*.32,x+d+h*.24,y+h*.52);c.closePath();c.fill()}}
// desenha a frase com o tema, centrada em 0,0; devolve a altura ocupada
function letreiro(c,tx,T,larg,s,alt){tx=T.up?tx.toLocaleUpperCase('pt-BR'):tx;const max=larg*(T.mx||86)/100,lp=T.tp=='linhas'||T.f=='Anton'||T.f=='Bebas Neue'?1.14:1.08,S=c.getTransform().a,esp=z=>{if('letterSpacing'in c)c.letterSpacing=T.f=='Montserrat'?(-z*.012).toFixed(2)+'px':'0px'},ky=[tx,T.f,T.w,larg,s,alt,T.tp,T.mx,FV].join('|');let m=MED.get(ky);
  if(!m){let z=s,L;for(;;z-=2){c.font=fT(T,z);esp(z);L=linhas(c,tx,max);if(z<20||(!alt||L.length*z*lp<=alt*.88)&&L.every(l=>c.measureText(l).width<=max*1.05))break}m={z,L,w:L.map(l=>c.measureText(l).width)};if(MED.size>60)MED.clear();MED.set(ky,m)}
  const L=m.L,w=m.w;s=m.z;c.font=fT(T,s);esp(s);const mw=Math.max(...w,s),H=L.length*s*lp,px=s*(T.tp=='caixa'?.5:T.tp=='linhas'?.24:0),py=s*(T.tp=='caixa'?.34:0),ih=T.ic?s*1.18:0,ig=T.ic?s*(T.tp=='caixa'?-.02:.32):0,x0=-mw/2,y0=-H/2+(alt?0:(ih+ig)/2),X=k=>T.al=='e'?x0:-w[k]/2,ra=(T.ra||0)*s/60,cx=(x,y,a,b,cor)=>{c.fillStyle=cor;rr(c,x,y,a,b,ra);c.fill()},luz=(cor,b,y)=>{c.shadowColor=cor;c.shadowBlur=s*b*S;c.shadowOffsetY=s*y*S};c.textAlign='left';c.textBaseline='alphabetic';c.lineJoin='round';
  if(T.tp=='caixa'){if(T.sh)luz('#0008',.5,.12);cx(x0-px,y0-py,mw+px*2,H+py*2,T.bg);c.shadowColor='transparent'}
  if(T.ic&&(T.ic=='aspas'||T.it)){const b=y0-py-ig-ih,xi=x0-px;if(T.ic=='aspas'){const a=s*2.1;cx(xi,b,a,ih,T.ib);aspas(c,xi+a/2-s*.42,b+ih*.2,s*.74,T.ii)}else{c.save();c.font=fT(T,s*.62,T.f=='Montserrat'?800:0);const a=c.measureText(T.it).width+s*.6;cx(xi,b,a,ih,T.ib);c.fillStyle=T.ii;c.fillText(T.it,xi+s*.3,b+ih*.5+s*.22);c.restore()}}
  L.forEach((l,k)=>{if(!l)return;const x=X(k),y=y0+k*s*lp,b=y+s*lp/2+s*.36;if(T.tp=='linhas')cx(x-px,y,w[k]+px*2,s*lp-s*(ra?.06:.05),T.bg);if(T.tp=='livre'&&T.sh)luz('#000c',.25,.05);if(T.st){c.strokeStyle=T.st;c.lineWidth=s*.2;c.strokeText(l,x,b)}c.fillStyle=T.c;c.fillText(l,x,b-(T.tp=='linhas'?s*.025:0));c.shadowColor='transparent'});if('letterSpacing'in c)c.letterSpacing='0px';return H+py*2+ih+ig}
let FV=0;
function comTema(c,i){const T=temaDe(i),f=T.tp=='faixa';if(f){let q=T.bg;if(T.bg2){q=c.createLinearGradient(-i.w/2,-i.h/2,i.w/2,i.h/2);q.addColorStop(0,T.bg);q.addColorStop(1,T.bg2)}c.fillStyle=q;c.fillRect(-i.w/2,-i.h/2,i.w,i.h)}const h=letreiro(c,i.tx,T,i.w,T.s*i.tam/60,f?i.h:0);if(!f&&Math.abs(h-i.h)>.5){i.y+=(i.h-h)/2;i.h=h}}
function escreve(c,i){if(i.est=='tema')return comTema(c,i);const t=i.up?i.tx.toLocaleUpperCase('pt-BR'):i.tx;let z=i.tam,L;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';for(;;){c.font=fonteDe(i,z);L=linhas(c,t,i.w*.93);if(i.est!='faixa'||z<16||L.length*z*1.08<i.h*.94&&L.every(l=>c.measureText(l).width<=i.w*.95))break;z*=.94}
  const lh=z*(i.est=='faixa'?1.08:1.2);if(i.est!='faixa')i.h=Math.round(L.length*lh+z*.3);else{c.fillStyle=i.fundo;c.fillRect(-i.w/2,-i.h/2,i.w,i.h)}
  if(i.est=='caixa')L.forEach((l,k)=>{if(!l)return;const w=c.measureText(l).width+z*.7,y=(k-(L.length-1)/2)*lh;c.fillStyle=i.fundo;rr(c,-w/2,y-lh/2-1,w,lh+2,z*.2);c.fill()});
  L.forEach((l,k)=>{const y=(k-(L.length-1)/2)*lh+z*.04;if(i.est=='contorno'){c.strokeStyle='rgba(0,0,0,.85)';c.lineWidth=z*.16;c.strokeText(l,0,y)}c.fillStyle=i.cor;c.fillText(l,0,y)})}
function desenha(c,L,T,W,H,k,pega){c.setTransform(k,0,0,k,0,0);c.globalAlpha=1;const bg=modo=='react'?'#000':E.bg;c.fillStyle=bg=='blur'?'#000':bg;c.fillRect(0,0,W,H);
  const at=L.filter(i=>vis(i)&&dentro(i,T)).sort((a,b)=>a.l-b.l);
  if(bg=='blur'){const i=at.find(i=>i.k!='t'),q=i&&pega(i,T);if(q){const x=pq.getContext('2d'),e=Math.max(27/q[1],48/q[2]);x.drawImage(q[0],(27-q[1]*e)/2,(48-q[2]*e)/2,q[1]*e,q[2]*e);c.globalAlpha=.75;c.imageSmoothingQuality='high';c.drawImage(pq,0,0,W,H);c.globalAlpha=1}}
  for(const i of at){const m=ritmo(i,T);c.save();c.globalAlpha=clamp(i.op*m.a,0,1);c.translate(i.x+i.w/2+m.dx*W,i.y+i.h/2+m.dy*H);c.scale(m.e,m.e);
    if(i.k=='t')escreve(c,i);else{const q=pega(i,T);if(q){c.save();rr(c,-i.w/2,-i.h/2,i.w,i.h,i.raio);c.clip();const vira=i.rot%180!=0,fw=vira?q[2]:q[1],fh=vira?q[1]:q[2],e=(i.cabe?Math.min(i.w/fw,i.h/fh):Math.max(i.w/fw,i.h/fh))*i.zm,dw=fw*e,dh=fh*e;c.translate((.5-i.ox)*(dw-i.w),(.5-i.oy)*(dh-i.h));if(i.flip)c.scale(-1,1);c.rotate(i.rot*Math.PI/180);const w=q[1]*e,h=q[2]*e,g=temCor(i.look)&&cor.faz(q[0],0,0,q[1],q[2],w*k,h*k,i.look);c.drawImage(g||q[0],-w/2,-h/2,w,h);c.restore()}}
    c.restore()}}

// ---------- reprodução ----------
const POOL=new Map();let relog=0,T0=0,TI=0,nos=[],raf=0;
const srcT=(i,T)=>i.cong?i.a:i.a+(T-i.s)*i.sp;
function par(L){const n={},o=new Map();for(const i of [...L].filter(i=>i.k=='v').sort((a,b)=>a.s-b.s)){const k=i.src+'|'+i.l;n[k]=(n[k]||0)+1;o.set(i.id,k+'|'+n[k]%2)}return o}
let pares=new Map();
function videoDe(i){const k=pares.get(i.id)||i.src;let v=POOL.get(k);if(!v){const s=SRC.get(i.src);v=!s.v0||[...POOL.values()].includes(s.v0)?criaVideo(s):s.v0;POOL.set(k,v)}return v}
function busca(v,t){const m=(v.duration||1e9)-.04;t=clamp(t,0,m);if(v.seeking)v.alvo=t;else if(Math.abs(v.currentTime-t)>.012)v.currentTime=t}
// ---------- leitor de quadros: o som é o relógio e cada vídeo entrega o quadro daquele instante ----------
const LEI=new Map(),QUADROS=new Map();
// parado: busca só a imagem daquele instante, sem depender do vídeo ter tocado antes
const menor=(w,h)=>{const m=Math.min(w,h);return m>LADO*1.05?{width:Math.round(w*LADO/m/2)*2}:{}};
function quadroDe(i,T){const s=SRC.get(i.src),q=clamp(srcT(i,T),0,Math.max(0,s.dur-.03));let f=QUADROS.get(i.id);if(!f||f.s!=s.id)QUADROS.set(i.id,f={s:s.id,c:null,t:-9});if(Math.abs(f.t-q)>.012&&f.quer!==q){f.quer=q;if(!f.indo){f.indo=true;(async()=>{while(f.quer!=null&&!tocando){const x=f.quer;try{const r=await new CanvasSink(s.mot||s.mo,menor(s.w,s.h)).getCanvas(x);if(r)f.c=r.canvas}catch(e){console.warn('quadro',e)}f.t=x;if(f.quer===x)f.quer=null;if(!tocando&&QUADROS.get(i.id)===f)pinta()}f.indo=false;f.quer=null})()}}return f.c}
let modoQ=false;const est={q:0,re:0,at:[]};
const podeQ=L=>L.every(i=>i.k!='v'||SRC.get(i.src)?.mot);
function leitor(i,q,tela){const s=SRC.get(i.src),r={f:[],at:null,tela,fim:false,ok:true,t0:performance.now()};(async()=>{const it=new CanvasSink(s.mot,{poolSize:7}).canvases(Math.max(0,q));try{while(r.ok){if(r.f.length>=4){await new Promise(k=>r.vai=k);continue}const n=await it.next();if(!r.ok)break;if(n.done){r.fim=true;break}r.f.push(n.value)}}catch(e){r.fim=true;console.warn('leitor',e)}finally{it.return?.()?.catch?.(()=>{})}})();return r}
const larga=r=>{r.ok=false;r.vai?.()};
function bomba(T){const usa=new Set();for(const i of lista()){if(i.k!='v')continue;const d=dentro(i,T);if(!d&&!(i.s>T&&i.s-T<1))continue;usa.add(i.id);const q=d?srcT(i,T):i.a;let r=LEI.get(i.id);if(!r)LEI.set(i.id,r=leitor(i,q));if(!d)continue;
    while(r.f.length&&(!r.at||r.f[0].timestamp<=q+.004)){r.at=r.f.shift();quadro=true;est.q++}r.vai?.();
    if(r.at&&!esperando){const a=q-r.at.timestamp-r.at.duration;est.at.push(+Math.max(0,a).toFixed(3));if((a>1&&!r.fim||q<r.at.timestamp-.3)&&performance.now()-r.t0>900){larga(r);est.re++;LEI.set(i.id,leitor(i,q+.15*i.sp,r.at))}}}
  for(const[k,r]of LEI)if(!usa.has(k)){larga(r);LEI.delete(k)}}
async function arrancaQ(vez){esperando=true;modoQ=true;const de=P().T,t=performance.now(),vale=()=>tocando&&vez==vezes;est.q=est.re=0;est.at=[];do{bomba(de);await new Promise(r=>requestAnimationFrame(r))}while(vale()&&performance.now()-t<6000&&[...LEI.values()].some(r=>r.f.length<3&&!r.fim));
  if(!vale())return;esperando=false;ligaSom(true);raf=requestAnimationFrame(passo)}
function fechaQ(){if(!modoQ)return;modoQ=false;const L=lista();for(const[k,r]of LEI){const a=r.at||r.tela,i=L.find(x=>x.id==k);if(a&&i)QUADROS.set(k,{s:i.src,c:a.canvas,t:srcT(i,P().T)});larga(r)}LEI.clear()}
const pegaVivo=(i,T)=>{const s=SRC.get(i.src);if(!s)return null;if(s.img)return[s.img,s.w,s.h];if(modoQ){const r=LEI.get(i.id),a=r&&(r.at||r.tela);return a?[a.canvas,a.canvas.width,a.canvas.height]:null}if(s.mo&&!tocando){const c=quadroDe(i,T);return c?[c,c.width,c.height]:null}const v=videoDe(i);if(v.readyState>=2){v.ok=1;return[v,v.videoWidth,v.videoHeight]}return null};
// ajusta devagar: mudar a velocidade a cada quadro engasga o vídeo no iPhone
function acerta(v,i,q){if(v.seeking||v.readyState<2)return;const n=performance.now();if(v.cl!=i.id){v.cl=i.id;v.dm=null;v.tc=n;if(v.playbackRate!=i.sp)v.playbackRate=i.sp}if(esperando)return;const ct=v.currentTime,velha=ct===v.lc&&!(v.qm&&n-v.qm.e<250);v.lc=ct;if(velha)return;const d=q-posV(v);v.dm=v.dm==null?d:v.dm*.88+d*.12;if(n-v.tc<400)return;v.tc=n;
  if(Math.abs(v.dm)>.45){v.currentTime=clamp(q+.12,0,(v.duration||1e9)-.04);v.dm=null;return}const r=Math.abs(v.dm)<.03?i.sp:clamp(Math.round(i.sp*(1+clamp(v.dm*.5,-.12,.12))*100)/100,.25,4);if(Math.abs(v.playbackRate-r)>.004)v.playbackRate=r}
const naTela=()=>lista().filter(i=>i.k=='v'&&!i.cong&&dentro(i,P().T)).map(i=>[videoDe(i),i]);
let esperando=false,tTrava=0,falhas=0;
// espera a imagem andar de verdade e só então solta o som, no mesmo ponto dela
function arranca(vez){const c=audio(),c0=c.currentTime,L=naTela(),t=performance.now(),de=P().T;if(!L.length){esperando=false;ligaSom();raf=requestAnimationFrame(passo);return}esperando=true;let p0=null,t1=t,solto=0;mede();
  const ve=()=>{if(!tocando||vez!=vezes)return;const n=performance.now();
    if(!p0){if(c.currentTime<c0+.04&&n-t<3500){raf=requestAnimationFrame(ve);return}mede();if(atraso()>.12){if(!solto){solto=1;for(const[v,i]of L){v.pause();const q=srcT(i,de);if(Math.abs(v.currentTime-q)>.02)v.currentTime=q}ligaSom(true);t1=n}if(c.currentTime-relog<atraso()-.09){raf=requestAnimationFrame(ve);return}esperando=false;for(const[v]of L)v.dm=null;tTrava=n;falhas=0;raf=requestAnimationFrame(passo);return}t1=n;p0=L.map(([v,i])=>{const q=srcT(i,de);if(Math.abs(v.currentTime-q)>.12)v.currentTime=q;v.qm=null;return q});sincroniza(de);raf=requestAnimationFrame(ve);return}
    const anda=L.every(([v],k)=>!v.seeking&&!v.paused&&v.currentTime>p0[k]+.02&&posV(v)>p0[k]+.02);if(!anda&&n-t1<2500){raf=requestAnimationFrame(ve);return}
    esperando=false;if(anda)P().T=clamp(Math.min(...L.map(([v,i])=>i.s+(posV(v)-i.a)/i.sp))+.05,de,total());for(const[v]of L)v.dm=null;tTrava=performance.now();falhas=0;ligaSom();raf=requestAnimationFrame(passo)};ve()}
// se a imagem insistir em ficar fora, é o som que se encaixa nela
function confere(T){const n=performance.now();if(n-tTrava<900)return false;tTrava=n;const d=naTela().map(([v])=>v.dm).filter(x=>x!=null);if(!d.length)return false;const m=d.reduce((a,b)=>a+b,0)/d.length;if(Math.abs(m)<.1){falhas=0;return false}if(++falhas<2)return false;falhas=0;P().T=clamp(T-m,0,total());for(const[v]of naTela())v.dm=null;ligaSom();return true}
function sincroniza(T){const usa=new Set();for(const i of lista()){if(i.k!='v'||SRC.get(i.src).mo&&!tocando)continue;const v=videoDe(i);if(dentro(i,T)){usa.add(v);const q=srcT(i,T);if(tocando&&!i.cong){if(v.paused&&!v.ini){v.ini=1;v.play().catch(()=>{}).finally(()=>v.ini=0)}acerta(v,i,q)}else{if(!v.paused)v.pause();busca(v,q)}}}
  for(const i of lista())if(i.k=='v'&&!dentro(i,T)&&!(SRC.get(i.src).mo&&!tocando)){const v=videoDe(i);if(usa.has(v))continue;if(!v.paused)v.pause();if(tocando&&i.s>T&&i.s-T<1.2){usa.add(v);busca(v,i.a)}}}
const EST=new Map();
function estica(x,sp){const N=1536,H=768,n=Math.floor(x.length/sp),o=new Float32Array(n+N);let last=0;for(let p=0;p<n;p+=H){let a=Math.round(p*sp),b=a;if(p){let bs=-1e9;for(let q=Math.max(0,a-480);q<=a+480;q+=6){let s=0;for(let i=0;i<H;i+=8)s+=(x[q+i]||0)*(x[last+H+i]||0);if(s>bs){bs=s;b=q}}}for(let i=0;i<N;i++)o[p+i]+=(x[b+i]||0)*(p||i>H?.5-.5*Math.cos(2*Math.PI*i/N):1);last=b}return o.subarray(0,n)}
function trecho(i){const s=SRC.get(i.src),B=i.voz=='en'?s.enh||s.buf:i.voz=='nr'?s.den||s.buf:s.buf;if(!B||i.cong)return null;if(i.sp==1)return{b:B,o:i.a};
  const k=[i.src,i.voz&&!!s.den,i.a.toFixed(3),i.d.toFixed(3),i.sp].join();let b=EST.get(k);if(!b){const a=Math.floor(i.a*48000),n=Math.ceil(i.d*i.sp*48000);b=audio().createBuffer(B.numberOfChannels,Math.max(1,Math.ceil(i.d*48000)),48000);for(let c=0;c<B.numberOfChannels;c++)b.copyToChannel(estica(B.getChannelData(c).subarray(a,a+n),i.sp).subarray(0,b.length),c);if(EST.size>30)EST.clear();EST.set(k,b)}return{b,o:0}}
// onde a pessoa fala: volume a cada 10 ms, separado do barulho de fundo
function falasDe(s){const B=s.den||s.buf;if(!B)return[];if(s.falB===B)return s.fal;const d=B.getChannelData(0),N=Math.floor(d.length/480),p=new Float32Array(N);for(let i=0;i<N;i++){let m=0;for(let j=i*480,f=j+480;j<f;j+=3)m+=d[j]*d[j];p[i]=Math.sqrt(m/160)}
  const o=[...p].sort((a,b)=>a-b),top=o[Math.floor(N*.97)]||0,chao=o[Math.floor(N*.15)]||0,lim=Math.max(.0025,top*(s.den?.05:.12),s.den?0:Math.min(chao*2.5,top*.5)),r=[];for(let i=0;i<N;i++)if(p[i]>lim){const l=r.at(-1);if(l&&i-l[1]<60)l[1]=i;else r.push([i,i])}
  s.falB=B;return s.fal=r.filter(([a,b])=>b-a>=10).map(([a,b])=>[a/100,(b+1)/100])}
function vozes(L){const r=[];for(const i of L)if(i.k=='v'&&!i.duck&&!i.mudo&&i.vol&&!i.cong)for(const[a,b]of falasDe(SRC.get(i.src))){const x=Math.max(i.s,i.s+(a-i.a)/i.sp),y=Math.min(fim(i),i.s+(b-i.a)/i.sp);if(y-x>.05)r.push([x,y])}r.sort((a,b)=>a[0]-b[0]);const o=[];for(const[x,y]of r){const l=o.at(-1);if(l&&x-l[1]<.7)l[1]=Math.max(l[1],y);else o.push([x,y])}return o}
function abaixa(g,F,q,de,t0){const lo=10**(-24*q/100/20);g.setValueAtTime(F.some(([a,b])=>a<=de&&b>de)?lo:1,t0);for(const[a,b]of F){if(b<=de)continue;const A=t0+Math.max(0,a-.18-de),B=Math.max(t0+b-de,A+.19);if(a>de){g.setValueAtTime(1,A);g.linearRampToValueAtTime(lo,A+Math.min(.18,Math.max(.02,a-de)))}g.setValueAtTime(lo,B);g.linearRampToValueAtTime(1,B+.45)}}
function montaSom(ctx,L,de,t0){const o=[],falas=L.some(i=>i.duck>0)?vozes(L):[],lim=ctx.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=2;lim.ratio.value=16;lim.attack.value=.002;lim.release.value=.12;lim.connect(ctx.destination);
  for(const i of L){if(!som(i)||i.mudo||!i.vol||fim(i)<=de)continue;const q=trecho(i);if(!q)continue;const ja=Math.max(0,de-i.s),n=ctx.createBufferSource(),g=ctx.createGain(),w=t0+Math.max(0,i.s-de),r=i.d-ja,at=x=>i.vol*Math.min(1,i.fi?x/i.fi:1,i.fo?(i.d-x)/i.fo:1);n.buffer=q.b;n.connect(g);if(i.duck>0&&falas.length){const b=ctx.createGain();abaixa(b.gain,falas,i.duck,de,t0);g.connect(b);b.connect(lim)}else g.connect(lim);
    g.gain.setValueAtTime(Math.max(0,at(ja)),w);if(i.fi>ja)g.gain.linearRampToValueAtTime(i.vol,w+i.fi-ja);if(i.fo){const c=Math.max(ja,i.d-i.fo);g.gain.setValueAtTime(Math.max(0,at(c)),w+c-ja);g.gain.linearRampToValueAtTime(0,w+r)}
    n.start(w,q.o+ja,Math.max(.01,r));o.push(n)}return[...o,{stop(){lim.disconnect()}}]}
const calaSom=()=>{for(const n of nos)try{n.stop()}catch{}nos=[]};
let adj=0;try{adj=clamp(+localStorage.getItem('judah-som')||0,-.3,.8)}catch{}
let latA=0;const mede=()=>{const c=audio(),x=c.outputLatency;latA=x>0&&x<1?x:c.baseLatency>0&&c.baseLatency<.2?c.baseLatency:0},atraso=()=>clamp(latA+adj,-.3,1.2);
// ini: o som sai na frente e a imagem espera por ele; senão o som entra já adiantado para bater com a imagem
function ligaSom(ini){calaSom();const c=audio();T0=Math.max(0,P().T+(ini===true?0:atraso()));relog=c.currentTime+.05;TI=P().T;nos=montaSom(c,lista(),T0,relog)}
function toca(){if(tocando)return para();const L=lista();if(!L.length||modo=='react'&&!R.top&&!R.bot)return;const c=audio();if(c.state!='running')c.resume();acorda(c);if(P().T>=total()-.05)P().T=0;pares=par(L);
  // dentro do toque: libera todos os vídeos no iPhone
  for(const i of L)if(i.k=='v'&&!SRC.get(i.src).mo){const v=videoDe(i);if(!v.livre){v.livre=1;v.play().then(()=>{if(!tocando||esperando)v.pause()}).catch(()=>{v.livre=0})}}
  tocando=true;esperando=true;const vez=++vezes;bot();prepara(L,c,vez)}
// nada anda na tela até o som de todos os vídeos estar pronto
let vezes=0;
// som quase nulo e contínuo: mantém o alto-falante ou o fone acordado desde o primeiro toque
function acorda(c){if(c.mudo)return;const b=c.createBuffer(1,48000,48000),d=b.getChannelData(0),n=c.createBufferSource();for(let i=0;i<48000;i++)d[i]=(Math.random()-.5)*2e-5;n.buffer=b;n.loop=true;n.connect(c.destination);n.start();c.mudo=n}
for(const e of['touchend','mouseup'])addEventListener(e,()=>{const c=audio();if(c.state!='running')c.resume().catch(()=>{});acorda(c)},{capture:true,passive:true});
async function prepara(L,c,vez){const S=[...new Set(L.filter(i=>som(i)&&!i.mudo).map(i=>SRC.get(i.src)))].filter(s=>s&&!s.k.includes('i')),vale=()=>tocando&&vez==vezes,m=$('msg');let mostrou=false;
  const V=[...new Set(L.filter(i=>i.k=='v').map(i=>SRC.get(i.src)))],X=[...new Set([...S,...V])];while(vale()&&(S.some(s=>!s.pronto)||V.some(s=>s.fz!=null))){const p=X.reduce((a,s)=>a+(s.pronto?.15:(s.prog||0)*.15)+(s.k!='v'||s.fz==null?.85:s.fz*.85),0)/X.length;clearTimeout(tMsg);m.textContent='Preparando os vídeos… '+Math.round(p*100)+'%. Já toca sozinho.';m.hidden=false;mostrou=true;await new Promise(r=>setTimeout(r,120))}
  if(mostrou)m.hidden=true;if(!vale())return;if(c.state!='running')await Promise.race([c.resume(),new Promise(r=>setTimeout(r,800))]).catch(()=>{});if(vale())(podeQ(lista())?arrancaQ:arranca)(vez)}
let parado=0,ultC=0,ultP=0;
function passo(ts){if(!tocando)return;const c=audio();let T=Math.max(TI,T0+Math.max(0,c.currentTime-relog)-atraso());if(c.currentTime==ultC){if(++parado>30){relog-=1/60*1;T=Math.max(TI,T0+Math.max(0,c.currentTime-relog)-atraso())}}else parado=0;ultC=c.currentTime;
  if(T>=total()){P().T=total();para();return}P().T=T;if(modoQ)bomba(T);else{sincroniza(T);if(confere(T))T=P().T}const n=performance.now(),dt=n-ultP;if(dt>=20&&(quadro||dt>30)){quadro=false;ultP=n;pinta();segue()}raf=requestAnimationFrame(passo)}
function para(){if(!tocando)return;tocando=false;cancelAnimationFrame(raf);calaSom();fechaQ();esperando=false;for(const v of POOL.values()){if(!v.paused)v.pause();v.cl=null}bot();vai(P().T);if([...SRC.values()].some(s=>s.v1))troca()}
function vai(T){P().T=clamp(T,0,total());pares=par(lista());sincroniza(P().T);pinta();relogio()}
let g=$('cv').getContext('2d'),vendo=null;
function pinta(){if(tocando&&esperando)return;const[W,H]=dims(),k=LADO/Math.min(W,H),c=$('cv');if(c.width!=W*k||c.height!=H*k){c.width=W*k;c.height=H*k}const L=lista(),t=total(L);let T=vendo??P().T;if(T>=t)T=Math.max(0,t-.001);
  const tem=modo=='react'?R.top||R.bot:L.length;$('empty').hidden=!!tem;$('empty').querySelector('p').textContent=modo=='react'?'Escolha a reação e o vídeo de baixo. A frase aparece na faixa, no meio.':'Toque em Vídeo, aqui embaixo, para começar.';
  desenha(g,L,T,W,H,k,pegaVivo);
  if(modo=='adv'&&!tocando){const i=sel();if(i&&vis(i)&&dentro(i,T)){g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;const u=W/360;g.strokeStyle='#ff6f55';g.lineWidth=2.4*u;g.strokeRect(i.x+u,i.y+u,i.w-2*u,i.h-2*u);const[hx,hy]=canto(i);g.beginPath();g.arc(hx,hy,9*u,0,7);g.fillStyle='#ff6f55';g.fill();g.strokeStyle='#fff';g.lineWidth=2*u;g.stroke()}}
  $('exp').disabled=modo=='react'?!(R.top&&R.bot):!L.length}
const canto=i=>{const[W,H]=dims(),m=W/360*11;return[clamp(i.x+i.w,m,W-m),clamp(i.y+i.h,m,H-m)]};
function relogio(){$('tempo').textContent=fmt(P().T);$('dura').textContent=fmt(total());$('linhaR').value=total()?P().T/total()*1000:0}
function bot(){const s=tocando?'M7 5h4v14H7zM14 5h4v14h-4z':'M7 4.5v15l12-7.5z';for(const b of['play','tPlay']){$(b).querySelector('path').setAttribute('d',s);$(b).setAttribute('aria-label',tocando?'Pausar':'Tocar')}}

// ---------- linha do tempo ----------
const sel=()=>E.it.find(i=>i.id==E.sel),ALT={v:52,i:52,t:34,m:36};
let filas=[];
function arruma(){const vs=[...new Set(E.it.filter(vis).map(i=>i.l))].sort((a,b)=>a-b),ms=[...new Set(E.it.filter(i=>!vis(i)).map(i=>i.l))].sort((a,b)=>b-a);for(const i of E.it)i.l=vis(i)?vs.indexOf(i.l):-1-ms.indexOf(i.l);filas=[...vs.keys()].reverse().concat(ms.map((_,k)=>-1-k))}
function monta(){arruma();pares=par(E.it);const tl=$('tl'),y=tl.scrollTop,pad=tl.clientWidth/2,tt=total(E.it),X=el('div',{id:'dentro'});X.style.setProperty('--p',E.p);X.style.setProperty('--t',tt);X.style.setProperty('--m',pad+'px');X.append(el('div',{id:'regua'}));
  for(const l of filas){const its=E.it.filter(i=>i.l==l),f=el('div',{class:'fila'});f.dataset.l=l;f.style.height=Math.max(...its.map(i=>ALT[i.k]))+'px';
    for(const i of its){const s=SRC.get(i.src),b=el('div',{class:'peca k'+i.k+(i.id==E.sel?' sel':''),tabIndex:0});b.dataset.id=i.id;b.style.setProperty('--s',i.s);b.style.setProperty('--d',i.d);
      if(i.k=='v'||i.k=='i')b.append(el('canvas',{class:'tira'}));if(i.k=='m')b.append(el('canvas',{class:'onda'}));
      b.append(el('span',{class:'nm',textContent:i.k=='t'?(i.est=='faixa'?'Faixa: ':'')+i.tx.replace(/\n/g,' '):(i.cong?'Congelado ':'')+(i.mudo&&som(i)?'Sem som · ':'')+(i.sp!=1?i.sp+'× · ':'')+i.d.toFixed(1)+'s'}));
      b.onclick=()=>{if(b.arr){b.arr=0;return}escolhe(E.sel==i.id?null:i.id)};pega(b,i);
      if(i.id==E.sel)for(const p of['e','d']){const h=el('div',{class:'alca '+p});puxa(h,b,i,p);b.append(h)}f.append(b)}X.append(f)}
  tl.replaceChildren(X);tl.scrollTop=y;tl.scrollLeft=E.T*E.p;regua();tiras(1);$('desf').disabled=!passado.length;$('refa').disabled=!futuro.length;$('agulha').hidden=!E.it.length;relogio()}
function regua(){const r=$('regua');if(!r)return;const ps=[.1,.2,.5,1,2,5,10,30,60].find(x=>x*E.p>=56)||60,tl=$('tl'),a=Math.max(0,Math.floor((tl.scrollLeft-tl.clientWidth)/E.p/ps)),n=Math.ceil(tl.clientWidth*3/E.p/ps),o=[];for(let k=a;k<=a+n&&k*ps<=total(E.it)+ps;k++){const s=el('span',{textContent:ps<1?(k*ps).toFixed(1):Math.floor(k*ps/60)+':'+String(Math.round(k*ps%60)).padStart(2,'0')});s.style.setProperty('--s',k*ps);o.push(s)}r.replaceChildren(...o)}
let tirX=-1e9;
function tiras(ja){const tl=$('tl'),vw=tl.clientWidth;if(!vw)return;if(!ja&&Math.abs(tl.scrollLeft-tirX)<vw*.6)return;tirX=tl.scrollLeft;const A=tirX-vw*1.6,B=tirX+vw*1.6,dpr=Math.min(2,devicePixelRatio||1);
  for(const b of tl.querySelectorAll('.peca')){const i=E.it.find(x=>x.id==b.dataset.id),c=b.querySelector('canvas');if(!i||!c)continue;const x0=i.s*E.p,w=i.d*E.p,a=clamp(A-x0,0,w),z=clamp(B-x0,0,w),cw=z-a,h=ALT[i.k]-4;if(cw<=0){c.width=0;continue}c.style.left=a+'px';c.style.width=cw+'px';c.width=Math.round(cw*dpr);c.height=h*dpr;const q=c.getContext('2d');q.scale(dpr,dpr);const s=SRC.get(i.src);
    if(i.k=='m'){const B2=s.buf;if(!B2)continue;const d=B2.getChannelData(0);q.fillStyle='#8fe3bd';for(let x=0;x<cw;x+=3){const p=Math.floor((i.a+(a+x)/E.p*i.sp)*48000),n=Math.max(1,Math.floor(3/E.p*i.sp*48000)),st=Math.max(1,Math.floor(n/24));let m=0;for(let j=0;j<n;j+=st)m=Math.max(m,Math.abs(d[p+j]||0));const v=Math.max(1,m*i.vol*h*.9);q.fillRect(x,(h-v)/2,2,v)}continue}
    if(!s?.th.length)continue;const tw=Math.max(14,h*s.w/s.h);for(let k=Math.floor(a/tw);k*tw<z;k++){const t=i.cong?i.a:i.a+(k+.5)*tw/E.p*i.sp,n=s.img?0:clamp(Math.floor(t/s.dur*s.tn),0,s.tn-1),m=s.th[n]||s.th.find(Boolean);if(m)q.drawImage(m,k*tw-a,0,tw+.5,h)}}}
function segue(){if(modo=='adv'&&!document.body.classList.contains('cheia')){const tl=$('tl');tl.scrollLeft=E.T*E.p;tiras()}relogio()}
let rS=0;
$('tl').addEventListener('scroll',()=>{if(tocando||modo!='adv'||zoomando)return;const tl=$('tl');if(Math.abs(tl.scrollLeft-E.T*E.p)<1.5)return;E.T=clamp(tl.scrollLeft/E.p,0,total());cancelAnimationFrame(rS);rS=requestAnimationFrame(()=>{sincroniza(E.T);pinta();relogio();tiras();regua()})},{passive:true});
for(const e of['touchstart','mousedown','wheel'])$('tl').addEventListener(e,()=>{if(tocando)para()},{passive:true});
// pinça para aproximar
let zoomando=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
function zoom(p){E.p=clamp(p,6,900);const X=$('dentro');if(X)X.style.setProperty('--p',E.p);$('tl').scrollLeft=E.T*E.p;regua();tiras(1)}
$('tl').addEventListener('touchstart',e=>{if(e.touches.length==2){zoomando={d:dist(e.touches),p:E.p};soltaTudo?.()}},{passive:true,capture:true});
$('tl').addEventListener('touchmove',e=>{if(zoomando&&e.touches.length==2){e.preventDefault();e.stopPropagation();zoom(zoomando.p*dist(e.touches)/zoomando.d)}},{passive:false,capture:true});
for(const n of['touchend','touchcancel'])$('tl').addEventListener(n,e=>{if(zoomando&&e.touches.length<2)setTimeout(()=>zoomando=null,60)},{capture:true});
$('mais').onclick=()=>zoom(E.p*1.6);$('menos').onclick=()=>zoom(E.p/1.6);
let soltaTudo=null;
// arrasto com dedo ou mouse; segura=ms até "agarrar"
function gesto(n,segura,{ini,move,fim}){let x0,y0,on=false,ok=false,tm=0;const larga=()=>{clearTimeout(tm);on=false;ok=false;soltaTudo=null},arma=()=>{ok=true;ini?.()};
  const go=(x,y,ev)=>{if(!on)return;if(!ok){if(Math.hypot(x-x0,y-y0)>8)larga();return}ev?.cancelable&&ev.preventDefault();move(x-x0,y-y0,x,y)};
  n.addEventListener('touchstart',e=>{if(e.touches.length>1)return larga();e.stopPropagation();if(tocando)para();x0=e.touches[0].clientX;y0=e.touches[0].clientY;on=true;soltaTudo=()=>{const f=ok;larga();if(f)fim(true)};if(segura)tm=setTimeout(()=>on&&arma(),segura);else{e.cancelable&&e.preventDefault();arma()}},{passive:false});
  n.addEventListener('touchmove',e=>go(e.touches[0].clientX,e.touches[0].clientY,e),{passive:false});
  n.addEventListener('touchend',e=>{const f=ok;larga();if(f){e.cancelable&&e.preventDefault();fim()}});n.addEventListener('touchcancel',()=>{const f=ok;larga();if(f)fim()});
  n.addEventListener('mousedown',e=>{if(e.button)return;e.stopPropagation();if(tocando)para();x0=e.clientX;y0=e.clientY;let f=false;const m=q=>{if(!f&&Math.hypot(q.clientX-x0,q.clientY-y0)>4){f=true;ini?.()}if(f)move(q.clientX-x0,q.clientY-y0,q.clientX,q.clientY)},u=()=>{removeEventListener('mousemove',m);removeEventListener('mouseup',u);if(f)fim()};addEventListener('mousemove',m);addEventListener('mouseup',u)});
  n.addEventListener('contextmenu',e=>e.preventDefault())}
const ima=(t,id)=>{let b=t,m=9/E.p;for(const p of[0,E.T,...E.it.filter(i=>i.id!=id).flatMap(i=>[i.s,fim(i)])])if(Math.abs(p-t)<m){m=Math.abs(p-t);b=p}return b};
function pega(b,i){let s0,dy;gesto(b,260,{ini(){s0=i.s;dy=0;b.classList.add('solto');navigator.vibrate?.(12)},move(dx,y){dy=y;let s=Math.max(0,s0+dx/E.p);const a=ima(s,i.id),z=ima(s+i.d,i.id)-i.d;s=Math.max(0,Math.abs(a-s)<=Math.abs(z-s)&&a!=s?a:z!=s?z:a);i.ns=s;b.style.setProperty('--s',s);b.style.transform=`translateY(${y}px) scale(1.03)`},
  fim(){b.arr=1;setTimeout(()=>b.arr=0,80);if(i.ns==null){b.classList.remove('solto');escolhe(i.id);return}const s=i.ns;delete i.ns;const r=[...$('tl').querySelectorAll('.fila')],bx=b.parentElement.getBoundingClientRect(),yc=bx.top+bx.height/2+dy,al=r.find(f=>{const q=f.getBoundingClientRect();return yc>=q.top-2&&yc<=q.bottom+3});let l=al?+al.dataset.l:vis(i)?(yc<bx.top?1e4:-.5):-1e4;if(vis(i)!=(l>-1))l=vis(i)?-.5:-1;i.s=s;poe(i,l);E.sel=i.id;fez()}})}
const bate=(i,l)=>E.it.filter(q=>q!==i&&q.l==l&&q.s<fim(i)-1e-3&&fim(q)>i.s+1e-3);
function poe(i,l){const ant=i.l;const h=bate(i,l);if(!h.length){i.l=l;return}
  if(l==ant){const f=E.it.filter(q=>q.l==l&&q!==i).sort((a,b)=>a.s-b.s),t0=Math.min(...f.map(q=>q.s)),junto=f.reduce((s,q)=>s+q.d,0)+i.d>=Math.max(...f.map(fim))-t0-.05;if(junto){const c=i.s+i.d/2,k=f.findIndex(q=>c<q.s+q.d/2),o=k<0?[...f,i]:[...f.slice(0,k),i,...f.slice(k)];let t=t0;for(const q of o){q.s=t;t+=q.d}return}}
  i.l=l+(vis(i)?.5:-.5)}
function puxa(h,b,i,p){let q,mx;gesto(h,0,{ini(){q=cp(i);const s=SRC.get(i.src);mx=i.k=='t'||i.k=='i'||i.cong?1e5:s.dur;b.classList.add('puxa')},move(dx){let D=dx/E.p;if(p=='e'){const an=Math.max(0,...E.it.filter(o=>o!==i&&o.l==i.l&&fim(o)<=q.s+.01).map(fim)),mn=mx>9e4?-q.s:-q.a/q.sp;D=clamp(ima(q.s+D,i.id)-q.s,Math.max(mn,an-q.s),q.d-.1);i.s=q.s+D;i.d=q.d-D;if(mx<9e4)i.a=q.a+D*q.sp;vendo=i.s+.001}else{i.d=clamp(ima(q.s+q.d+D,i.id)-q.s,.1,mx>9e4?1e5:(mx-q.a)/q.sp);vendo=fim(i)-.02}
    b.style.setProperty('--s',i.s);b.style.setProperty('--d',i.d);b.querySelector('.nm').textContent=i.d.toFixed(1)+'s';sincroniza(vendo);pinta()},
  fim(){vendo=null;b.arr=1;setTimeout(()=>b.arr=0,80);if(p=='d'){const e=fim(i),nx=E.it.filter(o=>o!==i&&o.l==i.l&&o.s>=q.s+q.d-.01).sort((a,b)=>a.s-b.s)[0];if(nx&&nx.s<e){const m=e-nx.s;for(const o of E.it)if(o!==i&&o.l==i.l&&o.s>=q.s+q.d-.01)o.s+=m}}fez()}})}
function escolhe(id){E.sel=id;fechaFolha();monta();ferramentas();pinta()}
$('tl').addEventListener('click',e=>{if(!e.target.closest('.peca')&&E.sel)escolhe(null)});

// ---------- histórico ----------
let passado=[],futuro=[],atual='';const foto=()=>JSON.stringify({it:E.it,f:E.f,bg:E.bg});
function fez(){E.mexeu=true;const f=foto();if(f!=atual){if(atual)passado.push(atual);if(passado.length>80)passado.shift();atual=f;futuro=[]}pos()}
function pos(){E.T=clamp(E.T,0,total(E.it));monta();ferramentas();vai(E.T)}
function volta(de,pra){if(!de.length)return;pra.push(atual);atual=de.pop();Object.assign(E,JSON.parse(atual));if(!sel())E.sel=null;fechaFolha();pos()}
$('desf').onclick=()=>volta(passado,futuro);$('refa').onclick=()=>volta(futuro,passado);

// ---------- edição ----------
function parte(i,T){if(T<=i.s+.04||T>=fim(i)-.04)return null;const n=cp(i);n.id=novo();n.s=T;n.d=fim(i)-T;if(!i.cong&&i.k!='t'&&i.k!='i')n.a=i.a+(T-i.s)*i.sp;i.d=T-i.s;i.sai='';i.fo=0;n.ent='';n.fi=0;E.it.push(n);return n}
function divide(){const s=sel(),al=E.todas||!s?E.it.filter(i=>dentro(i,E.T)):[s],n=al.map(i=>parte(i,E.T)).filter(Boolean);if(!n.length)return avisa('Leve a linha até o meio do trecho e toque em Dividir.');E.sel=s?(n.find(x=>x.l==s.l)||n[0]).id:null;fez()}
function tira(a,b,junta){const s=sel(),al=E.todas?[...E.it]:[s],D=b-a;for(const i of al){parte(i,a)}for(const i of E.todas?[...E.it]:E.it.filter(q=>q.l==s.l))parte(i,b);const ok=i=>E.todas||i.l==s.l;E.it=E.it.filter(i=>!(ok(i)&&i.s>=a-1e-3&&fim(i)<=b+1e-3));if(junta)for(const i of E.it)if(ok(i)&&i.s>=b-1e-3)i.s-=D;E.sel=null;if(junta&&E.T>a)E.T=Math.max(a,E.T-Math.min(D,E.T-a));fez()}
function apaga(junta){const i=sel();if(i)tira(i.s,fim(i),junta)}
function lado(antes){const i=sel();if(!i||!dentro(i,E.T))return avisa('Leve a linha até dentro deste trecho.');const id=i.id;antes?tira(i.s,E.T,true):tira(E.T,fim(i),true);if(E.it.some(q=>q.id==id))E.sel=id;pos()}
function junta(){const i=sel(),f=E.it.filter(q=>q.l==i.l).sort((a,b)=>a.s-b.s);let t=f[0].s;for(const q of f){q.s=t;t+=q.d}fez()}
function duplica(){const i=sel(),n=cp(i);n.id=novo();n.s=fim(i);for(const q of E.it)if(q.l==i.l&&q.s>=n.s-1e-3)q.s+=n.d;E.it.push(n);E.sel=n.id;fez()}
function congela(){const i=sel();if(!i||i.k!='v'||!dentro(i,E.T))return avisa('Pare a linha no quadro que quer congelar.');const T=E.T,a=srcT(i,T),n=cp(i);parte(i,T);for(const q of E.it)if(q.l==i.l&&q.s>=T-1e-3)q.s+=2;Object.assign(n,{id:novo(),s:T,d:2,a,cong:true,sp:1,ent:'',sai:''});E.it.push(n);E.sel=n.id;fez()}
function tiraAudio(){const i=sel(),n=cp(i);Object.assign(n,{id:novo(),k:'m',l:-1e3});i.mudo=true;E.it.push(n);E.sel=n.id;fez()}
function camada(d){const i=sel();const l=[...new Set(E.it.filter(vis).map(q=>q.l))].sort((a,b)=>a-b),k=l.indexOf(i.l)+d;if(k<0||k>=l.length)return avisa(d>0?'Já está na frente de tudo.':'Já está atrás de tudo.');const o=l[k],m=i.l;for(const q of E.it)if(q.l==o)q.l=m;else if(q.l==m)q.l=o;fez()}
let onde='fim';
$('arq').onchange=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){avisa('Abrindo '+f.name+'…');try{const s=await importa(f),[W,H]=dims(),d=s.k=='i'?4:s.dur;let i;
    if(onde=='troca'&&sel()){i=sel();i.src=s.id;i.k=s.k;i.a=0;if(s.k!='i')i.d=Math.min(i.d,s.dur/i.sp);i.voz=''}
    else if(s.k=='m'){i=base('m',{src:s.id,l:-1e3,s:E.T,d});E.it.push(i)}
    else if(onde=='cima'){const w=W*.56,h=w*s.h/s.w,e=Math.min(1,H*.6/h);i=base(s.k,{src:s.id,l:1e3,s:E.T,d,w:w*e,h:h*e,x:(W-w*e)/2,y:(H-h*e)/2,raio:0});E.it.push(i)}
    else{const l0=E.it.filter(vis).reduce((m,q)=>Math.min(m,q.l),1e9);i=base(s.k,{src:s.id,l:l0==1e9?0:l0,s:l0==1e9?0:Math.max(...E.it.filter(q=>q.l==l0).map(fim)),d,w:W,h:H});E.it.push(i)}
    E.sel=i.id;if(onde=='fim'&&s.k!='m')E.T=i.s;fez();$('msg').hidden=true}catch(x){avisa(x.message||'Não consegui abrir esse arquivo.')}}};
const abre=(o,t)=>{onde=o;$('arq').accept=t;$('arq').multiple=o=='fim';$('arq').click()};
function novoTexto(fx){const[W,H]=dims(),i=texto(fx?{est:'faixa',cor:'#000000',fundo:'#ffffff',x:0,w:W,h:200,y:H*.42,tam:62,up:true,tx:'Sua frase aqui'}:{x:W*.07,w:W*.86,y:H*.68});i.l=1e3;i.s=E.T>=total()-.3?Math.max(0,E.T-3):E.T;i.d=fx?Math.max(3,total()-i.s):3;E.it.push(i);E.sel=i.id;fez();folha('texto')}

// ---------- barra de ferramentas ----------
const IC={video:'M4 6h11v12H4zM15 10l5-3v10l-5-3',cima:'M4 4h12v9H4zM9 10h11v10H9z',texto:'M5 6h14M12 6v13',faixa:'M3 9h18v6H3zM7 12h10',som:'M9 18a2.5 2.5 0 1 1-2-2.4V5l11-2v11.5a2.5 2.5 0 1 1-2-2.4V6',formato:'M7 3h10v18H7z',fundo:'M4 4h16v16H4zM4 15l5-5 4 4 3-3 4 4',div:'M12 3v18M4 7h5v10H4M20 7h-5v10h5',ca:'M12 3v18M15 7h5v10h-5M4 9l5 6M9 9l-5 6',cd:'M12 3v18M9 7H4v10h5M15 9l5 6M20 9l-5 6',lixo:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',juntar:'M4 7h6v10H4zM14 7h6v10h-6zM10 12h4',pos:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3',vol:'M4 10v4h4l5 4V6l-5 4zM16 9a4 4 0 0 1 0 6',voz:'M9 4h6v9H9zM6 11a6 6 0 0 0 12 0M12 17v4',vel:'M4 16a8 8 0 1 1 16 0M12 16l4-5',aj:'M4 8h9M17 8h3M15 6v4M4 16h3M11 16h9M9 14v4',fil:'M8 9a4 4 0 1 0 8 0 4 4 0 0 0-8 0M4 15a4 4 0 1 0 8 0 4 4 0 0 0-8 0M12 15a4 4 0 1 0 8 0 4 4 0 0 0-8 0',anim:'M5 12h10M11 7l5 5-5 5M20 5v14',op:'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16',gira:'M19 12a7 7 0 1 1-2-5M17 3v4h-4',esp:'M12 3v18M9 7L4 17h5M15 7l5 10h-5',dup:'M8 8h11v11H8zM5 15V5h10',cong:'M12 3v18M4 7l16 10M20 7L4 17',ext:'M5 5h8v8H5zM16 10v8M16 18a2 2 0 1 1-1-2',troca:'M5 9h13l-3-3M19 15H6l3 3',sobe:'M12 19V6M7 11l5-5 5 5',desce:'M12 5v13M7 13l5 5 5-5',ed:'M4 20l4-1L19 8l-3-3L5 16z',react:'M5 4h14v7H5zM5 14h14v6H5z'};
const svg=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.append(p);return s};
function ferramentas(){const i=sel(),b=(ic,t,f)=>el('button',{onclick:f},svg(IC[ic]),el('span',{textContent:t})),F=(ic,t,n)=>b(ic,t,()=>folha(n)),o=[];
  if(!i)o.push(b('video','Vídeo',()=>abre('fim','video/*,image/*')),b('cima','Pôr por cima',()=>abre('cima','video/*,image/*')),b('texto','Texto',()=>novoTexto()),b('faixa','Faixa',()=>novoTexto(1)),b('som','Áudio',()=>abre('som','audio/*')),...(E.it.length?[b('div','Dividir',divide)]:[]),F('formato','Formato','formato'),F('fundo','Fundo','fundo'),F('vol','Acertar som','sinc'),...(R.top||R.bot?[b('react','Trazer do React',()=>semeia(1))]:[]));
  else{const v=i.k=='v',vi=v||i.k=='i';if(i.k=='t')o.push(F('ed','Editar texto','texto'));o.push(b('div','Dividir',divide),b('ca','Tirar antes',()=>lado(1)),b('cd','Tirar depois',()=>lado(0)),b('lixo','Apagar',()=>apaga(0)),b('juntar','Apagar e juntar',()=>apaga(1)));
    if(vis(i))o.push(F('pos','Posição','pos'));if(som(i))o.push(F('vol','Volume','vol'),F('voz','Voz','voz'),F('vel','Velocidade','vel'));if(vi)o.push(F('fil','Filtros','fil'),F('aj','Ajustes','aj'));if(vis(i))o.push(F('anim','Animação','anim'),F('op','Opacidade','op'));
    if(vi)o.push(b('gira','Girar',()=>{i.rot=(i.rot+90)%360;fez()}),b('esp','Espelhar',()=>{i.flip=!i.flip;fez()}));o.push(b('dup','Duplicar',duplica),b('juntar','Fechar buracos',junta));if(v)o.push(b('cong','Congelar',congela),b('ext','Separar som',tiraAudio));if(vi)o.push(b('troca','Trocar',()=>abre('troca','video/*,image/*')));if(vis(i))o.push(b('sobe','Para frente',()=>camada(1)),b('desce','Para trás',()=>camada(-1)))}
  const x=$('barra').dataset.s==(i?.id||'')?$('barra').scrollLeft:0;$('barra').dataset.s=i?.id||'';$('barra').replaceChildren(...o);$('barra').scrollLeft=x;$('todas').setAttribute('aria-pressed',E.todas);$('todas').textContent=E.todas?'Cortar: todas':'Cortar: só esta'}
$('todas').onclick=()=>{E.todas=!E.todas;ferramentas();avisa(E.todas?'Dividir e apagar agora valem para todos os vídeos juntos.':'Dividir e apagar valem só para o trecho escolhido.')};
const fechaFolha=()=>{$('folha').hidden=true;aberta=''};let aberta='';
function reg(n,g,s,a,b,st=1,u=''){const o=el('output',{textContent:g()+u}),r=el('input',{type:'range',min:a,max:b,step:st,value:g(),'aria-label':n});r.oninput=()=>{s(+r.value);o.textContent=r.value+u;pinta()};r.onchange=()=>fez();return el('label',{class:'reg'},el('span',{textContent:n}),r,o)}
const fichas=(l,on,f)=>el('div',{class:'fichas'},...l.map(([n,v])=>el('button',{textContent:n,'aria-pressed':on(v),onclick(){f(v);fez();folha(aberta)}})));
const bolas=(cs,at,f)=>el('div',{class:'bolas'},...cs.map(c=>el('button',{style:'background:'+c,'aria-label':'Cor '+c,'aria-pressed':c==at,onclick(){f(c);fez();folha(aberta)}})));
const TIT={texto:'Texto',pos:'Posição',vol:'Volume',voz:'Voz com IA',vel:'Velocidade',fil:'Filtros',aj:'Ajustes',anim:'Animação',op:'Opacidade',formato:'Formato do vídeo',fundo:'Fundo',sinc:'Acertar o som'};
function folha(n){const i=sel();if(!i&&!['formato','fundo','sinc'].includes(n))return fechaFolha();aberta=n;const o=[],[W,H]=dims(),dica=t=>el('p',{class:'dica',textContent:t});
  if(n=='texto'){const t=el('textarea',{rows:2,value:i.tx,'aria-label':'Texto'});t.oninput=()=>{i.tx=t.value;pinta()};t.onchange=()=>fez();o.push(t,el('h4',{textContent:'Modelos prontos'}),fichas(Object.keys(TEMAS).map(k=>[k,k]),v=>i.est=='tema'&&i.tema==v,v=>{temaEm(i,v);if(TEMAS[v].tp=='faixa'){i.x=0;i.w=W;i.h=Math.max(180,Math.min(i.h,300))}if(TEMAS[v].it&&i.it==null)i.it='URGENTE'}),fichas([['Contorno','contorno'],['Caixa','caixa'],['Faixa','faixa'],['Limpo','limpo']],v=>i.est==v,v=>{i.est=v;if(v=='faixa'){i.x=0;i.w=W;i.h=Math.max(i.h,180)}}),reg('Tamanho',()=>i.tam,v=>i.tam=v,24,220),fichas(FONTES.map(f=>[f,f]).concat([['MAIÚSCULAS','up']]),v=>v=='up'?i.up:i.fonte==v,v=>v=='up'?i.up=!i.up:i.fonte=v),el('h4',{textContent:'Cor da letra'}),bolas(['#ffffff','#000000','#ffe45c','#ff6f55','#19c37d','#1d9bf0','#a53c7c'],i.cor,c=>i.cor=c));if(i.est=='tema'&&TEMAS[i.tema].it){const q=el('input',{type:'text',value:i.it??'',maxLength:24,'aria-label':'Etiqueta'});q.oninput=()=>{i.it=q.value.toLocaleUpperCase('pt-BR');pinta()};q.onchange=()=>fez();o.push(el('h4',{textContent:'Etiqueta'}),q)}if(i.est=='caixa'||i.est=='faixa'||i.est=='tema'&&TEMAS[i.tema].tp!='livre')o.push(el('h4',{textContent:'Cor do fundo'}),bolas(CORES.map(c=>c[0]),i.fundo,c=>i.fundo=c));if(i.est=='faixa'||i.est=='tema'&&TEMAS[i.tema].tp=='faixa')o.push(reg('Altura',()=>Math.round(i.h),v=>{i.y+=(i.h-v)/2;i.h=v},80,700))}
  if(n=='pos'){const pr=(x,y,w,h)=>()=>{Object.assign(i,{x:x*W,y:y*H,w:w*W});if(i.k!='t')i.h=h*H};o.push(dica('Na prévia: arraste com um dedo e use dois dedos (ou a bolinha do canto) para mudar o tamanho.'));if(i.k!='t')o.push(fichas([['Tela cheia',pr(0,0,1,1)],['Em cima',pr(0,0,1,.5)],['Embaixo',pr(0,.5,1,.5)],['Canto de cima',pr(.05,.07,.42,.3)],['Canto de baixo',pr(.53,.63,.42,.3)],['Reação do modelo',pr(0,0,1,.3766)],['Baixo do modelo',pr(0,.4813,1,.5187)]],()=>false,f=>f()),fichas([['Preencher',false],['Vídeo inteiro',true]],v=>i.cabe==v,v=>i.cabe=v),reg('Aproximar',()=>Math.round(i.zm*100),v=>i.zm=v/100,100,400,1,'%'),reg('Corte ↔',()=>Math.round(i.ox*100),v=>i.ox=v/100,0,100),reg('Corte ↕',()=>Math.round(i.oy*100),v=>i.oy=v/100,0,100),reg('Cantos',()=>i.raio,v=>i.raio=v,0,200))}
  if(n=='vol')o.push(reg('Volume',()=>Math.round(i.vol*100),v=>i.vol=v/100,0,200,1,'%'),fichas([['Com som',false],['Sem som',true]],v=>i.mudo==v,v=>i.mudo=v),reg('Entrar aos poucos',()=>i.fi,v=>i.fi=v,0,5,.1,'s'),reg('Sair aos poucos',()=>i.fo,v=>i.fo=v,0,5,.1,'s'),reg('Baixar na fala',()=>i.duck||0,v=>i.duck=v,0,100,5,'%'),dica('Baixar na fala: este som diminui sozinho quando alguém fala nos outros vídeos.'));
  if(n=='voz')o.push(dica('Limpa chiado, ventilador e barulho de fundo. Roda no aparelho; na primeira vez baixa 33 MB.'),el('div',{class:'fichas'},...[['Original',''],['Reduzir ruído','nr'],['Reduzir e aprimorar','en']].map(([t,v])=>el('button',{textContent:t,'aria-pressed':i.voz==v,async onclick(){if(v&&!await limpa(SRC.get(i.src)))return;i.voz=v;fez();folha('voz')}}))));
  if(n=='vel')o.push(fichas([.25,.5,.75,1,1.25,1.5,2,3,4].map(v=>[String(v).replace('.',',')+'×',v]),v=>i.sp==v,v=>{const D=i.d*i.sp/v-i.d,f=fim(i);i.d+=D;i.sp=v;for(const q of E.it)if(q!==i&&q.l==i.l&&q.s>=f-1e-3)q.s+=D}),dica('A voz mantém o tom.'));
  if(n=='fil')o.push(fichas(Object.keys(FILTROS).map(k=>[k,k]),k=>JSON.stringify({...L0,...FILTROS[k]})==JSON.stringify(i.look),k=>i.look={...L0,...FILTROS[k]}));
  if(n=='aj')for(const[k,t,a]of[['br','Brilho',-100],['co','Contraste',-100],['sa','Saturação',-100],['ca','Calor',-100],['so','Sombras',-100],['re','Realces',-100],['ni','Nitidez',0],['vi','Vinheta',0],['de','Desbotar',0]])o.push(reg(t,()=>i.look[k],v=>i.look[k]=v,a,100));
  if(n=='anim'){const A=[['Nenhuma',''],['Aparecer','some'],['Da esquerda','esq'],['Da direita','dir'],['De cima','cima'],['Zoom','zoom'],['Pulo','pulo']];o.push(el('h4',{textContent:'Na entrada'}),fichas(A,v=>i.ent==v,v=>i.ent=v),el('h4',{textContent:'Na saída'}),fichas(A,v=>i.sai==v,v=>i.sai=v))}
  if(n=='op')o.push(reg('Opacidade',()=>Math.round(i.op*100),v=>i.op=v/100,0,100,1,'%'));
  if(n=='sinc'){const q=el('input',{type:'range',min:-30,max:80,value:Math.round(adj*100),'aria-label':'Atraso do som'}),v=el('output',{textContent:$('adjV').textContent});q.oninput=()=>{poeAdj(q.value/100);v.textContent=$('adjV').textContent};o.push(dica('Dê play e mexa até a boca bater com a voz. Som chegando depois da imagem: leve para a direita. Fica guardado neste aparelho e não altera o vídeo exportado.'),el('label',{class:'reg'},el('span',{textContent:'Som atrasado'}),q,v))}
  if(n=='formato')o.push(fichas(Object.keys(FMT).map(k=>[k,k]),k=>E.f==k,k=>{const[a,b]=dims(),[c,d]=FMT[k];E.f=k;for(const q of E.it)if(vis(q)){q.x*=c/a;q.w*=c/a;q.y*=d/b;if(q.k!='t'||q.est=='faixa')q.h*=d/b}}));
  if(n=='fundo')o.push(dica('Aparece onde nenhum vídeo cobre a tela.'),fichas([['Desfocado','blur']],v=>E.bg==v,v=>E.bg=v),bolas(['#000000','#ffffff',...CORES.slice(2).map(c=>c[0])],E.bg,c=>E.bg=c));
  const y=$('folhaC').scrollTop;$('folhaT').textContent=TIT[n];$('folhaC').replaceChildren(...o);$('folha').hidden=false;$('folhaC').scrollTop=y;for(const f of $('folhaC').querySelectorAll('.fichas')){const b=f.querySelector('[aria-pressed=true]');if(b)f.scrollLeft=b.offsetLeft-90}}
$('folhaX').onclick=fechaFolha;
const mostraAdj=()=>{$('adj').value=Math.round(adj*100);$('adjV').textContent=(adj>0?'+':'')+adj.toFixed(2).replace('.',',')+'s'};
const poeAdj=v=>{adj=v;try{localStorage.setItem('judah-som',v)}catch{}mostraAdj();if(tocando&&!esperando)ligaSom()};
$('adj').oninput=e=>poeAdj(e.target.value/100);mostraAdj();

// ---------- mexer direto na prévia ----------
{const c=$('cv');let q=null;const pt=e=>{const r=c.getBoundingClientRect(),[W]=dims(),k=W/r.width;return[(e.clientX-r.left)*k,(e.clientY-r.top)*k]};
 const ini=ts=>{const i=sel();if(!i||!vis(i))return q=null;const p=ts.map(pt);q={i,o:cp(i),p,m:ts.length>1?'pinca':p[0]&&Math.hypot(p[0][0]-canto(i)[0],p[0][1]-canto(i)[1])<dims()[0]/360*26?'canto':'move',d:p[1]&&Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])}};
 const cresce=(i,o,f)=>{f=clamp(f,.08,8);i.w=o.w*f;i.x=o.x+(o.w-i.w)/2;if(i.k=='t'){i.tam=clamp(o.tam*f,16,400);if(i.est=='faixa')i.h=o.h*f}else i.h=o.h*f;i.y=o.y+(o.h-(i.k=='t'&&i.est!='faixa'?o.h*f:i.h))/2};
 const go=ts=>{if(!q)return;const p=ts.map(pt),{i,o}=q,[W,H]=dims();q.on=1;if(q.m=='pinca'&&p[1]){cresce(i,o,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])/q.d);const mx=(p[0][0]+p[1][0]-q.p[0][0]-q.p[1][0])/2,my=(p[0][1]+p[1][1]-q.p[0][1]-q.p[1][1])/2;i.x+=mx;i.y+=my}else if(q.m=='canto'){const cx=o.x+o.w/2,cy=o.y+o.h/2;cresce(i,o,Math.hypot(p[0][0]-cx,p[0][1]-cy)/Math.max(1,Math.hypot(q.p[0][0]-cx,q.p[0][1]-cy)))}else if(q.m=='move'){let x=o.x+p[0][0]-q.p[0][0],y=o.y+p[0][1]-q.p[0][1];const g=W/60;for(const v of[0,W-i.w,(W-i.w)/2])if(Math.abs(x-v)<g)x=v;for(const v of[0,H-i.h,(H-i.h)/2])if(Math.abs(y-v)<g)y=v;i.x=x;i.y=y}pinta()};
 const sai=()=>{if(q?.on)fez();q=null};let toque=null;
 const acha=e=>{const[x,y]=pt(e),T=E.T>=total()?total()-.001:E.T,i=E.it.filter(i=>vis(i)&&dentro(i,T)&&x>=i.x&&x<=i.x+i.w&&y>=i.y&&y<=i.y+i.h).sort((a,b)=>b.l-a.l)[0];if(i?.id!=E.sel)escolhe(i?.id||null)};
 c.addEventListener('touchstart',e=>{if(modo!='adv')return;e.preventDefault();if(tocando)para();toque=e.touches.length==1?[e.touches[0].clientX,e.touches[0].clientY]:null;ini([...e.touches])},{passive:false});
 c.addEventListener('touchmove',e=>{if(modo!='adv')return;e.preventDefault();const t=e.touches[0];if(toque&&Math.hypot(t.clientX-toque[0],t.clientY-toque[1])<6)return;if(toque&&!q){acha(t);ini([t])}toque=null;go([...e.touches])},{passive:false});
 c.addEventListener('touchend',e=>{if(modo!='adv')return;if(toque){acha(e.changedTouches[0]);toque=null;q=null}else if(!e.touches.length)sai();else{if(q?.on)fez();ini([...e.touches])}});c.addEventListener('touchcancel',()=>{toque=null;sai()});
 c.addEventListener('mousedown',e=>{if(modo!='adv')return;if(tocando)para();let f=0;const s=e;ini([e]);const m=n=>{if(!f&&Math.hypot(n.clientX-s.clientX,n.clientY-s.clientY)<4)return;if(!f&&!q){acha(s);ini([s])}f=1;go([n])},u=n=>{removeEventListener('mousemove',m);removeEventListener('mouseup',u);f?sai():acha(n)};addEventListener('mousemove',m);addEventListener('mouseup',u)});}

// ---------- voz com IA ----------
let wk=null;
async function limpa(s){if(s.den)return true;await s.som;if(!s.buf){avisa('Este vídeo não tem som.');return false}para();const j=janela('Preparando a voz','Fica tudo no seu aparelho. Mantenha a tela ligada.');
  try{const b=s.buf,x=new Float32Array(b.length);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<x.length;i++)x[i]+=d[i]/b.numberOfChannels}wk||=new Worker('./motor-voz.js',{type:'module'});const id=Date.now();
    const r=await new Promise((ok,no)=>{j.cancela=()=>{wk.terminate();wk=null;no(Error('cancelado'))};wk.onerror=e=>no(Error(e.message||'a IA não abriu'));wk.onmessage=({data:d})=>{if(d.id!=id)return;if(d.step!=null){j.diz({load:'Baixando a IA',clean:'Limpando o ruído',enh:'Aprimorando a voz'}[d.step],d.p||0)}else d.err?no(Error(d.err)):ok(d)};wk.postMessage({id,x},[x.buffer])});
    const B=f=>{const o=audio().createBuffer(1,f.length,48000);o.copyToChannel(f,0);return o};s.den=B(r.den);s.enh=B(r.enh);EST.clear();j.fecha();return true}catch(e){j.fecha();if(e.message!='cancelado')avisa('Não consegui limpar a voz: '+e.message);return false}}
function janela(t,p){$('jan').hidden=false;$('janT').textContent=t;$('janP').textContent=p;const pr=$('janB');pr.hidden=false;pr.value=0;$('janV').replaceChildren();const o={cancela:null,diz(x,v){$('janT').textContent=x;pr.value=v},fecha(){$('jan').hidden=true;$('janV').replaceChildren()}};$('janX').textContent='Cancelar';$('janX').onclick=()=>o.cancela?.();return o}

// ---------- exportar: quadro a quadro, sem depender da velocidade do aparelho ----------
$('exp').onclick=async()=>{marca('exportar');para();fechaFolha();$('exp').disabled=true;const ok=await pode();$('exp').disabled=false;if(!ok)return;const j=janela('Exportar',fmt(total())+' de vídeo');$('janB').hidden=true;let r=1,f=30;const linha=(l,on,s)=>{const d=el('div',{class:'fichas meio'});const m=()=>d.replaceChildren(...l.map(([n,v])=>el('button',{textContent:n,'aria-pressed':on()==v,onclick(){s(v);m()}})));m();return d};
  $('janV').append(linha([['720p',2/3],['1080p',1]],()=>r,v=>r=v),linha([['24 quadros',24],['30 quadros',30],['60 quadros',60]],()=>f,v=>f=v),el('button',{class:'quente',textContent:'Exportar vídeo',id:'expJa',onclick:()=>exporta(r,f)}));j.cancela=()=>j.fecha()};
async function exporta(rs,fps){const j=janela('Exportando','Mantenha esta tela aberta até terminar.');let pare=false,out,trava;exportando=true;j.cancela=()=>pare=true;const L=cp(lista()),[W0,H0]=dims(),W=Math.round(W0*rs/2)*2,H=Math.round(H0*rs/2)*2,D=total(L),N=Math.max(1,Math.round(D*fps)),lei=new Map(),t0=performance.now();
  try{if(!window.VideoEncoder)throw Error('este navegador não cria vídeo. Precisa do iOS 16.4 ou mais novo');trava=await navigator.wakeLock?.request('screen').catch(()=>null);await Promise.all(L.filter(som).map(i=>SRC.get(i.src).som));await document.fonts.ready.catch(()=>{});
    const cv=el('canvas',{width:W,height:H}),c=cv.getContext('2d'),br=Math.round(W*H*fps*.17);let cod='';for(const k of['avc','hevc','vp9'])if(await canEncodeVideo(k,{width:W,height:H,bitrate:br})){cod=k;break}if(!cod)throw Error('este aparelho não codifica vídeo nesse tamanho. Tente 720p');
    if(!await canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:192e3}))(await import('./aac.js')).registerAacEncoder();
    const alvo=new BufferTarget();out=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target:alvo});const vs=new CanvasSource(cv,{codec:cod,bitrate:br,keyFrameInterval:2}),as=new ABS({codec:'aac',bitrate:192e3});out.addVideoTrack(vs,{frameRate:fps});out.addAudioTrack(as);await out.start();
    const oc=new OC(2,Math.ceil(D*48000),48000);montaSom(oc,L,0,0);const mix=await new Promise((ok,no)=>{oc.oncomplete=e=>ok(e.renderedBuffer);oc.startRendering()?.then?.(ok,no)});
    const abre=async i=>{const s=SRC.get(i.src),ts=[];for(let n=0;n<N;n++){const T=n/fps;if(dentro(i,T))ts.push(clamp(srcT(i,T),0,s.dur-.03))}
      try{if(!window.VideoDecoder)throw 0;const vt=await(s.inp||=new Input({source:new BlobSource(s.file),formats:ALL_FORMATS})).getPrimaryVideoTrack();if(!await vt.canDecode())throw 0;return{it:new CanvasSink(vt,{poolSize:3,...(vt.displayWidth>1280?{width:Math.min(vt.displayWidth,vt.displayWidth>vt.displayHeight?1920:1080)}:{})}).canvasesAtTimestamps(ts)}}
      catch{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.src=s.url;$('cofre').append(v);await espera(v,'loadeddata',8000);let k=0;return{v,async prox(){v.currentTime=ts[k++]??ts.at(-1);if(v.seeking)await espera(v,'seeked',2500)}}}};
    const solta=id=>{const q=lei.get(id);q?.it?.return?.();q?.v?.remove();lei.delete(id)};let som1=0;
    for(let n=0;n<N;n++){if(pare)throw Error('cancelado');const T=n/fps,q=new Map();for(const[id]of lei)if(!L.some(i=>i.id==id&&dentro(i,T)))solta(id);
      for(const i of L){if(i.k!='v'||!dentro(i,T))continue;let o=lei.get(i.id);if(!o){o=await abre(i);lei.set(i.id,o)}if(o.it){const r=await o.it.next();if(r.value)o.u=[r.value.canvas,r.value.canvas.width,r.value.canvas.height]}else{await o.prox();o.u=[o.v,o.v.videoWidth,o.v.videoHeight]}if(o.u)q.set(i.id,o.u)}
      desenha(c,L,T,W0,H0,W/W0,i=>{const s=SRC.get(i.src);return s.img?[s.img,s.w,s.h]:q.get(i.id)});await vs.add(T,1/fps);
      while(som1<=T+.5&&som1<D){const a=Math.round(som1*48000),m=Math.min(48000,mix.length-a);if(m<=0){som1=1e9;break}const b=new AudioBuffer({length:m,numberOfChannels:2,sampleRate:48000});for(let k=0;k<2;k++)b.copyToChannel(mix.getChannelData(k).subarray(a,a+m),k);await as.add(b);som1+=1}
      if(n%8==0){j.diz('Exportando '+Math.round(n/N*100)+'%',n/N);await new Promise(r=>setTimeout(r))}}
    for(const id of[...lei.keys()])solta(id);j.diz('Finalizando',1);await out.finalize();const nome=((modo=='react'?R.frase:'Meu vídeo').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,40)||'video')+'.mp4';pronto(new Blob([alvo.buffer],{type:'video/mp4'}),nome,(performance.now()-t0)/1000)}
  catch(e){for(const o of lei.values()){o.it?.return?.();o.v?.remove()}try{await out?.cancel()}catch{}if(e.message=='cancelado')j.fecha();else{console.error(e);$('janT').textContent='Não consegui exportar';$('janP').textContent=e.message;$('janB').hidden=true;$('janX').textContent='Fechar';$('janX').onclick=()=>j.fecha()}}finally{exportando=false;trava?.release?.().catch(()=>{});vai(P().T)}}
const baixar=Promise.resolve(window.claude?.use?.('downloads')).catch(()=>null);
async function pronto(b,nome,seg){marca('exportou');const u=URL.createObjectURL(b);window.__pronto=b;$('janB').hidden=true;$('janT').textContent='Vídeo pronto';$('janP').textContent=(b.size/1048576).toFixed(1)+' MB, feito em '+Math.round(seg)+' s';const v=el('video',{src:u,controls:true,playsInline:true});$('janV').replaceChildren(v);$('janX').textContent='Fechar';$('janX').onclick=()=>{v.pause();$('jan').hidden=true;$('janV').replaceChildren();setTimeout(()=>URL.revokeObjectURL(u),4000)};
  const arq=new File([b],nome,{type:'video/mp4'}),esperaDl=el('p',{class:'dica',textContent:'Preparando o botão de salvar…'});$('janV').append(esperaDl);const dl=await baixar||null;esperaDl.remove();if(!v.isConnected)return;let pode=false;try{pode=!!navigator.canShare?.({files:[arq]})}catch{}
  const ios=/iPhone|iPad/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1,cx=$('janV'),d=t=>el('p',{class:'dica',textContent:t}),guia=()=>d('Para levar ao Fotos: abra o app Arquivos, entre em Downloads, abra o vídeo, toque em Compartilhar e depois em Salvar Vídeo.');
  const baixa=async()=>{try{if(dl){await dl.save({filename:nome,data:b});avisa(ios?'Pronto. O vídeo está no app Arquivos, em Downloads.':'Vídeo salvo.')}else el('a',{href:u,download:nome}).click()}catch(e){if(e?.code!='declined'&&e?.name!='AbortError')avisa('Não consegui salvar por aqui.')}};
  const temBaixa=dl||window.top===window;
  if(pode&&(ios||/Android/.test(navigator.userAgent))){const f=el('button',{class:'quente',id:'praFotos',textContent:ios?'Salvar no Fotos':'Compartilhar ou salvar',async onclick(){try{await navigator.share({files:[arq]})}catch(e){if(e?.name=='AbortError')return;f.remove();dica1.remove();if(temBaixa){avisa('O iPhone não deixou enviar direto ao Fotos. Use Salvar em Arquivos.');cx.append(guia())}else avisa('Não consegui salvar por aqui.')}}}),dica1=d(ios?'Na janela que abrir, toque em Salvar Vídeo.':'Escolha onde guardar.');cx.append(f,dica1);if(temBaixa)cx.append(el('button',{textContent:ios?'Salvar em Arquivos':'Baixar',onclick:baixa}))}
  else if(temBaixa){cx.append(el('button',{class:'quente',textContent:ios?'Salvar em Arquivos':'Salvar vídeo',onclick:baixa}));if(ios)cx.append(guia())}
  else cx.append(d('Neste link aberto sem entrar na conta, o navegador não deixa salvar. Entre no claude.ai com a sua conta para o botão de salvar aparecer.'))}

// ---------- aba React ----------
const mudaR=()=>{cacheR=null;if(tocando){pares=par(lista());ligaSom()}else vai(R.T)};
function painelR(){const f=(id,l,on,s)=>$(id).replaceChildren(...l.map(([n,v])=>el('button',{textContent:n,'aria-pressed':on(v),onclick(){s(v);painelR();mudaR()}})));
  f('cenas',[['Faixa','faixa'],['Tela dividida','dividida'],['Reação no canto','canto']],v=>R.cena==v,v=>R.cena=v);f('fontes',[...FONTES.map(x=>[x,x]),['MAIÚSCULAS','up']],v=>v=='up'?R.up:R.fonte==v,v=>v=='up'?R.up=!R.up:R.fonte=v);
  $('cores').replaceChildren(...CORES.map(([a,b])=>el('button',{style:'background:'+a,'aria-label':'Cor '+a,'aria-pressed':(R.tema&&TEMAS[R.tema].tp=='livre'?R.txt:R.cor)==a,onclick(){if(R.tema&&TEMAS[R.tema].tp=='livre')R.txt=a;else{R.cor=a;R.txt=b}painelR();mudaR()}})));const tp=R.tema&&TEMAS[R.tema].tp;$('altBox').hidden=R.cena!='faixa'&&tp!='faixa'||!!tp&&tp!='faixa';$('itBox').hidden=!(R.tema&&TEMAS[R.tema].it);
  const rol=$('temas').scrollLeft;$('temas').replaceChildren(...['',...Object.keys(TEMAS)].map(n=>{const c=el('canvas',{width:232,height:132}),x=c.getContext('2d');x.fillStyle='#6b5470';x.fillRect(0,0,232,132);x.setTransform(1,0,0,1,116,66);if(!n){x.fillStyle='#fff';x.fillRect(-116,-30,232,60);x.fillStyle='#000';x.font='800 27px Montserrat,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SUA FRASE',0,1)}else{const T=TEMAS[n];if(T.tp=='faixa'){let q=T.bg;if(T.bg2){q=x.createLinearGradient(-116,0,116,0);q.addColorStop(0,T.bg);q.addColorStop(1,T.bg2)}x.fillStyle=q;x.fillRect(-116,-30,232,60)}letreiro(x,'Sua frase',T,232,T.s*.42,T.tp=='faixa'?60:0)}
    return el('button',{class:'tema','aria-pressed':R.tema==n,onclick(){if(n){const o=temaEm({},n);Object.assign(R,{tema:n,fonte:o.fonte,up:o.up,txt:o.cor,cor:o.fundo})}else Object.assign(R,{tema:'',fonte:'Montserrat',up:true,txt:'#000000',cor:'#ffffff'});painelR();mudaR()}},c,el('span',{textContent:n||'Simples'}))}));$('temas').scrollLeft=rol}
for(const[id,k,p]of[['impTop','top','nmTop'],['impBot','bot','nmBot']]){const inp=el('input',{type:'file',accept:'video/*',hidden:true,id:'arq'+k});document.body.append(inp);$(id).onclick=()=>inp.click();inp.onchange=async()=>{const f=inp.files[0];inp.value='';if(!f)return;$(p).textContent='abrindo…';try{const s=await importa(f);R[k]=s;$(id).classList.add('ok');$(p).textContent=f.name;const r=$(k=='top'?'sT':'sB');r.max=Math.max(1,Math.floor(s.dur-1));R.T=0;if(k=='top'&&(R.nr||R.en))await limpa(s);mudaR()}catch(e){$(p).textContent='tocar para escolher';avisa(e.message)}}}
$('it').value=R.it;$('it').oninput=e=>{R.it=e.target.value.toLocaleUpperCase('pt-BR');mudaR()};$('frase').value=R.frase;$('frase').oninput=e=>{R.frase=e.target.value;mudaR()};
for(const[id,u]of[['tam',''],['alt',''],['sT','s'],['sB','s']])$(id).oninput=e=>{R[id]=+e.target.value;$(id+'V').textContent=e.target.value+u;mudaR()};
for(const k of['vT','vB']){$(k).oninput=e=>{$(k+'V').textContent=+e.target.value?e.target.value+'%':'Mudo'};$(k).onchange=e=>{R[k]=+e.target.value;mudaR()}}
$('duck').oninput=e=>{$('duckV').textContent=+e.target.value?e.target.value+'%':'Não'};$('duck').onchange=e=>{R.duck=+e.target.value;mudaR()};
for(const k of['nr','en'])$(k).onchange=async e=>{R[k]=e.target.checked;if(R[k]&&R.top&&!await limpa(R.top)){R[k]=false;e.target.checked=false}mudaR()};
$('play').onclick=toca;$('tPlay').onclick=toca;$('linhaR').oninput=e=>{para();vai(e.target.value/1000*total())};
function semeia(pede){para();E.it=cp(doReact().filter(i=>i.k=='t'||SRC.has(i.src)));for(const i of E.it){i.de=i.id;i.id=novo()}S0=cp(doReact());assina=assR();E.f='9:16';E.T=0;E.sel=null;E.mexeu=false;const f=foto();if(pede&&atual)passado.push(atual);else passado=[];atual=f;E.p=clamp(($('tl').clientWidth||360)*.47/total(E.it),6,120);pos();E.mexeu=!!pede}
let assina='',S0=[];
// leva para a edição só o que mudou no React, sem desfazer cortes nem ajustes
function atualiza(){const S1=cp(doReact()),W=(a,k)=>a.find(q=>q.id==k),perto=(a,b)=>Math.abs(a-b)<.08,tv=()=>E.it.reduce((m,i)=>i.k=='t'?m:Math.max(m,fim(i)),0),fv=tv(),txt=E.it.filter(i=>i.de=='rf'&&perto(fim(i),fv));
  for(const n of S1){const o=W(S0,n.id),its=E.it.filter(i=>i.de==n.id);if(!o){const k=cp(n);k.de=n.id;k.id=novo();k.l=n.id=='rb'?-.5:n.id=='rt'?.5:1e3;E.it.push(k);continue}
    const ult=its.reduce((m,i)=>!m||fim(i)>fim(m)?i:m,null),ia=ult?ult.a+ult.d*ult.sp:0;
    for(const i of its){for(const f of['x','y','w','h','raio','tx','fonte','tam','up','cor','fundo','est','voz','duck','vol','tema','it'])if(o[f]!==n[f])i[f]=n[f];
      if(i.k=='t'||i.src!=o.src)continue;i.src=n.src;const D=SRC.get(n.src).dur;i.a=Math.max(0,i.a+n.a-o.a);if(i.cong){i.a=Math.min(i.a,D-.05);continue}
      if(i.a>D-.2)i.a=Math.max(0,D-i.d*i.sp);if(i===ult&&perto(ia,o.a+o.d))i.d=Math.max(.2,(n.a+n.d-i.a)/i.sp);i.d=Math.min(i.d,(D-i.a)/i.sp)}}
  const nv=tv();for(const i of txt)if(nv>i.s+.2)i.d=nv-i.s;S0=S1;E.sel=null;fez();avisa('Atualizei com as mudanças do React. Seus cortes continuam.')}
const assR=()=>JSON.stringify([R.top?.id,R.bot?.id,R.frase,R.cor,R.tam,R.alt,R.fonte,R.up,R.cena,R.sT,R.sB,R.vT,R.vB,R.duck,R.tema,R.it,R.nr,R.en]);
function vaiPara(m){para();fechaFolha();modo=m;cacheR=null;$('tbReact').setAttribute('aria-pressed',m=='react');$('tbAdv').setAttribute('aria-pressed',m=='adv');$('panelReact').hidden=m!='react';$('panelAdv').hidden=m=='react';$('barraR').hidden=m!='react';
  if(m=='adv'){const a=assR();if((R.top||R.bot)&&(!E.it.length||a!=assina&&!E.mexeu))semeia();else if((R.top||R.bot)&&a!=assina&&E.it.some(i=>i.de)){assina=a;atualiza()}else{if(!atual)atual=foto();pos()}}else vai(R.T)}
const cheia=()=>{document.body.classList.toggle('cheia');if(modo=='adv'&&!document.body.classList.contains('cheia'))monta();pinta();relogio()};$('cheiaR').onclick=cheia;$('cheiaA').onclick=cheia;
$('tbReact').onclick=()=>vaiPara('react');$('tbAdv').onclick=()=>vaiPara('adv');
addEventListener('resize',()=>{if(modo=='adv')monta();pinta()});document.addEventListener('visibilitychange',()=>{if(document.hidden)para()});
const letras=()=>{FV++;cacheR=null;painelR();pinta()};document.fonts?.ready.then(letras);Promise.allSettled([...FONTES.map(f=>`800 40px "${f}"`),...Object.values(TEMAS).map(T=>fT(T,40))].map(f=>document.fonts?.load?.(f))).then(letras);
painelR();bot();vaiPara('react');
if(/[?&]teste/.test(location.search))window.__j={E,R,SRC,POOL,importa,vaiPara,toca,para,vai,sel,escolhe,total,exporta,est,LEI,get modoQ(){return modoQ},vozes,falasDe,montaSom,OC,get tocando(){return tocando},lista,fez};

$('conta').onclick=()=>{para();abreConta()};marca('abriu');inicia({modo:'cel',marca,nome:/iPad/.test(navigator.userAgent)?'iPad':/iPhone/.test(navigator.userAgent)?'iPhone':/Android/.test(navigator.userAgent)?'Android':'Navegador'});
