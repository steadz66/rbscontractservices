import * as T from './three.min.mjs';
import {callPoint,routes,focusRoute,positions} from './routes.mjs';

// Batch overlapping feeds into single strokes. Flow markers travel the entire
// route at constant speed, even while the user separates the floors.
export function flows(scene,palette){
 const origin=new T.Object3D(),up=new T.Vector3(0,1,0);
 const segments=routes.reduce((sum,r)=>sum+r.points.length-1,0);
 function batch(geometry,max,order,opacity=1){
  const mat=new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,opacity});
  // Thin alarm cables need much less lift than ductwork. Keep their lines
  // and moving lights behind the glass on the front of the call points.
  geometry.setAttribute('traceLift',new T.InstancedBufferAttribute(new Float32Array(max),1));
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float traceLift;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n gl_Position.z -= traceLift;');
  };
  const mesh=new T.InstancedMesh(geometry,mat,max);
  mesh.frustumCulled=false;mesh.renderOrder=order;scene.add(mesh);
  return mesh;
 }
 const wire=()=>new T.CylinderGeometry(1,1,1,10);
 const ball=()=>new T.SphereGeometry(1,10,8);
 const strokes=batch(wire(),segments,3,.83),halo=batch(wire(),segments,2,.08);
 const ends=batch(ball(),routes.length*2,4,.94),dots=batch(ball(),routes.length,5);
 // Keep the fittings visible at the ends of runs even behind a slab.
 const fittings=batch(new T.BoxGeometry(),routes.length*6,4);
 const dark=new T.Color(0x122133),ivory=new T.Color(0xfff2cc);
 const core=new T.Color(0xfff8e6),tints=palette.map(c=>new T.Color(c));
 const dir=new T.Vector3();
 const set=(mesh,color,system)=>{
  origin.updateMatrix();mesh.setMatrixAt(mesh.count,origin.matrix);
  mesh.geometry.attributes.traceLift.setX(mesh.count,system===3?.00046:.0046);
  mesh.setColorAt(mesh.count++,color);
 };
 const flush=mesh=>{
  mesh.instanceMatrix.needsUpdate=true;
  mesh.geometry.attributes.traceLift.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 };
 let last='',paths=[];
 function rebuild(choice,lift){
  paths=[];fittings.count=strokes.count=halo.count=ends.count=0;
  const used=new Set();
  const overview=choice===4;

  for(const [index,r] of routes.entries()){
   if(!focusRoute(choice,r))continue;
   const points=positions(r,lift).map(p=>new T.Vector3(...p));
   const tint=tints[r.system];
   const path=new T.CurvePath();
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const length=dir.subVectors(b,a).length();
    if(length<.001)continue;
    path.add(new T.LineCurve3(a,b));
    const key=[a.toArray(),b.toArray()].sort().join('/');
    if(used.has(key))continue;
    used.add(key);
    origin.position.lerpVectors(a,b,.5);
    origin.quaternion.setFromUnitVectors(up,dir.normalize());
    const radius=overview?.016:.023;
    origin.scale.set(radius,length,radius);set(strokes,tint,r.system);
    origin.scale.set(radius*3,length,radius*3);set(halo,tint);
   }
   const end=points.at(-1);
   origin.quaternion.identity();
   function detail(w,h,d,color,dx=0,dy=0,dz=0){
    origin.position.copy(end);origin.position.x+=dx;origin.position.y+=dy;origin.position.z+=dz;
    origin.scale.set(w,h,d);set(fittings,color);
   }
   if(r.to==='luminaire'){
    detail(3.46,.12,.17,dark);
    detail(3.41,.068,.175,overview?ivory:tint,0,-.042);
   }else if(r.to==='diffuser'){
    detail(.95,.105,.66,dark);
    for(let j=-2;j<=2;j++)detail(.13,.12,.65,tint,j*.175);
   }else if(r.to==='detector'){
    detail(.32,.115,.28,ivory,0,.044);
   }else if(r.to==='call point'){
    detail(...callPoint.size,tint);
    detail(...callPoint.face,ivory,0,-.01,(callPoint.size[2]+callPoint.face[2])/2);
   }
   for(const point of [points[0],end]){
    // The break glass face marks the endpoint itself, even at phone scale.
    if(point===end&&r.to==='call point')continue;
    const key=point.toArray().join();
    if(used.has(key))continue;
    used.add(key);origin.position.copy(point);
    origin.scale.setScalar(overview?.052:.078);set(ends,tint,r.system);
   }
   if(!overview||index%5===0)paths.push({path,length:path.getLength(),offset:index*.361,system:r.system});
  }
  for(const mesh of [strokes,halo,ends,fittings])flush(mesh);
 }
 return (choice,lift,clock,motion,mode)=>{
  const solid=mode==='solid',overview=choice===4;
  for(const m of [strokes,halo,ends,dots])m.material.depthTest=solid;

  fittings.visible=halo.visible=!solid;
  ends.visible=strokes.visible=!solid||!overview;
  dots.visible=motion;
  const key=choice+'/'+lift;
  if(key!==last){rebuild(choice,lift);last=key}
  strokes.material.opacity=solid?.64:overview?.72:.93;
  if(!motion)return;
  dots.count=0;
  for(const {path,length,offset,system} of paths){
   const u=(clock*2.45/length+offset)%1;
   origin.position.copy(path.getPoint(u));
   origin.scale.setScalar((choice===4?.045:.076)*Math.min(1,u*14,(1-u)*14));
   set(dots,core,system);
  }
  flush(dots);
 };
}
