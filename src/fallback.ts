import {modes} from './flowers';
import type {Settings} from './Scene';
import type {Bloom,V} from './flowers/math';
// CPU perspective projection for browsers where WebGL is disabled.
export function canvasFallback(el:HTMLDivElement, getState:()=>{settings:Settings;paused:boolean}, initialMode:string, initialDensity:number, setCount:(n:number)=>void){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;el.appendChild(canvas);
 canvas.setAttribute('aria-label','Interactive flower rendered using Canvas');
 let shape:Bloom,az=.57,elv=.43,zoom=1,w=1,h=1,dpr=1,frame=0,last=0;
 const pointers=new Map<number,{x:number;y:number}>();let gap=0;
 const setFlower=(id:string,d:number)=>{shape=(modes.find(f=>f.id===id)??modes[0]).plant(d);setCount(shape.points.length)};
 setFlower(initialMode,initialDensity);
 const resize=()=>{w=el.clientWidth;h=el.clientHeight;dpr=Math.min(devicePixelRatio,1.5);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)};
 const ro=new ResizeObserver(resize);ro.observe(el);resize();
 const down=(e:PointerEvent)=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});gap=0};
 const move=(e:PointerEvent)=>{const before=pointers.get(e.pointerId);if(!before)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){az+=(e.clientX-before.x)*.009;elv=Math.min(1.5,Math.max(-1.3,elv+(e.clientY-before.y)*.007))}else{const [a,b]=[...pointers.values()];const next=Math.hypot(a.x-b.x,a.y-b.y);if(gap>0)zoom=Math.min(2.4,Math.max(.55,zoom*next/gap));gap=next}};
 const up=(e:PointerEvent)=>{pointers.delete(e.pointerId);gap=0};const wheel=(e:WheelEvent)=>{e.preventDefault();zoom=Math.min(2.4,Math.max(.55,zoom*Math.exp(-e.deltaY*.001)))};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function render(time:number){frame=requestAnimationFrame(render);if(document.hidden||time-last<32)return;const dt=Math.min(.07,(time-last)/1000);last=time;
 const {settings:s,paused}=getState();if(!paused&&!reduced&&!pointers.size)az+=dt*s.speed*.16;
 const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(elv),se=Math.sin(elv),unit=Math.min(w,h)*.27*zoom;
 const project=(p:V)=>{const x=p[0]*ca-p[2]*sa,z=p[0]*sa+p[2]*ca,y=p[1]*ce-z*se,depth=p[1]*se+z*ce,f=5.7/(5.7-depth);return [w*.5+x*unit*f,h*.52-y*unit*f,f]};
 ctx.fillStyle='#080909';ctx.fillRect(0,0,w,h);ctx.lineWidth=.55;ctx.globalAlpha=s.intensity/100*.25;ctx.globalCompositeOperation='lighter';
 for(let i=0;i<shape.lines.length;i+=2){const a=shape.lines[i],b=shape.lines[i+1],p=project(a.p),q=project(b.p);ctx.strokeStyle=a.c;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke()}
 ctx.globalAlpha=s.intensity/100*.78;const stride=Math.max(1,Math.ceil(shape.points.length/6500));
 for(let i=0;i<shape.points.length;i+=stride){const p=shape.points[i],q=project(p.p),r=Math.max(.55,unit*.009*q[2]);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(q[0],q[1],r,0,Math.PI*2);ctx.fill()}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 }
 frame=requestAnimationFrame(render);
 return {setFlower,reset(){az=.57;elv=.43;zoom=1},export(){canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='flower1342.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')},dispose(){cancelAnimationFrame(frame);ro.disconnect();canvas.remove()}};
}
