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
function energyCore(tetra){
 // Decorative flow: no claimed energy recovery, timing or measured efficiency.
 ctx.shadowBlur=0;ctx.lineWidth=1;
 for(let i=1;i<4;i++){
  const next=i===3?1:i+1;
  surface([tetra[0],tetra[i],tetra[next]],'rgba(50,205,240,.045)','rgba(90,225,255,.2)');
  for(const t of [.3,.5,.7]){const a=tetra[i].map((v,k)=>v+(tetra[0][k]-v)*t);const b=tetra[next].map((v,k)=>v+(tetra[0][k]-v)*t);line(a,b,'rgba(90,225,255,.18)');}
 }
 const [x,y]=project([0,.78,0]);
 const glow=ctx.createRadialGradient(x,y,2,x,y,45);
 glow.addColorStop(0,'rgba(220,255,255,.95)');glow.addColorStop(.25,'rgba(70,235,255,.65)');glow.addColorStop(1,'rgba(30,180,255,0)');
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,45,0,Math.PI*2);ctx.fill();
 ctx.shadowColor='#91faff';ctx.shadowBlur=16;ctx.fillStyle='#c6ffff';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
 for(let i=1;i<4;i++)for(let n=0;n<3;n++){
  const t=(phase+n/3+i*.1)%1;
  for(const returning of [false,true]){
   const u=returning?1-t:t;
   const p=tetra[i].map((v,k)=>v+(tetra[0][k]-v)*u);
   // Slightly separate return lane for legibility.
   p[0]+=returning?.035:-.035;
   const q=project(p);ctx.fillStyle=returning?'#ffcf78':'#71f4ff';ctx.shadowColor=ctx.fillStyle;
   ctx.beginPath();ctx.arc(...q,3,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.shadowBlur=0;ctx.fillStyle='#bafaff';ctx.textAlign='center';ctx.font='12px monospace';ctx.fillText('QHUB ENERGY CORE / CONCEPT',x,y+60);
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
}
function draw(){ctx.clearRect(0,0,1000,500);ctx.lineWidth=1;ctx.shadowBlur=0;
 for(let i=-5;i<=5;i++){line([i*.5,-.35,-2.5],[i*.5,-.35,2.5],'#174057');line([-2.5,-.35,i*.5],[2.5,-.35,i*.5],'#174057');}
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
 chipTexture();
 const base=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]];
 for(let i=0;i<4;i++){line(base[i],base[(i+1)%4]);line(base[i].map((v,j)=>j===1?v-.22:v),base[(i+1)%4].map((v,j)=>j===1?v-.22:v));line(base[i],base[i].map((v,j)=>j===1?v-.22:v));}
 for(let i=-4;i<=4;i++){const k=i*.18;line([k,0,-1],[k,0,-1.3]);line([k,0,1],[k,0,1.3]);line([-1,0,k],[-1.3,0,k]);line([1,0,k],[1.3,0,k]);}
 const tetra=[[0,1.65,0],[-.85,.35,-.65],[.85,.35,-.65],[0,.35,.85]];
 energyCore(tetra);
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)line(tetra[i],tetra[j],i===0?'#ffd27c':'#6cf2ff');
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
