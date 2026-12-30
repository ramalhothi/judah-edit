// Cria a cópia leve de um vídeo fora da tela principal, para o aplicativo não engasgar enquanto trabalha.
import {Input,BlobSource,ALL_FORMATS,VideoSampleSink,Output,Mp4OutputFormat,BufferTarget,CanvasSource,canEncodeVideo} from './mediabunny.js';
let pausa=false;const dorme=ms=>new Promise(r=>setTimeout(r,ms)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
onmessage=async({data:d})=>{if(d.pausa!=null){pausa=d.pausa;return}let out=null;const{id,file,dur,lado}=d;
  try{const inp=new Input({source:new BlobSource(file),formats:ALL_FORMATS}),vt=await inp.getPrimaryVideoTrack();if(!vt||!await vt.canDecode())return postMessage({id,nao:'decodifica'});
    const w0=vt.displayWidth,h0=vt.displayHeight,pk=await vt.computePacketStats(90),fps=pk.averagePacketRate,men=Math.min(w0,h0);if(men<=lado*1.05&&fps<33&&pk.averageBitrate<9e6)return postMessage({id,leve:true});
    const e=Math.min(1,lado/men),W=Math.round(w0*e/2)*2,H=Math.round(h0*e/2)*2,br=Math.round(W*H*(dur>300?2.6:4)),cada=Math.max(1,Math.ceil(fps/31));if(!await canEncodeVideo('avc',{width:W,height:H,bitrate:br}))return postMessage({id,nao:'codifica'});
    const alvo=new BufferTarget(),cv=new OffscreenCanvas(W,H),c=cv.getContext('2d',{alpha:false}),vs=new CanvasSource(cv,{codec:'avc',bitrate:br,keyFrameInterval:.5}),n=clamp(Math.ceil(dur),4,60);out=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target:alvo});out.addVideoTrack(vs);await out.start();
    let k=0,ult=-1,it=0,tq=0,ths=[];const mini=()=>{const w=Math.max(8,Math.round(88*W/H)),m=new OffscreenCanvas(w,88);m.getContext('2d').drawImage(cv,0,0,w,88);ths.push(m.transferToImageBitmap());it++};
    for await(const a of new VideoSampleSink(vt).samples()){while(pausa){postMessage({id,vivo:1});await dorme(150)}
      if(k++%cada||a.timestamp+a.duration<=0){a.close();continue}const T=ult<0?0:a.timestamp;if(T<=ult){a.close();continue}a.draw(c,0,0,W,H);a.close();await vs.add(T,cada/fps);ult=T;
      while(it<n&&T>=Math.min(dur-.05,(it+.5)*dur/n)-cada/fps)mini();
      const p=performance.now();if(p-tq>200){tq=p;postMessage({id,p:clamp(T/dur,.001,.99),n,ths},ths);ths=[];await dorme(0)}}
    if(ult<0)throw Error('sem quadros');while(it<n)mini();
    // o último quadro fica até o fim do som, para o vídeo nunca acabar antes da hora
    if(dur-ult>1.5*cada/fps)for(let T=ult+cada/fps;T<dur+.1;T+=.5)await vs.add(T,Math.min(.5,dur+.2-T));
    await out.finalize();postMessage({id,buf:alvo.buffer,n,ths},[alvo.buffer,...ths])}
  catch(e){try{await out?.cancel()}catch{}postMessage({id,erro:String(e?.message||e)})}};
