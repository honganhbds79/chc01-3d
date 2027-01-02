/**
 * ĐỘNG CƠ 3D REAL-TIME WALKTHROUGH TỔNG QUÁT CHUẨN MODERN LUXURY TDCB38 (MỌI LOẠI DIỆN TÍCH Mxx):
 *   - Đọc trực tiếp file thông số JSON đã trích xuất từ Mxx-00.py & Tour-Mxx-00.json
 *   - Dựng chuẩn từng milimet sàn 2K (gỗ sồi, đá Calacatta, gạch Travertine, sàn gỗ ban công),
 *     tường kèm len chân tường, khuôn cửa gỗ nổi, cửa sổ Xingfa kèm rèm 2 lớp, cửa lùa ban công, lan can kính
 *   - Điêu khắc đồng bộ toàn bộ đồ đạc TDCB38: giường đầu múi dọc + 5 gối Houndstooth, tủ bo góc LED,
 *     vách TV lam sóng 3D + OLED 65", sofa chữ L nhiều múi, bàn ăn Calacatta + ghế tựa cong + đèn chùm vàng 5 bóng,
 *     tủ bếp 2 tone hắt LED 3000K + vòi cổ ngỗng + lò nướng kính đen, 2 WC 5 sao gương tròn LED, bộ bàn trà ban công
 *   - Quỹ đạo Steadicam 60 FPS không phanh khựng bám sát 100% đường đi không đụng tường của Tour-Mxx-00.json
 *   - Cắt lát 3D thời gian thực + tia quét Laser BIM + cửa chính gỗ tự mở 85° + tĩnh hóa bóng đổ 4K tăng tốc 2×!
 */
import * as THREE from 'three';
import {createRoomGarden} from './cay-noi-that.mjs?v=24';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { createLuxuryMaterials } from './materials_tdcb38.mjs?v=20';

export const S = 0.0086;
export const H = 2.86;

const BACK_RY = { N: 0, S: Math.PI, W: Math.PI * 0.5, E: -Math.PI * 0.5 };
const BACK_IN = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };

function framePt(box4, back, u, v) {
  const [x0, y0, x1, y1] = box4;
  if (back === 'S') return [x0 + u, y0 + v];
  if (back === 'N') return [x0 + u, y1 - v];
  if (back === 'E') return [x0 + v, y0 + u];
  return [x1 - v, y0 + u];
}

export function buildInteractiveTDCB38Scene(scene, spec, opts = {}) {
  const isMobile = Boolean(opts.isMobile);
  const maxAniso = opts.maxAniso || (isMobile ? 4 : 16);
  const unitCode = opts.unitCode || spec.arch;
  const floorLabel = opts.floorLabel || 'Tầng 08';
  const skyYaw = opts.skyYaw ?? 0.84;
  const M = createLuxuryMaterials({ isMobile, maxAniso });
  const B = spec.mota.bounds;
  const CX = B.cx, CY = B.cy;
  const toX = px => (px - CX) * S;
  const toZ = py => (py - CY) * S;

  // Mặt phẳng cắt lát 3D (1.66m khi Dollhouse -> 3.35m khi vào nhà)
  const clipY = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.66);
  const activeClips = [clipY];
  for (const [k, mat] of Object.entries(M)) {
    if (k === 'contactShadow') continue;
    mat.clippingPlanes = activeClips;
    mat.clipShadows = true;
  }
  for (const k of ['wallCream', 'wallPanel', 'bathTile', 'charcoalCab', 'charcoalLight', 'charcoalDark', 'flutedSlat', 'doorWood']) {
    M[k].side = THREE.DoubleSide;
  }

  const root = new THREE.Group();
  scene.add(root);
  const ceilingGroup = new THREE.Group();
  root.add(ceilingGroup);

  // Build soft textiles once. Keep the original bounds and share shaded materials.
  const clothMaterials=new Map();
  function upholstery(mat,w,h,d,r,seed) {
    const pillow=mat===M.pillowDark||mat===M.pillowHound||(mat===M.duvetWhite&&w<1);
    const linen=mat===M.sofaLinen, seat=linen&&h<.25;
    const spread=!pillow&&!linen;
    const U=isMobile?14:20,V=isMobile?10:15;
    const geo=new THREE.BoxGeometry(w,h,d,spread?U*2:U,pillow||linen&&!seat?V:4,seat||spread?V:4);
    const pos=geo.attributes.position;
    const colors=new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
    const clamp=(v,m)=>Math.min(m,Math.max(-m,v));
    const radius=Math.min(r,w*.45,h*.45,d*.45);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const u=clamp(x*2/w,1),v=clamp(y*2/h,1),q=clamp(z*2/d,1);
      const ax=clamp(x,w*.5-radius),ay=clamp(y,h*.5-radius),az=clamp(z,d*.5-radius);
      const f=radius/Math.max(.001,Math.hypot(x-ax,y-ay,z-az));
      let X=ax+f*(x-ax),Y=ay+f*(y-ay),Z=az+f*(z-az),shade=1;
      if(pillow){
        const tuft=(1-u*u)*(1-v*v);
        const pleats=.5+.5*Math.sin(15*u+v*2+seed);
        X*=1-.045*(1-v*v);
        Y*=1-.078*(1-u*u)+.035*Math.sin(4*u+seed);
        const pinched=(1-tuft)**2*(.024*Math.sin(17*v+seed+u*6)+.09*(pleats-.5));
        Z*=.35+1.04*Math.sqrt(tuft)+.064*pleats*v*v+pinched;
        X+=.0065*v*Math.sin(seed*.82+2*q);
        Y+=.011*u*Math.cos(seed)-.005*pleats;
        shade=.76+.25*tuft+.115*v-.13*(1-pleats)*v*v-.26*Math.pow(Math.max(0,-v),3)-.11*(1-q*q);
      } else if(linen){
        const b=seat?q:v;
        const loft=(1-u*u)*(1-b*b);
        const crease=.56*Math.sin(16*u+seed+3*b)+.37*Math.cos(9*b-7*u);
        if(seat)Y+=(.020*loft+.006*crease*(1-loft))*v;
        else Z+=(.027*loft+.006*crease*(1-loft))*q;
        shade=.81+.085*b+.12*loft-.19*Math.pow(Math.max(0,-b),3)-.12*u**6;
      } else {
        const fold=Math.sin(21*u+q*1.7+seed)+.62*Math.cos(15*u+q*4.2)-.28*Math.sin(35*u+q*9);
        const ripple=Math.cos(14*q+u*9+.5*fold)*u*u;
        Y+=(.008*fold+.009*Math.sin(q*7+u*2)+.006*ripple)*(.59+.39*u*u);
        if(h<.12)Z+=.014*fold+.011*Math.sin(10*u+seed);
        shade=.923+.048*fold+.046*ripple-.22*Math.max(0,-v)-.24*Math.pow(Math.max(0,-q),3);
        if(h<.11)shade*=.94+.06*Math.cos(4.7*u+q*.63);
      }
      pos.setXYZ(i,X,Y,Z);colors.setXYZ(i,shade,shade,shade);
    }
    geo.setAttribute('color',colors);geo.computeVertexNormals();
    if(!clothMaterials.has(mat)){
      const cloth=mat.clone();cloth.vertexColors=true;cloth.clippingPlanes=activeClips;clothMaterials.set(mat,cloth);
    }
    return [geo,clothMaterials.get(mat)];
  }
  // ── Helper dựng khối 3D chuẩn kiến trúc ──
  function addBox(parent, mat, w, h, d, x, y, z, { r = 0, segs = 3, cast = true, recv = true, rx = 0, ry = 0, rz = 0 } = {}) {
    const sEff = isMobile ? Math.min(segs, 2) : segs;
    const cushion=mat===M.pillowDark||mat===M.pillowHound||mat===M.duvetWhite||(mat===M.runnerCharcoal&&w>1)||(mat===M.sofaLinen&&w>.28&&w<1.55);
    let geo;
    if(cushion)[geo,mat]=upholstery(mat,w,h,d,r,x*11+z*3.4);
    else geo = r > 0.001
      ? new RoundedBoxGeometry(w, h, d, sEff, Math.min(r, w * 0.45, h * 0.45, d * 0.45))
      : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (rx) mesh.rotation.x = rx;
    if (ry) mesh.rotation.y = ry;
    if (rz) mesh.rotation.z = rz;
    mesh.castShadow = cast;
    mesh.receiveShadow = recv;
    parent.add(mesh);
    return mesh;
  }

  let softTex;
  function softContact(parent,w,d,x,z,y){
    if(!softTex){
      const c=document.createElement('canvas');c.width=c.height=96;
      const g=c.getContext('2d'),f=g.createRadialGradient(48,48,0,48,48,48);
      f.addColorStop(0,'rgba(15,14,11,.75)');f.addColorStop(.39,'rgba(15,14,11,.48)');
      f.addColorStop(.75,'rgba(15,14,11,.11)');f.addColorStop(1,'rgba(15,14,11,0)');
      g.fillStyle=f;g.fillRect(0,0,96,96);softTex=new THREE.CanvasTexture(c);
    }
    const sh=addContactShadow(parent,w,d,x,z,.74,y);sh.material.map=softTex;
  }
  function addContactShadow(parent, w, d, x, z, opacity = 0.54, y = 0.009) {
    const sm = M.contactShadow.clone();
    sm.opacity = opacity;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), sm);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // A per-plan ambient map in the plan's own coordinates. The brightest
  // opening directs one cached sun shadow map. No per-window lights.
  const spanX=B.x1-B.x0,spanY=B.y1-B.y0;
  const portals=[...spec.mota.sliders,...spec.mota.windows].map(([ax,ay,bx,by],i)=>{
    const dx=bx-ax,dy=by-ay,len=Math.max(.01,Math.hypot(dx,dy));
    const x=(ax+bx)/2,y=(ay+by)/2;
    const sign=(x-CX)*(-dy)+(y-CY)*dx>=0?1:-1;
    return {x,y,len,nx:-dy/len*sign,nz:dx/len*sign,weight:len*(i<spec.mota.sliders.length?1.7:1)};
  }).sort((a,b)=>b.weight-a.weight);
  // Bake window falloff and the grounding of adjacent furniture into the wall vertices.
  // Work in metres, using the individual plan and the actual openings of this apartment.
  const roomLight=portals.map(p=>({x:toX(p.x),z:toZ(p.y),energy:Math.min(1,p.weight*S*.44),span:p.len*S/2}));
  const nearObjects=[];
  for(const [items,h] of [[spec.mota.beds,1.02],[spec.mota.sofas,.82],[spec.mota.wardrobes,2.44]]){
    for(const o of items)if(o.box){
      const [a,b,c,d]=o.box;
      nearObjects.push({x:toX((a+c)/2),z:toZ((b+d)/2),u:Math.abs(a-c)*S*.5,v:Math.abs(b-d)*S*.5,h});
    }
  }
  const plaster=M.wallCream.clone();plaster.vertexColors=true;plaster.clippingPlanes=activeClips;
  function washWall(w,h,d,x,y,z,ry){
    const nx=Math.max(2,Math.min(36,Math.ceil(w/.24))),ny=Math.max(2,Math.min(14,Math.ceil(h/.23)));
    const geo=new THREE.BoxGeometry(w,h,d,nx,ny,1);
    const p=geo.attributes.position,colors=new Float32Array(p.count*3);
    const cr=Math.cos(ry),sn=Math.sin(ry);
    for(let i=0;i<p.count;i++){
      const X=x+p.getX(i)*cr+p.getZ(i)*sn,Z=z-p.getX(i)*sn+p.getZ(i)*cr,Y=y+p.getY(i);
      let daylight=0,ao=1;
      for(const l of roomLight){
        const dist=Math.hypot(l.x-X,l.z-Z);
        daylight+=l.energy/(1+.84*(Math.max(0,dist-l.span*.55)**2)+.57*(Y-1.58)**2);
      }
      for(const o of nearObjects){
        const near=Math.hypot(Math.max(0,Math.abs(X-o.x)-o.u),Math.max(0,Math.abs(Z-o.z)-o.v),Math.max(0,Y-o.h));
        if(near<1.1)ao*=1-.43*Math.exp(-4.6*near);
      }
      const corner=Math.max(0,w*.5-Math.abs(p.getX(i)));
      const occlusion=1-.21*Math.exp(-Y*6.1)-.20*Math.exp(-Math.max(0,H-Y)*4.5)-.085*Math.exp(-corner*6.2);
      const warm=.078*Math.exp(-.95*Y),cool=Math.min(1,daylight);
      const tone=ao*occlusion*(.68+.12*Math.sin(Y*1.13)+.48*cool);
      colors[i*3]=tone*(1+warm);colors[i*3+1]=tone*(1+.029*cool);colors[i*3+2]=tone*(.976+.096*cool-warm*.54);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const mesh=new THREE.Mesh(geo,plaster);mesh.position.set(x,y,z);mesh.rotation.y=ry;
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
  function floorOcclusion(){
    const size=isMobile?256:512,cv=document.createElement('canvas');cv.width=cv.height=size;
    const g=cv.getContext('2d');g.scale(size/spanX,size/spanY);g.translate(-B.x0,-B.y0);
    g.fillStyle='#c7c7c7';g.fillRect(B.x0,B.y0,spanX,spanY);
    for(const win of portals){
      const radius=Math.min(win.len*1.96,383);
      const radial=g.createRadialGradient(win.x,win.y,0,win.x,win.y,radius);
      radial.addColorStop(0,'#ffffff');radial.addColorStop(.46,'rgba(255,255,255,.8)');radial.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=radial;g.fillRect(win.x-radius,win.y-radius,2*radius,2*radius);
    }
    g.lineJoin='round';g.lineCap='round';
    for(const wall of spec.mota.walls){
      g.beginPath();wall.pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));
      for(let i=10;i>0;i--){
        g.lineWidth=(wall.thick||12)+.94*i*i;
        g.strokeStyle='rgba(0,0,0,'+(.013+.1*(1-i/10)**2)+')';g.stroke();
      }
    }
    const t=new THREE.CanvasTexture(cv);t.channel=1;t.flipY=false;t.needsUpdate=true;return t;
  }
  const ambientMap=floorOcclusion(),floorSurfaces=new Map();
  function addFloorPoly(pts, mat, yBot, yTop, recv = true) {
    if (pts.length < 3) return;
    const shape = new THREE.Shape();
    pts.forEach(([px, py], idx) => {
      const sx = toX(px), sy = -toZ(py); // rotateX(-PI/2) maps (sx, sy, 0) -> (sx, 0, -sy) = (toX, 0, toZ)!
      if (idx === 0) shape.moveTo(sx, sy); else shape.lineTo(sx, sy);
    });
    shape.closePath();
    const depth = Math.max(0.005, yTop - yBot);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.rotateX(-Math.PI * 0.5);
    // Chuẩn hóa UV theo đơn vị mét để gạch/gỗ lặp sắc nét đúng tỷ lệ thật trên mọi đa giác!
    const posAttr = geo.attributes.position;
    const uvAttr = geo.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, posAttr.getX(i) * 0.28, posAttr.getZ(i) * 0.28);
    }
    uvAttr.needsUpdate = true;
    if(recv){
      const uv1=new THREE.BufferAttribute(new Float32Array(posAttr.count*2),2);
      for(let i=0;i<posAttr.count;i++)uv1.setXY(i,(posAttr.getX(i)/S+CX-B.x0)/spanX,(posAttr.getZ(i)/S+CY-B.y0)/spanY);
      geo.setAttribute('uv1',uv1);
      if(!floorSurfaces.has(mat)){
        const surface=mat.clone();surface.clippingPlanes=activeClips;
        surface.aoMap=ambientMap;surface.aoMapIntensity=.90;floorSurfaces.set(mat,surface);
      }
      mat=floorSurfaces.get(mat);
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yBot;
    mesh.castShadow = false;
    mesh.receiveShadow = recv;
    root.add(mesh);
    return mesh;
  }

  function addWallSeg(x0, y0, x1, y1, thickPx = 12, yBot = 0, yTop = H, mat = M.wallCream, addSkirt = true) {
    const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.015) return;
    const thick = Math.max(0.08, thickPx * S);
    const ry = -Math.atan2(bz - az, bx - ax);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    if(mat===M.wallCream)washWall(len+thick*.55,yTop-yBot,thick,mx,(yBot+yTop)*.5,mz,ry);
    else addBox(root,mat,len+thick*.55,yTop-yBot,thick,mx,(yBot+yTop)*.5,mz,{ry});
    if (addSkirt && yBot < 0.05 && yTop > 1.0) {
      addBox(root, M.skirtingMat, len + thick * 0.56, 0.085, thick + 0.016, mx, 0.044, mz, { ry, cast: false, recv: true });
    }
  }

  function addDoorFrame(x0, y0, x1, y1, hDoor = 2.22, thickPx = 13) {
    const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.2) return;
    const ry = -Math.atan2(bz - az, bx - ax);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const thick = thickPx * S + 0.032;
    const g = new THREE.Group();
    g.position.set(mx, 0, mz); g.rotation.y = ry;
    addBox(g, M.doorWood, 0.052, hDoor, thick, -len * 0.5 + 0.026, hDoor * 0.5, 0, { r: 0.004 });
    addBox(g, M.doorWood, 0.052, hDoor, thick,  len * 0.5 - 0.026, hDoor * 0.5, 0, { r: 0.004 });
    addBox(g, M.doorWood, len, 0.052, thick, 0, hDoor - 0.026, 0, { r: 0.004 });
    // Lanh-tô tường phía trên khung cửa
    addBox(g, M.wallCream, len + 0.04, H - hDoor, thickPx * S, 0, hDoor + (H - hDoor) * 0.5, 0, { cast: true, recv: true });
    root.add(g);
  }

  function addCurtainsAt(x0, y0, x1, y1) {
    const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.85) return; // Bỏ qua cửa sổ vệ sinh nhỏ
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const ry = -Math.atan2(bz - az, bx - ax);
    // Đẩy rèm lùi nhẹ 13cm về phía trong căn hộ (về phía tâm (0,0))
    const nx = -(bz - az) / len, nz = (bx - ax) / len;
    const sign = (nx * (-mx) + nz * (-mz)) >= 0 ? 1 : -1;
    const g = new THREE.Group();
    g.position.set(mx + nx * sign * 0.13, 0, mz + nz * sign * 0.13);
    g.rotation.y = ry;
    addBox(g, M.matteBlack, len + 0.28, 0.020, 0.020, 0, H - 0.07, 0, { cast: false });
    // A continuous hem from the rail to the floor. Each fabric is a single draw per window.
    for(const gauze of [false,true]){
      const coords=[],uv=[],shading=[],index=[];
      const Nu=gauze?26:40,Nv=8;
      for(const side of [-1,1]){
        const start=coords.length/3;
        for(let y=0;y<=Nv;y++){
          const v=y/Nv;
          for(let i=0;i<=Nu;i++){
            const u=i/Nu,phase=u*Math.PI*(gauze?7.5:10.6)+.54*Math.sin(u*6.8+side)+.31*(1-v);
            const fold=Math.cos(phase);
            const edge=(gauze?.19:0)+u*Math.min(len*(gauze?.214:.247),gauze?.263:.308);
            const X=side*(len*.5+.061-edge*(1+.138*(1-v))-.011*Math.sin(v*5+side));
            const Y=.026+v*(H-.105)+.013*(1-v)*(fold+.54*Math.sin(phase*.45));
            const Z=sign*((gauze?-.038:.014)+(.79+.35*(1-v))*(gauze?.021:.043)*fold+.025*Math.sin(v*4+u*1.31));
            coords.push(X,Y,Z);uv.push(u*.25,v*1.43);
            const k=(.76+.19*fold+.027*Math.cos(2*phase))*(.87+.13*Math.sin(Math.PI*v));
            shading.push(k,k,k);
            const j=start+y*(Nu+1)+i;
            if(side*sign<0&&i<Nu&&y<Nv)index.push(j,j+1,j+Nu+1,j+1,j+Nu+2,j+Nu+1);
            else if(i<Nu&&y<Nv)index.push(j,j+Nu+1,j+1,j+1,j+Nu+1,j+Nu+2);
          }
        }
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));geo.setIndex(index);
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(shading,3));geo.computeVertexNormals();
      const fabric=gauze?M.curtainSheer:M.curtainDrape;
      fabric.vertexColors=true;const pleat=new THREE.Mesh(geo,fabric);pleat.castShadow=!gauze;pleat.receiveShadow=true;g.add(pleat);
    }
    root.add(g);
  }

  function addWindow(x0, y0, x1, y1) {
    const len = Math.hypot((x1 - x0) * S, (y1 - y0) * S);
    const isSmall = len < 0.95; // Cửa sổ vệ sinh cao hơn
    const sill = isSmall ? 1.35 : 0.62;
    const head = isSmall ? 2.40 : 2.48;
    addWallSeg(x0, y0, x1, y1, 13, 0, sill, M.wallCream, true);
    addWallSeg(x0, y0, x1, y1, 13, head, H, M.wallCream, false);
    const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
    const ry = -Math.atan2(bz - az, bx - ax);
    const g = new THREE.Group();
    g.position.set((ax + bx) * 0.5, 0, (az + bz) * 0.5); g.rotation.y = ry;
    addBox(g, M.marbleTop, len + 0.05, 0.030, 0.16, 0, sill + 0.014, 0, { r: 0.005 });
    addBox(g, M.matteBlack, len, 0.046, 0.078, 0, sill + 0.042, 0, { cast: false });
    addBox(g, M.matteBlack, len, 0.046, 0.078, 0, head - 0.023, 0, { cast: false });
    for (const fx of [-len * 0.5 + 0.022, 0, len * 0.5 - 0.022]) {
      addBox(g, M.matteBlack, 0.042, head - sill, 0.070, fx, (sill + head) * 0.5, 0, { cast: true });
    }
    addBox(g, M.archGlass, len - 0.06, head - sill - 0.08, 0.014, 0, (sill + head) * 0.5, 0, { cast: false, recv: false });
    root.add(g);
    if (!isSmall) addCurtainsAt(x0, y0, x1, y1);
  }

  function addSlider(x0, y0, x1, y1) {
    addWallSeg(x0, y0, x1, y1, 12, 2.48, H, M.wallCream, false);
    const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
    const len = Math.hypot(bx - ax, bz - az);
    const ry = -Math.atan2(bz - az, bx - ax);
    const g = new THREE.Group();
    g.position.set((ax + bx) * 0.5, 0, (az + bz) * 0.5); g.rotation.y = ry;
    addBox(g, M.matteBlack, len, 0.045, 0.08, 0, 2.46, 0, { cast: false });
    // Cửa lùa mở rộng 52% để camera đi xuyên mượt ra ban công!
    for (const fx of [-len * 0.5 + 0.025, 0, len * 0.5 - 0.025]) {
      addBox(g, M.matteBlack, 0.045, 2.48, 0.075, fx, 1.24, 0, { cast: true });
    }
    addBox(g, M.archGlass, len * 0.48, 2.42, 0.014, -len * 0.25, 1.22, 0, { cast: false, recv: false });
    root.add(g);
    addCurtainsAt(x0, y0, x1, y1);
  }

  // ── Các hàm nội thất điêu khắc cao cấp chuẩn TDCB38 (giữ 100% chuẩn Tập 01!) ──
  function addFlutedPanel(parent, len, h, x, y, z, ry = 0, pitch = 0.034) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry;
    addBox(g, M.charcoalDark, len, h, 0.016, 0, 0, -0.008, { cast: false, recv: true });
    const count = Math.max(4, Math.floor(len / pitch));
    const startX = -((count - 1) * pitch) * 0.5;
    for (let i = 0; i < count; i++) {
      addBox(g, M.flutedSlat, pitch * 0.58, h, 0.028, startX + i * pitch, 0, 0.013, { r: 0.003, segs: 2, cast: true, recv: true });
    }
    parent.add(g);
    return g;
  }

  function addFramedArt(mat, w, h, x, y, z, ry = 0) {
    // Kiểm tra an toàn tuyệt đối: KHÔNG bao giờ treo tranh đè lên cửa sổ hay cửa lùa!
    for (const seg4 of [...spec.mota.windows, ...spec.mota.sliders]) {
      const mx = toX((seg4[0] + seg4[2]) * 0.5), mz = toZ((seg4[1] + seg4[3]) * 0.5);
      const slen = Math.hypot((seg4[2] - seg4[0]) * S, (seg4[3] - seg4[1]) * S);
      if (Math.hypot(x - mx, z - mz) < slen * 0.5 + w * 0.5 + 0.25) return;
    }
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry;
    addBox(g,M.doorWood,w+.054,h+.055,.038,0,0,-.006,{r:.004});
    addBox(g,M.brushedGold,w+.016,h+.016,.006,0,0,.012,{cast:false});

    addBox(g,mat,w,h,.006,0,0,.018,{cast:false,recv:true});
    root.add(g);
  }

  function addRoundLedMirror(radius, x, y, z, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.99, 0.016, 12, 48), M.ledWarm);
    halo.position.z = 0.008; g.add(halo);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 12, 48), M.brushedGold);
    rim.position.z = 0.026; g.add(rim);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.008, radius - 0.008, 0.015, 48), M.mirrorGlass);
    disc.rotation.x = Math.PI * 0.5; disc.position.z = 0.024; g.add(disc);
    root.add(g);
  }

  const wallEdges=[];
  for(const wall of spec.mota.walls){
    for(let i=1;i<wall.pts.length;i++){
      const [ax,az]=wall.pts[i-1],[bx,bz]=wall.pts[i];
      wallEdges.push([toX(ax),toZ(az),toX(bx),toZ(bz),Math.max(.08,(wall.thick||12)*S)/2]);
    }
  }
  const garden=createRoomGarden({root,clips:activeClips,isMobile,maxAniso,windows:roomLight,walls:wallEdges,softContact});
  function addFlowerVase(parent, x, y, z, scale = 1.0) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.scale.setScalar(scale);
    const pts = [
      new THREE.Vector2(0.001, 0), new THREE.Vector2(0.056, 0.004),
      new THREE.Vector2(0.072, 0.065), new THREE.Vector2(0.064, 0.145),
      new THREE.Vector2(0.036, 0.205), new THREE.Vector2(0.040, 0.235),
      new THREE.Vector2(0.030, 0.235)
    ];
    const vase = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), M.ceramicWhite);
    vase.castShadow = true; vase.receiveShadow = true; g.add(vase);
    garden.bouquet(g);parent.add(g);
  }
  const addLuxuryPlant=garden.plant;

  function addCurvedChair(parent, x, z, ry = 0, seatMat = M.chairTaupe) {
    const ch = new THREE.Group();
    ch.position.set(x, 0, z); ch.rotation.y = ry;
    addContactShadow(ch, 0.54, 0.54, 0, 0, 0.46);
    addBox(ch, seatMat, 0.44, 0.075, 0.43, 0, 0.455, 0.01, { r: 0.030 });
    const arcShape = new THREE.Shape();
    arcShape.absarc(0, 0, 0.25, -Math.PI * 0.92, -Math.PI * 0.08, false);
    arcShape.absarc(0, 0, 0.20, -Math.PI * 0.08, -Math.PI * 0.92, true);
    arcShape.closePath();
    const backGeo = new THREE.ExtrudeGeometry(arcShape, {
      depth: 0.29, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.011, bevelSegments: 2, curveSegments: 20
    });
    backGeo.rotateX(Math.PI * 0.5);
    const back = new THREE.Mesh(backGeo, seatMat);
    back.position.set(0, 0.80, 0.02); back.castShadow = true; back.receiveShadow = true; ch.add(back);
    for (const sx of [-0.14, 0.14]) addBox(ch, M.matteBlack, 0.020, 0.14, 0.020, sx, 0.50, -0.17, { r: 0.004 });
    for (const [lx, lz, rz, rx] of [[-0.16, -0.15, 0.06, -0.06], [0.16, -0.15, -0.06, -0.06], [-0.16, 0.16, 0.06, 0.06], [0.16, 0.16, -0.06, 0.06]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.010, 0.44, 8), M.matteBlack);
      leg.position.set(lx, 0.22, lz); leg.rotation.z = rz; leg.rotation.x = rx; leg.castShadow = true; ch.add(leg);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, 0.042, 8), M.brushedGold);
      tip.position.set(lx * 1.07, 0.021, lz * 1.07); ch.add(tip);
    }
    parent.add(ch);
  }

  function addDesignerHandbag(parent, x, y, z, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry;
    addBox(g, M.handbagCream, 0.19, 0.15, 0.084, 0, 0.075, 0, { r: 0.020 });
    addBox(g, M.brushedGold, 0.030, 0.022, 0.012, 0, 0.092, 0.044, { r: 0.003 });
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.007, 8, 20, Math.PI), M.matteBlack);
    handle.position.set(0, 0.148, 0); g.add(handle);
    parent.add(g);
  }

  function addBookRow(parent, x, y, z, count = 4, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z); g.rotation.y = ry;
    const mats = [M.bookNavy, M.bookCream, M.bookCamel, M.charcoalDark];
    let bx = 0;
    for (let i = 0; i < count; i++) {
      const bw = 0.024 + (i % 2) * 0.007, bh = 0.18 + (i % 3) * 0.022;
      addBox(g, mats[i % mats.length], bw, bh, 0.14, bx + bw * 0.5, bh * 0.5, 0, { r: 0.002 });
      bx += bw + 0.004;
    }
    parent.add(g);
  }

  // ═══════════════════════════════════════════════════════════════
  // 1. SÀN CÁC PHÒNG + BỆ BÊ TÔNG ĐẾ CĂN HỘ
  // ═══════════════════════════════════════════════════════════════
  // Đế bê tông gọn dưới toàn bộ sàn căn hộ
  for (const f of spec.mota.floors) {
    addFloorPoly(f.pts, M.wallCap, -0.22, -0.012, false);
    const mat = f.kind === 'wood' ? M.oakFloor
      : f.kind === 'tile' ? M.kitchenTile
      : f.kind === 'bath' ? M.bathTile
      : M.deckFloor;
    const topY = f.kind === 'bath' ? 0.006 : f.kind === 'tile' ? 0.005 : f.kind === 'grey' ? 0.001 : 0.004;
    addFloorPoly(f.pts, mat, -0.012, topY, true);
  }

  // ═══════════════════════════════════════════════════════════════
  // 2. TƯỜNG BAO, TƯỜNG NGĂN, ỐP GẠCH WC, CỬA SỔ, CỬA LÙA & LAN CAN
  // ═══════════════════════════════════════════════════════════════
  const bathFloors = spec.mota.floors.filter(f => f.kind === 'bath');
  function isNearBath(x0, y0, x1, y1) {
    const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
    return bathFloors.some(bf => {
      const xs = bf.pts.map(p => p[0]), ys = bf.pts.map(p => p[1]);
      return mx >= Math.min(...xs) - 18 && mx <= Math.max(...xs) + 18 && my >= Math.min(...ys) - 18 && my <= Math.max(...ys) + 18;
    });
  }

  for (const w of spec.mota.walls) {
    for (let i = 0; i < w.pts.length - 1; i++) {
      const [x0, y0] = w.pts[i], [x1, y1] = w.pts[i + 1];
      const useBath = isNearBath(x0, y0, x1, y1);
      addWallSeg(x0, y0, x1, y1, w.thick, 0, H, useBath ? M.bathTile : M.wallCream, !useBath);
    }
  }
  for (const win of spec.mota.windows) addWindow(...win);
  for (const sl of spec.mota.sliders) addSlider(...sl);

  for (const railPts of spec.mota.rails) {
    for (let i = 0; i < railPts.length - 1; i++) {
      const [x0, y0] = railPts[i], [x1, y1] = railPts[i + 1];
      const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
      const len = Math.hypot(bx - ax, bz - az);
      const ry = -Math.atan2(bz - az, bx - ax);
      const g = new THREE.Group();
      g.position.set((ax + bx) * 0.5, 0, (az + bz) * 0.5); g.rotation.y = ry;
      addBox(g, M.outerFacade, len + 0.08, 0.26, 0.11, 0, -0.05, 0);
      addBox(g, M.archGlass, len - 0.04, 1.04, 0.016, 0, 0.60, 0, { cast: false, recv: false });
      addBox(g, M.matteBlack, len + 0.04, 0.042, 0.056, 0, 1.135, 0, { cast: true });
      const posts = Math.max(2, Math.round(len / 1.15) + 1);
      for (let p = 0; p < posts; p++) {
        const px = -len * 0.5 + (p / (posts - 1)) * len;
        addBox(g, M.matteBlack, 0.032, 1.06, 0.032, px, 0.60, 0, { cast: false });
      }
      root.add(g);
    }
  }

  // ── CỬA CHÍNH GỖ CÓ BẢN LỀ ĐỘNG + KHUÔN CỬA THÔNG PHÒNG THÔNG THOÁNG 100% ──
  const md = spec.tour.door; // { hinge, length, closed, open }
  const mdLen = md.length * S;
  const closedAng = Math.atan2(-md.closed[1], md.closed[0]);
  const openAng = Math.atan2(-md.open[1], md.open[0]);
  const openDelta = Math.atan2(Math.sin(openAng - closedAng), Math.cos(openAng - closedAng));

  // Khung cửa chính & lanh-tô trên cửa chính
  addDoorFrame(
    md.hinge[0], md.hinge[1],
    md.hinge[0] + md.closed[0] * md.length,
    md.hinge[1] + md.closed[1] * md.length,
    2.24, 14
  );
  const mainDoorPivot = new THREE.Group();
  mainDoorPivot.position.set(toX(md.hinge[0]), 0, toZ(md.hinge[1]));
  mainDoorPivot.rotation.y = closedAng;
  root.add(mainDoorPivot);
  addBox(mainDoorPivot, M.doorWood, mdLen, 2.22, 0.052, mdLen * 0.5, 1.11, 0, { r: 0.008 });
  for (const hy of [0.55, 1.10, 1.65]) {
    addBox(mainDoorPivot, M.matteBlack, mdLen - 0.14, 0.008, 0.056, mdLen * 0.5, hy, 0, { cast: false });
  }
  addBox(mainDoorPivot, M.matteBlack, 0.068, 0.28, 0.082, mdLen * 0.86, 1.04, 0, { r: 0.008 });
  addBox(mainDoorPivot, M.brushedGold, 0.13, 0.026, 0.092, mdLen * 0.80, 1.00, 0, { r: 0.005 });

  // Biển số căn hộ vàng đồng sang trọng gắn trên 2 mặt cửa chính (CH:XX · Tầng YY)
  {
    const pc = document.createElement('canvas');
    pc.width = 512; pc.height = 256;
    const g = pc.getContext('2d');
    g.fillStyle = '#0c1c20'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#f2c44b'; g.lineWidth = 10; g.strokeRect(10, 10, 492, 236);
    g.fillStyle = '#f8e09e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 92px "Be Vietnam Pro", system-ui, sans-serif';
    g.fillText(unitCode, 256, 102);
    g.fillStyle = '#24e5c8';
    g.font = '700 36px "Be Vietnam Pro", system-ui, sans-serif';
    g.fillText(`${floorLabel.toUpperCase()} · TÒA CHC01`, 256, 186);
    const pTex = new THREE.CanvasTexture(pc);
    pTex.colorSpace = THREE.SRGBColorSpace;
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.35, metalness: 0.25, clippingPlanes: activeClips });
    addBox(mainDoorPivot, pMat, 0.28, 0.14, 0.062, mdLen * 0.50, 1.54, 0, { cast: false });
  }

  // Hành lang chung cư ngoài cửa chính (chỉ hiện khi bước vào / Trước cửa, ẩn hoàn toàn ở chế độ Cắt mái 3D!)
  const corridorGroup = new THREE.Group();
  {
    const dcx = toX(md.hinge[0] + md.closed[0] * md.length * 0.5);
    const dcz = toZ(md.hinge[1] + md.closed[1] * md.length * 0.5);
    const outX = -md.open[0], outZ = -md.open[1];
    corridorGroup.position.set(dcx, 0, dcz);
    corridorGroup.rotation.y = Math.atan2(outX, outZ);
    const cw = 4.24, cd = 2.58, zStart = 0.09, zMid = zStart + cd * 0.5, zEnd = zStart + cd;
    // Sàn hành lang lát gạch sáng + bậc đá marble ngưỡng cửa
    addBox(corridorGroup, M.kitchenTile, cw, 0.04, cd + 0.06, 0, -0.022, zMid, { cast: false });
    addBox(corridorGroup, M.marbleTop, mdLen + 0.20, 0.014, 0.26, 0, 0.002, 0.14, { cast: false });
    // Trần hành lang + 2 đèn downlight ấm
    addBox(corridorGroup, M.ceilingMat, cw, 0.05, cd + 0.06, 0, H + 0.025, zMid, { cast: false, recv: false });
    for (const lx of [-0.95, 0.95]) {
      const bz = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 16), M.matteBlack);
      bz.position.set(lx, H - 0.008, 1.25); corridorGroup.add(bz);
      const glw = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.018, 16), M.ledWarm);
      glw.position.set(lx, H - 0.012, 1.25); corridorGroup.add(glw);
    }
    // Tường hành lang đối diện + len chân tường gỗ + nẹp đồng đứng sang trọng
    addBox(corridorGroup, M.wallCream, cw, H, 0.08, 0, H * 0.5, zEnd, { cast: false });
    addBox(corridorGroup, M.doorWood, cw - 0.04, 0.10, 0.02, 0, 0.05, zEnd - 0.05, { cast: false });
    for (const gx of [-1.15, 1.15]) {
      addBox(corridorGroup, M.brushedGold, 0.028, H - 0.16, 0.016, gx, H * 0.5 + 0.04, zEnd - 0.045, { cast: false });
    }
    // Hai tường cánh trái & phải hành lang (kín góc nhìn 360°, không hở trời)
    addBox(corridorGroup, M.wallCream, 0.08, H, cd + 0.06, -cw * 0.5, H * 0.5, zMid, { cast: false });
    addBox(corridorGroup, M.wallCream, 0.08, H, cd + 0.06,  cw * 0.5, H * 0.5, zMid, { cast: false });
    addBox(corridorGroup, M.doorWood, 0.02, 0.10, cd, -cw * 0.5 + 0.05, 0.05, zMid, { cast: false });
    addBox(corridorGroup, M.doorWood, 0.02, 0.10, cd,  cw * 0.5 - 0.05, 0.05, zMid, { cast: false });
    // Mảng tường ngoài mặt cửa chính & khung viền đồng sang trọng bao quanh cửa vào căn hộ
    const flankW = Math.max(0.24, cw * 0.5 - (mdLen * 0.5 + 0.06));
    const flankX = mdLen * 0.5 + 0.06 + flankW * 0.5;
    addBox(corridorGroup, M.wallCream, flankW, H, 0.06, -flankX, H * 0.5, 0.11, { cast: false });
    addBox(corridorGroup, M.wallCream, flankW, H, 0.06,  flankX, H * 0.5, 0.11, { cast: false });
    addBox(corridorGroup, M.doorWood, flankW, 0.10, 0.02, -flankX, 0.05, 0.145, { cast: false });
    addBox(corridorGroup, M.doorWood, flankW, 0.10, 0.02,  flankX, 0.05, 0.145, { cast: false });
    addBox(corridorGroup, M.wallCream, mdLen + 0.18, Math.max(0.1, H - 2.23), 0.06, 0, 2.23 + Math.max(0.1, H - 2.23) * 0.5, 0.11, { cast: false });
    addBox(corridorGroup, M.brushedGold, 0.036, 2.28, 0.024, -(mdLen * 0.5 + 0.08), 1.14, 0.14, { cast: false });
    addBox(corridorGroup, M.brushedGold, 0.036, 2.28, 0.024,  (mdLen * 0.5 + 0.08), 1.14, 0.14, { cast: false });
    addBox(corridorGroup, M.brushedGold, mdLen + 0.196, 0.036, 0.024, 0, 2.28, 0.14, { cast: false });
  }
  corridorGroup.visible = false;
  root.add(corridorGroup);

  // Khuôn gỗ & lanh-tô cho các cửa thông phòng (để thông thoáng không chắn ống kính WC/PN!)
  for (let i = 1; i < spec.mota.doors.length; i++) {
    const dr = spec.mota.doors[i];
    if (dr.jambs) {
      addDoorFrame(...dr.jambs[0], ...dr.jambs[1], 2.22, 12);
      continue;
    }
    // Tìm hai đầu khe hở tường sát bản lề cửa
    const isVertWall = (dr.points === 'E' || dr.points === 'W');
    // Kiểm tra xem lỗ mở đi lên hay xuống (hoặc trái/phải) bằng cách dò đoạn tường sát (dr.x, dr.y)
    let dir = 1;
    for (const w of spec.mota.walls) {
      for (const [wx, wy] of w.pts) {
        if (isVertWall && Math.abs(wx - dr.x) < 12 && Math.abs(wy - dr.y) < 15) {
          // Xem tường đi hướng nào từ đỉnh này
          for (const [nx, ny] of w.pts) {
            if (Math.abs(nx - wx) < 12 && Math.abs(ny - wy) > 25) {
              dir = ny > wy ? -1 : 1; // Khe hở nằm phía đối diện đoạn tường!
            }
          }
        } else if (!isVertWall && Math.abs(wy - dr.y) < 12 && Math.abs(wx - dr.x) < 15) {
          for (const [nx, ny] of w.pts) {
            if (Math.abs(ny - wy) < 12 && Math.abs(nx - wx) > 25) {
              dir = nx > wx ? -1 : 1;
            }
          }
        }
      }
    }
    const ex = isVertWall ? dr.x : dr.x + dir * (dr.length + 10);
    const ey = isVertWall ? dr.y + dir * (dr.length + 10) : dr.y;
    addDoorFrame(dr.x, dr.y, ex, ey, 2.22, 12);
  }

  // ═══════════════════════════════════════════════════════════════
  // 3. NỘI THẤT 3D SIÊU NÉT MODERN LUXURY TDCB38 (ĐẶT CHUẨN 100% TỪ Mxx-00.py!)
  // ═══════════════════════════════════════════════════════════════

  // ─── 3A. GIƯỜNG NGỦ (Đầu giường 7 múi dọc + Chăn gấp 2 lớp + 5 gối Houndstooth + Tranh TDCB38 trên tường kín!) ───
  spec.mota.beds.forEach((bd, idx) => {
    const [x0, y0, x1, y1] = bd.box;
    const isNS = bd.head === 'N' || bd.head === 'S';
    const w = Math.min(1.85, Math.max(1.38, (isNS ? (x1 - x0) : (y1 - y0)) * S));
    const d = Math.min(2.05, Math.max(1.78, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const [inX, inY] = BACK_IN[bd.head];
    // Lùi 6cm vào trong lòng phòng để đầu giường áp sát tường mà TUYỆT ĐỐI không xuyên sang bếp/phòng kế!
    const cx = toX((x0 + x1) * 0.5) + inX * 0.06;
    const cz = toZ((y0 + y1) * 0.5) + inY * 0.06;
    const ry = BACK_RY[bd.head];

    const g = new THREE.Group();
    g.position.set(cx, 0, cz); g.rotation.y = ry;
    const hw = w * 0.5, hl = d * 0.5;
    addContactShadow(g,w+.63,d+.62,0,.035,.71,.012);
    addBox(g, M.bedGrey, w + 0.06, 0.26, d + 0.04, 0, 0.15, 0, { r: 0.030 });
    addBox(g, M.charcoalDark, w - 0.14, 0.04, d - 0.16, 0, 0.02, 0);
    // Đầu giường 7 múi đứng
    const chs = 7, chW = (w + 0.10) / chs;
    addBox(g, M.bedGrey, w + 0.12, 1.02, 0.065, 0, 0.53, -hl - 0.02, { r: 0.026 });
    for (let i = 0; i < chs; i++) {
      addBox(g, M.bedGrey, chW - 0.010, 0.92, 0.070, -(w + 0.10) * 0.5 + chW * (i + 0.5), 0.55, -hl + 0.018, { r: 0.030 });
    }
    addBox(g, M.duvetWhite, w - 0.02, 0.22, d - 0.10, 0, 0.37, 0.03, { r: 0.072 });
    addBox(g, M.duvetWhite, w + 0.04, 0.085, d * 0.60, 0, 0.465, 0.20, { r: 0.040 });
    addBox(g, M.runnerCharcoal, w + 0.07, 0.055, 0.50, 0, 0.523, hl - 0.36, { r: 0.022 });
    addBox(g, M.runnerCharcoal, 0.038, 0.24, 0.49, -hw - 0.03, 0.38, hl - 0.36, { r: 0.016 });
    addBox(g, M.runnerCharcoal, 0.038, 0.24, 0.49,  hw + 0.03, 0.38, hl - 0.36, { r: 0.016 });
    for(const t of [-.205,.205])softContact(g,w*.61,.55,w*t,-hl+.32,.482);
    // 5 gối tựa nghiêng thật + gối Houndstooth
    addBox(g, M.duvetWhite, w * 0.39, 0.30, 0.15, -w * 0.22, 0.59, -hl + 0.22, { r: 0.065, rx: -0.34, ry: 0.06 });
    addBox(g, M.duvetWhite, w * 0.39, 0.30, 0.15,  w * 0.22, 0.59, -hl + 0.22, { r: 0.065, rx: -0.34, ry: -0.06 });
    addBox(g, M.pillowDark, w * 0.25, 0.28, 0.12, -w * 0.19, 0.58, -hl + 0.35, { r: 0.050, rx: -0.40, ry: 0.12 });
    addBox(g, M.pillowDark, w * 0.25, 0.28, 0.12,  w * 0.19, 0.58, -hl + 0.35, { r: 0.050, rx: -0.40, ry: -0.12 });
    addBox(g, M.pillowHound, 0.36, 0.26, 0.11, 0, 0.57, -hl + 0.44, { r: 0.045, rx: -0.42 });
    root.add(g);

    // Tranh TDCB38 treo đầu giường (tự động kiểm tra KHÔNG trùng cửa sổ!)
    const artX = cx - inX * (hl + 0.03);
    const artZ = cz - inY * (hl + 0.03);
    addFramedArt(idx===0?M.art1Mat:M.art2Mat,Math.min(w*.68,1.22),.764,artX,1.57,artZ,ry);
  });

  // ─── 3B. TỦ QUẦN ÁO KỊCH TRẦN XÁM GHI BO GÓC LED 3000K (CHỮ KÝ TDCB38!) ───
  spec.mota.wardrobes.forEach((wd, idx) => {
    const [x0, y0, x1, y1] = wd.box;
    const isNS = wd.back === 'N' || wd.back === 'S';
    const w = Math.max(0.85, (isNS ? (x1 - x0) : (y1 - y0)) * S);
    const d = Math.min(0.62, Math.max(0.46, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const g = new THREE.Group();
    g.position.set(toX((x0 + x1) * 0.5), 0, toZ((y0 + y1) * 0.5));
    g.rotation.y = BACK_RY[wd.back];

    const hasCurve = w >= 1.25;
    const bodyW = hasCurve ? w - 0.34 : w;
    const bodyOff = hasCurve ? -0.17 : 0;
    addBox(g, M.charcoalCab, bodyW, H - 0.04, d, bodyOff, (H - 0.04) * 0.5, 0, { r: 0.015 });
    // Nắp đặc tại 1.64m cho lát cắt Dollhouse sạch đẹp!
    addBox(g, M.charcoalCab, bodyW - 0.02, 0.02, d - 0.02, bodyOff, 1.64, 0, { cast: false });
    const doors = Math.max(2, Math.round(bodyW / 0.42));
    for (let k = 1; k < doors; k++) {
      const dx = bodyOff - bodyW * 0.5 + (k / doors) * bodyW;
      addBox(g, M.charcoalDark, 0.008, H - 0.08, 0.012, dx, (H - 0.04) * 0.5, d * 0.5 + 0.003, { cast: false });
      addBox(g, M.matteBlack, 0.016, 0.78, 0.024, dx - 0.04, 1.32, d * 0.5 + 0.014, { r: 0.004 });
      addBox(g, M.matteBlack, 0.016, 0.78, 0.024, dx + 0.04, 1.32, d * 0.5 + 0.014, { r: 0.004 });
    }
    for (const dy of [0.42, 2.22]) {
      addBox(g, M.charcoalDark, bodyW, 0.010, 0.012, bodyOff, dy, d * 0.5 + 0.003, { cast: false });
    }
    if (hasCurve) {
      const rX = w * 0.5 - 0.18, rRad = Math.min(0.24, d * 0.46);
      const capT = new THREE.Mesh(new THREE.CylinderGeometry(rRad, rRad, 0.62, 24), M.charcoalCab);
      capT.position.set(rX, H - 0.33, 0); capT.castShadow = true; g.add(capT);
      const capB = new THREE.Mesh(new THREE.CylinderGeometry(rRad, rRad, 0.76, 24), M.charcoalCab);
      capB.position.set(rX, 0.38, 0); capB.castShadow = true; g.add(capB);
      for (const sy of [1.22, 1.68, 2.14]) {
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(rRad - 0.004, rRad - 0.004, 0.030, 24), M.charcoalCab);
        sh.position.set(rX, sy, 0); g.add(sh);
        const glow = new THREE.Mesh(new THREE.TorusGeometry(rRad * 0.78, 0.010, 8, 24), M.ledWarm);
        glow.rotation.x = Math.PI * 0.5; glow.position.set(rX, sy - 0.022, 0); g.add(glow);
      }
      const sBox = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.13, 20), M.storageBeige);
      sBox.position.set(rX, 0.83, 0.01); g.add(sBox);
      addBookRow(g, rX - 0.06, 1.235, 0.01, 4, 0.2);
      addDesignerHandbag(g, rX, 1.695, 0.01, -0.2);
    }
    root.add(g);
  });

  // ─── 3C. THẢM, SOFA LINEN CHỮ I/L, BÀN TRÀ ĐÁ ĐÔI & VÁCH TV LAM SÓNG 3D OLED ───
  for (const r of spec.mota.rugs) {
    const rw = (r[2] - r[0]) * S, rd = (r[3] - r[1]) * S;
    addBox(root, M.rugMat, rw, 0.014, rd, toX((r[0] + r[2]) * 0.5), 0.010, toZ((r[1] + r[3]) * 0.5), { cast: false, recv: true });
  }

  for (const sf of spec.mota.sofas) {
    const [x0, y0, x1, y1] = sf.box;
    const isNS = sf.back === 'N' || sf.back === 'S';
    const w = Math.max(1.55, (isNS ? (x1 - x0) : (y1 - y0)) * S);
    const d = Math.min(0.95, Math.max(0.76, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const g = new THREE.Group();
    g.position.set(toX((x0 + x1) * 0.5), 0, toZ((y0 + y1) * 0.5));
    g.rotation.y = BACK_RY[sf.back];
    addContactShadow(g,w+.53,d+.49,0,.02,.68,.018);
    addBox(g, M.charcoalDark, w, 0.12, d - 0.04, 0, 0.11, 0, { r: 0.02 });
    const seats = w > 2.0 ? 3 : 2;
    const sw = (w - 0.36) / seats;
    for (let k = 0; k < seats; k++) {
      const sx = -(w - 0.36) * 0.5 + sw * (k + 0.5);
      addBox(g, M.sofaLinen, sw - 0.02, 0.20, d - 0.06, sx, 0.28, 0.02, { r: 0.062 });
      addBox(g, M.sofaLinen, sw - 0.03, 0.42, 0.17, sx, 0.55, -d * 0.5 + 0.23, { r: 0.062, rx: -0.16 });
    }
    addBox(g, M.sofaLinen, w, 0.55, 0.18, 0, 0.51, -d * 0.5 + 0.09, { r: 0.055 });
    addBox(g, M.sofaLinen, 0.18, 0.43, d, -w * 0.5 + 0.09, 0.38, 0, { r: 0.052 });
    addBox(g, M.sofaLinen, 0.18, 0.43, d,  w * 0.5 - 0.09, 0.38, 0, { r: 0.052 });
    for(const t of [-.36,-.20,.36])softContact(g,.58,.33,w*t,.025,.397);
    // Gối xám than & Houndstooth nghiêng tự nhiên
    addBox(g, M.pillowDark,  0.34, 0.32, 0.11, -w * 0.36, 0.54, 0.0, { r: 0.045, rx: -0.24, ry: 0.26 });
    addBox(g, M.pillowHound, 0.32, 0.30, 0.10, -w * 0.20, 0.53, 0.03, { r: 0.042, rx: -0.26, ry: -0.16 });
    addBox(g, M.pillowDark,  0.34, 0.32, 0.11,  w * 0.36, 0.54, 0.0, { r: 0.045, rx: -0.24, ry: -0.24 });
    root.add(g);

    // Tranh Modern Luxury trên tường sau Sofa
    const [inX, inY] = BACK_IN[sf.back];
    const ax = toX((x0 + x1) * 0.5) - inX * (d * 0.5 + 0.02);
    const az = toZ((y0 + y1) * 0.5) - inY * (d * 0.5 + 0.02);
    addFramedArt(M.loungeArt,Math.min(1.41,w*.65),.81,ax,1.52,az,BACK_RY[sf.back]);
  }

  for (const cf of spec.mota.coffees) {
    const rw = (cf[2] - cf[0]) * S, rd = (cf[3] - cf[1]) * S;
    const rad = Math.max(0.32, Math.min(0.48, Math.min(rw, rd) * 0.54));
    const g = new THREE.Group();
    g.position.set(toX((cf[0] + cf[2]) * 0.5), 0, toZ((cf[1] + cf[3]) * 0.5));
    addContactShadow(g, rad * 2.4, rad * 2.4, 0, 0, 0.50, 0.020);
    const top1 = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.040, 36), M.marbleTop);
    top1.position.y = 0.39; top1.castShadow = true; top1.receiveShadow = true; g.add(top1);
    const rim1 = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.009, 10, 36), M.brushedGold);
    rim1.rotation.x = Math.PI * 0.5; rim1.position.y = 0.39; g.add(rim1);
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.60, rad * 0.68, 0.36, 28), M.charcoalDark);
    base1.position.y = 0.18; base1.castShadow = true; g.add(base1);
    addBox(g, M.bookNavy, 0.22, 0.024, 0.16, -rad * 0.25, 0.422, 0.05, { r: 0.004, ry: 0.2 });
    addFlowerVase(g, rad * 0.28, 0.41, -0.05, 0.68);
    root.add(g);
  }

  for (const tv of spec.mota.tvs) {
    const [x0, y0, x1, y1] = tv.box;
    const isNS = tv.back === 'N' || tv.back === 'S';
    const w = Math.max(1.20, (isNS ? (x1 - x0) : (y1 - y0)) * S);
    const d = Math.min(0.38, Math.max(0.28, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const g = new THREE.Group();
    g.position.set(toX((x0 + x1) * 0.5), 0, toZ((y0 + y1) * 0.5));
    g.rotation.y = BACK_RY[tv.back];
    const backZ = -d * 0.5 + 0.02;
    addFlutedPanel(g, Math.max(1.45, w + 0.25), H - 0.06, 0, (H - 0.06) * 0.5, backZ, 0, 0.034);
    const tvW = Math.min(1.46, Math.max(1.05, w * 0.88));
    const tvH = tvW * 0.57;
    addBox(g, M.ledWarm, tvW + 0.03, tvH + 0.03, 0.012, 0, 1.38, backZ + 0.028, { cast: false });
    addBox(g, M.matteBlack, tvW, tvH, 0.030, 0, 1.38, backZ + 0.048, { r: 0.005 });
    addBox(g, M.tvScreen, tvW - 0.04, tvH - 0.04, 0.010, 0, 1.38, backZ + 0.064, { cast: false });
    addBox(g, M.charcoalCab, w, 0.24, d, 0, 0.42, 0, { r: 0.020 });
    addBox(g, M.marbleTop, w, 0.022, d, 0, 0.55, 0, { r: 0.005 });
    addBox(g, M.ledWarm, w - 0.08, 0.015, 0.02, 0, 0.29, -0.04, { cast: false });
    addFlowerVase(g, -w * 0.34, 0.562, 0, 0.68);
    root.add(g);
  }

  // ─── 3D. BÀN ĂN ĐÁ CALACATTA + GHẾ TỰA CONG + BÁT ĐĨA + ĐÈN CHÙM VÀNG 5 BÓNG ───
  for (const dn of spec.mota.dinings) {
    const [x0, y0, x1, y1] = dn.box;
    const tw = Math.max(0.85, (x1 - x0) * S);
    const td = Math.max(0.70, (y1 - y0) * S);
    const cx = toX((x0 + x1) * 0.5), cz = toZ((y0 + y1) * 0.5);
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    addContactShadow(g,tw+.44,td+.44,0,0,.43,.013);
    addBox(g, M.marbleTop, tw, 0.042, td, 0, 0.755, 0, { r: 0.018 });
    addBox(g, M.matteBlack, tw - 0.06, 0.026, td - 0.06, 0, 0.722, 0, { r: 0.010 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.71, 24), M.matteBlack);
    ped.scale.set(tw > td ? 1.8 : 0.9, 1, td > tw ? 1.8 : 0.9);
    ped.position.y = 0.355; ped.castShadow = true; g.add(ped);
    addFlowerVase(g, 0, 0.778, 0, 0.92);
    // Đèn thả thanh vàng 3–5 bóng phát sáng ấm 3000K treo phía trên bàn ăn!
    const lampLen = Math.min(1.22, Math.max(0.75, Math.max(tw, td) * 0.80));
    const lampG = new THREE.Group();
    if (td > tw) lampG.rotation.y = Math.PI * 0.5;
    addBox(lampG, M.brushedGold, lampLen, 0.030, 0.030, 0, 2.02, 0, { r: 0.008 });
    addBox(lampG, M.ledWarm, lampLen - 0.08, 0.012, 0.018, 0, 2.00, 0, { cast: false });
    for (const frac of [-0.36, 0, 0.36]) {
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), M.ledSoft);
      gl.position.set(lampLen * frac, 1.96, 0); lampG.add(gl);
    }
    addBox(lampG, M.brushedGold, 0.010, 0.82, 0.010, -lampLen * 0.34, 2.44, 0, { cast: false });
    addBox(lampG, M.brushedGold, 0.010, 0.82, 0.010,  lampLen * 0.34, 2.44, 0, { cast: false });
    g.add(lampG);
    root.add(g);

    for (const [sx, sy, sback] of dn.seats) {
      addCurvedChair(root, toX(sx), toZ(sy), BACK_RY[sback], M.chairTaupe);
      // Đặt đĩa sứ & ly vang trên bàn ngay trước ghế
      const [inX, inY] = BACK_IN[sback];
      const px = toX(sx) + inX * 0.34, pz = toZ(sy) + inY * 0.34;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.012, 20), M.ceramicWhite);
      plate.position.set(px, 0.783, pz); root.add(plate);
    }
  }

  // ─── 3E. KHU BẾP 2 TONE XÁM GHI + ĐÁ VÂN MÂY HẮT LED 3000K + TỦ LẠNH 2 CÁNH ───
  for (const ct of spec.mota.counters) {
    const [x0, y0, x1, y1] = ct.box;
    const isNS = ct.back === 'N' || ct.back === 'S';
    const len = (isNS ? (x1 - x0) : (y1 - y0)) * S;
    const dep = Math.min(0.64, Math.max(0.52, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const g = new THREE.Group();
    g.position.set(toX((x0 + x1) * 0.5), 0, toZ((y0 + y1) * 0.5));
    g.rotation.y = BACK_RY[ct.back];
    // Tủ dưới + khe chia cánh + mặt đá Calacatta + ốp tường vân mây
    addBox(g, M.charcoalCab, len, 0.84, dep, 0, 0.42, 0, { r: 0.014 });
    const cols = Math.max(2, Math.round(len / 0.55));
    for (let k = 1; k < cols; k++) {
      const dx = -len * 0.5 + (k / cols) * len;
      addBox(g, M.charcoalDark, 0.008, 0.80, 0.012, dx, 0.42, dep * 0.5 + 0.002, { cast: false });
    }
    addBox(g, M.marbleTop, len + 0.02, 0.040, dep + 0.03, 0, 0.86, 0.01, { r: 0.008 });

    // Warm LED wash, occlusion at both ends and contact with the stone worktop.
    const slab=new THREE.BoxGeometry(len,.68,.024,18,22,1);
    const quartz=M.quartzBack.clone();quartz.vertexColors=true;
    const at=slab.attributes.position,colours=new Float32Array(3*at.count);
    for(let i=0;i<at.count;i++){
      const y=.34-at.getY(i),edge=len*.5-Math.abs(at.getX(i));
      const strip=Math.exp(-Math.max(0,y-.032)*8.5)*Math.min(1,.2+edge*5);
      const ao=(.92-.44*Math.exp(-Math.max(0,.664-y)*32))*(1-.19*Math.exp(-edge*16));
      colours[3*i]=ao+.46*strip;colours[3*i+1]=ao+.17*strip;colours[3*i+2]=ao-.105*strip;
    }
    slab.setAttribute('color',new THREE.BufferAttribute(colours,3));
    const backsplash=new THREE.Mesh(slab,quartz);
    backsplash.position.set(0,1.21,-dep*.5+.016);backsplash.receiveShadow=true;g.add(backsplash);
    // Tủ bếp trên kịch trần 2 tone + nắp đặc 1.64m + dải LED 3000K rực ấm!
    addBox(g, M.charcoalLight, len, H - 1.54, 0.36, 0, 1.54 + (H - 1.54) * 0.5, -dep * 0.5 + 0.19, { r: 0.015 });
    addBox(g, M.charcoalLight, len - 0.02, 0.02, 0.34, 0, 1.64, -dep * 0.5 + 0.19, { cast: false });
    for (let k = 1; k < cols; k++) {
      const dx = -len * 0.5 + (k / cols) * len;
      addBox(g, M.charcoalDark, 0.008, H - 1.58, 0.012, dx, 1.54 + (H - 1.54) * 0.5, -dep * 0.5 + 0.372, { cast: false });
      addBox(g, M.matteBlack, 0.014, 0.30, 0.018, dx - 0.04, 1.78, -dep * 0.5 + 0.382, { r: 0.004 });
      addBox(g, M.matteBlack, 0.014, 0.30, 0.018, dx + 0.04, 1.78, -dep * 0.5 + 0.382, { r: 0.004 });
    }
    addBox(g, M.ledWarm, len - 0.08, 0.016, 0.026, 0, 1.525, -dep * 0.5 + 0.28, { cast: false });

    // Bếp từ + Nồi gang + Lò nướng âm tủ tại đúng tỷ lệ hob & Chậu rửa + Vòi cổ ngỗng tại đúng tỷ lệ sink!
    const wPx = isNS ? (x1 - x0) : (y1 - y0);
    const dPx = isNS ? (y1 - y0) : (x1 - x0);
    const [sxPx, syPx] = framePt(ct.box, ct.back, wPx * ct.sink, dPx * 0.50);
    const [hxPx, hyPx] = framePt(ct.box, ct.back, wPx * ct.hob,  dPx * 0.50);
    const [inX, inY] = BACK_IN[ct.back];

    // Bếp từ & nồi gang nắp vàng
    const hobG = new THREE.Group();
    hobG.position.set(toX(hxPx), 0, toZ(hyPx)); hobG.rotation.y = BACK_RY[ct.back];
    addBox(hobG, M.ovenGlass, 0.56, 0.016, 0.44, 0, 0.888, 0, { r: 0.004 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.090, 0.088, 20), M.matteBlack);
    pot.position.set(-.108,.94,0);pot.castShadow=true;hobG.add(pot);
    const burner=M.charcoalLight;
    for(const x of [-.108,.13]){
      const ring=new THREE.Mesh(new THREE.RingGeometry(.103,.1046,40),burner);
      ring.position.set(x,.897,0);ring.rotation.x=-Math.PI/2;hobG.add(ring);
    }
    const lid=new THREE.Mesh(new THREE.CylinderGeometry(.079,.097,.015,24),M.charcoalDark);
    lid.position.set(-.108,.991,0);lid.castShadow=true;hobG.add(lid);
    for(const sign of [-1,1]){
      const handle=new THREE.Mesh(new THREE.TorusGeometry(.028,.006,6,12,Math.PI),M.matteBlack);
      handle.rotation.set(Math.PI/2,0,-sign*Math.PI/2);
      handle.position.set(-.108+sign*.087,.961,0);hobG.add(handle);
    }
    softContact(hobG,.31,.31,-.108,0,.898);
    for(let i=-1;i<=1;i++) addBox(hobG,burner,.021,.0013,.003,i*.039,.897,.18,{cast:false});
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), M.brushedGold);
    knob.position.set(-.108,1.009,0); hobG.add(knob);
    addBox(hobG, M.ovenGlass, 0.54, 0.52, 0.036, 0, 0.48, dep * 0.5 + 0.005, { r: 0.008 });
    addBox(hobG, M.chrome, 0.42, 0.018, 0.028, 0, 0.68, dep * 0.5 + 0.032, { r: 0.004 });
    root.add(hobG);

    // Chậu rửa âm đen + Vòi cổ ngỗng + Bình olive + Chai dầu ăn
    const sinkG = new THREE.Group();
    sinkG.position.set(toX(sxPx), 0, toZ(syPx)); sinkG.rotation.y = BACK_RY[ct.back];
    addBox(sinkG, M.matteBlack, 0.50, 0.018, 0.40, 0, 0.884, 0);
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.24, 12), M.matteBlack);
    fPost.position.set(0, 1.00, -0.18); sinkG.add(fPost);
    const fArch = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 8, 18, Math.PI), M.matteBlack);
    fArch.rotation.y = Math.PI * 0.5; fArch.position.set(0, 1.12, -0.095); sinkG.add(fArch);
    const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.16, 14), M.amberGlass);
    oil.position.set(.32,.96,-.14);sinkG.add(oil);
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(.012,.021,.042,14),M.amberGlass);
    neck.position.set(.32,1.056,-.14);sinkG.add(neck);
    const stopper=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.024,14),M.matteBlack);
    stopper.position.set(.32,1.087,-.14);sinkG.add(stopper);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.027,.028,.062,14),M.ceramicWhite);
    band.position.set(.32,.957,-.14);sinkG.add(band);
    softContact(sinkG,.15,.14,.32,-.14,.8815);
    const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.011,.014,.066,12),M.matteBlack);
    nozzle.position.set(0,1.09,-.01);sinkG.add(nozzle);
    addFlowerVase(sinkG, -0.32, 0.882, -0.12, 0.54);
    root.add(sinkG);
    root.add(g);
  }

  for (const fr of spec.mota.fridges) {
    const [x0, y0, x1, y1] = fr.box;
    const isNS = fr.back === 'N' || fr.back === 'S';
    const w = Math.max(0.62, (isNS ? (x1 - x0) : (y1 - y0)) * S);
    const d = Math.max(0.58, (isNS ? (y1 - y0) : (x1 - x0)) * S);
    const g = new THREE.Group();
    g.position.set(toX((x0 + x1) * 0.5), 0, toZ((y0 + y1) * 0.5));
    g.rotation.y = BACK_RY[fr.back];
    addBox(g, M.charcoalCab, w, H - 0.04, d, 0, (H - 0.04) * 0.5, 0, { r: 0.015 });
    addBox(g, M.charcoalDark, w - 0.04, 2.02, d + 0.02, 0, 1.01, 0.01, { r: 0.015 });
    addBox(g, M.charcoalDark, w - 0.05, 0.02, d, 0, 1.64, 0, { cast: false });
    addBox(g, M.chrome, 0.014, 0.46, 0.016, -0.04, 1.24, d * 0.5 + 0.025);
    addBox(g, M.chrome, 0.014, 0.46, 0.016,  0.04, 1.24, d * 0.5 + 0.025);
    root.add(g);
  }

  // ─── 3F. PHÒNG VỆ SINH CHUẨN KHÁCH SẠN 5 SAO (TỦ NAN SÓNG + GƯƠNG TRÒN LED + SEN MƯA) ───
  for (const tl of spec.mota.toilets) {
    const g = new THREE.Group();
    g.position.set(toX(tl.x), 0, toZ(tl.y)); g.rotation.y = BACK_RY[tl.back];
    addBox(g, M.ceramicWhite, 0.36, 0.34, 0.52, 0, 0.28, 0.06, { r: 0.092 });
    addBox(g, M.ceramicWhite, 0.34, 0.04, 0.40, 0, 0.46, 0.10, { r: 0.014 });
    addBox(g, M.matteBlack, 0.22, 0.14, 0.018, 0, 1.02, -0.22, { r: 0.004 });
    root.add(g);
  }

  for (const bs of spec.mota.basins) {
    const [x0, y0, x1, y1] = bs.box;
    const isNS = bs.back === 'N' || bs.back === 'S';
    const w = Math.max(0.68, (isNS ? (x1 - x0) : (y1 - y0)) * S);
    const d = Math.min(0.50, Math.max(0.42, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const cx = toX((x0 + x1) * 0.5), cz = toZ((y0 + y1) * 0.5);
    const ry = BACK_RY[bs.back];
    const g = new THREE.Group();
    g.position.set(cx, 0, cz); g.rotation.y = ry;
    addBox(g, M.charcoalCab, w, 0.44, d, 0, 0.63, 0, { r: 0.015 });
    const slats = Math.max(8, Math.floor(w / 0.052));
    for (let i = 0; i < slats; i++) {
      addBox(g, M.flutedSlat, 0.026, 0.40, 0.018, -w * 0.45 + (i / (slats - 1)) * w * 0.90, 0.63, d * 0.5 + 0.005, { r: 0.003, cast: false });
    }
    addBox(g, M.marbleTop, w + 0.02, 0.035, d + 0.02, 0, 0.868, 0, { r: 0.008 });
    const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.13, 24), M.ceramicWhite);
    sink.scale.set(1.12, 1, 0.86); sink.position.set(0, 0.945, 0.01); sink.castShadow = true; g.add(sink);
    addBox(g, M.matteBlack, 0.022, 0.24, 0.022, 0, 1.00, -d * 0.5 + 0.06, { r: 0.004 });
    addBox(g, M.matteBlack, 0.022, 0.020, 0.12, 0, 1.10, -d * 0.5 + 0.11, { r: 0.004 });
    const soap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.12, 14), M.amberGlass);
    soap.position.set(-w * 0.32, 0.945, -0.06); g.add(soap);
    for (const ty of [0.91, 0.96]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.15, 14), M.duvetWhite);
      tw.rotation.x = Math.PI * 0.5; tw.position.set(w * 0.30, ty, 0); g.add(tw);
    }
    root.add(g);
    const [inX, inY] = BACK_IN[bs.back];
    addRoundLedMirror(0.30, cx - inX * (d * 0.5 - 0.03), 1.44, cz - inY * (d * 0.5 - 0.03), ry);
  }

  for (const sc of spec.mota.screens) {
    for (let i = 0; i < sc.length - 1; i++) {
      const [x0, y0] = sc[i], [x1, y1] = sc[i + 1];
      const ax = toX(x0), az = toZ(y0), bx = toX(x1), bz = toZ(y1);
      const len = Math.hypot(bx - ax, bz - az);
      const ry = -Math.atan2(bz - az, bx - ax);
      const g = new THREE.Group();
      g.position.set((ax + bx) * 0.5, 0, (az + bz) * 0.5); g.rotation.y = ry;
      addBox(g, M.archGlass, len, 2.26, 0.016, 0, 1.13, 0, { cast: false, recv: false });
      addBox(g, M.matteBlack, len + 0.02, 0.028, 0.028, 0, 2.26, 0);
      addBox(g, M.matteBlack, 0.028, 2.26, 0.028, -len * 0.5, 1.13, 0);
      root.add(g);
    }
  }

  // ─── 3G. BÀN LÀM VIỆC (+1 ĐA NĂNG M12), TỦ GIÀY LED, MÁY GIẶT, CÂY XANH & BỘ BÀN TRÀ BAN CÔNG ───
  for (const dk of spec.mota.desks) {
    const rw = (dk[2] - dk[0]) * S, rd = (dk[3] - dk[1]) * S;
    const g = new THREE.Group();
    g.position.set(toX((dk[0] + dk[2]) * 0.5), 0, toZ((dk[1] + dk[3]) * 0.5));
    const rot = rd > rw ? Math.PI * 0.5 : 0;
    const len = Math.max(rw, rd), dep = Math.min(rw, rd);
    g.rotation.y = rot;
    addBox(g, M.charcoalCab, len, 0.09, dep, 0, 0.74, 0, { r: 0.016 });
    addBox(g, M.chrome, 0.34, 0.010, 0.24, 0, 0.795, 0, { r: 0.003 });
    addBox(g, M.tvScreen, 0.32, 0.20, 0.008, 0, 0.90, 0.11, { rx: 0.14, cast: false });
    addBookRow(g, -len * 0.36, 0.79, 0, 4, 0);
    const dl = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), M.ledSoft);
    dl.position.set(len * 0.32, 0.89, 0); g.add(dl);
    root.add(g);
  }
  for (const ch of spec.mota.chairs) {
    addCurvedChair(root, toX(ch.x), toZ(ch.y), BACK_RY[ch.back], M.chairTaupe);
  }

  for (const sh of spec.mota.shoes) {
    const [x0, y0, x1, y1] = sh.box;
    const isNS = sh.back === 'N' || sh.back === 'S';
    const w = Math.max(0.85, (isNS ? (x1 - x0) : (y1 - y0)) * S);
    const d = Math.min(0.42, Math.max(0.32, (isNS ? (y1 - y0) : (x1 - x0)) * S));
    const g = new THREE.Group();
    g.position.set(toX((x0 + x1) * 0.5), 0, toZ((y0 + y1) * 0.5));
    g.rotation.y = BACK_RY[sh.back];
    addBox(g, M.charcoalCab, w, 0.82, d, 0, 0.41, 0, { r: 0.015 });
    addBox(g, M.charcoalCab, w, H - 1.38, d, 0, 1.38 + (H - 1.38) * 0.5, 0, { r: 0.015 });
    addBox(g, M.charcoalCab, w - 0.02, 0.02, d - 0.02, 0, 1.64, 0, { cast: false });
    addBox(g, M.marbleTop, w, 0.030, d, 0, 0.835, 0, { r: 0.005 });
    addBox(g, M.quartzBack, w - 0.02, 0.52, 0.02, 0, 1.11, -d * 0.5 + 0.02, { cast: false });
    addBox(g, M.ledWarm, w - 0.10, 0.015, 0.02, 0, 1.36, d * 0.35, { cast: false });
    addFlowerVase(g, -w * 0.24, 0.85, 0, 0.64);
    root.add(g);
  }

  for (const ap of spec.mota.appliances) {
    const w = (ap[2] - ap[0]) * S, d = (ap[3] - ap[1]) * S;
    addBox(root, M.charcoalCab, w, 0.86, d, toX((ap[0] + ap[2]) * 0.5), 0.43, toZ((ap[1] + ap[3]) * 0.5), { r: 0.02 });
  }
  for (const [px, py] of spec.mota.plants) {
    addLuxuryPlant(toX(px), toZ(py), 1.05, true);
  }

  // Bộ bàn trà + cây xanh ban công tự động đặt gọn trên sàn ban công (tránh vướng máy giặt & cửa lùa!)
  const balcFloor = spec.mota.floors.find(f => f.kind === 'grey');
  if (balcFloor) {
    const xs = balcFloor.pts.map(p => p[0]), ys = balcFloor.pts.map(p => p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    const bw = (bx1 - bx0) * S, bd = (by1 - by0) * S;
    const tx = toX((bx0 + bx1) * 0.5), tz = toZ((by0 + by1) * 0.5);
    const bg = new THREE.Group();
    bg.position.set(tx, 0, tz);
    const bTop = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.034, 28), M.marbleTop);
    bTop.position.y = 0.52; bTop.castShadow = true; bg.add(bTop);
    const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.50, 20), M.storageBeige);
    bLeg.position.y = 0.25; bLeg.castShadow = true; bg.add(bLeg);
    for (const cx of [-0.08, 0.08]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.052, 14), M.ceramicWhite);
      cup.position.set(cx, 0.562, 0.02); bg.add(cup);
    }
    root.add(bg);
    // 1 cây xanh nhỏ ở góc ban công thoáng
    const plantPx = bw > bd ? bx0 + 52 : (bx0 + bx1) * 0.5;
    const plantPy = bw > bd ? (by0 + by1) * 0.5 : by1 - 52;
    const nearApp = spec.mota.appliances.some(a => Math.hypot((a[0] + a[2]) * 0.5 - plantPx, (a[1] + a[3]) * 0.5 - plantPy) < 90);
    if (!nearApp) addLuxuryPlant(toX(plantPx), toZ(plantPy), 0.85, false);
  }

  // ═══════════════════════════════════════════════════════════════
  // 4. TRẦN THẠCH CAO + KHE LED 3000K + DOWNLIGHT THEO TỪNG PHÒNG!
  // ═══════════════════════════════════════════════════════════════
  for (const f of spec.mota.floors) {
    if (f.kind === 'grey') continue; // Ban công để trần thoáng mở ánh sáng!
    const shape = new THREE.Shape();
    f.pts.forEach(([px, py], idx) => {
      const sx = toX(px), sy = -toZ(py);
      if (idx === 0) shape.moveTo(sx, sy); else shape.lineTo(sx, sy);
    });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
    geo.rotateX(-Math.PI * 0.5);
    const cm = new THREE.Mesh(geo, M.ceilingMat);
    cm.position.y = H; cm.castShadow=true;ceilingGroup.add(cm);
  }

  const downlightMats = [];
  for (const [cx, cy, radPx] of spec.mota.ceiling) {
    const dm = new THREE.MeshStandardMaterial({
      color: 0xfff5dc, emissive: 0xffd788, emissiveIntensity: 2.2,
      transparent: true, opacity: 1.0, toneMapped: false, clippingPlanes: activeClips,
    });
    downlightMats.push(dm);
    const x = toX(cx), z = toZ(cy);
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 18), M.matteBlack);
    bezel.position.set(x, H - 0.010, z); ceilingGroup.add(bezel);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 18), dm);
    core.position.set(x, H - 0.013, z); ceilingGroup.add(core);
    // Hắt đèn khe LED nhẹ xung quanh trần phòng lớn
    if (radPx >= 18) {
      const boxS = Math.min(2.4, radPx * 0.095);
      addBox(ceilingGroup, M.ledCove, boxS, 0.016, 0.025, x, H - 0.055, z - boxS * 0.45, { cast: false, recv: false });
      addBox(ceilingGroup, M.ledCove, boxS, 0.016, 0.025, x, H - 0.055, z + boxS * 0.45, { cast: false, recv: false });
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // 5. NGOẠI CẢNH 6K 360° THANH HÀ + BỆ HOLOGRAPHIC CAD + LASER SCAN RING
  // ═══════════════════════════════════════════════════════════════
  const texLoader = new THREE.TextureLoader();
  let resolveTex;
  const readyPromise = new Promise(res => { resolveTex = res; });

  const skySphereMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0xffffff });
  const skySphere = new THREE.Mesh(new THREE.SphereGeometry(140, isMobile ? 36 : 56, isMobile ? 20 : 28), skySphereMat);
  skySphere.rotation.y = skyYaw;
  skySphere.position.set(0, -3.2, 0);
  scene.add(skySphere);

  const skyUrl = isMobile ? './assets/sky-mobile.webp' : './assets/sky-hd.webp';
  texLoader.load(skyUrl, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(maxAniso, isMobile ? 4 : 16);
    skySphereMat.map = tex; skySphereMat.needsUpdate = true;
    resolveTex();
  }, undefined, () => resolveTex());

  const bW = B.wM, bD = B.dM;
  const diag = Math.hypot(bW, bD);

  const holoGroup = new THREE.Group();
  scene.add(holoGroup);
  const stageMat = new THREE.MeshStandardMaterial({
    color: 0x09161a, roughness: 0.88, metalness: 0.12, transparent: true, opacity: 0.96
  });
  const stageDisc = new THREE.Mesh(new THREE.CircleGeometry(55, 48), stageMat);
  stageDisc.rotation.x = -Math.PI * 0.5; stageDisc.position.set(0, -0.25, 0);
  holoGroup.add(stageDisc);

  const gridMain = new THREE.GridHelper(Math.ceil(diag * 2.2), 24, 0x24e5c8, 0x114c52);
  gridMain.position.set(0, -0.22, 0);
  gridMain.material.transparent = true; gridMain.material.opacity = 0.45;
  holoGroup.add(gridMain);

  const framePts = [
    new THREE.Vector3(-bW * 0.5 - 0.25, -0.18, -bD * 0.5 - 0.25),
    new THREE.Vector3( bW * 0.5 + 0.25, -0.18, -bD * 0.5 - 0.25),
    new THREE.Vector3( bW * 0.5 + 0.25, -0.18,  bD * 0.5 + 0.25),
    new THREE.Vector3(-bW * 0.5 - 0.25, -0.18,  bD * 0.5 + 0.25),
    new THREE.Vector3(-bW * 0.5 - 0.25, -0.18, -bD * 0.5 - 0.25),
  ];
  const frameLineMat = new THREE.LineBasicMaterial({ color: 0x24e5c8, transparent: true, opacity: 0.85 });
  holoGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(framePts), frameLineMat));

  const scanRingMat = new THREE.MeshBasicMaterial({
    color: 0x24e5c8, transparent: true, opacity: 0.0, side: THREE.DoubleSide, toneMapped: false
  });
  const scanRing = new THREE.Group();
  const addScanBar = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.024, d), scanRingMat);
    m.position.set(x, 0, z); scanRing.add(m);
  };
  addScanBar(bW + 0.20, 0.028, 0, -bD * 0.5 - 0.08);
  addScanBar(bW + 0.20, 0.028, 0,  bD * 0.5 + 0.08);
  addScanBar(0.028, bD + 0.20, -bW * 0.5 - 0.08, 0);
  addScanBar(0.028, bD + 0.20,  bW * 0.5 + 0.08, 0);
  scanRing.position.y = 1.66;
  scene.add(scanRing);

  // ═══════════════════════════════════════════════════════════════
  // 6. ÁNH SÁNG STUDIO CORONA (SHADOW 4096×4096 TỰ CĂN THEO KÍCH THƯỚC TỪNG CĂN!)
  // ═══════════════════════════════════════════════════════════════
  scene.add(new THREE.HemisphereLight(0xeff6ff, 0xb89572, .70));
  const front=portals[0]||{nx:-.55,nz:.83};
  const sun = new THREE.DirectionalLight(0xffeacc, 3.23);
  sun.position.set(front.nx*16-front.nz*6.1,9.65,front.nz*16+front.nx*6.1);
  sun.castShadow = true;
  const shRes = isMobile ? 1024 : 2048;
  sun.shadow.mapSize.set(shRes, shRes);
  const shHalf = Math.max(5.5, diag * 0.62);
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 42;
  sun.shadow.camera.left = -shHalf; sun.shadow.camera.right = shHalf;
  sun.shadow.camera.top = shHalf; sun.shadow.camera.bottom = -shHalf;
  sun.shadow.bias = -0.000138; sun.shadow.normalBias = 0.0062;
  sun.shadow.radius=isMobile?1.32:1.82;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xeaf4ff, .34);
  fill.position.set(-front.nx*9,8,-front.nz*9);
  scene.add(fill);

  // Fixed 4 PointLights across ALL 34 apartments -> 100% ANGLE D3D11 PBR shader cache hit (zero 12-13s recompile stalls!)
  const rawLights = (spec.mota.ceiling || []).slice();
  const pickedLights = [];
  if (rawLights.length <= 4) {
    pickedLights.push(...rawLights);
  } else {
    rawLights.sort((a, b) => (b[2] || 0) - (a[2] || 0));
    pickedLights.push(rawLights.shift());
    while (pickedLights.length < 4 && rawLights.length) {
      let bestIdx = 0, bestScore = -1;
      for (let i = 0; i < rawLights.length; i++) {
        const [cx, cy, r] = rawLights[i];
        const minD = Math.min(...pickedLights.map(p => Math.hypot(cx - p[0], cy - p[1])));
        const score = minD * (0.72 + 0.28 * Math.min(1, (r || 12) / 22));
        if (score > bestScore) { bestScore = score; bestIdx = i; }
      }
      pickedLights.push(rawLights.splice(bestIdx, 1)[0]);
    }
  }
  const lightBoost = (spec.mota.ceiling?.length || 4) > 4 ? 1.12 : 1.0;
  const distBoost = (spec.mota.ceiling?.length || 4) > 4 ? 1.24 : 1.0;
  for (let i = 0; i < 4; i++) {
    const item = pickedLights[i];
    if (item) {
      const [cx, cy, radPx] = item;
      const inten = (radPx >= 20 ? 1.12 : (radPx >= 14 ? 0.91 : 0.72)) * lightBoost;
      const dist = (radPx >= 20 ? 6.5 : 4.8) * distBoost;
      const pl = new THREE.PointLight(0xffe5bf, inten * 0.91, dist, 1.85);
      pl.position.set(toX(cx), 2.18, toZ(cy));
      scene.add(pl);
    } else {
      const pl = new THREE.PointLight(0xffe5bf, 0, 1, 2);
      pl.position.set(0, 2.18, 0);
      scene.add(pl);
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // 7. BỘ ĐIỀU KHIỂN TƯƠNG TÁC 60 FPS (CINEMA STEADICAM GIMBAL v2 + DOLLHOUSE + TỰ ĐI BỘ)
  // ═══════════════════════════════════════════════════════════════
  const smooth = u => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / Math.max(1e-4, b - a)));

  function gaussSmooth(arr, sigmaFrames) {
    const r = Math.max(1, Math.round(sigmaFrames * 3.0));
    const ker = new Float64Array(2 * r + 1);
    let ks = 0;
    for (let k = -r; k <= r; k++) {
      const v = Math.exp(-0.5 * (k / sigmaFrames) * (k / sigmaFrames));
      ker[k + r] = v; ks += v;
    }
    for (let i = 0; i < ker.length; i++) ker[i] /= ks;
    const n = arr.length;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < ker.length; j++) {
        acc += arr[Math.max(0, Math.min(n - 1, i + j - r))] * ker[j];
      }
      out[i] = acc;
    }
    return out;
  }

  // Xây dựng quỹ đạo Cinema Steadicam Gimbal v2 mượt đều từ toàn bộ Tour-Mxx-xx.json!
  const INTRO_DUR = 2.4; // 2.4 giây mở màn Cắt mái 3D Dollhouse -> Tia Laser BIM nâng tường & mở cửa 85°!
  const rawRoute = spec.tour.route || [];
  const rawKeys = [];
  const stops = [];
  let accT = INTRO_DUR;
  let prevYaw = null;
  let doorVal = 0;

  for (let i = 0; i < rawRoute.length; i++) {
    const pt = rawRoute[i];
    if (i > 0) {
      const a = rawRoute[i - 1], b = pt;
      const dm = Math.hypot(b.at[0] - a.at[0], b.at[1] - a.at[1]) * S;
      const y0 = Math.atan2(a.look[1] - a.at[1], a.look[0] - a.at[0]);
      const y1 = Math.atan2(b.look[1] - b.at[1], b.look[0] - b.at[0]);
      const da = Math.abs((((y1 - y0) + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
      // Tốc độ đi bộ điện ảnh tự nhiên (~0.85 m/s, xoay đầu ~50 °/s, dừng nhẹ tại góc ngắm phòng đẹp!)
      let stepT = Math.max(0.28, dm / 0.85 + da / 0.88);
      if (a.view && i === 1) stepT += 0.72;
      accT += stepT;
    }
    let yaw = Math.atan2(pt.look[1] - pt.at[1], pt.look[0] - pt.at[0]);
    if (prevYaw !== null) {
      const dy = ((yaw - prevYaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      yaw = prevYaw + dy;
    }
    prevYaw = yaw;
    if (pt.door !== undefined) doorVal = pt.door;
    const eyeY = i === 0 ? 1.56 : 1.46;
    const lounge=pt.view&&stops[stops.length-1]?.name==='Phòng khách';
    const lookZ=(pt.z??1.24)-(lounge?.12:0);
    const pitch = Math.atan2(lookZ - eyeY, 2.8);
    const name = pt.name || (stops.length ? stops[stops.length - 1].name : 'Sảnh vào');
    if (pt.name) {
      const existing = stops.find(s => s.name === pt.name);
      if (!existing) stops.push({ name: pt.name, time: accT, viewTime: accT });
    }
    if (pt.view && stops.length) {
      stops[stops.length - 1].viewTime = accT + (i>0 ? .96 : 0);
    }
    rawKeys.push({
      t: accT, x: toX(pt.at[0]), y: eyeY, z: toZ(pt.at[1]),
      yaw, pitch, door: doorVal, name,
    });
    // Settle on the architect's look vector for each room before turning toward the exit.
    if(pt.view && i>0){
      accT+=3.24;
      rawKeys.push({...rawKeys[rawKeys.length-1],t:accT});
    }
  }
  const walkEnd = accT;
  const totalDuration = walkEnd + 1.2;

  // Lấy mẫu 60 Hz & lọc Gaussian pha 0 (Zero-Phase Cinema Steadicam Gimbal!)
  const HZ = 60;
  const nSamp = Math.max(2, Math.round((walkEnd - INTRO_DUR) * HZ) + 1);
  const bX = new Float64Array(nSamp), bY = new Float64Array(nSamp), bZ = new Float64Array(nSamp);
  const bYaw = new Float64Array(nSamp), bPitch = new Float64Array(nSamp), bDoor = new Float64Array(nSamp);
  const bName = new Array(nSamp);

  let ki = 0;
  for (let f = 0; f < nSamp; f++) {
    const t = INTRO_DUR + (f / (nSamp - 1)) * (walkEnd - INTRO_DUR);
    while (ki < rawKeys.length - 2 && rawKeys[ki + 1].t < t) ki++;
    const a = rawKeys[ki], b = rawKeys[Math.min(rawKeys.length - 1, ki + 1)];
    const u = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-4, b.t - a.t)));
    bX[f] = lerp(a.x, b.x, u);
    bY[f] = lerp(a.y, b.y, u);
    bZ[f] = lerp(a.z, b.z, u);
    bYaw[f] = lerp(a.yaw, b.yaw, u);
    bPitch[f] = lerp(a.pitch, b.pitch, u);
    bDoor[f] = lerp(a.door, b.door, u);
    bName[f] = u < 0.5 ? a.name : b.name;
  }

  const smX = gaussSmooth(bX, 0.25 * HZ);
  const smY = gaussSmooth(bY, 0.35 * HZ);
  const smZ = gaussSmooth(bZ, 0.25 * HZ);
  const smYaw = gaussSmooth(bYaw, 0.53 * HZ);
  const smPitch = gaussSmooth(bPitch, 0.48 * HZ);

  function sampleWalk(t) {
    const tc = Math.max(INTRO_DUR, Math.min(walkEnd, t));
    const fPos = ((tc - INTRO_DUR) / Math.max(1e-4, walkEnd - INTRO_DUR)) * (nSamp - 1);
    const i0 = Math.floor(fPos), i1 = Math.min(nSamp - 1, i0 + 1);
    const frac = fPos - i0;
    return {
      x: lerp(smX[i0], smX[i1], frac),
      y: lerp(smY[i0], smY[i1], frac),
      z: lerp(smZ[i0], smZ[i1], frac),
      yaw: lerp(smYaw[i0], smYaw[i1], frac),
      pitch: lerp(smPitch[i0], smPitch[i1], frac),
      door: Math.max(0, Math.min(1, lerp(bDoor[i0], bDoor[i1], frac))),
      name: bName[i0],
    };
  }

  // Lưới chống đụng tường cho chế độ Tự đi bộ (từ spec.tour.walk)
  const walkData = spec.tour.walk;
  let walkCells = null;
  if (walkData?.data) {
    const bin = atob(walkData.data);
    walkCells = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) walkCells[i] = bin.charCodeAt(i);
  }
  function isWalkable(wx, wz) {
    if (!walkCells) return true;
    const px = wx / S + CX, py = wz / S + CY;
    const ix = Math.floor((px - walkData.x0) / walkData.cell);
    const iy = Math.floor((py - walkData.y0) / walkData.cell);
    return ix >= 0 && iy >= 0 && ix < walkData.w && iy < walkData.h && walkCells[iy * walkData.w + ix] === 1;
  }
  function moveFree(pose, ahead, right) {
    const dx = Math.cos(pose.yaw) * ahead - Math.sin(pose.yaw) * right;
    const dz = Math.sin(pose.yaw) * ahead + Math.cos(pose.yaw) * right;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.025));
    for (let k = 0; k < steps; k++) {
      const nx = pose.x + dx / steps, nz = pose.z + dz / steps;
      const stuck = !isWalkable(pose.x, pose.z);
      if (stuck || isWalkable(nx, nz)) { pose.x = nx; pose.z = nz; }
      else if (isWalkable(nx, pose.z)) pose.x = nx;
      else if (isWalkable(pose.x, nz)) pose.z = nz;
    }
  }
  function isNearFrontDoor(wx, wz) {
    const px = wx / S + CX, py = wz / S + CY;
    const [cx, cy] = md.closed, [ox, oy] = md.open;
    const dx = px - (md.hinge[0] + cx * md.length * 0.5);
    const dy = py - (md.hinge[1] + cy * md.length * 0.5);
    return Math.abs(dx * cx + dy * cy) < 105 && dx * ox + dy * oy < 75;
  }

  let prevClip = -1, prevDoor = -1;
  function applyEnvironment(riseProgress, doorOpenFrac) {
    const rp = Math.max(0, Math.min(1, riseProgress));
    const df = Math.max(0, Math.min(1, doorOpenFrac));
    const scanGlow = Math.sin(rp * Math.PI);
    clipY.constant = lerp(1.66, 3.35, rp);

    const ceilAlpha = smooth(seg(rp, 0.55, 1.0));
    M.ceilingMat.opacity = ceilAlpha;
    M.ledCove.opacity = ceilAlpha;
    for (const dm of downlightMats) dm.opacity = ceilAlpha;
    ceilingGroup.visible = ceilAlpha > 0.02;
    corridorGroup.visible = rp > 0.38;

    scanRing.position.y = Math.min(H, clipY.constant);
    scanRingMat.opacity = scanGlow * 0.92;
    scanRing.visible = scanGlow > 0.02;

    const holoAlpha = Math.max(0, 1 - rp * 1.25);
    stageMat.opacity = holoAlpha * 0.95;
    gridMain.material.opacity = holoAlpha * 0.46;
    frameLineMat.opacity = holoAlpha * 0.88;
    holoGroup.visible = holoAlpha > 0.02;

    mainDoorPivot.rotation.y = closedAng + openDelta * 0.94 * df;

    // Rebuild during the reveal and at each endpoint, then reuse the depth map.
    const step=isMobile?.043:.014;
    const changed=Math.abs(rp-prevClip)>step||Math.abs(df-prevDoor)>step||
      (prevClip!==rp&&(rp===0||rp===1))||(prevDoor!==df&&(df===0||df===1));
    if(changed){prevClip=rp;prevDoor=df;}
    return changed;
  }

  // Batch opaque static surfaces in small spatial cells. Glass, moving entrance,
  // disappearing ceiling, helpers and transparent contact shadows remain independent.
  function batchStaticRooms(){
    root.updateMatrixWorld(true);
    const cells=new Map();
    function visit(obj){
      if(obj===ceilingGroup||obj===corridorGroup||obj===mainDoorPivot||!obj.visible)return;
      const geo=obj.geometry,mat=obj.material;
      if(obj.isMesh&&mat&&!Array.isArray(mat)&&!mat.transparent&&!obj.isSkinnedMesh&&obj.matrixWorld.determinant()>0){
        const e=obj.matrixWorld.elements;
        const layout=Object.keys(geo.attributes).sort().join(',');
        const cell=[mat.id,+obj.castShadow,+obj.receiveShadow,obj.renderOrder,layout,Math.round(e[12]/3.6),Math.round(e[14]/3.6)].join('|');
        if(!cells.has(cell))cells.set(cell,[]);
        cells.get(cell).push(obj);
      }
      for(const child of obj.children)visit(child);
    }
    visit(root);
    for(const meshes of cells.values()){
      if(meshes.length<2)continue;
      let count=0,indexCount=0;
      for(const m of meshes){
        const g=m.geometry;
        count+=g.attributes.position.count;indexCount+=g.index?.count??g.attributes.position.count;
      }
      const attributes=meshes[0].geometry.attributes;
      const merged=new THREE.BufferGeometry();
      for(const k of Object.keys(attributes)){
        const n=attributes[k].itemSize;
        merged.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*count),n));
      }
      const index=count<65535?new Uint16Array(indexCount):new Uint32Array(indexCount);
      let vi=0,ii=0;
      const v=new THREE.Vector3(),normal=new THREE.Matrix3();
      for(const m of meshes){
        const g=m.geometry,attrs=g.attributes,n=attrs.position.count;
        normal.getNormalMatrix(m.matrixWorld);
        for(const k of Object.keys(attrs)){
          const out=merged.attributes[k],att=attrs[k];
          if(k==='position'||k==='normal'){
            for(let j=0;j<n;j++){
              v.fromBufferAttribute(att,j);
              if(k==='position')v.applyMatrix4(m.matrixWorld);else v.applyNormalMatrix(normal);
              out.setXYZ(vi+j,v.x,v.y,v.z);
            }
          }else out.array.set(att.array,vi*att.itemSize);
        }
        if(g.index){for(let j=0;j<g.index.count;j++)index[ii++]=vi+g.index.array[j]}
        else for(let j=0;j<n;j++)index[ii++]=vi+j;
        vi+=n;
      }
      merged.setIndex(new THREE.BufferAttribute(index,1));merged.computeBoundingSphere();
      const ref=meshes[0],surface=new THREE.Mesh(merged,ref.material);
      surface.castShadow=ref.castShadow;surface.receiveShadow=ref.receiveShadow;surface.renderOrder=ref.renderOrder;
      for(const m of meshes)m.removeFromParent();
      root.add(surface);
    }
    for(const child of root.children)if(child!==mainDoorPivot&&child!==ceilingGroup&&child!==corridorGroup)child.traverse(obj=>{
      obj.updateMatrix();obj.matrixAutoUpdate=false;
    });
  }
  batchStaticRooms();
  applyEnvironment(0, 0);

  return {
    root,
    readyPromise,
    bounds: B,
    diag,
    CX, CY, S,
    introDuration: INTRO_DUR,
    walkEnd,
    totalDuration,
    stops,
    sampleWalk,
    applyEnvironment,
    moveFree, isWalkable,
    isNearFrontDoor,
    toPx: (wx, wz) => [wx / S + CX, wz / S + CY],
  };
}
