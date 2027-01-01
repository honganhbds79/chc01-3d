// Original curved indoor foliage. All distances in metres. The leaf, twig,
// stoneware and contact materials are shared by every vase in one apartment.
import * as THREE from 'three';

function noiseSource(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const {sin,cos,PI}=Math,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function surfaceMap(w,h,painter){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  painter(c.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  return map;
}
// Paint in the blade's own coordinates. The rib and the smaller curved veins
// follow the blade as it curls, so no cutout edges or camera-facing cards.
function bladeMap(w){
  return surfaceMap(w,w*2,(g,w,h)=>{
    const u=noiseSource(291),img=g.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const t=1-j/h,x=i/w*2-1,d=Math.abs(x),sx=Math.sign(x);
      const mid=Math.exp(-d*d*860);
      const cell=t*13.24-.99*d+.28*d*d+.1*sx+sin(t*18+sx)*.086;
      const ridge=Math.pow(.5+.5*cos(cell*PI*2),4);
      const fibres=sin(cell*66.0+sin(x*24+t*32)*.89);
      const gain=.82+.15*Math.sqrt(t)+.069*sx-.14*d**1.88+.068*ridge+.015*fibres
        +.03*sin(11*x+18*t)*cos(26*x-34*t)+.023*cos(94*x-t*81)+.09*(u()-.5);
      const k=(j*w+i)*4;
      img.data[k]=gain*78+mid*60;img.data[k+1]=gain*137+mid*40;img.data[k+2]=gain*65+mid*13;img.data[k+3]=255;
    }
    g.putImageData(img,0,0);
    g.scale(w,h);
    for(let s of [-1,1])for(let j=0;j<13;j++){
      const y=1-(j+.42+u()*.41)/13.4;
      const end=y-.052-u()*.032;
      g.lineWidth=.0039;g.strokeStyle='rgba(206,225,138,.30)';
      g.beginPath();g.moveTo(.5,y);g.bezierCurveTo(.5+s*.17,y-.047,.5+s*.336,end+.018,.5+s*.476,end);g.stroke();
      for(let k=1;k<=6;k++){
        const m=.5+s*k*.069;
        g.lineWidth=.0017;g.strokeStyle='rgba(193,216,143,.20)';
        g.beginPath();g.moveTo(m,y-(y-end)*k/6);g.lineTo(m+.088*s,end-.014+u()*.02);g.stroke();
      }
    }
    g.fillStyle='rgba(225,220,139,.64)';
    g.beginPath();g.moveTo(.487,1);g.lineTo(.50,0);g.lineTo(.509,1);g.fill();
    g.fillStyle='rgba(255,251,183,.25)';g.fillRect(.495,0,.005,1);
  });
}
function ceramics(){
  return surfaceMap(256,192,(g,w,h)=>{
    const u=noiseSource(651),img=g.createImageData(w,h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const k=4*(i+j*w),a=93+10*cos(i*2*PI/16)+5*cos(i*.1963)+15*(u()-.5)+3*sin(j*1.63);
      img.data[k]=a*1.023;img.data[k+1]=a*1.02;img.data[k+2]=a;img.data[k+3]=255;
    }
    g.putImageData(img,0,0);
  });
}

export function createRoomGarden({root,clips,isMobile,maxAniso,windows,walls,softContact}){
  const quality=isMobile?256:512;
  const leaf=bladeMap(quality),potMap=ceramics();
  leaf.anisotropy=Math.min(4,maxAniso);potMap.wrapS=THREE.RepeatWrapping;potMap.repeat.x=5;
  const standard=props=>new THREE.MeshStandardMaterial({clippingPlanes:clips,clipShadows:true,...props});
  const leaves=standard({map:leaf,vertexColors:true,roughness:.483,metalness:0,side:THREE.DoubleSide,
    bumpMap:leaf,bumpScale:.00043,envMapIntensity:.40,emissiveMap:leaf,emissive:0x1e351a});
  leaves.shadowSide=THREE.DoubleSide;
  const bark=standard({vertexColors:true,roughness:.88});
  const clay=standard({map:potMap,roughness:.63,bumpMap:potMap,bumpScale:.00037,envMapIntensity:.48});
  const earth=standard({color:0x33261c,roughness:1});
  const chips=[0x382518,0x67442b,0x473623,0x877256].map(color=>standard({color,roughness:1}));
  const foot=standard({color:0x887356,roughness:.45,metalness:.45});
  // Warm light through the thin parts of a leaf. The transmission attribute is
  // estimated once per vertex from opening direction and the local leaf normal.
  leaves.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float veinLight; varying float vGreenLight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvGreenLight=veinLight;');
    shader.fragmentShader='varying float vGreenLight;\n'+shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.77,1.0,.46)*vGreenLight*(gl_FrontFacing?.43:.9);');
  };
  leaves.customProgramCacheKey=()=>'chc01-indoor-foliage-24';
  const add=(group,geometry,material,cast=true)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh);return mesh;
  };
  function planters(group,r,h,random){
    const shape=[[.01,.015],[.75,.015],[.805,.032],[.83,.067],[.993,.877],[1,.961],[.995,.986],[.973,1.0],[.919,1.],[.896,.983],[.87,.88],[.15,.86]];
    const profile=shape.map(([x,y])=>new THREE.Vector2(x*r,y*h));
    const geo=new THREE.LatheGeometry(profile,isMobile?64:96);add(group,geo,clay);
    add(group,new THREE.CylinderGeometry(r*.795,r*.786,h*.026,40),foot).position.y=h*.041;
    add(group,new THREE.CylinderGeometry(r*.905,r*.89,h*.051,40),earth).position.y=.892*h;
    const pebbles=new THREE.DodecahedronGeometry(1,0);
    for(let i=0;i<(isMobile?89:118);i++){
      const t=Math.sqrt(random())*r*.803,a=i*2.399,radius=r*(.031+.063*random());
      const rock=add(group,pebbles,chips[i%13===0?3:i%6===0?1:i%3===0?2:0],false);
      rock.position.set(t*cos(a),h*(.916+random()*.012),t*sin(a));rock.scale.set(radius,radius*.60,radius*.88);
      rock.rotation.y=a;
    }
  }

  function wallFaces(x,z){
    const hits=[];
    for(const [ax,az,bx,bz,half] of walls){
      const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);
      if(L<.05)continue;
      const tx=dx/L,tz=dz/L,along=(x-ax)*tx+(z-az)*tz;
      const side=(x-ax)*tz-(z-az)*tx;
      if(along<-.28||along>L+.28||Math.abs(side)<half+.015||Math.abs(side)>half+1.02)continue;
      const sign=Math.sign(side);
      hits.push({nx:sign*tz,nz:-sign*tx,d:Math.abs(side)-half,tx,tz,a:-along,b:L-along});
    }
    return hits.sort((a,b)=>a.d-b.d);
  }
  function foliage(group,kind,origin,scale,random){
    const vase=kind==='vase',tall=kind==='ficus';
    const obstacles=vase?[]:wallFaces(origin.x,origin.z);
    const petioles=[],outlines=[];
    let pos=[],uv=[],color=[],idx=[],transmission=[];
    let closest=Infinity,key=V(-.4,.9,.32).normalize();
    for(const light of windows){
      const l=V(light.x-origin.x,1.1,light.z-origin.z),d=l.length()/(.28+light.energy);
      if(d<closest){closest=d;key=l.normalize()}
    }
    function constrain(point){
      for(const o of obstacles){
        const along=(point.x*o.tx+point.z*o.tz)*scale;
        if(along<o.a||along>o.b)continue;
        const gap=point.x*o.nx+point.z*o.nz+(o.d-.032)/scale;
        if(gap<0){point.x-=o.nx*gap;point.z-=o.nz*gap}
      }
      return point;
    }
    function twig(start,mid,end,r0,r1,green=false){
      const curve=new THREE.QuadraticBezierCurve3(start,mid,end);
      const geo=new THREE.TubeGeometry(curve,green?3:10,r0,green?5:8,false);
      const p=geo.attributes.position,t=geo.attributes.uv;
      const colors=new Float32Array(p.count*3);
      const base=new THREE.Color(green?(random()<.82?0x63702c:0xa16540):0x765338);
      for(let j=0;j<p.count;j++){
        const a=t.getX(j),c=curve.getPoint(a);
        const q=V().fromBufferAttribute(p,j).sub(c).multiplyScalar(1-a+a*r1/r0).add(c);
        p.setXYZ(j,q.x,q.y,q.z);
        const gain=(green?.74:.62)+.27*a+.38*random();
        colors.set([base.r*gain,base.g*gain,base.b*gain*.92],j*3);
      }
      geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
      add(group,geo,bark);
      if(!vase)petioles.push({pts:curve.getPoints(5),r:r0});
      return curve;
    }
    function blade(start,angle,pitch,len,width,fresh){
      const dir=V(cos(angle),0,sin(angle)),side=V(-dir.z,0,dir.x),axis=V(-dir.x*sin(pitch),cos(pitch),-dir.z*sin(pitch));
      const forward=V(dir.x*cos(pitch),sin(pitch),dir.z*cos(pitch));
      const petiole=start.clone().addScaledVector(forward,len*(vase?.126:.189));
      const stemR=len*(vase?.022:.0139);
      twig(start,start.clone().lerp(petiole,.53).add(V(0,len*.021,0)),petiole,stemR,stemR*.58,true);
      const rows=vase?6:isMobile?15:20,cols=vase?4:isMobile?6:10;
      const turn=(random()-.5)*1.20,drift=(random()-.5)*.20,scallop=.023+.026*random(),curl=.092+.165*random();
      const roll=(random()-.5)*1.44;
      const pale=fresh?(1.17+random()*.17):(.53+.47*random()),first=pos.length/3;
      const outer=[],inner=[];
      for(let i=0;i<=rows;i++){
        const v=i/rows,arch=sin(PI*v),long=len*v;
        const widthAt=width*Math.pow(Math.max(.00004,arch),.61)*(.885+.16*v)*(.987+scallop*sin(v*17+angle));
        const center=petiole.clone().addScaledVector(forward,long)
          .addScaledVector(side,drift*len*v*v)
          .addScaledVector(axis,len*(.084*arch-curl*v*v*v+.012*sin(v*5.2)));
        const phi=roll+turn*v;
        const across=side.clone().multiplyScalar(cos(phi)).addScaledVector(axis,sin(phi));
        const up=axis.clone().multiplyScalar(cos(phi)).addScaledVector(side,-sin(phi));
        const lightThrough=(.06+.23*Math.abs(key.dot(up)))*(.54+.46*v);
        for(let j=0;j<=cols;j++){
          const q=2*j/cols-1;
          const px=widthAt*q*(1+.04*q*sin(21*v+q));
          const fold=widthAt*(.165*Math.abs(q)-.31*q*q+.038*q*q*sin(24*v+q*3.1+angle)+.056*Math.exp(-q*q*42));
          const P=constrain(center.clone().addScaledVector(across,px).addScaledVector(up,fold));
          if(!j)outer.push(P);if(j===cols)inner.unshift(P);
          pos.push(P.x,P.y,P.z);uv.push((q+1)*.5,v);
          const shade=(.67+.36*v+.072*q+.052*sin(7*v+angle))*pale;
          color.push(shade*(fresh?1.17:.635),shade*(fresh?1.06:.95),shade*(fresh?.60:1.06));
          transmission.push(lightThrough*(.77+.22*Math.abs(q)));
          if(i<rows&&j<cols){const a=first+i*(cols+1)+j,b=a+cols+1;idx.push(a,a+1,b+1,a,b+1,b)}
        }
      }
      if(!vase)outlines.push(outer.concat(inner));
    }
    if(tall){
      // Main leader and staggered lateral stems of a potted rubber tree.
      for(const [i,rad,height,bearing,n] of [[0,.068,1.307,.67,14],[1,.195,1.063,2.49,11],[2,.155,.91,4.48,9],[3,.182,1.125,-.23,9]]){
        const start=V(.035*cos(bearing),.31,.035*sin(bearing));
        const mid=V(rad*cos(bearing+1.12)*.96,height*.56+.13,rad*sin(bearing+1.12)*.96);
        const end=V(rad*cos(bearing),height,rad*sin(bearing));
        const path=twig(start,mid,end,i?.010:.014,.0033);
        for(let j=0;j<n;j++){
          const t=j/(n-1),y=.27+.73*Math.pow(t,.85);
          const a=bearing+j*2.397+random()*.33;
          const len=(.188+.083*random())*(1-.275*t*t)*(i>0?.96:1);
          const p=-.119+.44*random()+.79*t*t+(t<.32?.12:0);
          blade(path.getPoint(y),a,p,len,len*(.235+random()*.072),t>.84);
        }
        if(i===0||i===1){
          const foot=path.getPoint(i?.58:.64);
          const angle=i?4.38:2.52;
          const toe=foot.clone().add(V(.177*cos(angle),.294,.168*sin(angle)));
          const fork=twig(foot,foot.clone().lerp(toe,.59).add(V(-.017,-.055,.021)),toe,.0067,.0024);
          for(let j=0;j<5;j++)blade(fork.getPoint(.24+j*.19),angle+2.37*j,.26+j*.145,.159+.045*random(),.046,j===4);
        }
        const tip=end.clone().add(V(.021*cos(bearing),.065,.021*sin(bearing)));
        twig(end,end.clone().lerp(tip,.65),tip,.006,.0007,true);
      }
    }else if(!vase){
      // Compact balcony rosette, broader, glossier leaves with shorter petioles.
      for(let i=0;i<23;i++){
        const a=i*2.399+.22*random(),t=i/22,h=.115+t*.24;
        const base=V(cos(a)*.023,.191,sin(a)*.023),end=V(cos(a)*.097,.195+h,sin(a)*.097);
        twig(base,base.clone().lerp(end,.51).add(V(0,.041,0)),end,.005,.0029,true);
        blade(end,a+.19*random(),.086+1.17*t,.178+random()*.085,.041+.02*random(),i>18);
      }
    }else{
      // Delicate stems and opposite leaf pairs on the dining and coffee tables.
      for(let i=0;i<5;i++){
        const a=i*2.399+.17,h=.19+random()*.143,r=.076+random()*.04;
        const start=V(0,.207,0),end=V(cos(a)*r,.21+h,sin(a)*r);
        const shoot=twig(start,V(end.x*.2,.21+h*.76,end.z*.27),end,.0023,.0006,true);
        for(let j=0;j<6;j++)blade(shoot.getPoint(.32+j*.132),a+j*2.52,.29+.13*j,.067+random()*.036,.012+.009*random(),j>3);
      }
    }
    const geo=new THREE.BufferGeometry();
    for(const [attr,values,n] of [['position',pos,3],['uv',uv,2],['color',color,3],['veinLight',transmission,1]])geo.setAttribute(attr,new THREE.Float32BufferAttribute(values,n));
    geo.setIndex(idx);geo.computeVertexNormals();
    add(group,geo,leaves);
    return {outlines,petioles,obstacles,key};
  }

  // The directional light already casts real sun shadows. This second, softer
  // contribution is occlusion of diffuse window light. Project the actual leaves
  // onto the nearest finite wall segment and floor, then filter once at load.
  function ambientShadow({outlines,petioles,obstacles,key},origin,scale,tall){
    const res=isMobile?192:256;
    function plane(center,right,up,w,h,project,strength,blur){
      const c=document.createElement('canvas');c.width=c.height=res;
      const g=c.getContext('2d',{willReadFrequently:true});
      g.fillStyle='#fff';g.strokeStyle='#fff';g.lineJoin='round';g.lineCap='round';
      const delta=origin.clone().sub(center);
      function path(pts,stroke=0){
        g.beginPath();
        for(let i=0;i<pts.length;i++){
          const p=project(pts[i].clone().multiplyScalar(scale)).add(delta);
          const u=res*(.5+p.dot(right)/w),v=res*(.5-p.dot(up)/h);
          if(i)g.lineTo(u,v);else g.moveTo(u,v);
        }
        if(stroke){g.lineWidth=stroke*res/w;g.stroke()}else{g.closePath();g.fill()}
      }
      g.globalAlpha=.78;
      for(const poly of outlines)path(poly);
      g.globalAlpha=.88;
      for(const st of petioles)path(st.pts,st.r*scale*2);
      const px=g.getImageData(0,0,res,res),a=px.data;
      const raw=new Float32Array(res*res),buf=new Float32Array(res*res);
      for(let i=0;i<raw.length;i++)raw[i]=a[4*i+3];
      // Three box passes, including on browsers without Canvas filter support.
      function filter(src,dst,r,transpose){
        for(let y=0;y<res;y++){
          let sum=0;
          const step=transpose?res:1,base=transpose?y:y*res;
          for(let x=0;x<=r;x++)sum+=src[base+x*step];
          for(let x=0;x<res;x++){
            dst[base+x*step]=sum/(2*r+1);
            if(x>=r)sum-=src[base+(x-r)*step];
            if(x+r+1<res)sum+=src[base+(x+r+1)*step];
          }
        }
      }
      for(let pass=0;pass<3;pass++){
        filter(raw,buf,Math.max(1,Math.round(res*blur/w)),false);
        filter(buf,raw,Math.max(1,Math.round(res*blur/h)),true);
      }
      for(let i=0;i<raw.length;i++){
        const j=4*i,x=i%res,y=i/res|0;
        const fade=clamp(Math.min(x,res-1-x,y,res-1-y)*.11,0,1);
        a[j]=a[j+1]=a[j+2]=255;a[j+3]=Math.round(raw[i]*fade);
      }
      g.putImageData(px,0,0);
      const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0x1f251c,opacity:strength,
        transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.45,clippingPlanes:clips});
      const shadow=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
      shadow.position.copy(center);
      shadow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,V().crossVectors(right,up)));
      shadow.renderOrder=1;root.add(shadow);
    }
    const drift=V(-key.x,0,-key.z).normalize().multiplyScalar(tall?.44:.38);
    const center=origin.clone().addScaledVector(drift,tall?.84:.39);center.y=tall?.007:.005;
    const width=tall?1.73:1.04;
    plane(center,V(1,0,0),V(0,0,-1),width,width,p=>p.addScaledVector(drift,p.y),.215,tall?.037:.028);
    if(!tall)return;
    for(const o of obstacles.slice(0,2)){
      if(o.d>.86||o.a>0||o.b<0)continue;
      const normal=V(o.nx,0,o.nz),right=V(o.nz,0,-o.nx);
      const sign=o.tx*right.x+o.tz*right.z;
      const a=Math.max(-1.57,sign<0?-o.b:o.a),b=Math.min(1.57,sign<0?-o.a:o.b);
      if(b-a<.37)continue;
      const target=origin.clone().addScaledVector(normal,-o.d+.0025).addScaledVector(right,(a+b)/2);
      target.y=1.012;
      const slope=V(0,-.51,0).addScaledVector(right,-key.dot(right)*.826);
      const strength=(.392-.195*o.d)*(.77+.23*clamp(key.dot(normal),0,1));
      plane(target,right,V(0,1,0),b-a,1.84,p=>p.addScaledVector(slope,Math.max(.01,p.dot(normal)+o.d)),strength,.006+.024*o.d);
    }
  }
  function plant(x,z,scale=1,tall=true){
    const g=new THREE.Group();g.position.set(x,tall?.004:.001,z);g.scale.setScalar(scale);root.add(g);
    const r=tall?.172:.126,h=tall?.369:.227,rand=noiseSource(tall?271:131);
    planters(g,r,h,rand);
    const foliageInfo=foliage(g,tall?'ficus':'balcony',g.position,scale,rand);
    softContact(g,r*3.5,r*3.5,0,0,.005);
    softContact(g,r*2.32,r*2.32,0,0,.006);
    softContact(g,r*2.30,r*2.3,0,0,.007);
    ambientShadow(foliageInfo,g.position,scale,tall);
    return g;
  }
  function bouquet(g){
    foliage(g,'vase',g.position,1,noiseSource(729));
  }
  return {plant,bouquet};
}
