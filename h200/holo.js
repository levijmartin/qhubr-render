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
  surface([apex,a,b],shade>0?'#101c29':'#07111d','#d5a957');
  // Fine etched circuit bands remain attached to the rotating solid faces.
  for(let row=1;row<19;row++){
   const t=row/19,left=mix(apex,a,t),right=mix(apex,b,t);
   line(left,right,row%3===0?'#8c713f':'#32404a');
   for(let col=0;col<row;col++){
    const u=(col+.25)/row,v=(col+.7)/row;
    const p=mix(left,right,u),q=mix(left,right,v);
    const next=mix(mix(apex,a,Math.min(1,t+.035)),mix(apex,b,Math.min(1,t+.035)),v);
    line(p,q,(row+col)%4===0?'#d3a95d':'#65583e');
    line(q,next,'#897044');
   }
  }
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
 ctx.shadowBlur=0;ctx.fillStyle='#bafaff';ctx.textAlign='center';ctx.font='12px monospace';ctx.fillText('QHUB PYRAMID / CONCEPT',500,407);
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
}
function draw(){ctx.clearRect(0,0,1000,500);ctx.lineWidth=1;ctx.shadowBlur=0;
 for(let i=-5;i<=5;i++){line([i*.5,-.35,-2.5],[i*.5,-.35,2.5],'#174057');line([-2.5,-.35,i*.5],[2.5,-.35,i*.5],'#174057');}
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
 chipTexture();
 const base=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]];
 for(let i=0;i<4;i++){line(base[i],base[(i+1)%4]);line(base[i].map((v,j)=>j===1?v-.22:v),base[(i+1)%4].map((v,j)=>j===1?v-.22:v));line(base[i],base[i].map((v,j)=>j===1?v-.22:v));}
 for(let i=-4;i<=4;i++){const k=i*.18;line([k,0,-1],[k,0,-1.3]);line([k,0,1],[k,0,1.3]);line([-1,0,k],[-1.3,0,k]);line([1,0,k],[1.3,0,k]);}
 const pyramid=[[0,1.35,0],[-.92,.12,-.92],[.92,.12,-.92],[.92,.12,.92],[-.92,.12,.92]];
 energyCore(pyramid);
 ctx.shadowBlur=0;ctx.fillStyle='#b7f5ff';ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText('H200 / CONCEPT',500,435);ctx.font='14px monospace';ctx.fillText('BROWSER SIMULATION · NO HARDWARE CONNECTED',500,462);
}
function update(){try{const values=Object.fromEntries(Object.keys(defaults).map(k=>[k,document.getElementById(k).value.trim()===''?NaN:Number(document.getElementById(k).value)]));const m=energyModel(values);document.getElementById('holo-readout').textContent=values.gpus.toLocaleString()+' assumed GPUs · Baseline facility '+m.baseline.facilityKW.toLocaleString()+' kW · Hypothetical custom silicon '+m.research.facilityKW.toLocaleString()+' kW (not an H200 modification)';}catch{document.getElementById('holo-readout').textContent='Enter valid assumptions below; no scenario result available.';}}
function frame(t){if(!paused&&drag===null&&!document.hidden){const elapsed=Math.max(0,Math.min(t-last,50));angle+=elapsed*.00025;phase=(phase+elapsed*.00022)%1;draw();}last=t;requestAnimationFrame(frame);}
button.onclick=()=>{paused=!paused;label();};
document.getElementById('rotate-left').onclick=()=>{angle-=.2;draw();};document.getElementById('rotate-right').onclick=()=>{angle+=.2;draw();};document.getElementById('view-reset').onclick=()=>{angle=.45;phase=0;paused=reduced.matches;label();draw();};
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.01;drag=e.clientX;draw();}};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
reduced.addEventListener('change',()=>{paused=reduced.matches;label();draw();});
document.getElementById('energy-form').addEventListener('input',update);document.addEventListener('click',e=>{if(e.target.closest('[data-preset],#reset-lab'))queueMicrotask(update);});
label();update();draw();requestAnimationFrame(frame);
