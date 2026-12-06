import * as T from 'three';
export type V=[number,number,number];
export type Sample={p:V;c:string};
export type Bloom={points:Sample[];lines:Sample[]};
export type Plant=(density:number)=>Bloom;
export const TAU=Math.PI*2;
export function rng(seed:number){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
export function garden(){const points:Sample[]=[],lines:Sample[]=[];return {points,lines,point(p:V,c:string){points.push({p,c})},line(a:V,b:V,c:string){lines.push({p:a,c},{p:b,c})}}}
export type Garden=ReturnType<typeof garden>;
export function petal(g:Garden,origin:V,angle:number,len:number,width:number,rise:number,bend:number,color:string,density:number,seed:number){
 const random=rng(seed);const co=Math.cos(angle),si=Math.sin(angle);
 function at(t:number,w:number):V{const r=len*t;const side=w*width*Math.pow(Math.sin(Math.PI*t),.85);return [origin[0]+co*r-si*side,origin[1]+rise*t+bend*Math.sin(Math.PI*t)+.09*w*w*Math.sin(Math.PI*t),origin[2]+si*r+co*side]}
 for(let k=0;k<density;k++){const t=random(),w=random()*2-1;g.point(at(t,w),color)}
 for(const w of [-1,0,1])for(let i=0;i<25;i++)g.line(at(i/25,w),at((i+1)/25,w),color);
 for(let t=.15;t<.95;t+=.16){g.line(at(t,-1),at(t,0),color);g.line(at(t,0),at(t,1),color)}
}
export function center(g:Garden,o:V,r:number,n:number,c:string,seed=4){const random=rng(seed);for(let i=0;i<n;i++){const a=i*2.39996323,rad=r*Math.sqrt(i/n);g.point([o[0]+rad*Math.cos(a),o[1]+.025*random()+.09*(1-rad/r),o[2]+rad*Math.sin(a)],c)}}
export function stem(g:Garden,top:V,base:V,d:number,seed=7){ const random=rng(seed);let previous=base;for(let i=1;i<=65;i++){const t=i/65;const p:V=[base[0]+(top[0]-base[0])*t+.11*Math.sin(t*Math.PI),base[1]+(top[1]-base[1])*t,base[2]+(top[2]-base[2])*t];g.line(previous,p,'#548d6e');previous=p;for(let j=0;j<Math.max(2,d/60);j++){const a=random()*TAU;g.point([p[0]+Math.cos(a)*.025,p[1],p[2]+Math.sin(a)*.025],'#63a480')}}
 for(const [t,a] of [[.27,2.8],[.49,.25]]){const o:V=[base[0]+(top[0]-base[0])*t+.11*Math.sin(t*Math.PI),base[1]+(top[1]-base[1])*t,base[2]+(top[2]-base[2])*t];petal(g,o,a,.55,.15,.25,.08,'#548d6e',Math.round(d*.18),seed+Math.round(t*100))}}
export function geometry(samples:Sample[]){const p=new Float32Array(samples.length*3),c=new Float32Array(samples.length*3);samples.forEach((s,i)=>{p.set(s.p,i*3);const col=new T.Color(s.c);c.set([col.r,col.g,col.b],i*3)});const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('color',new T.BufferAttribute(c,3));geo.computeBoundingSphere();return geo}
