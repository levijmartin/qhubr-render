import {defaults,energyModel} from './lab-core.js';
const canvas=document.getElementById('holo'),ctx=canvas.getContext('2d'),button=document.getElementById('motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let angle=.45,paused=reduced.matches,drag=null,last=0,phase=0;
function label(){button.textContent=paused?'Resume animation':'Pause animation';button.setAttribute('aria-pressed',String(paused));}
function project([x,y,z]){const a=x*Math.cos(angle)-z*Math.sin(angle),b=x*Math.sin(angle)+z*Math.cos(angle);return [500+a*170,325+b*65-y*160];}
function line(a,b,color='#62dcff'){ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(...project(a));ctx.lineTo(...project(b));ctx.stroke();}
// Decorative package detail only, not an actual H200 die layout.
function surface(points,fill,stroke='#4d9bba'){ctx.beginPath();points.forEach((p,i)=>{const q=project(p);i?ctx.lineTo(...q):ctx.moveTo(...q);});ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.stroke();}
function tile(x,z,w,d,fill){surface([[x,.015,z],[x+w,.015,z],[x+w,.015,z+d],[x,.015,z+d]],fill);}
function chipTexture(){
 ctx.shadowBlur=0;ctx.lineWidth=1;
 surface([[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]],'#0b2836','#60dcf5');
 // Fine substrate weave rotates with the package.
 for(let n=-9;n<=9;n++){line([n/10,.006,-.96],[n/10,.006,.96],'#184253');line([-.96,.006,n/10],[.96,.006,n/10],'#184253');}
 tile(-.38,-.38,.76,.76,'#22637b');
 for(let x=0;x<6;x++)for(let z=0;z<6;z++)tile(-.33+x*.11,-.33+z*.11,.075,.075,(x+z)%2?'#39859a':'#1b526e');
 for(const x of [-.82,.56])for(const z of [-.65,-.15,.35]){tile(x,z,.26,.3,'#102f48');for(let n=0;n<4;n++)line([x+.03,.02,z+.04+n*.06],[x+.23,.02,z+.04+n*.06],'#72a6b6');}
 for(let n=0;n<7;n++){const z=-.72+n*.24;line([-.54,.025,z],[-.44,.025,z],'#e8b969');line([.44,.025,z],[.54,.025,z],'#e8b969');}
 for(const x of [-.87,.87])for(const z of [-.87,.87])tile(x-.035,z-.035,.07,.07,'#efc37b');
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
}
// Restore the conceptual H200 package without replacing the new scene styling.
function chipPackage(){
 ctx.save();
 chipTexture();
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
 const base=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]];
 const lower=p=>[p[0],p[1]-.22,p[2]];
 for(let i=0;i<4;i++){
  line(base[i],base[(i+1)%4]);
  line(lower(base[i]),lower(base[(i+1)%4]));
  line(base[i],lower(base[i]));
 }
 for(let i=-4;i<=4;i++){
  const k=i*.18;
  line([k,0,-1],[k,0,-1.3]);line([k,0,1],[k,0,1.3]);
  line([-1,0,k],[-1.3,0,k]);line([1,0,k],[1.3,0,k]);
 }
 ctx.restore();
}
function energyCore(pyramid){
 // Reference-inspired artwork, independent of the numerical tetrahedron checks.
 const apex=pyramid[0], corners=pyramid.slice(1);
 const depth=p=>p[0]*Math.sin(angle)+p[2]*Math.cos(angle);
 const faces=corners.map((a,i)=>({a,b:corners[(i+1)%4]}));
 faces.sort((a,b)=>depth(a.a)+depth(a.b)-depth(b.a)-depth(b.b));
 ctx.shadowBlur=0;ctx.lineWidth=1;
 const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
 for(const {a,b} of faces){
  const shade=(depth(a)+depth(b))/2;
  surface([apex,a,b],shade>0?'#080a0e':'#020305','#d5a957');
  // Face-local material coordinates: details rotate with the silicon, not the screen.
  const at=(u,t)=>mix(mix(apex,a,t),mix(apex,b,t),u);
  const patch=(u,t,w,h,fill,stroke)=>surface([at(u,t),at(u+w,t),at(u+w,t+h),at(u,t+h)],fill,stroke);
  const light=.5+.5*Math.cos(angle+Math.atan2(a[2]+b[2],a[0]+b[0])-.7);
  ctx.lineWidth=.55;
  // Dense lithographic routing lanes, broken into deterministic circuit blocks.
  for(let row=2;row<24;row++){
   const t=row/25, count=Math.max(2,Math.floor(row*.8));
   for(let col=0;col<count;col++){
    const u=(col+.12)/count,w=.72/count,seed=(row*17+col*31)%13;
    const metal='rgba(238,184,75,'+(.38+light*.48)+')';
    patch(u,t,w,.026,seed%3===0?'#101115':'#040609','#514024');
    for(let lane=0;lane<3;lane++){
     const v=u+w*(lane+1)/4;
     line(at(v,t+.029),at(v,t+.038),metal);
     line(at(v,t+.038),at(v+w*.1,t+.038),metal);
    }
    if(seed%3===0){
     // Raised dark package, bright bevel and gold contact fingers.
     patch(u+w*.12,t+.004,w*.72,.017,'#02070d','#68757c');
     line(at(u+w*.12,t+.004),at(u+w*.84,t+.004),'rgba(190,217,227,'+(.18+light*.5)+')');
     for(let pin=0;pin<4;pin++){
      const v=u+w*(.2+pin*.18);
      line(at(v,t),at(v,t+.004),'#d4b478');
      line(at(v,t+.021),at(v,t+.027),'#9c804b');
     }
    }else{
     // Copper serpentine traces and solder-mask channels.
     const v=u+w*.16;
     line(at(v,t+.006),at(v+w*.5,t+.006),metal);
     line(at(v+w*.5,t+.006),at(v+w*.5,t+.019),metal);
     line(at(v+w*.5,t+.019),at(v+w*.15,t+.019),metal);
     patch(u+w*.77,t+.01,w*.12,.008,'#b5bec3','#4a5359');
    }
   }
  }
  // Very fine substrate grain with a stable pattern (no frame-to-frame shimmer).
  ctx.lineWidth=.35;
  for(let i=0;i<110;i++){
   const t=.16+((i*43)%101)/125,u=.04+((i*61)%103)/112;
   line(at(u,t),at(Math.min(.98,u+.009),t+.001),'rgba(173,198,208,.17)');
  }
  // A broad angle-dependent metallic sheen, without an external texture download.
  surface([apex,a,b],'rgba(151,192,215,'+(.015+light*.055)+')','rgba(213,169,87,.4)');

 }
 ctx.shadowColor='#ffd58a';ctx.shadowBlur=9;ctx.lineWidth=1.6;
 for(let i=0;i<4;i++){line(corners[i],corners[(i+1)%4],'#e6b86b');line(apex,corners[i],'#ffdc98');}
 for(let i=0;i<4;i++)for(let n=0;n<3;n++){
  const t=(phase+n/3+i*.1)%1;
  for(const returning of [false,true]){
   const point=mix(corners[i],apex,returning?1-t:t);
   point[0]+=returning?.025:-.025;
   ctx.fillStyle=returning?'#ffcf78':'#71f4ff';
   ctx.beginPath();ctx.arc(...project(point),2,0,Math.PI*2);ctx.fill();
  }
 }
 // Light originates exactly at the apex, rising into concentric halo rings.
 const [x,y]=project(apex),top=22;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const [width,color,blur] of [[48,'rgba(35,145,255,.07)',25],[20,'rgba(68,190,255,.2)',16],[7,'rgba(150,232,255,.65)',12],[2,'#efffff',6]]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.shadowColor='#66d9ff';ctx.shadowBlur=blur;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,top);ctx.stroke();
 }
 ctx.lineWidth=1.3;ctx.strokeStyle='rgba(150,225,255,.65)';ctx.shadowBlur=12;
 for(const radius of [32,55,82]){ctx.beginPath();ctx.ellipse(x,top,radius,radius*.18,0,0,Math.PI*2);ctx.stroke();}
 for(let i=0;i<18;i++){
  const t=(phase+i/18)%1,offset=Math.sin(i*9.7)*14;
  ctx.fillStyle=i%3?'#a6eaff':'#ffffff';ctx.beginPath();ctx.arc(x+offset,y-(y-top)*t,1+i%2,0,Math.PI*2);ctx.fill();
 }
 const glow=ctx.createRadialGradient(x,y,1,x,y,35);
 glow.addColorStop(0,'rgba(255,255,255,1)');glow.addColorStop(.2,'rgba(160,235,255,.85)');glow.addColorStop(1,'rgba(30,150,255,0)');
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,35,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.shadowBlur=0;ctx.fillStyle='#bafaff';ctx.textAlign='center';
 const scale=Math.min(1,Math.max(.65,(canvas.clientWidth||1000)/1000));
 ctx.font=(12*scale).toFixed(1)+'px monospace';ctx.fillText('QHUB PYRAMID / CONCEPT',500,407);
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
}
// Procedural floor reflections and mist are decorative, not a physical simulation.
function circuitFloor(){
 ctx.save();ctx.beginPath();ctx.rect(0,275,1000,225);ctx.clip();
 ctx.shadowBlur=0;ctx.lineWidth=.7;
 surface([[-4,-.04,-4],[4,-.04,-4],[4,-.04,4],[-4,-.04,4]],'#020407','#101b25');
 for(let i=-18;i<=18;i++){
  const k=i*.18;
  line([k,-.03,-3.3],[k,-.03,3.3],'#10202b');
  line([-3.3,-.03,k],[3.3,-.03,k],'#101a24');
  for(let j=-8;j<=8;j++){
   if((i+j)%3)continue;
   const z=j*.37;
   line([k,-.02,z],[k+.11,-.02,z],'#77603b');
   line([k+.11,-.02,z],[k+.11,-.02,z+.15],'#334657');
  }
 }
 // Broken amber and cyan streaks suggest a polished, imperfect circuit floor.
 for(let i=0;i<80;i++){
  const x=275+(i*83)%450,y=336+(i*19)%100;
  ctx.strokeStyle=i%4?'rgba(218,158,60,.18)':'rgba(91,204,255,.28)';
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3+(i%5),y+8+(i%13));ctx.stroke();
 }
 ctx.save();ctx.translate(500,352);ctx.scale(1,.25);
 const reflection=ctx.createRadialGradient(0,0,1,0,0,180);
 reflection.addColorStop(0,'rgba(140,221,255,.25)');reflection.addColorStop(.25,'rgba(45,128,199,.13)');reflection.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=reflection;ctx.fillRect(-180,-180,360,360);ctx.restore();ctx.restore();
}
function blueMist(){
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<7;i++){
  const x=270+i*76+Math.sin(phase*Math.PI*2+i)*8,y=318+Math.sin(i*2)*15;
  ctx.save();ctx.translate(x,y);ctx.scale(1,.38);
  const fog=ctx.createRadialGradient(0,0,2,0,0,105);
  fog.addColorStop(0,'rgba(32,126,203,.13)');fog.addColorStop(.45,'rgba(12,64,119,.08)');fog.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=fog;ctx.fillRect(-105,-105,210,210);ctx.restore();
 }
 ctx.restore();
}
function draw(){
 ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;ctx.fillStyle='#000000';ctx.fillRect(0,0,1000,500);
 circuitFloor();blueMist();
 const pyramid=[[0,1.35,0],[-.92,.12,-.92],[.92,.12,-.92],[.92,.12,.92],[-.92,.12,.92]];
 // A dark reflected silhouette anchors the pyramid to its polished floor.
 ctx.save();ctx.translate(0,536.25);ctx.scale(1,-.65);ctx.globalAlpha=.12;
 surface([pyramid[0],pyramid[1],pyramid[2]],'#0a1721','#b88637');
 surface([pyramid[0],pyramid[2],pyramid[3]],'#0a1721','#b88637');ctx.restore();
 // Package overlays floor/reflection; pyramid overlays the package surface.
 chipPackage();
 energyCore(pyramid);
 const corners=pyramid.slice(1);
 ctx.shadowColor='#ffad32';ctx.shadowBlur=16;ctx.lineWidth=3;
 for(let i=0;i<4;i++)line(corners[i],corners[(i+1)%4],'#ffc15b');
 ctx.lineWidth=1;ctx.shadowBlur=8;
 for(let i=0;i<4;i++)for(let n=0;n<24;n++){
  const a=corners[i],b=corners[(i+1)%4],t=n/24;
  const p=a.map((v,k)=>v+(b[k]-v)*t);
  line(p,[p[0],p[1]-.035,p[2]],'#ffe0a0');
 }
 blueMist();
 ctx.shadowBlur=0;ctx.fillStyle='#b7f5ff';ctx.textAlign='center';
 const labelScale=Math.min(1,Math.max(.55,(canvas.clientWidth||1000)/1000));
 ctx.font='bold '+(22*labelScale).toFixed(1)+'px monospace';ctx.fillText('H200 / CONCEPT',500,435);
 ctx.font=(14*labelScale).toFixed(1)+'px monospace';ctx.fillText('BROWSER SIMULATION · NO HARDWARE CONNECTED',500,462);
}
function update(){try{const values=Object.fromEntries(Object.keys(defaults).map(k=>[k,document.getElementById(k).value.trim()===''?NaN:Number(document.getElementById(k).value)]));const m=energyModel(values);document.getElementById('holo-readout').textContent=values.gpus.toLocaleString()+' assumed GPUs · Baseline facility '+m.baseline.facilityKW.toLocaleString()+' kW · Hypothetical custom silicon '+m.research.facilityKW.toLocaleString()+' kW (not an H200 modification)';}catch{document.getElementById('holo-readout').textContent='Enter valid assumptions below; no scenario result available.';}}
function frame(t){if(!paused&&drag===null&&!document.hidden){const elapsed=Math.max(0,Math.min(t-last,50));angle+=elapsed*.00025;phase=(phase+elapsed*.00022)%1;draw();}last=t;requestAnimationFrame(frame);}
button.onclick=()=>{paused=!paused;label();};
document.getElementById('rotate-left').onclick=()=>{angle-=.2;draw();};document.getElementById('rotate-right').onclick=()=>{angle+=.2;draw();};document.getElementById('view-reset').onclick=()=>{angle=.45;phase=0;paused=reduced.matches;label();draw();};
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.01;drag=e.clientX;draw();}};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
reduced.addEventListener('change',()=>{paused=reduced.matches;label();draw();});
document.getElementById('energy-form').addEventListener('input',update);document.addEventListener('click',e=>{if(e.target.closest('[data-preset],#reset-lab'))queueMicrotask(update);});
label();update();draw();requestAnimationFrame(frame);
