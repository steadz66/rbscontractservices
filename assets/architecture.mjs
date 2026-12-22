import * as T from './three.min.mjs';
import {boards,alarm,alarmFeed,callPoint,callWall,inverter,meter,lamps,detectors} from './routes.mjs';

// Build at model scale in metres. Floors are independent throughout the animation.
export function architectureParts(building=new T.Group()){
 const plates=[], floors=[], systems=[], fans=[], batches=new Map();
 const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,16),disk=new T.CylinderGeometry(1,1,1,32);
 const oak=0xc4a586,steel=0x9ca9b0,slate=0x43515e,black=0x202a35,white=0xd3d4d2;
 const palette=[0xd19c60,0x74b3c9,0x87b8a3,0xc47767];
 const metals=[0x93918a,0x99a6ad,0x7d9193,0x974a41];
 const parts=[[],[],[],[]];

 const basic=new T.MeshStandardMaterial({metalness:.25,roughness:.61});
 const lit=new T.MeshBasicMaterial({color:0xffe5bc});
 const glass=new T.MeshPhongMaterial({color:0x97b3bd,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide});
 // A cool reflection across the glass contrasts with the warm interior.
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float u = vViewPosition.x * .55 + vViewPosition.y * .21;
   float sky = smoothstep(-6.,4.,-vViewPosition.y);
   float band = pow(max(0.,cos(u*2.7)),5.);
   diffuseColor.rgb *= .56 + sky*.7 + .59*band;
   diffuseColor.a *= .5 + .68*sky + .64*band;`);
 };
 const screen=new T.MeshBasicMaterial({color:0x657e8b});
 const mesh=new T.Object3D();
 let parent;
 function part(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const mat=typeof c==='number'?basic:c;
   const id=g.uuid+mat.uuid+parent.uuid;
   if(!batches.has(id))batches.set(id,{parent,mat,g,matrix:[],color:[]});
   mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,rz);mesh.updateMatrix();
   const b=batches.get(id);b.matrix.push(mesh.matrix.clone());b.color.push(c);
 }
 const B=(...p)=>part(box,...p), C=(...p)=>part(tube,...p);
 // Retain curved profiles on the furniture and plant, even at close range.
 const foliage=new T.SphereGeometry(1,9,6), cushion=new T.SphereGeometry(1,16,9);
 const backrest=cushion.clone();
 const points=backrest.attributes.position;
 for(let i=0;i<points.count;i++){
  const curve=x=>Math.sign(x)*Math.pow(Math.abs(x),.43);
  const x=curve(points.getX(i)),y=curve(points.getY(i));
  points.setXYZ(i,x*(.95-.06*y),y,points.getZ(i)-x*x*.71);
 }
 backrest.computeVertexNormals();
 const ring=new T.TorusGeometry(1,.028,5,40);
 const felt=0x687776,bronze=0x997451,aluminium=0xc4cbce;
 function plant(x,z,h=1){
   C(0xc6beb2,x,.345,z,.225,.54,.225);
   C(black,x,.62,z,.208,.018,.208);
   for(let i=0;i<14;i++){
    const a=i*2.4,t=.11+.16*(i%3)/3;
    const leaf=[0x344a39,0x6c7952,0x465b40,0x687050][i%4];
    part(foliage,leaf,x+t*Math.sin(a),.61+h*(.24+.08*Math.cos(i)),z+t*Math.cos(a),.082,h*(.27+i*.014),.042,.1,a,.38+.39*Math.cos(i));
   }
 }
 function chair(x,z,dir){
   part(cushion,slate,x,.53,z,.29,.068,.27);
   part(backrest,0x353f48,x,.823,z+dir*.232,.253,.303,.052,.11*dir,dir<0?Math.PI:0);
   C(black,x,.32,z,.035,.39,.035);
   for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5,dx=Math.sin(a),dz=Math.cos(a);
    B(slate,x+.13*dx,.177,z+.13*dz,.044,.04,.26,0,a);
    part(foliage,black,x+.26*dx,.125,z+.26*dz,.04,.046,.045);
   }
   for(const side of [-1,1]){
    B(steel,x+side*.254,.62,z,.025,.23,.024);
    B(black,x+side*.254,.717,z,.048,.048,.29);
   }
 }
 function desk(x,z){
   B(0xc3a787,x,.8,z,2.86,.062,1.23);
   B(black,x,.723,z,2.7,.075,.32);
   B(felt,x,1.03,z,2.72,.44,.035);
   for(const a of [-1,1]){
    for(const b of [-1,1]){
     B(black,x+a*1.28,.42,z+.49*b,.055,.7,.055);
     const cx=x+a*.7;
     B(slate,cx,.86,z+b*.145,.36,.03,.19);
     B(black,cx,1,z+b*.17,.045,.37,.045);
     B(black,cx,1.26,z+b*.18,.77,.45,.043);
     B(screen,cx,1.27,z+b*.204,.735,.4,.012);
     B(slate,cx,.846,z+b*.438,.43,.021,.14);
     part(foliage,white,cx+.32,.86,z+b*.438,.038,.022,.056);
     chair(cx,z+b*.99,b);
    }
   }
 }
 function lounge(){
   B(0x586266,-3.28,.083,1,3.7,.02,2.64);
   for(const sign of [-1,1]){
    const x=-3.25+sign*1.19;
    for(const side of [-1,1])for(const dz of [-1,1])B(black,x+.32*side,.22,1+.77*dz,.06,.26,.06);
    B(0x97826d,x,.36,1,.92,.24,2.05);
    B(0x988674,x+sign*.41,.64,1,.22,.65,2.05,0,0,-sign*.09);
    for(const dz of [-1,1]){
     B(0xa99178,x,.62,1+dz*.97,.92,.51,.16);
     part(cushion,0xc4b4a4,x,.515,1+dz*.43,.45,.131,.58);
     part(cushion,0xc9bba7,x+sign*.26,.8,1+dz*.43,.135,.312,.53,0,0,-sign*.2);
    }
   }
   C(black,-3.25,.325,1,.16,.43,.16);C(oak,-3.25,.565,1,.55,.055,.55);
   B(white,-3.34,.606,1.04,.36,.034,.23,0,.3);
   plant(-4.99,-1.44,1.63);
   // Cabinetry and shelves on the back wall of the breakout area.
   B(black,-2.56,.59,-2.99,3.52,1.04,.79);
   B(white,-2.56,1.14,-2.99,3.59,.065,.87);
   for(let i=0;i<6;i++)B(oak,-4+i*.575,.59,-2.58,.55,.94,.05);
   for(const y of [1.76,2.3])B(oak,-2.56,y,-3.25,3.52,.045,.52);
 }
 function lobbySign(){
   if(typeof document==='undefined')return;
   const label=document.createElement('canvas');label.width=768;label.height=240;
   const ctx=label.getContext('2d');
   ctx.fillStyle='#af633b';
   const shape=new Path2D('M29 200V91L74 66V200ZM91 200V47L136 21V200ZM153 200V68L198 94V200Z');
   ctx.fill(shape);
   ctx.fillStyle='#2a3743';ctx.font='bold 216px Arial';ctx.fillText('RBS',232,192);
   const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
   const logo=new T.Mesh(new T.PlaneGeometry(1.71,.54),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
   logo.position.set(-3.41,.614,1.048);parent.add(logo);plates.push(logo);
 }
 // The cabinet fronts show isolators, DIN rails and rows of breakers.
 // Numbered board plates remain legible when the floors are pulled apart.
 function plate(n,x,y,z){
   if(typeof document==='undefined')return;
   const label=document.createElement('canvas');label.width=256;label.height=80;
   const ctx=label.getContext('2d');
   ctx.fillStyle='#122133';ctx.fillRect(0,0,256,80);
   ctx.fillStyle='#daa06d';ctx.fillRect(0,0,16,80);
   ctx.fillStyle='#fff';ctx.font='bold 64px sans-serif';ctx.textAlign='center';
   ctx.fillText('DB '+n,134,63);
   const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
   const sign=new T.Mesh(new T.PlaneGeometry(1.22,.38),new T.MeshBasicMaterial({map}));
   sign.position.set(x,y,z);parent.add(sign);plates.push(sign);
 }
 function cabinet(x,y,z,mat){
   B(0x41484d,x,y,z,1.29,1.62,.48);
   B(steel,x,y,z+.25,1.22,1.55,.06);
   B(0x83898d,x,y,z+.29,1.06,1.33,.035);
   for(const level of [-.41,0,.41]){
    B(black,x,y+level,z+.32,.99,.31,.045);
    for(let j=0;j<6;j++){
     const px=x-.397+j*.159;
     B(white,px,y+level,z+.358,.139,.264,.053);
     B(j===0?0xac5742:slate,px,y+level,z+.399,.102,.114,.05);
    }
   }
   B(mat,x,y+.74,z+.3,.87,.055,.06);
   B(glass,x,y,z+.449,1.07,1.33,.018);
   B(black,x+.578,y,z+.37,.041,.22,.135);
 }
 for(let n=0;n<4;n++){
  parent=new T.Group();floors.push(parent);building.add(parent);
  const mat=palette.map(color=>new T.MeshStandardMaterial({color,emissive:color,roughness:.45}));systems.push(mat);
  // Recessed spandrels, continuous aluminium cappings and a shadow gap.
  const finish=[0xc7bbae,0x939798,0xa5a5a0,0x777f84][n];
  B(black,0,-.24,0,12.36,.16,7.48);
  B(0x536371,0,-.117,0,12.49,.136,7.58);
  B(0xc2c7c7,0,-.025,0,12.55,.06,7.62);
  B(finish,0,.038,0,12.27,.064,7.32);
  B(steel,0,-.202,3.79,12.46,.024,.044);
  for(let i=-6;i<=6;i++)B(black,i,-.117,3.797,.016,.126,.018);
  if(!n){
   B(slate,0,-.373,0,13.02,.18,8.12);
   B(black,0,-.569,0,13.45,.204,8.44);
   B(steel,0,-.7,0,13.52,.058,8.53);
   for(let i=0;i<4;i++){
    B(0xbfbcb4,-2.56,-.042-i*.154,3.94+i*.29,3.82,.155,.41);
    B(0xe0dad0,-2.56,.034-i*.154,4.135+i*.29,3.82,.02,.065);
   }
  }
  if(n===0||n===3){
   for(let x=-5;x<=5;x++)B(0x7a7e7e,x,.071,0,.009,.002,7.3);
   for(let z=-3;z<=3;z++)B(0x7a7e7e,0,.071,z,12.27,.002,.009);
  }
  if(n===3)break;
  // Curtain wall spines meet the soffit of the floor above.
  for(let x=-6;x<=6;x++){
   B(black,x,1.71,-3.55,.062,3.28,.13);
   B(steel,x,1.71,-3.478,.023,3.28,.016);
   if(x<6)B(glass,x+.5,1.71,-3.55,.95,3.28,.018);
  }
  for(let z=-3.5;z<3.6;z++){
   B(black,-6,1.71,z,.1,3.28,.065);
   if(z<3.5)B(glass,-6,1.71,z+.5,.018,3.28,.96);
  }
  for(let h of [.21,2.77,3.26]){
   B(slate,0,h,-3.55,12,.07,.12);B(slate,-6,h,0,.12,.07,7.2);
  }
  for(let x of [-5.94,-.38,5.94])for(let z of [-3.5,3.5]){
   B(0x818c93,x,1.71,z,.159,3.28,.17);
   for(const sign of [-1,1])B(aluminium,x,1.71,z+sign*.095,.189,3.28,.023);
   B(slate,x,.164,z,.24,.18,.24);
  }
  // Glazed return with vertical fins frames the roof duct riser.
  B(glass,5.97,1.71,-1.85,.036,3.28,3.23);
  for(let j=0;j<8;j++){
   const z=-3.38+j*.29;
   B(j%3===0?steel:slate,6.117,1.71,z,.1,3.28,.04,0,-.28);
  }
  B(slate,0,3.228,3.48,12.09,.2,.16);
  B(steel,0,3.118,3.48,12.14,.032,.195);
  for(const x of [-3.35,2.7]){
   B(black,x,3.239,-.43,.119,.21,7.07);
   B(lit,x,2.96,-1.84,2.88,.04,.095);
   for(const d of [-1.33,1.33])B(slate,x+d,2.55,1.45,.016,.5,.016);
  }
  // Lift and timber-lined service core.
  B(0x455364,1.5,1.48,-2.31,3.4,2.84,2.3);
  for(let x=.1;x<3.2;x+=.14) B(oak,x,1.43,-1.13,.085,2.75,.07);
  for(let x of [1.12,1.9]) B(steel,x,1.21,-1.065,.75,2.24,.08);
  B(lit,1.5,2.46,-1.02,.78,.07,.04);
  B(black,2.52,1.24,-1.06,.14,.38,.1);
  if(n===0){
    // Stone reception counter, fluted wall and inset illuminated lettering.
    B(0x273038,-3.3,1.658,-1.77,4.79,3.17,.43);
    for(let i=0;i<11;i++)B(bronze,-1.04-i*.082,1.595,-1.48,.043,3.05,.106);
    B(lit,-3.32,2.67,-1.525,4.71,.037,.053);
    for(const x of [-4.58,-4.18,-3.78]){
     C(bronze,x,2.54,-.17,.015,1.22,.015);
     part(foliage,lit,x,1.93,-.17,.126,.126,.126);
    }
    lobbySign();
    B(black,-2.9,.55,.5,3.71,.95,.89);
    B(0xeadfce,-2.9,1.022,.5,3.84,.114,1.02);
    B(0xe1d9cb,-3.41,.616,1,2.81,.787,.086);
    for(let j=0;j<10;j++)B(oak,-1.975+j*.101,.626,1,.067,.81,.108);
    B(lit,-2.9,.193,.958,3.68,.04,.04);
    B(black,-1.69,1.285,.41,.67,.41,.06);
    plant(-5.3,-.89,1.42);plant(-.55,.66,1.36);
    B(0x444e54,.265,1.69,-.74,.106,3.22,4.66);
    for(let j=0;j<17;j++)B(oak,.185,1.68,1.53-j*.126,.082,3.18,.055);
    for(let x of [1.4,2.8,4.2]){
      B(0x30393e,x,1.2,1.06,1.32,2.2,1.05);
      B(0xb2b8b8,x,1.25,1.62,1.21,2.02,.075);
      B(black,x,1.75,1.67,.79,.44,.03);B(screen,x,1.77,1.7,.48,.24,.02);
      for(let j=0;j<3;j++)C(j===0?0x638866:black,x-.22+j*.205,1.385,1.686,.052,.064,.052,Math.PI/2);
      B(black,x+.49,1.1,1.691,.055,.26,.059);
      for(let j=0;j<5;j++) B(slate,x,.48+.085*j,1.665,.84,.045,.04);
      B(mat[0],x,2.41,1.07,.22,.29,.22);
      if(x===4.2)cabinet(x,1.25,1.49,mat[0]);
      if(x===2.8){
       B(black,...meter.slice(0,3),.86,.69,.12);
       B(mat[2],x,1.78,1.8,.71,.49,.05);
       for(let v=0;v<4;v++)B(slate,x-.23+v*.15,1.78,1.836,.08,.22,.02);
      }
    }
  }else{
    if(n===1)lounge();
    else{desk(-3.46,1.27);desk(-3.46,-1.84);}
    if(n===2)desk(2.48,1.4);
    else{
     B(oak,2.85,.79,1.25,3.93,.078,1.26);
     B(black,2.85,.464,1.25,2.95,.575,.57);
     B(glass,2.425,1.67,3.08,4.38,3.21,.016);
     for(const x of [.24,1.72,3.17,4.62])B(slate,x,1.68,3.09,.038,3.2,.048);
     for(const y of [.12,2.66,3.25])B(slate,2.43,y,3.09,4.39,.043,.046);
     for(const x of [1.3,2.5,3.7])B(0x34383b,x,.837,1.25,.232,.013,.146);
     for(let b of [-1,1]){
      B(black,2.97+b*1.55,.42,1.25,.18,.75,1.05);
      for(let i=0;i<4;i++)chair(1.42+i,1.25+b*1.12,b);
     }
     B(glass,.24,1.45,1.3,.03,2.75,4.2);B(black,.24,1.45,2.96,.05,2.75,.05);
    }
    plant(-.87,2.78,1.42);plant(-5.53,-2.88,1.57);
  }
  const [bx,by,bz]=boards[n];
  plate(n,bx,n?2.43:2.19,n?1.49:1.94);
  if(n){
   B(0x5a6874,bx,1.677,bz-.29,1.33,3.21,.125);
   cabinet(bx,by,bz,mat[0]);
   B(mat[0],(6.07+bx)/2,.38,bz,6.07-bx,.105,.105);
   B(mat[0],bx,.5,bz,.105,.24,.105);
  }
  // Incoming supplies, local lighting feeds and actual diffuser drops.
  B(mat[0],bx,(by+2.78)/2,bz,.115,2.78-by,.115);
  if(!n)B(mat[0],5.135,2.78,bz,1.87,.1,.1);
  B(mat[0],bx,2.78,2.02,.088,.09,1.92);
  B(mat[0],(bx+lamps[0])/2,2.78,2.98,bx-lamps[0],.09,.105);
  for(const x of lamps){
   B(0x464340,x,2.39,1.43,3.48,.104,.16);
   B(lit,x,2.32,1.45,3.45,.055,.17);
   B(mat[0],x,2.78,2.215,.075,.075,1.53);
   B(mat[0],x,2.55,1.45,.075,.46,.075);
   B(mat[1],x,2.61,-1.26,.39,.25,2.5);
   B(mat[1],x,2.5,-.01,.41,.22,.4);
   B(white,x,2.42,-.01,.94,.08,.68);
   for(let i=-3;i<=3;i++)B(slate,x+i*.107,2.374,-.01,.044,.023,.56);
  }
  B(mat[1],1.135,2.61,-2.51,8.97,.32,.52);
  for(let x=-3.2;x<5.5;x+=.77) B(steel,x,2.61,-2.51,.044,.35,.56);
  B(mat[3],-.535,2.53,.16,9.99,.065,.065);
  for(const x of detectors){
    C(white,x,2.39,.16,.165,.1,.165);C(mat[3],x,2.47,.16,.065,.17,.065);
    C(mat[3],x,2.335,.16,.066,.03,.066);
  }
  // Each floor carries its own return, skirting and manual call point.
  const [wx,wy,wz]=callWall.centre;
  const [width,height,depth]=callWall.size;
  B(0xb1b6b6,...callWall.centre,...callWall.size);
  B(slate,wx,.14,wz,width+.018,.14,depth+.022);
  B(steel,wx+width/2,wy,wz,.024,height,depth+.008);
  const [cx,cy,cz]=callPoint.centre;
  const front=cz+callPoint.size[2]/2;
  B(mat[3],cx,cy,cz,...callPoint.size);
  B(lit,cx,cy-.01,front+callPoint.face[2]/2,...callPoint.face);
  B(mat[3],cx,cy,(wz+cz)/2,.045,.045,cz-wz);
  if(!n){
   const [x,y,z]=alarm;
   B(steel,x,1.4,alarmFeed[1][2],1.19,2.7,.09);
   B(0x603431,x,y,z,1.07,1.17,.35);
   B(mat[3],x,y,z+.175,1.04,1.14,.055);
   for(let k=0;k<3;k++)B(k?0xab8458:0x77906b,x+.32,y+.29-.104*k,z+.24,.118,.047,.037);
   B(black,x,y+.19,z+.2,.92,.54,.04);
   B(screen,x-.09,y+.19,z+.239,.58,.29,.04);
   for(let j=0;j<4;j++)B(white,x-.3+j*.2,y-.32,z+.2,.099,.098,.045);
   for(let i=1;i<alarmFeed.length;i++){
    const [ax,ay,az]=alarmFeed[i-1],[bx,by,bz]=alarmFeed[i];
    B(mat[3],(ax+bx)/2,(ay+by)/2,(az+bz)/2,
      Math.abs(ax-bx)+.06,Math.abs(ay-by)+.06,Math.abs(az-bz)+.06);
   }
  }
  B(slate,5.74,1.32,-1.83,.25,.92,.55);
  B(mat[2],5.89,1.39,-1.82,.04,.46,.4);
 }
 const m=systems[3];
 for(let i of [-1,1]){
  B(0x64717b,0,.21,3.68*i,12.4,.33,.14);B(0x64717b,6.15*i,.21,0,.12,.33,7.36);
  B(aluminium,0,.392,3.68*i,12.46,.04,.19);B(aluminium,6.15*i,.392,0,.19,.04,7.36);
 }
 // PV racks with individual cells.
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){
  const x=-4.69+a*1.98,z=-2.16+b*2.13;
  B(black,x,.23,z,1.71,.25,1.26);
  B(steel,x,.55,z,1.92,.09,1.94,.29);
  B(m[2],x,.486,z,.052,.085,2.13);
  B(0x233849,x,.61,z,1.84,.05,1.86,.29);
  for(let i=-3;i<=3;i++){
   B(0x5a7485,x+i*.245,.64,z,.015,.012,1.84,.29);
   B(0x5a7485,x,.64-i*.069,z+i*.23,1.84,.01,.015,.29);
  }
 }
 for(let z of [-1.98,.32]){
  // Isolation feet, louvres, inspection doors, end grilles and axial fans.
  for(const x of [1.15,3,4.8])for(const dz of [-.68,.68]){
   B(0x686d71,x,.162,z+dz,.39,.19,.41);B(black,x,.279,z+dz,.32,.075,.34);
  }
  B(0x313c41,3,.362,z,4.34,.112,1.91);
  B(0xa5acaa,3,.936,z,4.24,1.052,1.83);
  B(0xb6bdba,3,1.424,z,4.312,.084,1.9);
  B(black,3,1.349,z,4.251,.021,1.843);
  for(const sign of [-1,1]){
   const face=z+.928*sign;
   for(const x of [1.64,2.99]){
    B(black,x,.902,face,1.24,.816,.03);
    for(let k=0;k<12;k++)B(0x707e85,x,.543+k*.065,face+.021*sign,1.225,.029,.04,.28*sign);
    B(0x969f9f,x,.902,face+.036*sign,.023,.842,.026);
   }
   for(const x of [3.99,4.68]){
    B(slate,x,.894,face,.653,.85,.025);
    B(0xacb5b6,x,.894,face+.016*sign,.617,.819,.022);
    B(black,x+.196,.917,face+.04*sign,.042,.222,.035);
   }
   B(bronze,3.904,1.166,face+.035*sign,.24,.089,.03);
   B(black,3+sign*2.13,.912,z,.048,.789,1.625);
   for(let j=0;j<12;j++)B(0x687783,3+sign*2.162,.552+j*.066,z,.053,.028,1.614);
  }
  for(let x of [1.69,3,4.31]){
   part(disk,slate,x,1.49,z,.586,.073,.586);
   part(disk,black,x,1.531,z,.525,.024,.525);
   const rotor=new T.Group();parent.add(rotor);rotor.position.set(x,1.57,z);fans.push(rotor);
   const roof=parent;parent=rotor;
   for(let j=0;j<7;j++){
    const t=j*2*Math.PI/7;
    part(foliage,0x7c878d,.271*Math.sin(t),0,.271*Math.cos(t),.121,.026,.236,.09,t+.38);
   }
   parent=roof;C(steel,x,1.618,z,.096,.082,.096);
   for(const r of [.17,.29,.404,.537])part(ring,0x35414c,x,1.662,z,r,r,r,Math.PI/2);
   for(let k=0;k<4;k++)B(slate,x,1.669,z,1.07,.018,.016,0,k*Math.PI/4);
  }
 }
 // Copper flow and return on roof supports in front of the plant.
 for(const z of [1.73,1.925]){
  C(0xa07b5d,3.11,.394,z,.054,4.43,.054,0,0,Math.PI/2);
  for(const x of [.9,5.32]){
   C(0xa07b5d,x,.327,z,.054,.217,.054);
   part(foliage,bronze,x,.394,z,.055,.055,.055);
  }
 }
 for(const x of [1.13,2.64,4.77]){
  B(slate,x,.194,1.83,.132,.246,.584);
  B(steel,x,.317,1.83,.177,.065,.59);
 }
 // PV inverter, channels to both air handling units and the service risers.
 B(steel,...inverter.slice(0,3),.87,1.43,.52);
 B(0x2f383d,.48,.941,3.27,.67,.57,.062);
 for(let i=0;i<5;i++)B(slate,.48,.34+i*.06,3.257,.54,.025,.032);
 for(let i=0;i<7;i++)B(slate,.922,.41+i*.13,2.99,.039,.025,.37);
 B(m[2],.48,1.018,3.32,.418,.173,.04);
 for(const z of [-1.98,.32])B(m[1],5.36,.91,z,.52,.39,.39);
 B(m[1],5.62,.91,-1.095,.38,.39,3.21);
 for(let i=0;i<7;i++)B(slate,5.62,.91,.32-i*.446,.409,.424,.029);
 const risers=[];
 function riser(k,x,z,from,to,r){
  const shaft=new T.Mesh(box,systems[from[0]][k]);
  building.add(shaft);risers.push({shaft,x,z,from,to,r});
 }
 riser(0,6.07,1.06,[0,2.78],[2,.38],.12);
 riser(1,5.62,-2.51,[0,2.61],[3,.91],.42);
 riser(2,5.74,-1.83,[0,2.48],[3,.28],.09);
 const [rx,ry,rz]=alarmFeed.at(-1);
 riser(3,rx,rz,[0,ry],[2,2.53],.085);
 for(const {parent,g,mat,matrix,color} of batches.values()){
   const level=floors.indexOf(parent);
   if(level!==-1&&mat===basic&&g===box){
    for(let i=0;i<matrix.length;i++)parts[level].push({matrix:matrix[i],color:color[i]});
    continue;
   }
   const set=new T.InstancedMesh(g,mat,matrix.length);
   matrix.forEach((transform,i)=>{set.setMatrixAt(i,transform);if(mat===basic)set.setColorAt(i,new T.Color(color[i]));});
   parent.add(set);
 }
 return {parts,basic,lit,glass,screen,plates,floors,systems,fans,risers,palette,metals};
}
