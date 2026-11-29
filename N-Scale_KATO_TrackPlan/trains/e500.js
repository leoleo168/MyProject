/* 車輛檔：台+ E500 型電力機車（橘紅、黑色駕駛室）牽引 PP 自強號推拉式客車
   第 1 輛＝E500 機車；其餘＝客車；最後一輛＝附駕駛室的駕駛車 */
(function(){
const Y0=7.5,HL=23.5,HC=22.5,HW=10,LN=11,NS=10;
const ORG=0xe2531f,BLK=0x15181b;
const noseL=(t,H)=>({yb:Y0+1.5*t,yt:Y0+H-3.2*Math.pow(t,1.6),hw:HW*(1-.1*t*t)});
const colLoco=(y,s)=>y<11?0x3a3f45:(s.nz&&y>Y0+HL-7)?BLK:y>Y0+HL-3.2?0xaeb4ba:ORG;
const colCoach=(y,s)=>s.nz?(y>Y0+HC-7?BLK:ORG):y<10.5?0x4a5057:y<12?0x2a2f35:y<15.5?ORG:y>Y0+HC-1.8?0xc4c9ce:0xe9e9e6;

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
function bogie(g,x,w,ax){bo(g,Math.max(14,ax.length*5+8),2.4,w*.72,0x20252b,x,Y0-2,0);
  ax.forEach(a=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,w*.72,12),new THREE.MeshLambertMaterial({color:0x2d3339}));c.rotation.x=Math.PI/2;c.position.set(x+a,6.8,0);g.add(c)})}
/* 駕駛室正面：黑色窗框、玻璃、燈、前端板 */
function front(g,xt,dir,H){
  const top=Y0+H-3.2,y0=Y0+9,fh=top-.8-y0,ym=y0+fh/2,ww=2*HW*.9*.92;
  bo(g,.8,fh,ww,BLK,xt+dir*.4,ym,0);
  bo(g,.3,fh-2.4,ww-3,0x4c6674,xt+dir*.85,ym,0);
  [-1,1].forEach(s=>{bo(g,.8,2.2,2.2,0xfff3c8,xt+dir*.4,Y0+4.8,s*6.6,{emissive:0xffeeaa});bo(g,.8,2.2,2.2,0xe03030,xt+dir*.4,Y0+4.8,s*3.6,{emissive:0x880000})});
  bo(g,2.2,2.2,2*HW*.7,0x8e959b,xt+dir*1,Y0+.2,0)}

function locoMesh(sp){
  const g=new THREE.Group(),L=sp.L,w=HW*2,xa=-L/2+LN,xb=L/2-LN,secs=[];
  for(let k=NS;k>=1;k--){const t=k/NS;secs.push(Object.assign({x:xa-t*LN,nz:true},noseL(t,HL)))}
  secs.push({x:xa,yb:Y0,yt:Y0+HL,hw:HW,nz:false},{x:xb,yb:Y0,yt:Y0+HL,hw:HW,nz:false});
  for(let k=1;k<=NS;k++){const t=k/NS;secs.push(Object.assign({x:xb+t*LN,nz:true},noseL(t,HL)))}
  g.add(loft(secs,colLoco,ORG,ORG));
  front(g,L/2,1,HL);front(g,-L/2,-1,HL);
  bo(g,L*.5,1.6,HW*1.3,0xb4bac0,0,Y0+HL+.5,0);
  for(let k=0;k<5;k++)bo(g,6,.3,HW*1.1,0x1c2630,-18+k*9,Y0+HL+1.4,0);
  for(let x=-30;x<=30;x+=6)bo(g,3,5,w+.2,0x2c3338,x,Y0+HL*.45,0);
  pan(g,-22,Y0+HL+1.2);
  bo(g,L*.4,3,w*.72,0x2b3138,0,Y0-1.2,0);
  [-1,1].forEach(s=>bogie(g,s*L*.3,w,[-5.5,0,5.5]));
  return g}

function coachMesh(sp){
  const g=new THREE.Group(),L=sp.L,tl=sp.tail,w=HW*2,xa=-L/2+(tl?LN:0),xb=L/2,secs=[];
  if(tl)for(let k=NS;k>=1;k--){const t=k/NS;secs.push(Object.assign({x:xa-t*LN,nz:true},noseL(t,HC)))}
  secs.push({x:xa,yb:Y0,yt:Y0+HC,hw:HW,nz:false},{x:xb,yb:Y0,yt:Y0+HC,hw:HW,nz:false});
  g.add(loft(secs,colCoach,tl?ORG:0x20262c,0x20262c));
  if(tl)front(g,-L/2,-1,HC);
  const x1=xa+14,x2=xb-14,n=Math.floor((x2-x1)/8);
  for(let k=0;k<n;k++)bo(g,5.2,3.4,w+.3,0x1a2530,x1+(k+.5)*(x2-x1)/n,Y0+HC*.66,0);
  [xa+8,xb-8].forEach(x=>bo(g,2.6,15,w+.3,0x8d949a,x,Y0+HC*.5,0));
  [-.25,.25].forEach(f=>bo(g,12,1.6,HW*.9,0xaeb4ba,f*L,Y0+HC+.6,0));
  bo(g,L*.45,3,w*.72,0x2b3138,0,Y0-1.2,0);
  [-1,1].forEach(s=>bogie(g,s*L*.34,w,[-4,4]));
  return g}

registerTrain({
  id:'e500',
  name:'E500 + PP自強號（推拉式）',
  vmax:130,
  spec(i,n){
    if(i===0)return{kind:'loco',L:130,head:true,tail:false,eye:130/2-14,eh:Y0+HL*.8};
    return{kind:'coach',L:133,head:false,tail:i===n-1,eye:133/2-12,eh:Y0+HC*.8}},
  mesh(sp){return sp.kind==='loco'?locoMesh(sp):coachMesh(sp)}
});
})();
