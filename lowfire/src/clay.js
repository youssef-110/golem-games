// The one material of the world: hand-worked clay with glaze, wet feet, low mist and window light.
import * as THREE from 'three';
import {noiseTexture3D,pavingTexture} from './noise.js';
const v=x=>({value:x});
export const U={
  uTime:v(0),uNoise:v(null),uWater:v(0),uHMap:v(null),uHBox:v(new THREE.Vector4(0,0,1,1)),
  uFogA:v(new THREE.Color('#16305a')),uFogB:v(new THREE.Color('#5f86b8')),uFogD:v(.016),uMist:v(.5),uMoonDir:v(new THREE.Vector3(0,.5,-1).normalize()),
  uRim:v(new THREE.Color('#6fa0ff')),uKiln:v(new THREE.Vector4(0,0,0,-10)),uWarm:v(new THREE.Color('#ff9a3c')),uCaus:v(new THREE.Color('#3a6a9a')),
  uPave:v(null),uPaveS:v(.22),uPaveC:v(new THREE.Color('#5a5a66')),uMud:v(new THREE.Color('#4a3a34')),uPaveG:v(0),uPaveC2:v(new THREE.Color('#5a5a66')),uFogC:v(new THREE.Color('#5a5a66')),uHero:v(new THREE.Vector4(0,0,0,0))};
export function initShared(){U.uNoise.value=noiseTexture3D();
  return{cobble:pavingTexture(9,.75,.10,.32,3),hex:pavingTexture(8,.04,.07,.06,5),crack:pavingTexture(7,.95,.035,.05,9),flag:pavingTexture(5,.6,.06,.1,12)}}
export const FOG=`
uniform vec3 uFogA,uFogB,uFogC,uMoonDir;uniform float uFogD,uMist,uWater,uTime;uniform mediump sampler3D uNoise;
vec3 applyFog(vec3 c,vec3 w){vec3 d=w-cameraPosition;float l=length(d);vec3 r=d/max(l,.001);
  float f=1.-exp(-pow(l*uFogD,1.35));
  float ym=max(.5*(w.y+cameraPosition.y)-uWater,0.);float lo=exp(-max(w.y-uWater,0.)*.42);
  float n=texture(uNoise,vec3(w.xz*.018+uTime*.004,uTime*.006)).a;
  f=max(f,(1.-exp(-l*.035))*lo*uMist*(.35+1.3*smoothstep(.3,.75,n)));
  float s=pow(max(dot(r,uMoonDir),0.),5.);
  return mix(c,mix(mix(uFogA,uFogC,smoothstep(25.,190.,l)*.92),uFogB,s*.85*(1.-.5*smoothstep(60.,200.,l))+.12*lo*(1.-smoothstep(60.,200.,l))),clamp(f,0.,1.));}`;
const VDEC=`attribute vec4 aMat;varying vec4 vMat;varying vec3 vP;varying vec3 vW;varying vec3 vN2;\n#include <common>`;
const VEND=`#include <fog_vertex>
 vMat=aMat;vP=position;vec4 wp4=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  wp4=instanceMatrix*wp4; vP+=instanceMatrix[3].xyz;
 #endif
 vW=(modelMatrix*wp4).xyz;`;
const FDEC=`#include <common>
varying vec4 vMat;varying vec3 vP;varying vec3 vW;
uniform vec4 uHBox,uKiln,uHero;uniform sampler2D uHMap;uniform vec3 uRim,uWarm,uCaus;
${FOG}
#ifdef TERRAIN
uniform sampler2D uPave;uniform float uPaveS,uPaveG;uniform vec3 uPaveC,uPaveC2,uMud;
#endif
uniform float uFlash,uGlow,uFired,uGlazeP,uGold,uShell,uPS;uniform vec3 uGlowC;
vec3 gBump;float gGl;float gEm;float gWet;`;
const FCOL=`#include <color_fragment>
{ vec3 q=vP*uPS;
 vec4 n1=texture(uNoise,q*.055),n2=texture(uNoise,q*.31+.37),n3=vec4(.5);
 float lod=clamp(1.-length(vW-cameraPosition)*.030,0.,1.);if(lod>0.)n3=mix(n3,texture(uNoise,q*1.3+.11),min(1.,lod*4.));
 vec3 g1=n1.rgb*2.-1.,g2=n2.rgb*2.-1.,g3=n3.rgb*2.-1.;
 float a1=(n1.a-.5),a2=(n2.a-.5),a3=(n3.a-.5);
 vec3 c=diffuseColor.rgb;
 c*=1.+a1*.9+a2*.55;
 c=mix(c,c*vec3(1.16,.98,.84),smoothstep(-.1,.25,a1));
 gBump=g2*.34+g3*.20*lod;
 // rings left by the wheel / wood grain
 float pt=vMat.z;
 if(pt>.05&&pt<1.5){float ph=vP.y*uPS*26.+a2*3.;float s=sin(ph);gBump.y+=cos(ph)*.38*min(pt,1.)*lod;c*=1.+s*.07*lod;}
 else if(pt>1.5){float gr=texture(uNoise,vec3(q.x*.25,q.y*2.4,q.z*.25)).a-.5;float gr2=texture(uNoise,vec3(q.x*2.2,q.y*3.,q.z*.3)).a-.5;c*=1.+gr*.9+gr2*.5;gBump+=vec3(gr2,gr,0.)*.6;}
 // iron specks
 if(lod>0.){float sp=texture(uNoise,q*3.7+.2).a-.5;c*=1.-.16*smoothstep(.17,.30,sp)*lod;}
 #ifdef TERRAIN
 { float m=clamp(vMat.x,0.,1.);vec4 pv=texture2D(uPave,vP.xz*uPaveS);
   vec3 pc=mix(uPaveC,uPaveC2,smoothstep(.60,.72,pv.a))*(.62+.75*pv.a)*(1.+a1*1.1)*(.32+.8*pv.b);
   float k=smoothstep(.30,.62,m+a2*.8+a1*.5);
   vec3 mud=uMud*(1.+a1*1.3+a2*.7);
   c=mix(mud,pc,k)*mix(.85,1.,diffuseColor.r);
   gBump.xz+=(pv.rg*2.-1.)*1.5*k;gGl=k*uPaveG*pv.b*smoothstep(-.12,.18,a1+a2*.4);
   gWet=smoothstep(.10,.24,-a1+.05)*(1.-pv.b*.5*k);}
 #else
 gGl=smoothstep(.42,.56,vMat.x+a2*.9*step(.02,vMat.x)*step(vMat.x,.98)+a1*.35*step(.02,vMat.x)*step(vMat.x,.98));gWet=0.;
 #endif
 #ifdef HERO
 { vec3 fired=vec3(.52,.165,.06)*(1.+a1*1.1+a2*.6);
   c=mix(c,fired*1.15,uFired*(1.-vMat.x)*.95);
   float h=smoothstep(.70+a2*.42,.77+a2*.42,vP.y*.78+uGlazeP*.33+a1*.2);
   float gz=uGlazeP*uShell*h*(1.-step(.5,vMat.y))*(1.-vMat.w*0.);
   c=mix(c,vec3(.02,.13,.62)*(1.+a2*1.6)+vec3(.05,.22,.3)*smoothstep(.0,.3,a1),gz*(1.-vMat.x*.0));gGl=max(gGl,gz);
   vec4 cr=texture(uNoise,q*.16+.6);float ln=abs(cr.a-.5+a3*.03);float w=.012*uGold;
   float gd=(1.-smoothstep(w*.6,w,ln))*step(.02,uGold)*(1.-step(.5,vMat.y));
   c=mix(c,vec3(1.,.62,.16),gd);gEm=gd*.5;gGl=max(gGl,gd); }
 #else
 gEm=0.;
 #endif
 // glaze: deeper, pooled, finely crackled
 float cr=1.-smoothstep(.0,.018,abs(n2.a-.52+a3*.02));
 c=mix(c,c*(1.0+a2*1.4)*mix(1.,.72,cr*lod),gGl);gBump*=mix(1.,.30,gGl);
 // the foot of everything is dark and damp
 float nw=a2*.9+a1*.6;float wet=1.-smoothstep(.12,.75,vW.y-uWater-.18+nw);wet*=uPS<1.01?1.:.0;
 c*=mix(1.,.42,wet);gWet=max(gWet,wet*.85);
 vec2 huv=(vW.xz-uHBox.xy)/uHBox.zw;
 #ifndef TERRAIN
 #ifndef HERO
 float gh=vW.y-texture2D(uHMap,huv).r;float ao=mix(.38,1.,smoothstep(-.1,1.5,gh));c*=mix(1.,ao,step(uPS,1.01));
 #endif
 #endif
 #ifdef TERRAIN
 c*=mix(.5,1.,smoothstep(uWater-1.6,uWater+.3,vW.y))*(1.-.45*uHero.w*(1.-smoothstep(.12,.62,length((vW.xz-uHero.xz)*vec2(1.,1.)))));
 #endif
 c*=mix(vMat.w,1.,.12);
 diffuseColor.rgb=max(c,vec3(.002)); }`;
const FROUGH=`float roughnessFactor=mix(.88,.24,gGl);roughnessFactor=mix(roughnessFactor,.36,gWet*.75);`;
const FNOR=`#include <normal_fragment_maps>
{ vec3 g=(viewMatrix*vec4(gBump,0.)).xyz;normal=normalize(normal-(g-dot(g,normal)*normal)*mix(.62,.3,gWet)); }`;
const FEM=`#include <emissivemap_fragment>
{ vec3 e=vec3(0.);float k=vMat.y;
 if(k>.05){ if(k<=1.01){float on=smoothstep(uKiln.w,uKiln.w-7.,distance(vW,uKiln.xyz));float fl=.86+.14*sin(uTime*3.+floor(vW.x*.7)*4.+floor(vW.z*.7)*7.);
     float room=.55+.6*texture(uNoise,vW*.35).a;e=uWarm*1.9*on*fl*k*room;diffuseColor.rgb*=mix(1.,.2,on);}
   else e=vColor.rgb*(k-1.)*3.; }
 e+=diffuseColor.rgb*gEm*1.2;
 e+=uGlowC*uGlow;
 totalEmissiveRadiance+=e; }`;
const FOUT=`
{ vec3 V=normalize(cameraPosition-vW);vec3 Nw=inverseTransformDirection(normal,viewMatrix);
  float fr=pow(1.-clamp(dot(Nw,V),0.,1.),3.);
  outgoingLight+=uRim*fr*(.10+.22*gGl)*clamp(.45+Nw.y*.6+dot(Nw,uMoonDir)*.5,0.,1.)*(.35+diffuseColor.rgb*2.);
  float cy=clamp(1.-(vW.y-uWater)/3.2,0.,1.)*step(uWater-.05,vW.y);
  #ifndef TERRAIN
  if(cy>.02){float a=texture(uNoise,vec3(vW.xz*.11+vW.y*.05,uTime*.05)).a,b=texture(uNoise,vec3(vW.zx*.13-vW.y*.05,uTime*.043+.5)).a;
    float ca=pow(1.-clamp(abs(a-b)*4.2,0.,1.),2.6);outgoingLight+=uCaus*ca*cy*cy*diffuseColor.rgb*.55;}
  #endif
  outgoingLight=min(outgoingLight,vec3(3.5))*1.;outgoingLight=mix(outgoingLight,outgoingLight*1.6+vec3(.36,.22,.10),uFlash);
}
#include <opaque_fragment>
gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vW);`;
export function clay(opts={}){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,side:opts.double?THREE.DoubleSide:THREE.FrontSide,envMapIntensity:opts.env??1});
  const loc={uFlash:v(0),uGlow:v(0),uGlowC:v(new THREE.Color(opts.glow||'#ff6a20')),uFired:v(0),uGlazeP:v(0),uGold:v(0),uShell:v(1),uPS:v(opts.scale||1)};
  m.userData.u=loc;m.defines={...(opts.terrain?{TERRAIN:1}:{}),...(opts.hero?{HERO:1}:{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,loc);
    s.vertexShader=s.vertexShader.replace('#include <common>',VDEC).replace('#include <fog_vertex>',VEND);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',FDEC).replace('#include <color_fragment>',FCOL).replace('#include <roughnessmap_fragment>',FROUGH)
      .replace('#include <normal_fragment_maps>',FNOR).replace('#include <emissivemap_fragment>',FEM).replace('#include <opaque_fragment>',FOUT)};
  m.customProgramCacheKey=()=>'clay'+(opts.terrain?'T':'')+(opts.hero?'H':'');
  return m}
