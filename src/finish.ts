import * as T from "three";
export const finishes = ["opal", "porcelain", "nebula"];
export function finish(kind: string) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { kind: { value: finishes.indexOf(kind) } },
    vertexShader: `
varying vec3 n,c,p;
void main(){n=normalMatrix*normal;c=color;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,
    fragmentShader: `
varying vec3 n,c,p;uniform int kind;
void main(){
vec3 N=normalize(n+vec3(.00001))*(gl_FrontFacing?1.:-1.);
float edge=pow(1.-abs(N.z),2.3),d=max(dot(N,normalize(vec3(-.6,.8,.65))),0.),shine=pow(d,18.);
vec3 tint=vec3(1.);
if(kind==0){
 float band=N.x*.7+N.y*.4+p.y*.22;
 vec3 film=.54+.44*cos(5.6*band+vec3(.1,2.1,4.2));
 tint=(film*.64+c*.41)*(.27+.84*d)+vec3(.64,.92,1.)*(.65*edge+.52*shine);
}else if(kind==1){
 float wave=sin(p.y*13.+p.x*6.+1.6*sin(p.z*8.+p.x*5.)+.18*sin(p.x*39.));
 float ink=smoothstep(.66,.96,wave);
 tint=mix(vec3(.94,.87,.72),vec3(.024,.092,.32),ink)*(.32+.65*d)+shine*.32;
 tint=mix(tint,vec3(.93,.55,.15),smoothstep(.56,.92,edge));
}else{
 vec3 q=p*24.; vec3 cell=floor(q);float seed=fract(sin(dot(cell,vec3(14.13,19.37,28.17)))*438.32);
 float star=(1.-smoothstep(.05,.32,length(fract(q)-.5)))*step(.53,seed);
 float cloud=.5+.5*sin(p.x*5.+p.y*4.+2.*sin(p.z*5.)+N.x);
 tint=vec3(.034,.025,.13)+vec3(.32,.055,.36)*cloud*cloud*(.3+d)+vec3(.22,.58,1.)*edge+vec3(1.,.83,.66)*star*2.;
}
gl_FragColor=vec4(tint,1.);
#include <colorspace_fragment>
}`,
  });
}
