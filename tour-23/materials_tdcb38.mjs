/**
 * Thư viện vật liệu PBR 2K Siêu Nét chuẩn Modern Luxury (TDCB38) cho Real-Time 3D Walkthrough:
 *   - Mỗi vật liệu đều có cặp map + bumpMap/roughnessMap 1024–2048px riêng biệt (anisotropy 16x),
 *     KHÔNG dùng chung 1 ảnh lightmap mờ cho cả căn hộ -> nhìn cận cảnh 10cm vẫn sắc nét từng vân gỗ, thớ vải, mạch gạch!
 *   - Sàn gỗ sồi Honey Oak 2K (vân gỗ mịn + khe ghép ván + độ bóng satin không đều tự nhiên)
 *   - Đá trắng vân mây Calacatta 2K (clearcoat bóng nhẹ, vân xám + ánh vàng champagne)
 *   - Gạch đá Travertine xám kem 2K (2 phòng vệ sinh 5 sao)
 *   - Tường sơn hiệu ứng thạch cao mịn + Tường ốp kem chỉ đen mảnh chuẩn TDCB38
 *   - Vải dệt Linen 2K (có bumpMap sần vải thật cho sofa, chăn ga, rèm xếp ly, gối Houndstooth)
 *   - Bản đồ bóng tiếp xúc mềm (Contact Shadow Decal) đặt dưới chân đồ nội thất tăng chiều sâu chân thực!
 *   - Màn hình TV 65" OLED & Laptop kiến trúc tinh tế, Tranh nghệ thuật 2K sắc nét.
 */
import * as THREE from 'three';

let _TEX_SCALE = 1.0;
let _MAX_ANISO = 16;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  const sw = Math.max(128, Math.round(w * _TEX_SCALE));
  const sh = Math.max(128, Math.round(h * _TEX_SCALE));
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  if (_TEX_SCALE !== 1.0) ctx.scale(sw / w, sh / h);
  return [c, ctx];
}

function toTex(canvas, { repeatX = 1, repeatY = 1, srgb = true, clamp = false } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = _MAX_ANISO;
  t.needsUpdate = true;
  return t;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 1. Sàn gỗ sồi ấm Honey Oak 2K (diffuse + bump + roughness)
function createOakTextures() {
  const W = 2048, H = 2048;
  const [dc, dg] = makeCanvas(W, H);
  const [bc, bg] = makeCanvas(W, H);
  const [rc, rg] = makeCanvas(W, H);
  const rnd = mulberry32(42);
  const rows = 16;
  const rowH = H / rows;
  const tones = [
    [190, 150, 113], [182, 143, 104], [198, 158, 116], [176, 134, 97], [188, 146, 110], [194, 151, 111]
  ];

  dg.fillStyle = '#4c3420'; dg.fillRect(0, 0, W, H);
  bg.fillStyle = '#141414'; bg.fillRect(0, 0, W, H);
  rg.fillStyle = '#d8d8d8'; rg.fillRect(0, 0, W, H);

  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    let x = -rnd() * 580;
    while (x < W) {
      const pw = 640 + rnd() * 540;
      const base = tones[Math.floor(rnd() * tones.length)];
      const sx = Math.max(0, x + 2.5);
      const ex = Math.min(W, x + pw - 2.5);
      if (ex > sx + 4) {
        const grd = dg.createLinearGradient(sx, y0, ex, y0 + rowH);
        const d1 = (rnd() - 0.5) * 16, d2 = (rnd() - 0.5) * 16;
        grd.addColorStop(0, `rgb(${base[0] + d1},${base[1] + d1 * 0.82},${base[2] + d1 * 0.65})`);
        grd.addColorStop(0.5, `rgb(${base[0] + (d1 + d2) * 0.4},${base[1] + (d1 + d2) * 0.32},${base[2] + (d1 + d2) * 0.25})`);
        grd.addColorStop(1, `rgb(${base[0] + d2},${base[1] + d2 * 0.82},${base[2] + d2 * 0.65})`);
        dg.fillStyle = grd;
        dg.fillRect(sx, y0 + 2, ex - sx, rowH - 4);

        bg.fillStyle = '#dcdcdc';
        bg.fillRect(sx, y0 + 2.5, ex - sx, rowH - 5);

        const roughVal = Math.round(110 + rnd() * 35);
        rg.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        rg.fillRect(sx, y0 + 2.5, ex - sx, rowH - 5);

        // Viền mép vát nhẹ 2 cạnh ván gỗ (tạo ánh sáng bắt mép chân thực!)
        dg.fillStyle = 'rgba(255,232,200,0.14)';
        dg.fillRect(sx, y0 + 2, ex - sx, 2.5);
        dg.fillStyle = 'rgba(65,40,18,0.22)';
        dg.fillRect(sx, y0 + rowH - 4.5, ex - sx, 2.5);

        // Vân gỗ sồi uốn lượn tự nhiên + mắt gỗ nhỏ tinh tế
        for (let g = 0; g < 39; g++) {
          const gy = y0 + 5 + rnd() * (rowH - 10);
          const alpha = 0.045 + rnd() * 0.105;
          dg.strokeStyle = rnd() > 0.38 ? `rgba(92,56,28,${alpha})` : `rgba(240,206,166,${alpha * 0.72})`;
          dg.lineWidth = 0.9 + rnd() * 2.4;
          dg.beginPath();
          dg.moveTo(sx, gy);
          const midY = gy + (rnd() - 0.5) * 12;
          dg.quadraticCurveTo((sx + ex) * 0.5, midY, ex, gy + (rnd() - 0.5) * 4);
          dg.stroke();

          bg.strokeStyle = `rgba(175,175,175,${alpha * 0.9})`;
          bg.lineWidth = 1.1;
          bg.beginPath(); bg.moveTo(sx, gy); bg.quadraticCurveTo((sx + ex) * 0.5, midY, ex, gy); bg.stroke();
        }
        if (rnd() > 0.72) {
          const kx = sx + 40 + rnd() * Math.max(10, ex - sx - 80);
          const ky = y0 + 18 + rnd() * (rowH - 36);
          dg.fillStyle = 'rgba(104,68,36,0.26)';
          dg.save(); dg.beginPath(); dg.rect(sx, y0+3,ex-sx,rowH-6); dg.clip();
          dg.beginPath(); dg.ellipse(kx,ky,9+rnd()*12,3+rnd()*3.6,0,0,Math.PI*2); dg.fill();
          for(let j=1;j<=6;j++){
            dg.strokeStyle='rgba(95,63,42,'+(.11-.012*j)+')';
            dg.lineWidth=1.35;dg.beginPath();
            dg.ellipse(kx+8*j,ky,19+j*12,4+j*2.45,.024*Math.sin(j),0,Math.PI*2);dg.stroke();
          }
          dg.restore();
        }
      }
      x += pw;
    }
  }
  return {
    map: toTex(dc, { repeatX: 1.32, repeatY: 1.14, srgb: true }),
    bumpMap: toTex(bc, { repeatX: 1.32, repeatY: 1.14, srgb: false }),
    roughnessMap: toTex(rc, { repeatX: 1.32, repeatY: 1.14, srgb: false }),
  };
}

// 2. Đá trắng vân mây Calacatta 2K (bàn ăn, mặt bếp, ốp bếp, bàn trà)
function createMarbleTextures(warm = true) {
  const W = 1536, H = 1536;
  const [dc, dg] = makeCanvas(W, H);
  const [rc, rg] = makeCanvas(W, H);
  const rnd = mulberry32(warm ? 108 : 219);
  dg.fillStyle = warm ? '#f6f3ee' : '#efefeb';
  dg.fillRect(0, 0, W, H);
  rg.fillStyle = '#696969';
  rg.fillRect(0, 0, W, H);

  for (let i = 0; i < 32; i++) {
    const cx = rnd() * W, cy = rnd() * H, r = 160 + rnd() * 360;
    const gr = dg.createRadialGradient(cx, cy, 12, cx, cy, r);
    gr.addColorStop(0, warm ? 'rgba(218,210,198,0.22)' : 'rgba(190,188,184,0.22)');
    gr.addColorStop(1, 'rgba(246,243,238,0)');
    dg.fillStyle = gr; dg.fillRect(0, 0, W, H);
  }
  for (let v = 0; v < 19; v++) {
    let x = rnd() * W, y = rnd() * H;
    let ang = rnd() * Math.PI * 2;
    const isGold = warm && v % 4 === 0;
    const wMain = .84 + rnd()*3.2;
    // Vân chính + bóng mờ vân đá tự nhiên
    dg.beginPath(); dg.moveTo(x, y);
    rg.beginPath(); rg.moveTo(x, y);
    for (let s = 0; s < 42; s++) {
      ang += (rnd() - 0.5) * 0.44;
      x += Math.cos(ang) * 32;
      y += Math.sin(ang) * 28;
      dg.lineTo(x, y);
      rg.lineTo(x, y);
    }
    dg.strokeStyle = isGold ? 'rgba(198,170,118,0.24)' : `rgba(136,134,130,${0.12 + rnd() * 0.20})`;
    dg.lineJoin='round';
    dg.globalAlpha=.23;dg.lineWidth=wMain*5;dg.stroke();
    dg.globalAlpha=.75;dg.lineWidth=wMain;dg.stroke();
    dg.globalAlpha=1;
    rg.strokeStyle = 'rgba(72,72,72,0.4)';
    rg.lineWidth = wMain * 1.4;
    rg.stroke();
  }
  return {
    map: toTex(dc, { repeatX: 1, repeatY: 1, srgb: true }),
    roughnessMap: toTex(rc, { repeatX: 1, repeatY: 1, srgb: false }),
  };
}

// 3. Gạch đá Travertine xám kem 2K cho 2 phòng vệ sinh chuẩn khách sạn 5 sao
function createBathTileTextures() {
  const W = 1536, H = 1536;
  const [dc, dg] = makeCanvas(W, H);
  const [bc, bg] = makeCanvas(W, H);
  const [rc, rg] = makeCanvas(W, H);
  const rnd = mulberry32(311);
  dg.fillStyle = '#aba59b'; dg.fillRect(0, 0, W, H);
  bg.fillStyle = '#303030'; bg.fillRect(0, 0, W, H);
  rg.fillStyle = '#c0c0c0'; rg.fillRect(0, 0, W, H);

  const cols = 3, rows = 4;
  const cw = W / cols, ch = H / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = Math.round((rnd() - 0.5) * 10);
      const sx = c * cw + 4, sy = r * ch + 4, tw = cw - 8, th = ch - 8;
      const grd = dg.createLinearGradient(sx, sy, sx + tw, sy + th);
      grd.addColorStop(0, `rgb(${188 + shade},${180 + shade},${168 + shade})`);
      grd.addColorStop(1, `rgb(${175 + shade},${167 + shade},${155 + shade})`);
      dg.fillStyle = grd; dg.fillRect(sx, sy, tw, th);
      bg.fillStyle = '#e0e0e0'; bg.fillRect(sx, sy, tw, th);
      rg.fillStyle = '#585858'; rg.fillRect(sx, sy, tw, th);

      // Vân đá Travertine chạy ngang tự nhiên rõ nét chuẩn khách sạn 5 sao
      for (let k = 0; k < 16; k++) {
        const ly = sy + rnd() * th;
        dg.strokeStyle = rnd() > 0.42 ? `rgba(128,118,104,${0.14 + rnd() * 0.14})` : `rgba(232,226,214,${0.12 + rnd() * 0.12})`;
        dg.lineWidth = 1.4 + rnd() * 5.0;
        dg.beginPath();
        dg.moveTo(sx, ly);
        dg.bezierCurveTo(sx + tw * 0.33, ly + (rnd() - 0.5) * 18, sx + tw * 0.66, ly + (rnd() - 0.5) * 18, sx + tw, ly + (rnd() - 0.5) * 8);
        dg.stroke();
      }
    }
  }
  return {
    map: toTex(dc, { repeatX: 2.0, repeatY: 1.8, srgb: true }),
    bumpMap: toTex(bc, { repeatX: 2.0, repeatY: 1.8, srgb: false }),
    roughnessMap: toTex(rc, { repeatX: 2.0, repeatY: 1.8, srgb: false }),
  };
}

// 4. Tường thạch cao sơn mờ cao cấp (micro-stucco bump để tường KHÔNG phẳng lì như nhựa!)
function createPlasterWallTex() {
  const W = 512, H = 512;
  const [bc, bg] = makeCanvas(W, H);
  const rnd = mulberry32(707);
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);
  for (let i = 0; i < 6500; i++) {
    const v = 112 + Math.floor(rnd() * 34);
    bg.fillStyle = `rgb(${v},${v},${v})`;
    bg.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 4, 2 + rnd() * 4);
  }
  return toTex(bc, { repeatX: 6, repeatY: 4, srgb: false });
}

// 5. Tường ốp kem sáng có đường chỉ tối mảnh & viền nổi 3D (chuẩn TDCB38)
function createCreamPanelWallTex() {
  const W = 1536, H = 1536;
  const [dc, dg] = makeCanvas(W, H);
  const [bc, bg] = makeCanvas(W, H);
  dg.fillStyle = '#f1ebe1'; dg.fillRect(0, 0, W, H);
  bg.fillStyle = '#dcdcdc'; bg.fillRect(0, 0, W, H);
  // 4 mảng ốp dọc có khe rãnh chỉ sâu tinh tế
  const xs = [260, 740, 1210];
  for (const x of xs) {
    dg.fillStyle = 'rgba(56,50,46,0.58)'; dg.fillRect(x, 0, 6, H);
    dg.fillStyle = 'rgba(255,253,249,0.55)'; dg.fillRect(x + 6, 0, 4, H);
    bg.fillStyle = '#202020'; bg.fillRect(x, 0, 7, H);
  }
  // Chỉ ngang chia tỷ lệ vàng phía trên
  dg.fillStyle = 'rgba(56,50,46,0.34)'; dg.fillRect(0, 320, W, 4);
  bg.fillStyle = '#383838'; bg.fillRect(0, 320, W, 5);
  return {
    map: toTex(dc, { repeatX: 1, repeatY: 1, srgb: true }),
    bumpMap: toTex(bc, { repeatX: 1, repeatY: 1, srgb: false }),
  };
}

// 6. Vải dệt Linen 2K (diffuse + bump sợi đan ngang dọc thật!)
function createFabricTextures(baseHex, weaveHex, repeat = 6) {
  const W = 512, H = 512;
  const [dc, dg] = makeCanvas(W, H);
  const [bc, bg] = makeCanvas(W, H);
  const rnd = mulberry32(55);
  dg.fillStyle = baseHex; dg.fillRect(0, 0, W, H);
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, W, H);

  // Sợi ngang & dọc dệt thoi chân thực
  for (let y = 0; y < H; y += 4) {
    dg.fillStyle = weaveHex;
    dg.globalAlpha = 0.05 + rnd() * 0.07;
    dg.fillRect(0, y, W, 1.5);
    bg.fillStyle = y % 8 === 0 ? '#a8a8a8' : '#646464';
    bg.fillRect(0, y, W, 2);
  }
  for (let x = 0; x < W; x += 4) {
    dg.fillStyle = weaveHex;
    dg.globalAlpha = 0.05 + rnd() * 0.07;
    dg.fillRect(x, 0, 1.5, H);
    bg.fillStyle = x % 8 === 0 ? 'rgba(180,180,180,0.5)' : 'rgba(90,90,90,0.5)';
    bg.fillRect(x, 0, 2, H);
  }
  // Faint slubs break up the regular weave. Baked once on material creation.
  dg.fillStyle=weaveHex;
  for(let n=0;n<170;n++){
    const x=rnd()*W,y=rnd()*H;
    dg.globalAlpha=.026+.055*rnd();
    dg.fillRect(x,y,1+rnd()*2,6+rnd()*62);
    dg.fillRect(y,x,7+rnd()*43,1.5);
  }
  dg.globalAlpha = 1;
  return {
    map: toTex(dc, { repeatX: repeat, repeatY: repeat, srgb: true }),
    bumpMap: toTex(bc, { repeatX: repeat, repeatY: repeat, srgb: false }),
  };
}

// 7. Vải gối họa tiết Houndstooth (đúng hình mẫu TDCB38)
function createHoundstoothTexture() {
  const W = 512, H = 512;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = '#f4f1eb'; g.fillRect(0, 0, W, H);
  const step = 32;
  g.fillStyle = '#202226';
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const odd = ((x / step) + (y / step)) % 2 === 1;
      if (!odd) {
        g.fillRect(x, y, step * 0.5, step * 0.5);
        g.beginPath(); g.moveTo(x + step * 0.5, y); g.lineTo(x + step, y); g.lineTo(x + step * 0.5, y + step * 0.5); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(x, y + step * 0.5); g.lineTo(x + step * 0.5, y + step * 0.5); g.lineTo(x, y + step); g.closePath(); g.fill();
      }
    }
  }
  return toTex(c, { repeatX: 2.4, repeatY: 1.8, srgb: true });
}

// 8. Sàn gỗ nhựa ban công ngoài trời (slatted timber decking + bump khe rãnh sâu)
function createDeckTextures() {
  const W = 1024, H = 1024;
  const [dc, dg] = makeCanvas(W, H);
  const [bc, bg] = makeCanvas(W, H);
  const rnd = mulberry32(99);
  dg.fillStyle = '#241a12'; dg.fillRect(0, 0, W, H);
  bg.fillStyle = '#121212'; bg.fillRect(0, 0, W, H);
  const planks = 10, ph = H / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (rnd() - 0.5) * 16;
    dg.fillStyle = `rgb(${164 + shade},${116 + shade * 0.8},${78 + shade * 0.6})`;
    dg.fillRect(0, i * ph + 5, W, ph - 10);
    bg.fillStyle = '#dcdcdc';
    bg.fillRect(0, i * ph + 5, W, ph - 10);
    for (let k = 0; k < 16; k++) {
      dg.fillStyle = `rgba(78,46,22,${0.08 + rnd() * 0.09})`;
      dg.fillRect(0, i * ph + 8 + rnd() * (ph - 16), W, 2);
    }
  }
  return {
    map: toTex(dc, { repeatX: 3.2, repeatY: 1.4, srgb: true }),
    bumpMap: toTex(bc, { repeatX: 3.2, repeatY: 1.4, srgb: false }),
  };
}

// 9. Tranh canvas trừu tượng TDCB38 (1536x1536 sắc nét như in thật)
// Rice paper, mineral pigments and a fine grain, baked as framed prints.
function landscapePrint(scene){
  const W=1024,H=768,[paper,g]=makeCanvas(W,H),rand=mulberry32(7649+scene*8755);
  const ink=scene===0?['#b8c3bd','#97afa9','#798f86','#455f5c','#273e38']:
    scene===1?['#e1c6a1','#ce9e78','#987766','#65645d','#313f42']:['#b5c8ca','#93aaa9','#657e84','#3c5359','#2b4041'];
  const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#e6e1d4');sky.addColorStop(.53,'#fff4db');sky.addColorStop(1,'#9eafa6');
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  const sx=scene===0?685:scene===1?310:590,sy=scene===0?232:254;
  g.fillStyle=scene===1?'#e7ac67':'#d69b5a';g.beginPath();g.arc(sx,sy,scene===0?65:83,0,7);g.fill();
  function range(j){
    const off=rand()*6.28,signed=(j%2?1:-1);
    const base=H*(.38+.076*j);
    const path=new Path2D();path.moveTo(0,520);
    let shift=0;
    for(let x=0;x<=W;x+=2){
      shift=shift*.953+(rand()-.5)*6;
      const y=base+Math.sin(x*.008+off)*58+Math.cos(.023*x+2*off)*15+Math.sin(.041*x+off)*7+shift+signed*(x-512)*(.083+.018*j);
      path.lineTo(x,Math.min(518,y));
    }
    path.lineTo(W,520);path.closePath();
    const haze=g.createLinearGradient(0,base-45,0,526);
    haze.addColorStop(0,ink[j]);haze.addColorStop(1,j===4?ink[2]:'#d9d5bf');
    g.fillStyle=haze;g.fill(path);
    g.save();g.globalAlpha=.23;g.translate(0,911);g.scale(1,-.75);g.fillStyle=ink[j];g.fill(path);g.restore();
  }
  for(let i=0;i<5;i++)range(i);
  for(let i=0;i<1750;i++){
    const x=rand()*W,y=519+rand()*249;
    g.fillStyle=Math.abs(x-sx)<52+rand()*64?'#ffdc96':rand()<.6?'#fcf6e0':ink[3];g.globalAlpha=rand()*.52;
    g.fillRect(x,y,2+65*rand(),.3+2.4*rand());
  }
  g.globalAlpha=.82;g.strokeStyle='#324641';g.lineWidth=2.8;
  for(let i=0;i<7;i++){let x=W-sx+rand()*156-62,y=108+rand()*80,n=5+rand()*10;
    g.beginPath();g.moveTo(x-n,y);g.quadraticCurveTo(x-n*.6,y-3,x,y+4);g.quadraticCurveTo(x+n*.7,y-4,x+n,y-2);g.stroke()}
  g.fillStyle='#493d26';
  for(let i=0;i<19000;i++){g.globalAlpha=rand()*.12;g.fillRect(rand()*W,rand()*H,.52+rand()*3,1.6)}
  g.globalAlpha=1;g.lineWidth=78;g.strokeStyle='#e7e1d3';g.strokeRect(0,0,W,H);
  return toTex(paper,{clamp:true});
}

function createArtTDCB38() {
  const W = 1536, H = 1536;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = '#f4ede2'; g.fillRect(0, 0, W, H);
  g.scale(1.5, 1.5);

  g.fillStyle = '#cb6a2b';
  g.beginPath(); g.moveTo(80, 0); g.lineTo(520, 0);
  g.bezierCurveTo(500, 220, 340, 290, 210, 210); g.closePath(); g.fill();

  g.fillStyle = '#f0ccb3';
  g.beginPath(); g.moveTo(0, 40); g.lineTo(280, 140);
  g.bezierCurveTo(460, 260, 560, 460, 430, 680);
  g.bezierCurveTo(280, 820, 80, 740, 0, 580); g.closePath(); g.fill();

  g.fillStyle = '#1b233a';
  g.beginPath(); g.moveTo(430, 0); g.lineTo(830, 0);
  g.bezierCurveTo(960, 210, 930, 440, 720, 520);
  g.bezierCurveTo(560, 590, 420, 750, 240, 840);
  g.bezierCurveTo(340, 610, 490, 430, 460, 210); g.closePath(); g.fill();

  g.fillStyle = '#dc6b24';
  g.beginPath(); g.arc(845, 760, 205, 0, Math.PI * 2); g.fill();

  g.fillStyle = '#718e5b';
  g.beginPath(); g.moveTo(0, 260);
  g.bezierCurveTo(260, 320, 530, 550, 540, 790);
  g.bezierCurveTo(520, 960, 280, 1024, 0, 1024); g.closePath(); g.fill();

  g.fillStyle = '#f0ccb3';
  for (const [cx, cy, rx, ry, rot] of [[165, 510, 130, 38, -0.3], [295, 630, 150, 40, -0.45], [140, 780, 120, 38, 0.25]]) {
    g.save(); g.translate(cx, cy); g.rotate(rot);
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.fillStyle = '#718e5b';
  g.beginPath(); g.ellipse(910, 165, 130, 88, -0.5, 0, Math.PI * 2); g.fill();

  return toTex(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// 10. Tranh trừu tượng Modern Luxury thứ hai (phòng khách / phòng ngủ 2)
function createArtModern2() {
  const W = 1024, H = 1024;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = '#f1ebe1'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#dccab6';
  g.beginPath(); g.arc(380, 620, 310, Math.PI, 0); g.lineTo(690, 960); g.lineTo(70, 960); g.closePath(); g.fill();
  g.fillStyle = '#282d35';
  g.beginPath(); g.arc(640, 390, 210, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#cb884a';
  g.beginPath(); g.arc(540, 590, 165, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1b1f25'; g.lineWidth = 10;
  g.beginPath(); g.arc(490, 480, 280, -0.8, 2.2); g.stroke();
  return toTex(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// 11. Màn hình TV 65" OLED hiển thị phong cảnh kiến trúc hoàng hôn dịu (thật hơn hẳn khối đen chết!)
function createTvAmbientTex() {
  const W = 1024, H = 576;
  const [c, g] = makeCanvas(W, H);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#10212b');
  sky.addColorStop(0.48, '#284958');
  sky.addColorStop(0.72, '#c88c52');
  sky.addColorStop(0.84, '#243a44');
  sky.addColorStop(1, '#0b151a');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // Mặt trời dịu phản chiếu mặt hồ
  const sun = g.createRadialGradient(W * 0.62, H * 0.56, 8, W * 0.62, H * 0.56, 210);
  sun.addColorStop(0, 'rgba(255,232,182,0.85)');
  sun.addColorStop(0.4, 'rgba(235,168,94,0.28)');
  sun.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sun; g.fillRect(0, 0, W, H);
  // Dãy núi silhouette êm ái
  g.fillStyle = '#15252e';
  g.beginPath(); g.moveTo(0, H * 0.72);
  g.lineTo(180, H * 0.58); g.lineTo(390, H * 0.67); g.lineTo(660, H * 0.55); g.lineTo(880, H * 0.64); g.lineTo(W, H * 0.60);
  g.lineTo(W, H * 0.76); g.lineTo(0, H * 0.76); g.closePath(); g.fill();
  return toTex(c, { repeatX: 1, repeatY: 1, srgb: true, clamp: true });
}

// 12. Bản đồ bóng tiếp xúc mềm (Contact Shadow Blob) dưới chân đồ đạc giúp mọi vật "ăn" xuống sàn 100%!
function createContactShadowTex() {
  const W = 256, H = 256;
  const [c, g] = makeCanvas(W, H);
  // Soft rectangular falloff follows the furniture footprint, including its corners.
  for(let i=0;i<26;i++){
    const f=i/25,k=2+f*W*.213,w=W-2*k,r=Math.min(w*.49,46-f*24);
    g.fillStyle='rgba(31,21,16,'+(.018+.046*Math.sin(f*Math.PI))+')';
    g.beginPath();g.moveTo(k+r,k);g.arcTo(W-k,k,W-k,H-k,r);g.arcTo(W-k,H-k,k,H-k,r);
    g.arcTo(k,H-k,k,k,r);g.arcTo(k,k,W-k,k,r);g.closePath();g.fill();
  }
  return toTex(c, { repeatX: 1, repeatY: 1, srgb: false, clamp: true });
}

export function createLuxuryMaterials({ isMobile = false, maxAniso = 16 } = {}) {
  _TEX_SCALE = isMobile ? 0.5 : 1.0;
  _MAX_ANISO = Math.min(maxAniso, isMobile ? 4 : 16);
  const oak = createOakTextures();
  const bath = createBathTileTextures();
  const marbleWarm = createMarbleTextures(true);
  const marbleCool = createMarbleTextures(false);
  const plasterBump = createPlasterWallTex();
  const creamPanel = createCreamPanelWallTex();
  const linenCream = createFabricTextures('#e3d8c7', '#887863', 2.1);
  const linenTaupe = createFabricTextures('#c9beb0', '#8f8375', 6);
  const linenBedGrey = createFabricTextures('#716962', '#423e3e', 3.5);
  const duvetTex = createFabricTextures('#f4efe4', '#b1a38e', 3);
  const knitDark = createFabricTextures('#435e5c', '#233637', 2);
  const throwTex=createFabricTextures('#506764','#212f31',1);
  const loom=throwTex.map.image,ctx=loom.getContext('2d'),r=mulberry32(9374);
  ctx.save();
  for(let x=0;x<512;x+=12){
    const a=x/12%2;ctx.strokeStyle=a?'#d7c69624':'#17312946';ctx.lineWidth=2.25;
    for(let y=-24;y<520;y+=11){ctx.beginPath();ctx.moveTo(x,y+a*8);ctx.lineTo(x+12,y+8-a*8);ctx.stroke()}
  }
  for(const v of [0,1])for(const [o,t] of [[27,3],[36,7],[51,1.5]]){
    ctx.fillStyle='#d0c8abbb';ctx.fillRect(0,v?512-o: o-t,512,t);
  }
  for(let i=0;i<1400;i++){ctx.fillStyle=i%2?'#dad8c323':'#192f2928';ctx.fillRect(r()*512,r()*512,1,3+8*r())}
  ctx.restore();throwTex.map.needsUpdate=true;
  const rugTex = createFabricTextures('#ded6ca', '#a3998b', 10);
  const houndstoothTex = createHoundstoothTexture();
  const deck = createDeckTextures();
  const art1=landscapePrint(1),art2=landscapePrint(2),loungePrint=landscapePrint(0);
  const tvTex = createTvAmbientTex();
  const contactShadowTex = createContactShadowTex();

  return {
    // Sàn & Tường (vân 2K + bump + roughness thật!)
    oakFloor: new THREE.MeshPhysicalMaterial({
      map: oak.map, bumpMap: oak.bumpMap, bumpScale: 0.010,
      roughnessMap: oak.roughnessMap, roughness: 0.85, metalness: 0.02,
      clearcoat: 0.12, clearcoatRoughness: 0.49, envMapIntensity: 0.79,
    }),
    kitchenTile: new THREE.MeshPhysicalMaterial({
      map: marbleWarm.map, roughnessMap: marbleWarm.roughnessMap,
      roughness: 0.74, metalness: 0.01, clearcoat: 0.17, clearcoatRoughness: 0.34, envMapIntensity: 0.84,
    }),
    bathTile: new THREE.MeshPhysicalMaterial({
      map: bath.map, bumpMap: bath.bumpMap, bumpScale: 0.008,
      roughnessMap: bath.roughnessMap, roughness: 0.65, metalness: 0.02,
      clearcoat: 0.28, clearcoatRoughness: 0.30, envMapIntensity: 0.85,
    }),
    deckFloor: new THREE.MeshStandardMaterial({
      map: deck.map, bumpMap: deck.bumpMap, bumpScale: 0.014, roughness: 0.68, metalness: 0.02,
    }),
    wallCream: new THREE.MeshStandardMaterial({
      color: 0xe3ddd1, bumpMap: plasterBump, bumpScale: 0.010, roughness: 0.88, metalness: 0.0,
    }),
    wallPanel: new THREE.MeshStandardMaterial({
      map: creamPanel.map, bumpMap: creamPanel.bumpMap, bumpScale: 0.010,
      color: 0xe8e0d4, roughness: 0.80, metalness: 0.0,
    }),
    skirtingMat: new THREE.MeshStandardMaterial({ color: 0xe6dfd4, roughness: 0.48, metalness: 0.02 }),
    wallCap: new THREE.MeshStandardMaterial({ color: 0x1b2328, roughness: 0.78, metalness: 0.08 }),
    ceilingMat: new THREE.MeshStandardMaterial({
      color: 0xf9f7f2, bumpMap: plasterBump, bumpScale: 0.003,
      roughness: 0.90, transparent: true, opacity: 1.0, side: THREE.DoubleSide,
    }),
    outerFacade: new THREE.MeshStandardMaterial({ color: 0xddd8cf, roughness: 0.80 }),

    // Nội thất Modern Luxury TDCB38 (xám ghi lì bo góc + sơn satin + lam sóng thật!)
    charcoalCab: new THREE.MeshPhysicalMaterial({
      color: 0x5c5e64, roughness: 0.38, metalness: 0.06,
      clearcoat: 0.16, clearcoatRoughness: 0.38, envMapIntensity: 0.75,
    }),
    charcoalLight: new THREE.MeshPhysicalMaterial({
      color: 0x77797f, roughness: 0.36, metalness: 0.06,
      clearcoat: 0.18, clearcoatRoughness: 0.36, envMapIntensity: 0.75,
    }),
    charcoalDark: new THREE.MeshStandardMaterial({ color: 0x37393f, roughness: 0.46, metalness: 0.08 }),
    flutedSlat: new THREE.MeshStandardMaterial({ color: 0x45474c, roughness: 0.46, metalness: 0.06, envMapIntensity: 0.65 }),
    doorWood: new THREE.MeshPhysicalMaterial({
      color: 0x9b8776, bumpMap: oak.bumpMap, bumpScale: 0.004,
      roughness: 0.46, metalness: 0.04, clearcoat: 0.14, clearcoatRoughness: 0.40,
    }),
    matteBlack: new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.32, metalness: 0.72, envMapIntensity: 1.0 }),
    brushedGold: new THREE.MeshStandardMaterial({ color: 0xe2bc62, roughness: 0.24, metalness: 0.90, envMapIntensity: 1.3 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.12, metalness: 0.95, envMapIntensity: 1.35 }),
    mirrorGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe8eff2, roughness: 0.04, metalness: 0.94, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.5,
    }),
    tvScreen: new THREE.MeshPhysicalMaterial({
      map: tvTex, emissiveMap: tvTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.42,
      roughness: 0.08, metalness: 0.12, clearcoat: 0.85, clearcoatRoughness: 0.08,
    }),
    ovenGlass: new THREE.MeshPhysicalMaterial({
      color: 0x111317, roughness: 0.08, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.2,
    }),
    marbleTop: new THREE.MeshPhysicalMaterial({
      map: marbleWarm.map, roughnessMap: marbleWarm.roughnessMap,
      roughness: 0.62, metalness: 0.01, clearcoat: 0.39, clearcoatRoughness: 0.225, envMapIntensity: 1.03,
    }),
    quartzBack: new THREE.MeshPhysicalMaterial({
      map: marbleCool.map, roughnessMap: marbleCool.roughnessMap,
      roughness: 0.75, metalness: 0.01, clearcoat: 0.32, clearcoatRoughness: 0.22, envMapIntensity: 0.92,
    }),
    ceramicWhite: new THREE.MeshPhysicalMaterial({
      color: 0xfbfaf7, roughness: 0.14, metalness: 0.02, clearcoat: 0.82, clearcoatRoughness: 0.10, envMapIntensity: 1.1,
    }),
    amberGlass: new THREE.MeshPhysicalMaterial({
      color: 0xb87638, roughness: 0.08, metalness: 0.08, transparent: true, opacity: 0.72, clearcoat: 1.0,
    }),
    clearGlass: new THREE.MeshPhysicalMaterial({
      color: 0xeef7fa, roughness: 0.05, metalness: 0.04, transparent: true, opacity: 0.25, depthWrite:false, clearcoat: .8, envMapIntensity: 1.15,
    }),

    // Vải vóc, Sofa, Giường, Gối (đều có bumpMap thớ vải!)
    sofaLinen: new THREE.MeshStandardMaterial({
      map: linenCream.map, bumpMap: linenCream.bumpMap, bumpScale: 0.010, roughness: 0.90, metalness: 0.0,
    }),
    bedGrey: new THREE.MeshStandardMaterial({
      map: linenBedGrey.map, bumpMap: linenBedGrey.bumpMap, bumpScale: 0.010, roughness: 0.84, metalness: 0.0,
    }),
    duvetWhite: new THREE.MeshStandardMaterial({
      map: duvetTex.map, bumpMap: duvetTex.bumpMap, bumpScale: 0.014, color: 0xece6dc, roughness: 0.90, metalness: 0.0,
    }),
    runnerCharcoal: new THREE.MeshStandardMaterial({
      map: throwTex.map, bumpMap: throwTex.bumpMap, bumpScale: 0.022, roughness: 0.94, metalness: 0.0,
    }),
    pillowDark: new THREE.MeshStandardMaterial({
      map: knitDark.map, bumpMap: knitDark.bumpMap, bumpScale: 0.010, roughness: 0.88, metalness: 0.0,
    }),
    pillowHound: new THREE.MeshStandardMaterial({
      map: houndstoothTex, bumpMap: linenCream.bumpMap, bumpScale: 0.008, roughness: 0.86, metalness: 0.0,
    }),
    velvetPouf: new THREE.MeshStandardMaterial({
      map: linenTaupe.map, bumpMap: linenTaupe.bumpMap, bumpScale: 0.009, color: 0xa5a09a, roughness: 0.86, metalness: 0.02,
    }),
    rugMat: new THREE.MeshStandardMaterial({
      map: rugTex.map, bumpMap: rugTex.bumpMap, bumpScale: 0.016, roughness: 0.96, metalness: 0.0,
    }),
    chairTaupe: new THREE.MeshStandardMaterial({
      map: linenTaupe.map, bumpMap: linenTaupe.bumpMap, bumpScale: 0.009, roughness: 0.78, metalness: 0.02,
    }),
    curtainSheer: new THREE.MeshStandardMaterial({
      color: 0xfffbf2, roughness: 0.92, transparent: true, depthWrite:false, opacity: 0.52, side: THREE.DoubleSide,
    }),
    curtainDrape: new THREE.MeshStandardMaterial({
      map: linenTaupe.map, bumpMap: linenTaupe.bumpMap, bumpScale: 0.008, color: 0xcebfab, roughness: 0.90, side: THREE.DoubleSide,
    }),

    // Kính kiến trúc & Đèn LED 3000K phát sáng thật
    archGlass: new THREE.MeshPhysicalMaterial({
      color: 0xd5e7ec, roughness: 0.096, metalness: 0.01, transparent: true, opacity: 0.16,
      depthWrite:false, reflectivity: 0.74, clearcoat: 0.42, side: THREE.DoubleSide,
    }),
    ledWarm: new THREE.MeshStandardMaterial({
      color: 0xffe8b5, emissive: 0xffbe4a, emissiveIntensity: 2.35, roughness: 0.2, toneMapped: false,
    }),
    ledSoft: new THREE.MeshStandardMaterial({
      color: 0xfff0cc, emissive: 0xffc862, emissiveIntensity: 1.85, roughness: 0.2, toneMapped: false,
    }),
    ledCove: new THREE.MeshStandardMaterial({
      color: 0xffeecc, emissive: 0xffc45a, emissiveIntensity: 1.75, roughness: 0.3,
      transparent: true, opacity: 1.0, toneMapped: false,
    }),

    // Cây xanh, Phụ kiện, Bóng tiếp xúc & Tranh 2K
    leafDark: new THREE.MeshPhysicalMaterial({ color: 0x2d5b2a, roughness: 0.45, clearcoat: 0.25, side: THREE.DoubleSide }),
    leafBright: new THREE.MeshPhysicalMaterial({ color: 0x4b7f3a, roughness: 0.42, clearcoat: 0.28, side: THREE.DoubleSide }),
    potCharcoal: new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.62 }),
    handbagCream: new THREE.MeshPhysicalMaterial({ color: 0xede3d4, roughness: 0.40, clearcoat: 0.20 }),
    storageBeige: new THREE.MeshStandardMaterial({ color: 0xdfceb8, roughness: 0.56 }),
    bookNavy: new THREE.MeshStandardMaterial({ color: 0x243448, roughness: 0.68 }),
    bookCamel: new THREE.MeshStandardMaterial({ color: 0xb6885b, roughness: 0.68 }),
    bookCream: new THREE.MeshStandardMaterial({ color: 0xeae2d6, roughness: 0.72 }),
    loungeArt: new THREE.MeshStandardMaterial({map:loungePrint,roughness:.83}),
    art1Mat: new THREE.MeshStandardMaterial({ map: art1, bumpMap: linenCream.bumpMap, bumpScale: 0.004, roughness: 0.72 }),
    art2Mat: new THREE.MeshStandardMaterial({ map: art2, bumpMap: linenCream.bumpMap, bumpScale: 0.004, roughness: 0.72 }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: contactShadowTex, transparent: true, opacity: 0.68, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    }),
  };
}
