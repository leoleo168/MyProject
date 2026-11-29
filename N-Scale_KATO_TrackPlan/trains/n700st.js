/* 車輛檔：台灣高鐵 N700ST（白底、橘色＋深藍飾帶、長鴨嘴車鼻）
   車長：頭尾車 182 mm、中間車 167 mm（約 1:150）。編成滑桿最多 10 輛 */
(function(){
const Y0=7.5,H=22.3,HW=11.25,LN=76,NS=22;
/* 依高度上色：由下而上＝灰裙板、深藍、橘、白、灰車頂（想改顏色改這裡） */
const colFn=(y,s)=>y<10.5?0x8d98a3:y<12?0x1d2f6f:y<15.5?0xf08a1c:y>Y0+H-1.8?0xc9d0d6:0xf4f6f8;
const nose=t=>({yb:Y0+H*.16*Math.pow(t,2.4),yt:Y0+H*(1-.58*Math.pow(t,1.8)),hw:Math.max(2.6,HW*Math.pow(1-Math.pow(t,1.8),.5))});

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
function bogie(g,x,w,ax){bo(g,20,2.4,w*.72,0x20252b,x,Y0-2,0);
  ax.forEach(a=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,w*.72,12),new THREE.MeshLambertMaterial({color:0x2d3339}));c.rotation.x=Math.PI/2;c.position.set(x+a,6.8,0);g.add(c)})}
function noseDet(g,x0,dir,lamp,emis){
  const sv=nose(.43),slope=dir*(-H*.58*1.8*Math.pow(.43,.8))/LN;
  const fr=bo(g,27,1.6,sv.hw*1.45,0x9aa5ab,x0+dir*LN*.43,sv.yt-.6,0);fr.rotation.z=Math.atan(slope);
  const gl=bo(g,24,2.4,sv.hw*1.3,0x101822,x0+dir*LN*.43,sv.yt-.6,0);gl.rotation.z=Math.atan(slope);
  const sn=nose(.9),ym=(sn.yb+sn.yt)/2;
  [-1,1].forEach(z=>bo(g,2.4,1.6,2.2,lamp,x0+dir*LN*.9,ym,z*3,{emissive:emis}))}

function mesh(sp){
  const g=new THREE.Group(),L=sp.L,hd=sp.head,tl=sp.tail,w=HW*2,xa=-L/2+(tl?LN:0),xb=L/2-(hd?LN:0),cx=(xa+xb)/2;
  const secs=[];
  if(tl)for(let k=NS;k>=1;k--){const t=k/NS;secs.push(Object.assign({x:xa-t*LN},nose(t)))}
  secs.push({x:xa,yb:Y0,yt:Y0+H,hw:HW},{x:xb,yb:Y0,yt:Y0+H,hw:HW});
  if(hd)for(let k=1;k<=NS;k++){const t=k/NS;secs.push(Object.assign({x:xb+t*LN},nose(t)))}
  g.add(loft(secs,colFn,tl?0xf4f6f8:0x20262c,hd?0xf4f6f8:0x20262c));
  if(hd)noseDet(g,xb,1,0xfffbe0,0xffffaa);
  if(tl)noseDet(g,xa,-1,0xff3030,0xaa0000);
  const len=xb-xa-16;
  if(len>30){const pitch=7.2,n=Math.floor(len/pitch);
    for(let k=0;k<n;k++){const x=cx-len/2+(k+.5)*len/n;if(Math.abs(Math.abs(x-cx)-.3*len)<6)continue;bo(g,4.4,3.4,w+.3,0x1a2530,x,Y0+H*.64,0)}
    [-.3,.3].forEach(f=>[-3.4,3.4].forEach(d=>bo(g,.5,H*.5,w+.2,0x66727a,cx+f*len+d,Y0+H*.36,0)))}
  bo(g,L*.42,3,w*.72,0x2b3138,cx,Y0-1.2,0);
  [-1,1].forEach(s=>bogie(g,s*L*.33,w,[-5.5,5.5]));
  if(sp.pan)pan(g,0,Y0+H);
  return g}

registerTrain({
  id:'n700st',
  name:'台灣高鐵 N700ST',
  vmax:300,
  spec(i,n){const hd=i===0,tl=i===n-1,L=(hd||tl)?182:167;
    return{L,head:hd,tail:tl,pan:(i===2||i===6),eye:L/2-50,eh:Y0+H*.7}},
  mesh
});
})();
