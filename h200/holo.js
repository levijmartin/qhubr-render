import {defaults,energyModel} from './lab-core.js';
const canvas=document.getElementById('holo'),ctx=canvas.getContext('2d'),button=document.getElementById('motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let angle=.45,paused=reduced.matches,drag=null,last=0;
function label(){button.textContent=paused?'Resume rotation':'Pause rotation';button.setAttribute('aria-pressed',String(paused));}
function project([x,y,z]){const a=x*Math.cos(angle)-z*Math.sin(angle),b=x*Math.sin(angle)+z*Math.cos(angle);return [500+a*170,325+b*65-y*160];}
function line(a,b,color='#62dcff'){ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(...project(a));ctx.lineTo(...project(b));ctx.stroke();}
function draw(){ctx.clearRect(0,0,1000,500);ctx.lineWidth=1;ctx.shadowBlur=0;
 for(let i=-5;i<=5;i++){line([i*.5,-.35,-2.5],[i*.5,-.35,2.5],'#174057');line([-2.5,-.35,i*.5],[2.5,-.35,i*.5],'#174057');}
 ctx.shadowColor='#44ccff';ctx.shadowBlur=12;ctx.lineWidth=2;
 const base=[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]];
 for(let i=0;i<4;i++){line(base[i],base[(i+1)%4]);line(base[i].map((v,j)=>j===1?v-.22:v),base[(i+1)%4].map((v,j)=>j===1?v-.22:v));line(base[i],base[i].map((v,j)=>j===1?v-.22:v));}
 for(let i=-4;i<=4;i++){const k=i*.18;line([k,0,-1],[k,0,-1.3]);line([k,0,1],[k,0,1.3]);line([-1,0,k],[-1.3,0,k]);line([1,0,k],[1.3,0,k]);}
 const tetra=[[0,1.65,0],[-.85,.35,-.65],[.85,.35,-.65],[0,.35,.85]];
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)line(tetra[i],tetra[j],i===0?'#ffd27c':'#6cf2ff');
 ctx.shadowBlur=0;ctx.fillStyle='#b7f5ff';ctx.textAlign='center';ctx.font='bold 22px monospace';ctx.fillText('H200 / CONCEPT',500,435);ctx.font='14px monospace';ctx.fillText('BROWSER SIMULATION · NO HARDWARE CONNECTED',500,462);
}
function update(){try{const values=Object.fromEntries(Object.keys(defaults).map(k=>[k,document.getElementById(k).value.trim()===''?NaN:Number(document.getElementById(k).value)]));const m=energyModel(values);document.getElementById('holo-readout').textContent=values.gpus.toLocaleString()+' assumed GPUs · Baseline facility '+m.baseline.facilityKW.toLocaleString()+' kW · Hypothetical custom silicon '+m.research.facilityKW.toLocaleString()+' kW (not an H200 modification)';}catch{document.getElementById('holo-readout').textContent='Enter valid assumptions below; no scenario result available.';}}
function frame(t){if(!paused&&drag===null&&!document.hidden){angle+=Math.min(t-last,50)*.00025;draw();}last=t;requestAnimationFrame(frame);}
button.onclick=()=>{paused=!paused;label();};
document.getElementById('rotate-left').onclick=()=>{angle-=.2;draw();};document.getElementById('rotate-right').onclick=()=>{angle+=.2;draw();};document.getElementById('view-reset').onclick=()=>{angle=.45;paused=reduced.matches;label();draw();};
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.01;drag=e.clientX;draw();}};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
reduced.addEventListener('change',()=>{paused=reduced.matches;label();draw();});
document.getElementById('energy-form').addEventListener('input',update);document.addEventListener('click',e=>{if(e.target.closest('[data-preset],#reset-lab'))queueMicrotask(update);});
label();update();draw();requestAnimationFrame(frame);
