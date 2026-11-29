/* 車輛檔：EMU3000 新自強號（白車身、深藍細線、灰車頂、黑藍弧面車鼻）
   車長：頭尾車 140 mm、中間車 136 mm。原型為 8 輛編成，建議選 8 輛 */
(function(){
const Y0=7.5,H=22.5,HW=10,LN=26,NS=22;
const WHITE=0xf1f2f2,NAVY=0x16233f,ROOF=0xb9bec3;
/* 車身顏色：y 是高度，s.nz 代表這是車鼻區段。想改顏色改這裡 */
const colFn=(y,s)=>{
  if(s.nz){
    if(y<Y0+H*.26)return WHITE;        /* 車鼻下方：白色鼻尖 */
    if(y>Y0+H-2.2)return ROOF;         /* 車鼻頂緣 */
    return NAVY}                       /* 車鼻主體：黑藍 */
  if(y<10.3)return 0x59616a;           /* 裙板 */
  if(y>Y0+H-1.8)return ROOF;           /* 車頂 */
  if(y>Y0+H-3.4)return 0xaab1b8;       /* 車頂邊緣 */
  if(y>=14.6&&y<15.6)return 0x1f3a6e;  /* 窗下深藍細線 */
  return WHITE};
const nose=t=>({yb:Y0+H*.14*Math.pow(t,2.2),yt:Y0+H*(1-.36*Math.pow(t,1.7)),hw:Math.max(3.2,HW*Math.pow(1-Math.pow(t,2.4),.5)),nz:true});

function loft(secs,colFn,ca,cb){
  const M=14,pos=[],col=[],idx=[],c=new THREE.Color(),ring=[];
  for(let j=0;j<=M;j++)ring.push([j/M,1]);for(let j=M;j>=0;j--)ring.push([j/M,-1]);
  const R=ring.length;
  secs.forEach(s=>ring.forEach(([u,sd])=>{const e=2*u-1,r=s.hw*Math.pow(Math.max(0,1-Math.pow(Math.abs(e),4)),.25),y=s.yb+(s.yt-s.yb)*u;
    pos.push(s.x,y,sd*r);c.setHex(colFn(y,s));col.push(c.r,c.g,c.b)}));
  for(let i=0;i<secs.length-1;i++)for(let k=0;k<R-1;k++){const a=i*R+k,b=a+1,d=(i+1)*R+k,e=d+1;idx.push(a,b,e,a,e,d)}
  const cap=(i,hex)=>{const s=secs[i],ci=pos.length/3;pos.push(s.x,(s.yb+s.yt)/2,0);c.setHex(hex);col.push(c.r,c.g,c.b);for(let k=0;k<R-1;k++)idx.push(ci,i*R+k,i*R+k+1)};
  cap(0,ca);cap(secs.length-1,cb);
  const gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));gm.setAttribute('color',new THREE.Float32BufferAttribute(col,3));gm.setIndex(idx);gm.computeVertexNormals();
  return new THREE.Mesh(gm,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}))}
const bo=(g,a,b,c,col,x,y,z,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),new THREE.MeshLambertMaterial(Object.assign({color:col},o||{})));m.position.set(x,y,z);g.add(m);return m};
function pan(g,px,yr){const gr=0x8a9199;bo(g,12,1.3,8,0x4a525a,px,yr+.6,0);
  const arm=(x,y,l,a)=>{bo(g,l,.9,.9,gr,x,y,0).rotation.z=a};
  arm(px+2,yr+3.7,6.1,2.28);arm(px+1.75,yr+8.5,6.1,.96);bo(g,1.6,.6,10,0x30363c,px+3.6,yr+11.2,0)}
function bogie(g,x,w,ax){bo(g,18,2.4,w*.72,0x20252b,x,Y0-2,0);
  ax.forEach(a=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,w*.72,12),new THREE.MeshLambertMaterial({color:0x2d3339}));c.rotation.x=Math.PI/2;c.position.set(x+a,6.8,0);g.add(c)})}
/* 車鼻細節：大前窗（灰框＋深色玻璃）、頭燈／尾燈 */
function noseDet(g,x0,dir,lamp,emis){
  const t=.34,sv=nose(t),slope=dir*(-H*.36*1.7*Math.pow(t,.7))/LN,px=x0+dir*LN*t;
  const fr=bo(g,17,1.6,sv.hw*1.8,0x8d949a,px,sv.yt-.5,0);fr.rotation.z=Math.atan(slope);
  const gl=bo(g,14.6,2.4,sv.hw*1.62,0x0b141c,px,sv.yt-.5,0);gl.rotation.z=Math.atan(slope);
  const sn=nose(.9),ym=Y0+H*.12;
  [-1,1].forEach(z=>bo(g,2.2,1.8,2.4,lamp,x0+dir*LN*.86,ym,z*3.6,{emissive:emis}));
  const t2=nose(.7);bo(g,2,.9,t2.hw*1.2,0x3a4a66,x0+dir*LN*.7,Y0+H*.22,0)}
/* 車門：白色門板＋深色小窗 */
function door(g,x,w){[-1,1].forEach(s=>{bo(g,6.4,H*.66,.5,0xe6e8ea,x,Y0+H*.44,s*(HW+.1));bo(g,3,5,.6,0x1a2530,x,Y0+H*.62,s*(HW+.2))})}

function mesh(sp){
  const g=new THREE.Group(),L=sp.L,hd=sp.head,tl=sp.tail,w=HW*2,xa=-L/2+(tl?LN:0),xb=L/2-(hd?LN:0),cx=(xa+xb)/2;
  const secs=[];
  if(tl)for(let k=NS;k>=1;k--){const t=k/NS;secs.push(Object.assign({x:xa-t*LN},nose(t)))}
  secs.push({x:xa,yb:Y0,yt:Y0+H,hw:HW},{x:xb,yb:Y0,yt:Y0+H,hw:HW});
  if(hd)for(let k=1;k<=NS;k++){const t=k/NS;secs.push(Object.assign({x:xb+t*LN},nose(t)))}
  g.add(loft(secs,colFn,tl?WHITE:0x20262c,hd?WHITE:0x20262c));
  if(hd)noseDet(g,xb,1,0xfffbe0,0xffffaa);
  if(tl)noseDet(g,xa,-1,0xff3030,0xaa0000);
  /* 車窗與車門 */
  const len=xb-xa-12,doors=[-.34,.34].map(f=>cx+f*len);
  if(len>30){const pitch=7.4,n=Math.floor(len/pitch);
    for(let k=0;k<n;k++){const x=cx-len/2+(k+.5)*len/n;if(doors.some(d=>Math.abs(x-d)<5.6))continue;bo(g,5,3.2,w+.3,0x1a2530,x,Y0+H*.66,0)}
    doors.forEach(d=>door(g,d,w))}
  if(!hd)bo(g,3,H*.8,w*.85,0x20262c,L/2+.5,Y0+H*.45,0);
  if(!tl)bo(g,3,H*.8,w*.85,0x20262c,-L/2-.5,Y0+H*.45,0);
  /* 車頂冷氣箱 */
  [-.24,.24].forEach(f=>{bo(g,15,2.2,HW*1.1,0xc9ced3,cx+f*L,Y0+H+1,0);bo(g,12,.5,HW*.85,0x7d858c,cx+f*L,Y0+H+2.3,0)});
  bo(g,L*.42,3,w*.72,0x2b3138,cx,Y0-1.2,0);
  [-1,1].forEach(s=>bogie(g,s*L*.3,w,[-4.5,4.5]));
  if(sp.pan)pan(g,0,Y0+H);
  return g}

registerTrain({
  id:'emu3000',
  name:'EMU3000 新自強號',
  vmax:130,
  spec(i,n){const hd=i===0,tl=i===n-1,L=(hd||tl)?140:136;
    return{L,head:hd,tail:tl,pan:(i===1||i===5),eye:L/2-12,eh:Y0+H*.72}},
  mesh
});
})();
