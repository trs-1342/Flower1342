import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {geometry} from './flowers/math';
import {modes} from './flowers';
import {canvasFallback} from './fallback';
export type Settings={density:number;intensity:number;speed:number};
export default function Scene({mode,settings,paused,exportRef,resetRef}:{mode:string;settings:Settings;paused:boolean;exportRef:React.MutableRefObject<()=>void>;resetRef:React.MutableRefObject<()=>void>}){
 const host=useRef<HTMLDivElement>(null),live=useRef({settings,paused}),api=useRef<{setFlower:(id:string,d:number)=>void}|null>(null),[error,setError]=useState(false),[count,setCount]=useState(0);
 live.current={settings,paused};
 useEffect(()=>{const el=host.current!;let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})}catch{setError(true);const fb=canvasFallback(el,()=>live.current,mode,settings.density,setCount);api.current=fb;exportRef.current=fb.export;resetRef.current=fb.reset;return()=>{fb.dispose();api.current=null}}
 renderer.setClearColor('#080909',1);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));el.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive 3D point-cloud flower');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.1,100);camera.position.set(3.3,2.65,5.1);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,0);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=2.8;controls.maxDistance=12;controls.autoRotate=true;controls.autoRotateSpeed=.72;controls.update();
 const group=new T.Group();scene.add(group);
 const pointMat=new T.PointsMaterial({vertexColors:true,size:.023,transparent:true,opacity:.94,sizeAttenuation:true,depthWrite:false,blending:T.AdditiveBlending});
 const lineMat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d')!;const grad=ctx.createRadialGradient(16,16,0,16,16,16);grad.addColorStop(0,'white');grad.addColorStop(.3,'rgba(255,255,255,.95)');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,32,32);const tex=new T.CanvasTexture(canvas);pointMat.map=tex;
 const floor=new T.GridHelper(12,24,'#252d29','#151a17');floor.position.y=-1.7;const fm=floor.material as T.Material;fm.transparent=true;fm.opacity=.5;scene.add(floor);
 function clear(){for(const child of [...group.children]){group.remove(child);(child as T.Points).geometry.dispose()}}
 const setFlower=(id:string,d:number)=>{clear();const f=modes.find(x=>x.id===id)??modes[0];const sample=f.plant(d);group.add(new T.Points(geometry(sample.points),pointMat),new T.LineSegments(geometry(sample.lines),lineMat));setCount(sample.points.length)};
 api.current={setFlower};setFlower(mode,settings.density);
 function resize(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w/h<.72?49:39;camera.updateProjectionMatrix()}const ro=new ResizeObserver(resize);ro.observe(el);resize();
 let frame=0,prev=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function animate(t:number){frame=requestAnimationFrame(animate);if(document.hidden)return;const dt=Math.min(.05,Math.max(0,(t-prev)/1000));prev=t;const {settings:s,paused:p}=live.current;controls.autoRotate=!reduced&&!p&&s.speed>0;controls.autoRotateSpeed=s.speed*.72;pointMat.opacity=s.intensity/100;lineMat.opacity=s.intensity/100*.3;pointMat.size=.018+s.intensity/100*.008;controls.update(dt);renderer.render(scene,camera)}frame=requestAnimationFrame(animate);
 resetRef.current=()=>{camera.position.set(3.3,2.65,5.1);controls.target.set(0,0,0);controls.update()};
 exportRef.current=()=>{renderer.render(scene,camera);renderer.domElement.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='flower1342.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')};
 return()=>{cancelAnimationFrame(frame);ro.disconnect();controls.dispose();clear();pointMat.dispose();lineMat.dispose();tex.dispose();floor.geometry.dispose();fm.dispose();renderer.dispose();renderer.domElement.remove();api.current=null};
 },[]);
 useEffect(()=>{api.current?.setFlower(mode,settings.density)},[mode,settings.density]);
 return <div className="scene" ref={host}><div className="stats"><i/> LIVE {error?"CANVAS":"WEBGL"} <span>·</span> {count.toLocaleString()} POINTS</div></div>
}
