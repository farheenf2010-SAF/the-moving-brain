/* The Moving Brain: 3D viewer, BCI map and decoder demo. Requires three.js r128 (js/vendor). */
{
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const srcList=keys=>`<div class="src">Sources<ol>${keys.map(k=>`<li><a href="${S[k][1]}" target="_blank" rel="noopener">${esc(S[k][0])}</a></li>`).join("")}</ol></div>`;
document.getElementById("allsrc").innerHTML=Object.values(S).map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join("");


/* ---------- three.js scene ---------- */
const $=id=>document.getElementById(id);
const stage=$("stage");
if(!window.THREE){$("loading").textContent="The 3D library could not load. Check your connection and reload.";}
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
stage.appendChild(renderer.domElement);
renderer.domElement.tabIndex=0;renderer.domElement.setAttribute("aria-label","3D brain model. Drag to rotate.");
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(34,1,0.1,50);
scene.add(new THREE.HemisphereLight(0xffe6ec,0x2a0f18,0.75));
const key=new THREE.DirectionalLight(0xffffff,0.9);key.position.set(3,4,5);scene.add(key);
const rim=new THREE.DirectionalLight(0xc0405f,0.55);rim.position.set(-4,1,-4);scene.add(rim);
const root=new THREE.Group();root.position.y=0.18;scene.add(root);

const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const csz=y=>-0.08+(0.62-y)*0.45;           // central sulcus position
const lfy=(z)=>0.02-0.18*Math.max(0,z-0.25); // lateral fissure height
function classify(x,y,z){
 const ax=Math.abs(x);
 if(z<-0.62)return"occipital";
 if(y<-0.05&&ax<0.28)return z>0.25?"prefrontal":"temporal";
 if(y<lfy(z)&&ax>0.26&&z<0.6)return"temporal";
 const d=z-csz(y);
 if(x>0.38&&y<0.26&&d>=0.15&&d<0.5)return"broca";
 if(d<-0.15)return"parietal";
 if(d<0)return"somato";
 if(d<0.15)return"motor";
 if(d<0.4)return"premotor";
 return"prefrontal";
}
/* cortex */
const cg=new THREE.SphereGeometry(1,320,240);
const cp=cg.attributes.position,NV=cp.count;
const vreg=new Uint8Array(NV);
/* seeded 3D gradient noise for cortical folds */
const PN=(()=>{const P=new Uint8Array(512);let sd=1337;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;const q=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[q[i],q[j]]=[q[j],q[i]]}for(let i=0;i<512;i++)P[i]=q[i&255];
 const fd=t=>t*t*t*(t*(t*6-15)+10),lp=(a,b,t)=>a+t*(b-a),gr=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return((h&1)?-u:u)+((h&2)?-v:v)};
 return(x,y,z)=>{const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);const u=fd(x),v=fd(y),w=fd(z);
  const A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
  return lp(lp(lp(gr(P[AA],x,y,z),gr(P[BA],x-1,y,z),u),lp(gr(P[AB],x,y-1,z),gr(P[BB],x-1,y-1,z),u),v),lp(lp(gr(P[AA+1],x,y,z-1),gr(P[BA+1],x-1,y,z-1),u),lp(gr(P[AB+1],x,y-1,z-1),gr(P[BB+1],x-1,y-1,z-1),u),v),w)}})();
const vao=new Float32Array(NV).fill(1);

for(let i=0;i<NV;i++){
 const dx=cp.getX(i),dy=cp.getY(i),dz=cp.getZ(i);
 let x=dx*0.74,y=dy*0.64,z=dz*0.98;
 if(y<-0.12)y=-0.12+(y+0.12)*0.55;
 const fr=Math.max(0,z)/0.98;x*=1-0.13*fr*fr;y*=1-0.1*fr*fr;
 const side=Math.min(1,Math.abs(x)/0.6),tz=Math.exp(-(((z-0.08)/0.4)**2));
 if(y<0.1)y-=0.24*side*side*tz*Math.min(1,(0.1-y)/0.3);
 const reg=classify(x,y,z);vreg[i]=RI[reg];
 // folds: meandering gyri separated by narrow sulci (domain-warped noise), plus fine texture
 const wx=PN(x*2.1+5,y*2.1,z*2.1)*0.55,wy=PN(x*2.1,y*2.1+9,z*2.1)*0.55,wz=PN(x*2.1,y*2.1,z*2.1+13)*0.55;
 const n1=PN((x+wx)*4.1,(y+wy)*4.1,(z+wz)*4.1),n2=PN(x*11+3,y*11,z*11+7);
 const sul=Math.exp(-((n1/0.11)**2)),sul2=Math.exp(-((n2/0.09)**2));
 let disp=-0.032*sul-0.005*sul2+0.011*(1-sul)*Math.min(1,Math.abs(n1)*3)+0.0012*PN(x*26,y*26,z*26);
 vao[i]=1-0.4*sul-0.08*sul2;
 const d=z-csz(y),ax=Math.abs(x);
 if(y>lfy(z)-0.02){const e=Math.exp(-((d/0.022)**2));disp-=0.05*e;vao[i]*=1-0.45*e;}
 if(ax>0.3&&z<0.6&&z>-0.62){const e=Math.exp(-(((y-lfy(z))/0.028)**2));disp-=0.055*e;vao[i]*=1-0.5*e;}
 const g=Math.exp(-((x/0.045)**2))*ss(-0.15,0.25,y);
 const len=Math.hypot(x,y,z),k=(len+disp)/len*(1-0.07*g);
 cp.setXYZ(i,x*k,y*k,z*k);
}
cg.computeVertexNormals();
const ccol=new Float32Array(NV*3);cg.setAttribute("color",new THREE.BufferAttribute(ccol,3));
const cmat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:0.55,metalness:0,clearcoat:0.3,clearcoatRoughness:0.4});
const cortex=new THREE.Mesh(cg,cmat);root.add(cortex);
/* floor glow + drifting particles */
/* pink rim light from behind */
{const rl=new THREE.DirectionalLight(0xff8fa8,0.75);rl.position.set(0,2,-5);scene.add(rl);}
{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,"rgba(199,44,90,.38)");gr.addColorStop(1,"rgba(199,44,90,0)");g.fillStyle=gr;g.fillRect(0,0,128,128);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.position.y=-1.55;root.add(fl);}
const dust=(()=>{const n=700,pos=new Float32Array(n*3),col=new Float32Array(n*3);const a=new THREE.Color("#c9566b"),b=new THREE.Color("#f1dfc0");
 for(let i=0;i<n;i++){const r=2.2+Math.random()*3.5,t=Math.random()*6.283,u=Math.acos(2*Math.random()-1);pos.set([r*Math.sin(u)*Math.cos(t),r*Math.cos(u)*0.7,r*Math.sin(u)*Math.sin(t)],i*3);const c=a.clone().lerp(b,Math.random());col.set([c.r,c.g,c.b],i*3)}
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("color",new THREE.BufferAttribute(col,3));
 const p=new THREE.Points(g,new THREE.PointsMaterial({size:0.025,vertexColors:true,transparent:true,opacity:0.7,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(p);return p})();
const cn=cg.attributes.normal;

/* other structures */
const meshes=[];
function addMesh(geo,reg,pos,scale,rot){
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:R[RI[reg]].color,roughness:0.6}));
 if(pos)m.position.set(...pos);if(scale)m.scale.set(...scale);if(rot)m.rotation.set(...rot);
 m.userData.reg=RI[reg];root.add(m);meshes.push(m);return m;
}
// cerebellum with folia
const cbg=new THREE.SphereGeometry(1,180,120);{
 const p=cbg.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const k=1+0.03*Math.sin(y*34+z*6+0.6*Math.sin(x*9))+0.008*Math.sin(y*90+x*4)-0.12*Math.exp(-((x/0.1)**2))*Math.max(0,-z+0.2);
  p.setXYZ(i,x*k,y*k,z*k);}
 cbg.computeVertexNormals();}
const cereb=addMesh(cbg,"cerebellum",[0,-0.36,-0.56],[0.5,0.23,0.32],[0.25,0,0]);
// brainstem
const prof=[[0.001,0.08],[0.12,0.06],[0.13,-0.12],[0.18,-0.3],[0.17,-0.46],[0.11,-0.62],[0.09,-0.82],[0.07,-0.9],[0.001,-0.9]].map(p=>new THREE.Vector2(p[0],p[1]));
addMesh(new THREE.LatheGeometry(prof,48),"brainstem",[0,-0.12,-0.2],null,[0.22,0,0]);
addMesh(new THREE.CylinderGeometry(0.065,0.06,0.55,32),"spinal",[0,-1.08,-0.44],null,[0.22,0,0]);
// deep structures (both sides)
const deep=[];
for(const s of[-1,1]){
 deep.push(addMesh(new THREE.SphereGeometry(1,40,28),"basal",[s*0.24,0.02,0.08],[0.07,0.12,0.19]));
 deep.push(addMesh(new THREE.SphereGeometry(1,32,24),"basal",[s*0.17,-0.01,0.05],[0.04,0.08,0.12]));
 const curve=new THREE.CatmullRomCurve3([[s*0.14,0.1,0.32],[s*0.15,0.22,0.14],[s*0.16,0.21,-0.1],[s*0.21,0.06,-0.28],[s*0.27,-0.1,-0.16]].map(v=>new THREE.Vector3(...v)));
 deep.push(addMesh(new THREE.TubeGeometry(curve,48,0.032,14),"basal"));
 deep.push(addMesh(new THREE.SphereGeometry(1,28,20),"basal",[s*0.14,0.1,0.32],[0.065,0.07,0.08]));
 deep.push(addMesh(new THREE.SphereGeometry(1,28,20),"basal",[s*0.1,-0.12,-0.02],[0.04,0.03,0.05])); // STN/SN
 deep.push(addMesh(new THREE.SphereGeometry(1,40,28),"thalamus",[s*0.08,0.05,-0.08],[0.07,0.08,0.14]));
}
deep.forEach(m=>m.visible=false);

/* surface helpers & anchors */
const regVerts=R.map(()=>[]);for(let i=0;i<NV;i++)regVerts[vreg[i]].push(i);
const V=new THREE.Vector3();
function surf(reg,hint){let best=-1,bd=1e9;for(const i of regVerts[RI[reg]]){const dx=cp.getX(i)-hint[0],dy=cp.getY(i)-hint[1],dz=cp.getZ(i)-hint[2],d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;best=i}}
 return{p:new THREE.Vector3(cp.getX(best),cp.getY(best),cp.getZ(best)),n:new THREE.Vector3(cn.getX(best),cn.getY(best),cn.getZ(best))};}
const anchorHints={motor:[[0.42,0.54,0.0],[-0.42,0.54,0.0]],premotor:[[0.45,0.45,0.35],[-0.45,0.45,0.35]],somato:[[0.62,0.22,-0.05],[-0.62,0.22,-0.05]],prefrontal:[[0.3,0.25,0.85],[-0.3,0.25,0.85]],parietal:[[0.45,0.4,-0.42],[-0.45,0.4,-0.42]],occipital:[[0.3,0.1,-0.95],[-0.3,0.1,-0.95]],temporal:[[0.68,-0.2,0.05],[-0.68,-0.2,0.05]],broca:[[0.62,0.1,0.42]]};
const anchors=R.map(r=>{
 if(anchorHints[r.id])return anchorHints[r.id].map(h=>surf(r.id,h));
 const m=meshes.find(m=>m.userData.reg===RI[r.id]&&(!r.deep||m.position.x>0));const p=m.position.clone();
 if(r.id==="cerebellum")p.add(new THREE.Vector3(0.3,-0.05,-0.18));
 if(r.id==="spinal")p.y-=0.1;
 if(r.id==="brainstem"){p.y-=0.5;p.z-=0.1}
 return[{p,n:null,deep:!!r.deep}];
});
const lblWrap=$("labels");
const lblEls=R.map(r=>{const d=document.createElement("div");d.className="lbl";d.textContent=r.name.replace(" and supplementary motor area"," / SMA").replace(" (visual cortex)","");lblWrap.appendChild(d);return d});

/* implant markers */
function arrayTex(){const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.fillStyle="#b8c2cc";g.fillRect(0,0,64,64);g.fillStyle="#2b3440";for(let i=0;i<10;i++)for(let j=0;j<10;j++){g.beginPath();g.arc(5+i*6,5+j*6,1.8,0,7);g.fill()}return new THREE.CanvasTexture(c)}
const aTex=arrayTex();
const markMat=()=>new THREE.MeshStandardMaterial({map:aTex,roughness:0.35,metalness:0.6,emissive:0x000000});
const markers=[];
const Z=new THREE.Vector3(0,0,1);
function place(obj,sp,lift){obj.position.copy(sp.p).addScaledVector(sp.n,lift);obj.quaternion.setFromUnitVectors(Z,sp.n.clone().normalize());}
function utah(sp){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.075,0.014),markMat());g.add(b);
 const w=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.16,8),new THREE.MeshStandardMaterial({color:0xd8dee6,metalness:0.5,roughness:0.3}));w.rotation.x=Math.PI/2;w.position.z=0.08;g.add(w);place(g,sp,0.01);return g}
function disc(sp){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,0.016,40),new THREE.MeshStandardMaterial({color:0xd9dfe6,metalness:0.4,roughness:0.35}));b.rotation.x=Math.PI/2;g.add(b);place(g,sp,0.015);return g}
function addMarker(dev,objs){const g=new THREE.Group();objs.forEach(o=>g.add(o));g.userData.dev=dev;g.visible=false;root.add(g);markers.push(g);return g}
addMarker("utah",[utah(surf("motor",[0.5,0.45,0.0]))]);
addMarker("speech",[utah(surf("motor",[0.66,0.12,0.16])),utah(surf("premotor",[0.64,0.14,0.3]))]);
addMarker("touch",[utah(surf("somato",[0.5,0.42,-0.15]))]);
addMarker("ppc",[utah(surf("parietal",[0.4,0.48,-0.42]))]);
addMarker("vis",[utah(surf("occipital",[0.22,0.12,-0.95]))]);
addMarker("spine",[disc(surf("motor",[0.3,0.56,-0.02])),disc(surf("motor",[-0.3,0.56,-0.02])),
 (()=>{const m=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.03,0.22),new THREE.MeshStandardMaterial({color:0xd9dfe6,metalness:0.4,roughness:0.35}));m.position.set(0,-1.2,-0.4);m.rotation.x=0.22;return m})()]);
{ // stentrode in the superior sagittal sinus
 let best=0,bd=1e9;for(let i=0;i<NV;i++){const d=(cp.getX(i))**2+(cp.getY(i)-0.7)**2+(cp.getZ(i)+0.02)**2;if(d<bd){bd=d;best=i}}
 const top=new THREE.Vector3(0,cp.getY(best)+0.04,cp.getZ(best));
 const st=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.3,16,6,true),new THREE.MeshStandardMaterial({color:0xffd36e,wireframe:true}));st.rotation.x=Math.PI/2+0.25;st.position.copy(top);
 addMarker("stent",[st]);
}
{ // DBS leads
 const objs=[];for(const s of[-1,1]){const a=new THREE.Vector3(s*0.32,0.75,0.12),b=new THREE.Vector3(s*0.1,-0.1,-0.02);
  const m=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,a.distanceTo(b),10),new THREE.MeshStandardMaterial({color:0xd9a441,emissive:0x4a2a08}));
  m.position.copy(a).add(b).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),a.clone().sub(b).normalize());objs.push(m);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(0.025,16,12),new THREE.MeshStandardMaterial({color:0xffd0da,emissive:0x8b1a3a}));tip.position.copy(b);objs.push(tip);}
 addMarker("dbs",objs);
}

/* ---------- state & painting ---------- */
const st={tab:"explore",sel:-1,hover:-1,dev:null,xray:false,labels:false,act:0,touch:0};
const tissue=new THREE.Color("#e9b9ac"),tmp=new THREE.Color(),cols=R.map(r=>new THREE.Color(r.color)),bciCols=BCI.map(b=>new THREE.Color(b[1]));
const grey=new THREE.Color("#4a3038"),hot=new THREE.Color("#d63a55"),cool=new THREE.Color("#d9a441");
function regColor(ri,out){
 if(st.tab==="bci"){out.copy(tissue).lerp(bciCols[R[ri].b],0.82);
  if(st.dev){const dr=DEV.find(d=>d.id===st.dev).reg;if(R[ri].id!==dr&&!(st.dev==="speech"&&R[ri].id==="premotor")&&!(st.dev==="dbs"&&R[ri].id==="thalamus"))out.multiplyScalar(0.55);}
  if(ri===st.hover)out.lerp(new THREE.Color(1,1,1),0.25);return out}
 if(st.tab==="demo"||st.tab==="ai"){out.copy(grey);
  if(R[ri].id==="motor")out.lerp(hot,0.25+0.75*st.act);
  if(R[ri].id==="somato"&&st.tab==="demo")out.lerp(cool,0.15+0.85*st.touch);return out}
 if(st.sel<0||st.tab==="learn")out.copy(tissue).lerp(cols[ri],0.6);
 else if(ri===st.sel)out.copy(cols[ri]);
 else out.copy(tissue).lerp(cols[ri],0.15).multiplyScalar(0.55);
 if(ri===st.hover)out.lerp(new THREE.Color(1,1,1),0.3);
 return out;
}
function paint(){
 const pulse=st.tab==="explore"&&st.sel>=0?0.88+0.12*Math.sin(performance.now()/260):1;
 const rc=R.map((r,i)=>{const c=regColor(i,new THREE.Color());if(i===st.sel&&st.tab==="explore")c.multiplyScalar(pulse);return c.convertSRGBToLinear()});
 for(let i=0;i<NV;i++){const c=rc[vreg[i]],a=vao[i];ccol[i*3]=c.r*a;ccol[i*3+1]=c.g*a;ccol[i*3+2]=c.b*a}
 cg.attributes.color.needsUpdate=true;
 for(const m of meshes){m.material.color.copy(rc[m.userData.reg]);m.material.emissive.setRGB(0,0,0);
  if(st.tab==="explore"&&m.userData.reg===st.sel)m.material.emissive.copy(cols[st.sel]).multiplyScalar(0.3*pulse);}
}
function setXray(on){st.xray=on;$("tXray").checked=on;
 cmat.transparent=on;cmat.opacity=on?0.16:1;cmat.depthWrite=!on;cereb.material.transparent=on;cereb.material.opacity=on?0.35:1;cereb.material.depthWrite=!on;
 deep.forEach(m=>m.visible=on);cmat.needsUpdate=true;}

/* ---------- camera / orbit ---------- */
const cam={th:0.9,ph:1.15,r:4.6,tth:0.9,tph:1.15,tr:4.6,auto:true};
const target=new THREE.Vector3(0,0,0);
function setCam(){const s=Math.sin(cam.ph),r=cam.r*Math.max(1,1.05/camera.aspect);camera.position.set(r*s*Math.sin(cam.th),r*Math.cos(cam.ph),r*s*Math.cos(cam.th)).add(target);camera.lookAt(target)}
function faceDir(d,r){d=d.clone().normalize();let th=Math.atan2(d.x,d.z),ph=Math.acos(Math.max(-0.95,Math.min(0.95,d.y)));
 while(th-cam.th>Math.PI)th-=2*Math.PI;while(th-cam.th<-Math.PI)th+=2*Math.PI;cam.tth=th;cam.tph=Math.max(0.25,Math.min(2.6,ph));if(r)cam.tr=r;cam.auto=false}
const VIEWS={left:[1,0.15,0.1],right:[-1,0.15,0.1],top:[0.01,1,0.05],front:[0,0.15,1],back:[0,0.2,-1]};
$("views").addEventListener("click",e=>{const v=e.target.dataset.v;if(!v)return;if(v==="reset"){faceDir(new THREE.Vector3(Math.sin(0.9),0.4,Math.cos(0.9)),4.6);return}faceDir(new THREE.Vector3(...VIEWS[v]),4.3)});
const ptrs=new Map();let down=null,pinch=0;
const el=renderer.domElement;
el.addEventListener("pointerdown",e=>{el.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});down={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};cam.auto=false;$("hint").style.display="none";
 if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
el.addEventListener("pointermove",e=>{
 if(!ptrs.has(e.pointerId)){hoverAt(e);return}
 const p=ptrs.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(down)down.moved+=Math.abs(dx)+Math.abs(dy);
 if(ptrs.size===1){cam.tth-=dx*0.009;cam.tph=Math.max(0.15,Math.min(2.95,cam.tph-dy*0.009));}
 else if(ptrs.size===2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)cam.tr=Math.max(2.2,Math.min(9,cam.tr*pinch/d));pinch=d}
});
el.addEventListener("pointerup",e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;
 if(down&&down.moved<7&&performance.now()-down.t<600&&ptrs.size===0)pickAt(e);down=null});
el.addEventListener("pointercancel",e=>{ptrs.delete(e.pointerId);down=null});
el.addEventListener("pointerleave",()=>{if(st.hover>=0){st.hover=-1;paint()}$("tip").style.display="none"});
el.addEventListener("wheel",e=>{e.preventDefault();cam.tr=Math.max(2.2,Math.min(9,cam.tr*Math.exp(e.deltaY*0.0012)));cam.auto=false},{passive:false});
el.addEventListener("keydown",e=>{const k=e.key;if(st.tab==="demo")return;
 if(k==="ArrowLeft")cam.tth-=0.15;else if(k==="ArrowRight")cam.tth+=0.15;else if(k==="ArrowUp")cam.tph=Math.max(0.15,cam.tph-0.15);else if(k==="ArrowDown")cam.tph=Math.min(2.95,cam.tph+0.15);else if(k==="+"||k==="=")cam.tr=Math.max(2.2,cam.tr*0.9);else if(k==="-")cam.tr=Math.min(9,cam.tr*1.1);else return;e.preventDefault();cam.auto=false});

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
function hit(e){const r=el.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);
 if(st.tab==="bci"){const mh=ray.intersectObjects(markers.filter(m=>m.visible),true);if(mh.length){let o=mh[0].object;while(o&&!o.userData.dev)o=o.parent;if(o)return{dev:o.userData.dev}}}
 const objs=meshes.filter(m=>m.visible&&!(st.xray&&m===cereb));if(!st.xray)objs.push(cortex);
 const h=ray.intersectObjects(objs,false);if(!h.length)return null;
 const o=h[0].object;return{reg:o===cortex?vreg[h[0].face.a]:o.userData.reg};}
function hoverAt(e){if(st.tab==="demo"||st.tab==="ai")return;const h=hit(e),tip=$("tip");
 const reg=h&&h.reg!==undefined?h.reg:-1;
 if(h){const r=el.getBoundingClientRect();tip.style.left=(e.clientX-r.left)+"px";tip.style.top=(e.clientY-r.top)+"px";tip.textContent=h.dev?DEV.find(d=>d.id===h.dev).name:R[reg].name;tip.style.display="block";el.style.cursor="pointer"}
 else{tip.style.display="none";el.style.cursor="grab"}
 if(reg!==st.hover){st.hover=reg;paint()}}
function pickAt(e){if(st.tab==="demo"||st.tab==="ai")return;const h=hit(e);
 if(!h){if(st.tab==="explore")selectRegion(-1);return}
 if(h.dev){selectDev(h.dev,false);return}
 if(st.tab==="bci"){const d=DEV.find(d=>d.reg===R[h.reg].id||(R[h.reg].id==="thalamus"&&d.id==="dbs")||(R[h.reg].id==="premotor"&&d.id==="speech"));
  if(d)selectDev(d.id,false);else{$("dcard").innerHTML=`<h2>${esc(R[h.reg].name)}</h2><p>${BCItag(h.reg)}</p><p>${esc(R[h.reg].bt)}</p>${srcList(R[h.reg].src)}`;}return}
 selectRegion(h.reg,false);}

/* ---------- UI: explore ---------- */
const inkFor=h=>{const n=parseInt(h.slice(1),16),l=c=>{c/=255;return c<=.03928?c/12.92:((c+.055)/1.055)**2.4},L=.2126*l(n>>16&255)+.7152*l(n>>8&255)+.0722*l(n&255);return L>.2?"#2a0a14":"#fff"};
const pill=(t)=>`<span class="pill" style="background:${t[1]};color:${inkFor(t[1])}">${esc(t[0])}</span>`;
const BCItag=i=>pill(BCI[R[i].b]);
$("chips").innerHTML=R.map((r,i)=>`<button class="chip" data-i="${i}" aria-pressed="false"><i style="background:${r.color}"></i>${esc(r.name.replace(" and supplementary motor area"," / SMA"))}</button>`).join("");
$("chips").addEventListener("click",e=>{const b=e.target.closest(".chip");if(b)selectRegion(+b.dataset.i,true)});
function selectRegion(i,fly){
 st.sel=i;document.querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",+c.dataset.i===i));
 const card=$("rcard");
 if(i<0){card.innerHTML=`<p class="empty">Click any coloured region on the brain, or pick one above. Deep structures like the basal ganglia appear when you turn on <b>See inside</b>.</p>`;paint();return}
 const r=R[i];
 if(r.deep&&!st.xray)setXray(true);
 card.classList.remove("in");void card.offsetWidth;card.classList.add("in");card.style.borderTop=`4px solid ${r.color}`;
 card.innerHTML=`<h2><i style="background:${r.color};box-shadow:0 0 12px ${r.color}"></i>${esc(r.name)}</h2><p>${esc(r.what)}</p>${r.more?`<p>${esc(r.more)}</p>`:""}
  <div class="tags"><div class="tag"><b>Role in movement</b>${pill(MOT[r.m])}<span></span><span style="grid-column:1/-1">${esc(r.mt)}</span></div>
  <div class="tag"><b>Neural interfaces</b>${pill(BCI[r.b])}<span></span><span style="grid-column:1/-1">${esc(r.bt)}</span></div></div>
  <p class="fact">${esc(r.fact)}</p>${srcList(r.src)}`;
 paint();
 if(fly){const a=anchors[i][0];faceDir(a.p.clone().setY(a.p.y+0.25).add(new THREE.Vector3(0,0,0)).length()>0.05?a.p.clone().add(new THREE.Vector3(0,0.3,0)):new THREE.Vector3(1,0.4,0.6),4.2)}
}

/* ---------- UI: BCI ---------- */
$("legend").innerHTML=BCI.map(b=>`<div><i style="background:${b[1]}"></i>${esc(b[0])}</div>`).join("");
$("devs").innerHTML=DEV.map(d=>`<button data-d="${d.id}" aria-pressed="false"><span>${esc(d.name)}</span><small>${esc(R[RI[d.reg]].name.split(" (")[0].replace(" and supplementary motor area",""))}</small></button>`).join("");
$("devs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)selectDev(b.dataset.d,true)});
function selectDev(id,fly){
 st.dev=id;document.querySelectorAll("#devs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.d===id));
 const d=DEV.find(d=>d.id===id);
 const dc=$("dcard");dc.classList.remove("in");void dc.offsetWidth;dc.classList.add("in");
 dc.innerHTML=`<h2>${esc(d.name)}</h2><div class="tags">
  <div class="tag"><b>Where</b><span style="grid-column:1/-1">${esc(d.where)}</span></div>
  <div class="tag"><b>How it works</b><span style="grid-column:1/-1">${esc(d.how)}</span></div>
  <div class="tag"><b>What it achieved</b><span style="grid-column:1/-1">${esc(d.res)}</span></div>
  <div class="tag"><b>Status</b><span style="grid-column:1/-1">${esc(d.st)}</span></div></div>${srcList(d.src)}`;
 setXray(id==="dbs");
 paint();
 if(fly){const m=markers.find(m=>m.userData.dev===id);const box=new THREE.Box3().setFromObject(m);const c=box.getCenter(new THREE.Vector3()).sub(root.position);
  if(id==="spine")faceDir(new THREE.Vector3(0.9,0.1,-0.6),5.6);else if(id==="dbs")faceDir(new THREE.Vector3(0.2,0.3,1),4.4);else faceDir(c.length()>0.1?c:new THREE.Vector3(0,1,0),3.9)}
}

/* ---------- tabs & toggles ---------- */
function setTab(t){st.tab=t;document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.t===t));
 ["explore","bci","demo","ai","learn"].forEach(v=>$("v-"+v).classList.toggle("on",v===t));
 markers.forEach(m=>m.visible=t==="bci"||(t==="demo"&&(m.userData.dev==="utah"||m.userData.dev==="touch")));
 if(t!=="bci"&&st.dev==="dbs")setXray(false);
 if(t==="demo"){setXray(false);faceDir(new THREE.Vector3(1,0.75,0.05),4.2);sizeDemo();$("pad").focus({preventScroll:true})}
 if(t==="ai"){setXray(false);faceDir(new THREE.Vector3(1,0.75,0.05),4.2);sizeAI();}
 if(t==="learn")cam.auto=true;
 if(t==="bci"&&!st.dev)faceDir(new THREE.Vector3(0.9,0.6,0.2),4.8);
 document.querySelector(".panel").scrollTop=0;document.querySelector(".app").classList.toggle("wide",t==="learn");
 $("tip").style.display="none";st.hover=-1;paint();}
document.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)setTab(b.dataset.t)});
document.querySelector(".tabs").addEventListener("keydown",e=>{if(st.tab==="demo"||(e.key!=="ArrowRight"&&e.key!=="ArrowLeft"))return;const o=["explore","bci","demo","ai","learn"];let i=o.indexOf(st.tab)+(e.key==="ArrowRight"?1:-1);i=(i+5)%5;setTab(o[i]);$("tab-"+o[i]).focus()});
$("tXray").addEventListener("change",e=>setXray(e.target.checked));
$("tLabels").addEventListener("change",e=>{st.labels=e.target.checked;if(!st.labels)lblEls.forEach(l=>l.style.display="none")});

/* ---------- decoder demo ---------- */
const work=$("work"),wx=work.getContext("2d"),ras=$("raster"),rx=ras.getContext("2d");
const N=32,neur=[];for(let i=0;i<N;i++){const pd=(i/N)*Math.PI*2+(Math.random()-0.5)*0.2;neur.push({pd,c:`hsl(${pd*180/Math.PI},80%,62%)`,r:15})}
const D={ix:0,iy:0,kx:0,ky:0,px:0,py:0,vx:0,vy:0,dvx:0,dvy:0,tx:0,ty:0,t0:0,hits:0,times:[],err:null,contact:0,W:360,H:240,dpr:1,spk:new Uint8Array(N)};
function sizeDemo(){D.dpr=Math.min(devicePixelRatio,2);const w=work.clientWidth||360;D.W=w;D.H=Math.round(Math.min(280,Math.max(200,w*0.62)));
 work.width=w*D.dpr;work.height=D.H*D.dpr;work.style.height=D.H+"px";ras.width=w*D.dpr;ras.height=128*D.dpr;ras.style.height="128px";
 rx.fillStyle="#1a070d";rx.fillRect(0,0,ras.width,ras.height);if(!D.tx)newTarget();}
function newTarget(){const m=30;let x,y;do{x=m+Math.random()*(D.W-2*m);y=m+Math.random()*(D.H-2*m)}while(Math.hypot(x-D.px,y-D.py)<D.W*0.3&&D.px);D.tx=x;D.ty=y;D.t0=performance.now();if(!D.px){D.px=D.W/2;D.py=D.H/2}}
const keys=new Set();
addEventListener("keydown",e=>{if(st.tab!=="demo")return;if(/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)&&document.activeElement.type!=="checkbox"&&document.activeElement.type!=="range"&&false)return;
 const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(k)){if(document.activeElement&&document.activeElement.type==="range")return;keys.add(k);e.preventDefault()}});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
addEventListener("blur",()=>keys.clear());
const pad=$("pad"),knob=$("knob");let padOn=false;
function padSet(e){const r=pad.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2-20),y=(e.clientY-r.top-r.height/2)/(r.height/2-20);const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}D.ix=x;D.iy=y;knob.style.transform=`translate(${x*(r.width/2-20)}px,${y*(r.height/2-20)}px)`}
pad.addEventListener("pointerdown",e=>{padOn=true;pad.setPointerCapture(e.pointerId);padSet(e)});
pad.addEventListener("pointermove",e=>{if(padOn)padSet(e)});
const padOff=()=>{padOn=false;D.ix=D.iy=0;knob.style.transform=""};
pad.addEventListener("pointerup",padOff);pad.addEventListener("pointercancel",padOff);
$("q").addEventListener("input",e=>{const v=+e.target.value;$("qOut").textContent=v>70?"Good":v>40?"Fair":v>15?"Poor":"Very poor"});
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
function stepDemo(dt){
 let kx=(keys.has("arrowright")||keys.has("d"))-(keys.has("arrowleft")||keys.has("a")),ky=(keys.has("arrowdown")||keys.has("s"))-(keys.has("arrowup")||keys.has("w"));
 let ix=D.ix,iy=D.iy;if(kx||ky){const m=Math.hypot(kx,ky);ix=kx/m;iy=ky/m}
 const im=Math.min(1,Math.hypot(ix,iy)),ia=Math.atan2(-iy,ix); // up = positive angle
 const q=+$("q").value/100,filt=$("filt").checked;
 const tau=filt?0.22:0.06,a=1-Math.exp(-dt/tau);
 let sx=0,sy=0,mean=0,tot=0;
 for(let i=0;i<N;i++){const n=neur[i];
  const rate=Math.max(0,15+25*(0.4+0.6*q)*im*Math.cos(ia-n.pd)+(1-q)*(18*Math.random()+6*Math.sin(performance.now()/700+i)));
  const s=Math.random()<rate*dt?1:0;D.spk[i]=s;tot+=s;n.r+=(s/dt-n.r)*a;mean+=n.r}
 mean/=N;
 for(const n of neur){const w=(n.r-mean)/25;sx+=w*Math.cos(n.pd);sy+=w*Math.sin(n.pd)}
 sx*=2/N;sy*=2/N;
 if(filt){D.dvx+=(sx-D.dvx)*(1-Math.exp(-dt/0.18));D.dvy+=(sy-D.dvy)*(1-Math.exp(-dt/0.18));const m=Math.hypot(D.dvx,D.dvy);D.vx=m<0.12?0:D.dvx;D.vy=m<0.12?0:D.dvy}
 else{D.vx=sx;D.vy=sy}
 const sp=Math.min(D.W,420)*0.55;
 D.px=Math.max(12,Math.min(D.W-12,D.px+D.vx*sp*dt));D.py=Math.max(12,Math.min(D.H-12,D.py-D.vy*sp*dt));
 if(im>0.5&&Math.hypot(sx,sy)>0.05){let e=Math.abs(Math.atan2(sy,sx)-ia);if(e>Math.PI)e=2*Math.PI-e;e*=180/Math.PI;D.err=D.err==null?e:D.err+(e-D.err)*0.03}
 st.act+=(Math.min(1,tot/5)-st.act)*0.25;
 const inT=Math.hypot(D.px-D.tx,D.py-D.ty)<24;
 if(inT){D.contact+=dt;if(D.contact>0.35){D.hits++;D.times.push((performance.now()-D.t0)/1000);D.contact=0;D.flash=1;newTarget()}}else D.contact=Math.max(0,D.contact-dt);
 st.touch=$("touch").checked?Math.max(D.contact>0?1:0,st.touch*0.92):0;
 D.flash=(D.flash||0)*0.94;
 $("sHits").textContent=D.hits;$("sTime").textContent=D.times.length?(D.times.reduce((a,b)=>a+b,0)/D.times.length).toFixed(1):"–";$("sErr").textContent=D.err==null?"–":Math.round(D.err)+"°";
 D.ia=ia;D.im=im;
}
function drawDemo(){
 const g=wx,W=D.W,H=D.H;g.setTransform(D.dpr,0,0,D.dpr,0,0);g.fillStyle="#1a070d";g.fillRect(0,0,W,H);
 g.strokeStyle="#3a1220";g.lineWidth=1;for(let x=20;x<W;x+=20){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=20;y<H;y+=20){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
 const pulse=0.5+0.5*Math.sin(performance.now()/250);
 g.fillStyle=`rgba(232,176,74,${0.18+0.12*pulse})`;g.beginPath();g.arc(D.tx,D.ty,24+4*pulse,0,7);g.fill();
 g.strokeStyle="#e8b04a";g.lineWidth=2.5;g.beginPath();g.arc(D.tx,D.ty,18,0,7);g.stroke();
 g.fillStyle="#e8b04a";g.beginPath();g.arc(D.tx,D.ty,5,0,7);g.fill();
 if(D.contact>0){g.strokeStyle=$("touch").checked?"#f1dfc0":"#e8b04a";g.lineWidth=4;g.beginPath();g.arc(D.tx,D.ty,24,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,D.contact/0.35));g.stroke()}
 if(D.im>0.05){g.strokeStyle="rgba(255,255,255,.35)";g.setLineDash([4,4]);g.lineWidth=2;g.beginPath();g.moveTo(D.px,D.py);g.lineTo(D.px+Math.cos(D.ia)*60*D.im,D.py-Math.sin(D.ia)*60*D.im);g.stroke();g.setLineDash([])}
 const vm=Math.hypot(D.vx,D.vy);if(vm>0.02){g.strokeStyle="#ff6b8b";g.lineWidth=3;g.beginPath();g.moveTo(D.px,D.py);g.lineTo(D.px+D.vx*70,D.py-D.vy*70);g.stroke()}
 // robotic hand: palm + fingers
 g.save();g.translate(D.px,D.py);g.fillStyle="#d9dfe6";g.strokeStyle="#a8838c";g.lineWidth=1.5;
 g.beginPath();g.roundRect?g.roundRect(-9,-6,18,16,4):g.rect(-9,-6,18,16);g.fill();g.stroke();
 for(let k=0;k<4;k++){g.fillRect(-8+k*4.6,-15,3.4,9)}g.fillRect(8,-3,7,3.4);g.restore();
 if(D.flash>0.05){g.fillStyle=`rgba(74,222,128,${D.flash*0.25})`;g.fillRect(0,0,W,H)}
 g.fillStyle="#e6c4cc";g.font="13px 'Source Serif 4', 'Times New Roman', serif";g.fillText("dashed: what you imagine   red: what the decoder reads",10,H-10);
 // raster scroll
 const sh=2*D.dpr;rx.drawImage(ras,-sh,0);rx.fillStyle="#1a070d";rx.fillRect(ras.width-sh,0,sh,ras.height);
 const rh=ras.height/N;for(let i=0;i<N;i++)if(D.spk[i]){rx.fillStyle=neur[i].c;rx.fillRect(ras.width-sh,i*rh+1,sh,Math.max(1,rh-2))}
}
addEventListener("resize",()=>{if(st.tab==="demo")sizeDemo();if(st.tab==="ai")sizeAI()});

/* ---------- loop ---------- */
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(stage);resize();
const P=new THREE.Vector3(),camDir=new THREE.Vector3();
function placeLabels(){
 if(!st.labels)return;const w=stage.clientWidth,h=stage.clientHeight;
 R.forEach((r,i)=>{const l=lblEls[i];let best=null,bs=-2;
  for(const a of anchors[i]){if(a.deep&&!st.xray)continue;if(st.xray&&a.n)continue;let sc=1;if(a.n){camDir.copy(camera.position).sub(a.p).normalize();sc=a.n.dot(camDir)}else{sc=0.5}if(sc>bs){bs=sc;best=a}}
  if(!best||bs<0.15&&best.n){l.style.display="none";return}
  P.copy(best.p).add(root.position);if(best.n)P.addScaledVector(best.n,0.05);P.project(camera);
  l.style.display="block";l.style.left=((P.x+1)/2*w)+"px";l.style.top=((1-P.y)/2*h)+"px";});
}

/* ---------- AI + prosthetic hand (pattern classifier) ---------- */
document.querySelectorAll(".srcs").forEach(el=>{el.outerHTML=srcList(el.dataset.src.split(",").filter(k=>S[k]))});
const MOVES=[["Rest","#a08a80"],["Grip","#9b1b30"],["Open","#4f8a7f"],["Pinch","#c9933a"]];
const POSE=[[0.25,0.3,0.3,0.3,0.3],[0.9,1,1,1,1],[0,0,0,0,0],[0.7,0.6,0.05,0.05,0.05]];/* thumb..little finger flex */
const AC=8,A={mode:"eeg",cent:null,tries:0,ok:0,think:-1,pred:-1,p:[.25,.25,.25,.25],flex:POSE[0].slice(),tgt:POSE[0].slice(),feat:new Array(AC).fill(0.5),t:0,busy:false,dpr:1};
const prng=(s=>()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296})(7);
const PROTO=MOVES.map((_,k)=>Array.from({length:AC},()=>k===0?0.5:0.5+((0.2+0.8*prng())-0.5)*0.9));
const noiseOf=()=>A.mode==="eeg"?0.3:0.15;
const sample=k=>PROTO[k].map(v=>v+gauss()*noiseOf());
$("think").innerHTML=MOVES.map((m,i)=>`<button class="btn" data-k="${i}" style="--c:${m[1]}"><i style="background:${m[1]}"></i>${i+1}. ${m[0]}</button>`).join("");
$("probs").innerHTML=MOVES.map((m,i)=>`<div class="pb"><span>${m[0]}</span><div><i id="pb${i}" style="background:${m[1]}"></i></div><b id="pv${i}">–</b></div>`).join("");
const sig=$("sig"),sx=sig.getContext("2d"),hand=$("hand"),hx=hand.getContext("2d");
function sizeAI(){A.dpr=Math.min(devicePixelRatio,2);for(const c of [sig,hand]){const w=c.clientWidth||300,h=+c.getAttribute("height");c.width=w*A.dpr;c.height=h*A.dpr;c.style.height=h+"px"}}
function resetStats(){A.tries=0;A.ok=0;$("aTries").textContent="0";$("aAcc").textContent="–"}
function showProbs(){A.p.forEach((v,i)=>{$("pb"+i).style.width=(v*100).toFixed(0)+"%";$("pv"+i).textContent=A.cent?Math.round(v*100)+"%":"?"})}
$("method").addEventListener("change",e=>{A.mode=e.target.value;A.cent=null;resetStats();$("aMode").textContent=A.mode==="eeg"?"EEG":"Implant";
 $("sigLbl").textContent=A.mode==="eeg"?"(4 of 8 EEG channels)":"(4 of 8 implanted channels)";
 $("trainNote").textContent="New sensors, so the AI must be trained again.";A.p=[.25,.25,.25,.25];showProbs()});
$("train").addEventListener("click",()=>{if(A.busy)return;A.busy=true;const n=10,sum=MOVES.map(()=>new Array(AC).fill(0));let i=0;$("train").disabled=true;document.querySelectorAll("#think button").forEach(b=>b.disabled=true);
 const step=()=>{const k=i%4;const x=sample(k);x.forEach((v,j)=>sum[k][j]+=v/n);A.think=k;A.feat=x;A.tgt=POSE[k].slice();
  $("trainNote").textContent=`Practice try ${i+1} of 40: the person thinks "${MOVES[k][0]}", and the AI saves that pattern with its label.`;i++;
  if(i<4*n)setTimeout(step,matchMedia("(prefers-reduced-motion: reduce)").matches?10:110);
  else{A.cent=sum;A.busy=false;document.querySelectorAll("#think button").forEach(b=>b.disabled=false);A.think=-1;$("train").disabled=false;$("train").textContent="Train again";A.tgt=POSE[0].slice();resetStats();
   $("trainNote").textContent="Trained! The AI now knows what each movement's pattern usually looks like. Think a movement below.";}};
 step()});
function think(k){if(A.busy)return;A.think=k;A.t=0;const x=sample(k);A.feat=x;
 if(!A.cent){A.pred=Math.floor(Math.random()*4);A.p=[.25,.25,.25,.25];$("aiSay").innerHTML=`The AI has not been trained, so it guessed <b>${MOVES[A.pred][0]}</b>. Press <b>Train the AI</b> first.`}
 else{const d=A.cent.map(c=>c.reduce((s,v,j)=>s+(v-x[j])**2,0));const e=d.map(v=>Math.exp(-v/(2*noiseOf()**2*1.5)));const z=e.reduce((a,b)=>a+b,0)||1;A.p=e.map(v=>v/z);
  A.pred=A.p.indexOf(Math.max(...A.p));A.tries++;if(A.pred===k)A.ok++;$("aTries").textContent=A.tries;$("aAcc").textContent=Math.round(100*A.ok/A.tries)+"%";
  $("aiSay").innerHTML=A.pred===k?`Correct: you thought <b>${MOVES[k][0]}</b> and the hand did it.`:`Mistake: you thought <b>${MOVES[k][0]}</b>, but the noisy pattern looked more like <b>${MOVES[A.pred][0]}</b>.`}
 A.tgt=POSE[A.pred].slice();showProbs();}
$("think").addEventListener("click",e=>{const b=e.target.closest("button");if(b)think(+b.dataset.k)});
addEventListener("keydown",e=>{if(st.tab!=="ai"||!/^[1-4]$/.test(e.key))return;think(+e.key-1)});
function drawSig(dt){const W=sig.width,H=sig.height,d=A.dpr;sx.drawImage(sig,-2*d,0);sx.fillStyle="#1a070d";sx.fillRect(W-2*d,0,2*d,H);A.t+=dt;
 const cols=["#e8a0ac","#d9a441","#f5ecdc","#c9566b"],rows=4,rh=H/rows,act=A.think>=0;
 for(let c=0;c<rows;c++){const f=act?A.feat[c*2]:0.5,y0=rh*(c+0.5);let y;
  if(A.mode==="eeg"){const amp=(0.18+0.5*f)*rh*0.5;y=y0+amp*Math.sin(A.t*2*Math.PI*(9+c))+gauss()*rh*0.09*(1+0.6*noiseOf()/0.3)}
  else{const rate=act?4+60*f:6;y=y0+gauss()*rh*0.04;if(Math.random()<rate*dt*2)y=y0-rh*0.4}
  if(!A.ly)A.ly=[];const ly=A.ly[c]??y0;sx.strokeStyle=cols[c];sx.lineWidth=1.4*d;sx.beginPath();sx.moveTo(W-3*d,ly);sx.lineTo(W-d,y);sx.stroke();A.ly[c]=y}}
function drawHand(dt){const k=1-Math.exp(-dt*7);for(let i=0;i<5;i++)A.flex[i]+=(A.tgt[i]-A.flex[i])*k;
 const g=hx,W=hand.width/A.dpr,H=hand.height/A.dpr;g.setTransform(A.dpr,0,0,A.dpr,0,0);
 const bg=g.createRadialGradient(W/2,H*0.6,10,W/2,H*0.6,W*0.7);bg.addColorStop(0,"#4a1020");bg.addColorStop(1,"#1a070d");g.fillStyle=bg;g.fillRect(0,0,W,H);
 const s=Math.min(W/190,H/200),cx=W/2,by=H-14;g.save();g.translate(cx,by);g.scale(s,s);
 const metal=g.createLinearGradient(-50,0,50,0);metal.addColorStop(0,"#d8c6a8");metal.addColorStop(0.5,"#fbf5ea");metal.addColorStop(1,"#b89c74");
 g.fillStyle="#5a1a2c";g.fillRect(-26,-30,52,30);/* wrist */
 g.fillStyle=metal;g.beginPath();g.roundRect(-38,-92,76,66,14);g.fill();
 const glow=A.pred>=0?MOVES[A.pred][1]:"#800020";g.fillStyle=glow;g.globalAlpha=0.9;g.beginPath();g.arc(0,-58,7,0,7);g.fill();g.globalAlpha=1;
 const seg=(len,w)=>{g.fillStyle=metal;g.beginPath();g.roundRect(-w/2,-len,w,len,w/2);g.fill();g.fillStyle=glow;g.beginPath();g.arc(0,-2,2.6,0,7);g.fill();g.translate(0,-len+2)};
 const L=[44,58,64,60,48],X=[0,-27,-9,9,27];
 for(let i=1;i<5;i++){const fl=A.flex[i],vis=L[i]*(1-0.72*fl);g.save();g.translate(X[i],-90);g.rotate((i-2.5)*0.13*(1-fl));for(let j=0;j<3;j++)seg(vis/3+2,13-j);g.restore()}
 {const fl=A.flex[0];g.save();g.translate(-34,-48);g.rotate(-1.0+1.45*fl);for(let j=0;j<2;j++)seg(L[0]*(1-0.25*fl)/2+2,14-j);g.restore()}
 g.restore();g.fillStyle="#e6c4cc";g.font="13px 'Source Serif 4', 'Times New Roman', serif";g.fillText(A.pred>=0?"Command: "+MOVES[A.pred][0]:"Waiting for a command",10,18);}
showProbs();

let last=performance.now(),fr=0,intro=matchMedia("(prefers-reduced-motion: reduce)").matches?1:0;
function loop(now){
 const dt=Math.min(0.05,(now-last)/1000);last=now;
 if(cam.auto)cam.tth+=dt*0.18;
 const k=1-Math.exp(-dt*8);cam.th+=(cam.tth-cam.th)*k;cam.ph+=(cam.tph-cam.ph)*k;cam.r+=(cam.tr-cam.r)*k;setCam();
 if(st.tab==="demo"){stepDemo(dt);drawDemo();paint();}
 else if(st.tab==="ai"){drawSig(dt);drawHand(dt);const want=A.think>0?0.9:A.think===0?0.3:0.1;st.act+=(want-st.act)*Math.min(1,dt*3);st.touch=0;paint();}
 else if(st.tab==="explore"&&st.sel>=0&&(fr=(fr+1)%2)===0)paint();
 dust.rotation.y+=dt*0.02;
 if(intro<1){intro=Math.min(1,intro+dt*0.9);const e=1-Math.pow(1-intro,3);root.scale.setScalar(0.7+0.3*e);root.rotation.y=(1-e)*-1.2;}
 if(st.tab==="bci"&&st.dev){const m=markers.find(m=>m.userData.dev===st.dev);if(m)m.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissive.setRGB(0.25+0.25*Math.sin(now/200),0.1,0.15)})}
 markers.forEach(m=>{if(m.userData.dev!==st.dev||st.tab!=="bci")m.traverse(o=>{if(o.material&&o.material.emissive&&m.userData.dev!=="dbs")o.material.emissive.setRGB(0,0,0)})});
 renderer.render(scene,camera);placeLabels();requestAnimationFrame(loop);
}
paint();setCam();$("loading").remove();requestAnimationFrame(loop);
}
