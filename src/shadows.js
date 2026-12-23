import * as T from 'three'
import {rooms} from './case.js'
import {roomAt} from './plan.js'
// Keep the shadow texels close to the investigator. Walls and ceilings are
// receivers only, so the closed roof never puts a whole room in shadow.
export function shadows(renderer,scene){
 const res=1536,depth=new T.WebGLRenderTarget(res,res,{depthTexture:new T.DepthTexture(res,res,T.UnsignedIntType)})
 const eye=new T.OrthographicCamera(-1,1,1,-1,.1,64),override=new T.MeshDepthMaterial({side:T.DoubleSide})
 eye.layers.set(1)
 const matrix=new T.Matrix4(),center=new T.Vector3(),origin=new T.Vector3()
 const uniforms={depthAtlas:{value:depth.depthTexture},shadowVP:{value:matrix},studio:{value:0},elapsed:{value:0}}
 let room,then=-1
 function update(p,t){
  uniforms.elapsed.value=t
  const area=p?roomAt(p):'hall'
  if(room===area&&t-then<.125)return
  room=area;then=t
  const bounds=rooms[area]
  if(bounds)center.set((bounds[2]+bounds[3])/2,1,(bounds[4]+bounds[5])/2)
  else if(area==='yard')center.set(p.x,1,p.z)
  else center.set(0,1,-5)
  const radius=bounds?7:area==='yard'?15:11
  eye.left=eye.bottom=-radius;eye.right=eye.top=radius;eye.updateProjectionMatrix()
  origin.set(-8,21,6)
  eye.position.copy(origin).add(center);eye.lookAt(center);eye.updateMatrixWorld()
  matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  scene.overrideMaterial=override
  renderer.setRenderTarget(depth);renderer.render(scene,eye)
  renderer.setRenderTarget(null);scene.overrideMaterial=null
 }
 const shader=`
 uniform sampler2D depthAtlas;
 uniform mat4 shadowVP;
 uniform float studio;
 uniform float elapsed;
 float coverage(vec3 p,vec3 n){
  vec4 proj=shadowVP*vec4(p+n*.013,1.);
  vec3 q=proj.xyz*.5+.5;
  float edge=max(abs(q.x-.5),abs(q.y-.5));
  if(edge>=.5||q.z<0.||q.z>1.)return 0.;
  float occ=0.;
  for(int dx=-1;dx<=1;dx++)for(int dy=-1;dy<=1;dy++){
   float dep=texture2D(depthAtlas,q.xy+vec2(float(dx),float(dy))*(1.15/${res}.0)).x;
   occ+=step(dep+.00026,q.z);
  }
  return (1.-smoothstep(.42,.495,edge))*occ/9.;
 }`
 return {uniforms,shader,update,refresh:()=>{then=-1}}
}
