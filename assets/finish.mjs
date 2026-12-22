// The same box faces drive the offline lighting pass and the real-time model.
// Group by floor so the light stays on the surface when the user pulls it apart.
import * as T from './three.min.mjs';
export const size=2048;
export function surfaces(parts){
 const patches=[];
 for(const [level,boxes] of parts.entries()){
  for(const {matrix,color} of boxes){
   const axes=[0,1,2].map(i=>new T.Vector3().setFromMatrixColumn(matrix,i));
   const centre=new T.Vector3().setFromMatrixPosition(matrix);
   for(let i=0;i<3;i++)for(const side of [-1,1]){
    const u=axes[(i+1)%3].clone().multiplyScalar(side);
    const v=axes[(i+2)%3].clone();
    const origin=centre.clone().addScaledVector(axes[i],side*.5).addScaledVector(u,-.5).addScaledVector(v,-.5);
    const width=Math.max(2,Math.ceil(u.length()*20-1e-6)),height=Math.max(2,Math.ceil(v.length()*20-1e-6));
    patches.push({origin,u,v,width,height,color,level});
   }
  }
 }
 let left=0,top=0,row=0;
 // Deterministic, including equal-height faces. One pixel gutter on each side.
 for(const p of patches.slice().sort((a,b)=>b.height-a.height)){
  if(left+p.width+2>size){top+=row;row=0;left=0}
  p.x=left+1;p.y=top+1;
  left+=p.width+2;row=Math.max(row,p.height+2);
 }
 if(top+row>size)throw Error('Surface atlas requires '+(top+row)+' rows');
 return patches;
}
export function finish(floors,parts,atlas){
 atlas.flipY=false;atlas.generateMipmaps=false;
 atlas.minFilter=atlas.magFilter=T.LinearFilter;
 atlas.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshBasicMaterial({map:atlas,vertexColors:true});
 material.color.setScalar(2);
 const patches=surfaces(parts);
 floors.forEach((floor,n)=>{
  const vertices=[],uv=[],indices=[],colors=[];
  const pt=new T.Vector3(),tint=new T.Color();
  for(const p of patches){
   if(p.level!==n)continue;
   const i=vertices.length/3;
   tint.setHex(p.color);
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    pt.copy(p.origin).addScaledVector(p.u,a).addScaledVector(p.v,b);
    vertices.push(pt.x,pt.y,pt.z);
    colors.push(tint.r,tint.g,tint.b);
    uv.push((p.x+a*p.width)/size,(p.y+b*p.height)/size);
   }
   indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  floor.add(new T.Mesh(geo,material));
 });
 return material;
}
