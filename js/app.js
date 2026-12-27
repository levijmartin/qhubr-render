{
const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const C={ice:'143,220,255',Safe:'98,230,160',Hold:'255,189,89',Undecided:'185,162,255'};
const V={Safe:'--safe',Hold:'--hold',Undecided:'--und'};
const S={m:0,a:.9,r0:8,tilt:35,speed:.88,dt:.05,steps:2000,tol:-3,meth:0,x:.15,y:.1,z:.1,u:.03,kw:4,load:60};let R,verdict,B,G,dep,P,L=null;const hist=[];
const M=['Black hole orbit','Energy check','Shape gate','GPU power','WarpVM'],MT=['verlet','rk4','ruth'];
const num=v=>!isFinite(v)?'too large':v!==0&&(Math.abs(v)<1e-3||Math.abs(v)>=1e4)?v.toExponential(2).replace('e','×10^').replace('^+','^').replace(/\^(-?\d+)/,(_,d)=>[...d].map(c=>'⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')):v.toFixed(4);
const slider=(k,t,a,b,s)=>`<label for="f-${k}">${t}<output id="o-${k}"></output><input id="f-${k}" data-k="${k}" type="range" min="${a}" max="${b}" step="${s}" value="${S[k]}"></label>`;
const rows=a=>'<dl>'+a.map(([t,i])=>`<div><dt>${t}</dt><dd id="${i}"></dd></div>`).join('')+'</dl>',big='<div class="big" id="ver"></div><p id="why"></p>';
const panels=[
 ()=>`<h2>${M[0]}</h2>${big}${slider('a','Black hole spin',0,.99,.01)}${slider('r0','Starting distance',4,20,.1)}${slider('speed','Launch speed',.7,1.5,.01)}${slider('tilt','Orbit tilt',0,80,1)}${rows([['Closest approach','r0'],['Last safe circular orbit','r1'],['Event horizon','r2']])}`,
 ()=>`<h2>${M[1]}</h2>${big}<label for="f-meth">Integrator<select id="f-meth" data-k="meth">${['Velocity Verlet','Runge–Kutta 4','Forest–Ruth'].map((t,i)=>`<option value="${i}"${S.meth===i?' selected':''}>${t}</option>`).join('')}</select></label>${slider('dt','Time step',.01,2.1,.01)}${slider('steps','Steps',50,5000,50)}${slider('tol','Allowed drift',-8,-1,.5)}${rows([['Starting energy','r0'],['Largest error','r1']])}`,
 ()=>`<h2>${M[2]}</h2>${big}${slider('x','Left to right',-1,1,.01)}${slider('y','Down to up',-1,1,.01)}${slider('z','Front to back',-1,1,.01)}${slider('u','Measurement uncertainty',0,.2,.01)}`,
 ()=>`<h2>${M[3]}</h2>${big}${slider('kw','Power supply',1,8,.1)}${slider('load','Workload',20,95,1)}${rows([['Power in use','r0'],['Usable supply (10% held back)','r1'],['Average limit per GPU','r2']])}<p>These eight GPUs are simulated.</p>`,
 ()=>`<h2>${M[4]}</h2><div class="big" style="--c:var(--und)">Concept</div><p>Space contracts ahead of the bubble and expands behind it. The sheet shows that expansion for an idealized warp metric.</p><p>This is a drawing of the idea. The simulator has not been built.</p>`];
const put=(i,t)=>{const e=$(i);if(e)e.textContent=t};
const say=(t,c,w)=>{put('ver',t);$('ver').style.setProperty('--c',`var(${c})`);put('why',w)};
function calc(k){if(!k||['a','r0','tilt','speed'].includes(k))B=Engine.kerr(S.a,S.r0,S.tilt*Math.PI/180,S.speed);
  if(!k||['dt','steps','meth','tol'].includes(k)){R=Engine.run(S.steps,S.dt,MT[S.meth]);verdict=Engine.verdict(R,10**S.tol)}
  dep=Engine.depth([S.x,S.y,S.z]);G=Engine.gate(dep,S.u);P=Engine.power(S.kw*900,S.load/100);gt=utc()}
const kw=v=>(v/1000).toFixed(2)+' kW';
function show(){for(const[k,f]of Object.entries({a:v=>v.toFixed(2),r0:v=>v.toFixed(1)+' M',tilt:v=>v+'°',speed:v=>Math.round(v*100)+'% of circular',dt:v=>v.toFixed(2),steps:v=>v.toLocaleString('en-US'),tol:v=>num(10**v),x:v=>v.toFixed(2),y:v=>v.toFixed(2),z:v=>v.toFixed(2),u:v=>'±'+v.toFixed(2),kw:v=>v.toFixed(1)+' kW',load:v=>v+'%'}))put('o-'+k,f(S[k]));
  if(S.m===0){const o=B.out;say(o,o==='Stable orbit'?'--safe':'--hold',o==='Stable orbit'?`It stays between ${B.lo.toFixed(1)} and ${B.hi.toFixed(1)} M from the center.`:o==='Falls in'?'It crosses the event horizon and cannot return.':'It is moving fast enough to leave for good.');put('r0',o==='Falls in'?'Falls in':B.lo.toFixed(2)+' M');put('r1',Engine.isco(S.a).toFixed(2)+' M');put('r2',B.rh.toFixed(2)+' M')}
  if(S.m===1){say(verdict,V[verdict],verdict==='Undecided'?'The run is shorter than one full cycle, so there is not enough evidence yet.':!isFinite(R.rel)?'The simulation blew up. Use a smaller time step.':`Energy drifted by ${num(R.rel*100)}%, ${verdict==='Safe'?'within':'more than'} the allowed amount.`);put('r0',num(R.E0));put('r1',num(R.max))}
  if(S.m===2)say(G,V[G],G==='Safe'?`The point is inside, ${dep.toFixed(3)} from the nearest wall.`:G==='Hold'?`The point is outside, ${(-dep).toFixed(3)} past the wall.`:'The point is too close to a wall to call, given the uncertainty.');
  if(S.m===3){const over=P.draw>P.budget*1.02,cap=P.lim.every(l=>l>699.5);say(over?'Over budget':'Within budget',over?'--hold':'--safe',over?'Every GPU is at its 250 W floor and still needs more than the supply.':cap?'Every GPU is at its 700 W ceiling, with supply to spare.':'The controller raised or lowered the limits until use matched supply.');put('r0',kw(P.draw));put('r1',kw(P.budget));put('r2',Math.round(P.lim.reduce((s,v)=>s+v,0)/8)+' W')}
  chart();over()}
function pick(m){S.m=m;$('panel').innerHTML=panels[m]();document.querySelector('.run').hidden=m===2||m===4;document.querySelectorAll('#tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===m));show();if(still)draw(0)}
function chart(m=S.m,id='chart',ti='ct',de='say'){const s=$(id),w=s.clientWidth;if(!w)return;let e,t,d,end,fmt=num,ref,rl;
  if(m===0){e=B.rs;t='Distance from the black hole';d=`The path covers ${Math.abs(B.turns).toFixed(1)} turns. Distances are in M, the black hole's mass expressed as a length.`;end='End';fmt=v=>v.toFixed(1);ref=B.rh;rl='Event horizon'}
  else if(m===1){e=R.err;t='Energy error, step by step';d=isFinite(R.max)?`Largest error ${num(R.max)} on a starting energy of ${num(R.E0)}.`:'Energy grew past the largest number a browser can hold.';end=S.steps.toLocaleString('en-US')+' steps'}
  else if(m===3){e=P.hist.map(v=>v/1000);t='Power use settling toward supply';d='Each cycle, the controller nudges all eight GPU limits up or down.';end='300 cycles';fmt=v=>v.toFixed(2);ref=P.budget/1000;rl='Usable supply'}else return;
  put(ti,t);put(de,d);const h=s.clientHeight||300,l=84,b=34;let lo=ref??Infinity,hi=ref??-Infinity;for(const x of e)if(isFinite(x)){lo=Math.min(lo,x);hi=Math.max(hi,x)}
  if(hi-lo<1e-14){hi+=1e-14;lo-=1e-14}const y=v=>22+(hi-v)/(hi-lo)*(h-b-34),x=i=>l+i/(e.length-1)*(w-l-14),N=Math.max(1,Math.ceil(e.length/(w*2)));
  let p='';for(let i=0;i<e.length;i+=N)if(isFinite(e[i]))p+=(p?'L':'M')+x(i).toFixed(1)+' '+y(e[i]).toFixed(1);
  s.innerHTML=[hi,(hi+lo)/2,lo].map(v=>`<path d="M${l} ${y(v)}H${w-14}" stroke="#24405c"/><text x="${l-10}" y="${y(v)+5}" text-anchor="end">${Math.abs(v)<(hi-lo)*1e-6?'0':fmt(v)}</text>`).join('')+(ref===undefined?'':`<path d="M${l} ${y(ref)}H${w-14}" stroke="#ffbd59" stroke-dasharray="5 5"/><text x="${w-14}" y="${y(ref)-7}" text-anchor="end" style="fill:#ffbd59">${rl}</text>`)+`<path d="${p}" fill="none" stroke="#8fdcff" stroke-width="1.8"/><text x="${l}" y="${h-6}">Start</text><text x="${w-14}" y="${h-6}" text-anchor="end">${end}</text>`;ensureChartNote(s)}
function ensureChartNote(s){const next=s.nextElementSibling;if(next&&next.classList.contains('chart-note'))return next;const p=document.createElement('p');p.className='chart-note';p.textContent='Rotate to landscape or use a wider screen for full chart detail.';s.insertAdjacentElement('afterend',p);return p}

const ring2=(id,parts)=>$(id).innerHTML=parts.map(([from,len,col,bg])=>`<circle cx="100" cy="100" r="90" pathLength="100" stroke-width="10" stroke="${bg}" stroke-linecap="butt" stroke-dasharray="${parts.length>1?23.6:100} 100" transform="rotate(${from*3.6-90} 100 100)"/><circle cx="100" cy="100" r="90" pathLength="100" stroke-width="10" stroke="${col}" ${parts.length>1?'stroke-linecap="butt"':''} stroke-dasharray="${Math.max(.01,len)} 100" transform="rotate(${from*3.6-90} 100 100)"/>`).join('');
function spark(id,e){const s=$(id),w=s.clientWidth;if(!w)return;const v=e.filter(isFinite);if(!v.length){s.innerHTML='';return}const lo=Math.min(...v),hi=Math.max(...v),span=Math.max(1,v.length-1),X=i=>(i/span*w).toFixed(1),Y=val=>(52-(hi>lo?(val-lo)/(hi-lo):.5)*46).toFixed(1),pts=[];if(v.length<=w){for(let i=0;i<v.length;i++)pts.push([i,v[i]])}else{const buckets=Math.max(1,Math.floor(w/2));for(let b=0;b<buckets;b++){const a=Math.floor(b*v.length/buckets),z=Math.max(a+1,Math.floor((b+1)*v.length/buckets));let minI=a,maxI=a;for(let i=a+1;i<z;i++){if(v[i]<v[minI])minI=i;if(v[i]>v[maxI])maxI=i}if(minI<=maxI){pts.push([minI,v[minI]]);if(maxI!==minI)pts.push([maxI,v[maxI]])}else{pts.push([maxI,v[maxI]]);pts.push([minI,v[minI]])}}if(pts[pts.length-1][0]!==v.length-1)pts.push([v.length-1,v[v.length-1]])}const p=pts.map(([i,val],k)=>(k?'L':'M')+X(i)+' '+Y(val)).join('');s.innerHTML=`<path d="${p}"/>`}
let gt='';const utc=(s)=>new Date().toLocaleTimeString('en-GB',{timeZone:'UTC',hour:'2-digit',minute:'2-digit',...(s?{second:'2-digit'}:{})})+' UTC';
function alerts(){const a=[];
  if(verdict!=='Safe')a.push([verdict==='Hold'?'--hold':'--und','Energy check: '+verdict,verdict==='Hold'?'Energy drifted more than the allowed amount.':'The run is too short to judge.',1]);
  if(G!=='Safe')a.push([V[G],'Gate: '+G,G==='Hold'?'The test point is outside the shape.':'The test point is too close to a wall to call.',1]);
  if(P.draw>P.budget*1.02)a.push(['--hold','GPU power: over budget','The simulated GPUs need more power than the supply allows.',1]);
  if(B.out!=='Stable orbit')a.push(['--hold','Black hole orbit: '+B.out.toLowerCase(),'The current launch settings do not give a stable orbit.',1]);
  if(!L)a.push(['--ice','GPU data is simulated','No H200 hardware is connected to this site.',0]);else if(L.old)a.push(['--hold','H200 data is out of date','The last reading is more than two minutes old. Check that the collector is running.',1]);a.push(['--ice','WarpVM is a concept','The hologram is a drawing. Its simulator has not been built.',0]);return a}
function over(){const pc=isFinite(R.rel)?Math.max(0,100*(1-R.rel)):0,al=alerts(),w=al.filter(x=>x[3]).length;
  $('ev').innerHTML=(pc>=99.995&&pc<100?'>99.99':pc.toFixed(2))+'<s>%</s>';ring2('ge',[[0,pc,'#5fe59b','#143b34']]);spark('se',R.err);put('ef',isFinite(R.rel)?'Peak '+num(R.max):'Run blew up');
  const p=[S.x,S.y,S.z],cs=['#7b52ee','#5a46c8','#2f8fd0','#38c6f4'];ring2('gk',Engine.tetra.map((v,i)=>[i*25,Math.max(0,Math.min(1,(1/3+dot3(v,p))/(2/3)))*23.6,cs[i],'#15233f']));
  $('kv').parentElement.parentElement.style.setProperty('--c',`var(${V[G]})`);put('kv',G==='Safe'?'Inside gate':G==='Hold'?'Outside gate':'Too close to call');put('kw',G==='Hold'?`${(-dep).toFixed(3)} past the nearest wall`:`${Math.abs(dep).toFixed(3)} from the nearest wall`);put('kt','Last check: '+gt);
  $('mk').setAttribute('d',G==='Safe'?'M37 51l9 9 18-20':G==='Hold'?'M39 39l22 22M61 39L39 61':'M36 50h28');
  const u=L?L.util:S.load;$('uv').innerHTML=u===null?'N/A':Math.round(u)+'<s>%</s>';ring2('gu',[[0,u??0,'#33c8fb','#17354d']]);spark('su',L?(hist.length>1?hist:[u??0,u??0]):P.hist);put('uf',L?(L.power===null?'Not reported':kw(L.power)):kw(P.draw));
  put('un',L?`${L.n} ${L.kind} GPU${L.n===1?'':'s'}${L.old?', out of date':''}`:'8 simulated GPUs');put('ug',L?(L.old?'Out of date.':'Live card, simulated lab.'):'Simulated.');put('ut',L?`The Overview card reads ${L.n} ${L.kind} GPU${L.n===1?'':'s'}. The lab still runs the power controller on eight simulated GPUs.`:'Runs the power controller on eight virtual H200 GPUs. No real hardware is connected.');
  const cnt=$('cnt');if(cnt){cnt.textContent=w?String(w):'';cnt.hidden=w===0}put('stat',w?'Attention':'Operational');$('stat').style.setProperty('--c',w?'var(--hold)':'var(--safe)');
  $('al').innerHTML=al.map(x=>`<li style="--c:var(${x[0]})"><b>${x[1]}</b><p>${x[2]}</p></li>`).join('');for(const m of[0,1,3])chart(m,'c'+m,'t'+m,'d'+m)}
// Reads data/h200.json, written by python/h200_collector.py. Without it, the card stays on simulated data.
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
async function live(){let ok=false;try{const r=await fetch('data/h200.json',{cache:'no-store'});if(r.ok){const d=await r.json(),g=Array.isArray(d.gpus)?d.gpus:[],n=k=>g.map(x=>x[k]).filter(v=>typeof v==='number'&&isFinite(v)),pw=n('power_w');
  if(g.length){ok=true;const util=mean(n('utilization_pct'));L={n:g.length,kind:d.source==='virtual'?'virtual':'real',util:util===null?null:Math.max(0,Math.min(100,util)),power:pw.length?pw.reduce((s,v)=>s+v,0):null,old:!(Date.now()-Date.parse(d.updated)<120000)};if(L.util!==null&&!L.old){hist.push(L.util);if(hist.length>60)hist.shift()}over()}}}catch(e){}
  if(!ok&&L){L.old=true;over()}if(ok||L)setTimeout(live,5000)}
function route(){let v=location.hash.slice(1);if(!document.querySelector(`[data-view="${CSS.escape(v)}"]`))v='overview';document.body.dataset.v=v;document.querySelectorAll('[data-view]').forEach(e=>e.hidden=e.dataset.view!==v);document.querySelectorAll('#bar a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));scrollTo(0,0);over();chart()}
function tick(){put('ck',utc(1));put('cd',new Date().toLocaleDateString('en-US',{timeZone:'UTC',month:innerWidth<=640?'short':'long',day:'numeric',year:'numeric'}))}
function sky(){const c=$('sky'),x=c.getContext('2d'),w=c.width=Math.min(1600,innerWidth),h=c.height=Math.round(w*innerHeight/innerWidth),lin=(y0,y1,...s)=>{const f=x.createLinearGradient(0,y0,0,y1);s.forEach(([o,k])=>f.addColorStop(o,k));return f};
  x.fillStyle=lin(0,h,[0,'#030713'],[.5,'#0a2440'],[.75,'#16475c'],[1,'#030811']);x.fillRect(0,0,w,h);let r=11;const rnd=()=>(r=r*16807%2147483647)/2147483647;
  for(let i=0;i<260;i++){x.fillStyle=`rgba(215,232,255,${.1+rnd()*.6})`;const s=rnd()<.1?2:1;x.fillRect(rnd()*w,rnd()*h*.6,s,s)}
  x.globalCompositeOperation='lighter';const wide=Math.max(w,700);
  for(const[b,k,am]of[[.70,1,.8],[.50,1.6,.42]])for(let i=0;i<w;i+=2){const u=i/wide,y=h*(b-.42*u+.075*Math.sin(u*7*k+1)+.03*Math.sin(u*19*k)),n=.5+.5*Math.sin(u*43*k+2*Math.sin(u*11)),e=Math.exp(-(((u-.5)/.36)**2)),a=am*e*(.3+.7*n),l=h*(.16+.17*n);x.fillStyle=lin(y-l,y+h*.045,[0,'rgba(110,60,220,0)'],[.4,`rgba(112,72,215,${a*.6})`],[.82,`rgba(56,225,160,${a})`],[1,'rgba(40,200,150,0)']);x.fillRect(i,y-l,2,l+h*.045)}
  x.globalCompositeOperation='source-over';const ridge=(base,amp,sd,col,pk)=>{r=sd;let p=[0,0];for(let k=0;k<8;k++){const q=[];for(let i=0;i<p.length-1;i++)q.push(p[i],(p[i]+p[i+1])/2+(rnd()-.5)*amp*h/1.85**k);q.push(p[p.length-1]);p=q}
    const Y=i=>{const u=i/(p.length-1);return h*base+p[i]-(pk?h*pk[1]*Math.max(0,1-Math.abs(u-pk[0])/pk[2])**1.25:0)};x.beginPath();x.moveTo(0,h);p.forEach((_,i)=>x.lineTo(i/(p.length-1)*w,Y(i)));x.lineTo(w,h);x.fillStyle=col;x.fill();x.strokeStyle='rgba(150,205,230,.13)';x.lineWidth=1;x.stroke()};
  ridge(.72,.2,5,lin(h*.5,h,[0,'#11304a'],[1,'#06111f']),[.12,.1,.2]);ridge(.8,.16,23,lin(h*.45,h,[0,'#0b2136'],[1,'#030a14']),[.67,.3,.2]);ridge(.92,.14,41,'#030913')}

// Hologram desk
const cv=$('stage'),g=cv.getContext('2d');let W,H,U,yaw=.6,tilt=.42,slots=[],stars=[];
const proj=([x,y,z])=>{const c=Math.cos(tilt),s=Math.sin(tilt),Y=y*c-z*s,Z=y*s+z*c,k=6/(6+Z);return[W/2+x*U*k,H*.52-Y*U*k,k]};
function line(p,c,a=1,w=1.2){g.beginPath();p.forEach((q,i)=>{const r=proj(q);i?g.lineTo(r[0],r[1]):g.moveTo(r[0],r[1])});g.strokeStyle=`rgba(${c},${a*.16})`;g.lineWidth=w*5;g.stroke();g.strokeStyle=`rgba(${c},${a})`;g.lineWidth=w;g.stroke()}
function dot(p,c,r){const q=proj(p),R=r*5,f=g.createRadialGradient(q[0],q[1],0,q[0],q[1],R);f.addColorStop(0,'#fff');f.addColorStop(.18,`rgba(${c},1)`);f.addColorStop(1,`rgba(${c},0)`);g.fillStyle=f;g.beginPath();g.arc(q[0],q[1],R,0,7);g.fill()}
const ring=(r,y,n=72,cx=0,cz=0)=>Array.from({length:n+1},(_,i)=>[cx+r*Math.cos(i/n*2*Math.PI),y,cz+r*Math.sin(i/n*2*Math.PI)]);
function sheet(T,f,c,n=20){for(let i=0;i<=n;i++){const a=[],b=[];for(let j=0;j<=n;j++){const u=i/n*2-1,v=j/n*2-1;a.push(T(u,f(u,v),v));b.push(T(v,f(v,u),u))}line(a,c,.42,.8);line(b,c,.42,.8)}}
const depthZ=p=>p[1]*Math.sin(tilt)+p[2]*Math.cos(tilt);
const holo=[
 (T,t,big)=>{const s=.98/Math.max(Math.min(B.hi,40),3),O=T(0,0,0),z0=depthZ(O),N=Math.min(B.path.length,big?3000:900),st=big?2:4,pts=[];
   for(let i=0;i<N;i+=st){const v=B.path[i];if(Math.hypot(...v)>42)break;pts.push(T(v[0]*s,v[1]*s,v[2]*s))}
   const n=pts.length,k=still?n-1:(t*(big?70:30)|0)%Math.max(1,n);
   const part=f=>{let run=[],old=null;const end=()=>{if(run.length>1)line(run,C.ice,old?1:.34,old?2:1);run=run.slice(-1)};pts.forEach((p,i)=>{const front=depthZ(p)<z0,hot=i<=k&&i>k-(big?110:40);if(front!==f){end();run=[];old=null;return}if(old!==null&&hot!==old){run.push(p);end()}else run.push(p);old=hot});end()};
   part(false);const c=proj(O),e=proj(T(1,0,0)),m=Math.hypot(...T(1,0,0).map((v,i)=>v-O[i])),r=B.rh*s*m*U*c[2];
   const gl=g.createRadialGradient(c[0],c[1],r*.9,c[0],c[1],r*2.1);gl.addColorStop(0,`rgba(${C.Hold},.75)`);gl.addColorStop(1,`rgba(${C.Hold},0)`);g.fillStyle=gl;g.beginPath();g.arc(c[0],c[1],r*2.1,0,7);g.fill();
   g.globalCompositeOperation='source-over';g.fillStyle='#000';g.beginPath();g.arc(c[0],c[1],r,0,7);g.fill();g.globalCompositeOperation='lighter';
   part(true);if(pts[k]&&(depthZ(pts[k])<z0||Math.hypot(proj(pts[k])[0]-c[0],proj(pts[k])[1]-c[1])>r))dot(pts[k],C.ice,big?5:3)},
 (T,t,big)=>{const q=[],n=Math.min(R.path.length,big?1400:400);for(let i=0;i<n;i++){const v=R.path[i];if(!(Math.hypot(...v)<4))break;q.push(T(v[0]*.95,v[1]*.95,v[2]*.95))}const c=C[verdict];
   for(const a of[[1,0,0],[0,1,0],[0,0,1]])line([T(...a.map(v=>-v)),T(...a)],C.ice,.22,.8);line(q,c,.95,big?1.6:1.1);dot(q[(t/Math.max(.01,S.dt)|0)%Math.max(1,q.length)]||T(0,0,0),c,big?5:3)},
 (T,t,big)=>{const c=C[G],v=Engine.tetra,O=[S.x,S.y,S.z];v.forEach((a,i)=>v.slice(i+1).forEach(b=>line([T(...a),T(...b)],C.ice,.9,big?1.6:1.1)));v.forEach(a=>dot(T(...a),C.ice,big?3:2));
   let w=v[0],m=9;for(const a of v){const d=1/3+dot3(a,O);if(d<m){m=d;w=a}}line([T(...O),T(...O.map((x,i)=>x-w[i]*m))],c,.95,1.4);dot(T(...O),c,big?6:4)},
 (T,t,big)=>{P.lim.forEach((l,i)=>{const x=(i%4-1.5)*.5,z=(i>3?1:-1)*.36,w=.15,box=(h,c,a)=>{const k=[[x-w,z-w],[x+w,z-w],[x+w,z+w],[x-w,z+w],[x-w,z-w]];line(k.map(q=>T(q[0],-.7,q[1])),c,a,.9);line(k.map(q=>T(q[0],-.7+h,q[1])),c,a,1.2);k.slice(1).forEach(q=>line([T(q[0],-.7,q[1]),T(q[0],-.7+h,q[1])],c,a,.9))};
   box(l/700*1.5,C.ice,.4);box(P.g[i]/700*1.5,P.draw>P.budget*1.02?C.Hold:C.Safe,.95)})},
 (T,t,big)=>{const s=7,r0=.5,f=(x,z)=>{const r=Math.hypot(x,z)||1e-6,d=1/Math.cosh(s*(r-r0))**2;return-.55*x/r*d};
   sheet(T,(a,b)=>f(a,b),C.Undecided,big?26:12);for(let i=0;i<3;i++){const a=i*Math.PI/3;line(Array.from({length:41},(_,k)=>{const h=k/40*2*Math.PI;return T(.42*Math.cos(h)*Math.cos(a),.42*Math.sin(h),.42*Math.cos(h)*Math.sin(a))}),C.ice,.6,1)}line(Array.from({length:41},(_,k)=>T(.42*Math.cos(k/20*Math.PI),0,.42*Math.sin(k/20*Math.PI))),C.ice,.6,1)}];
const place=(c,s,a)=>(x,y,z)=>[c[0]+s*(x*Math.cos(a)+z*Math.sin(a)),c[1]+s*y,c[2]+s*(z*Math.cos(a)-x*Math.sin(a))];
function beam(c,r,top){const a=proj([c[0]-r*.35,-1.15,c[2]]),b=proj([c[0]+r*.35,-1.15,c[2]]),d=proj([c[0]+r,top,c[2]]),e=proj([c[0]-r,top,c[2]]),f=g.createLinearGradient(0,a[1],0,d[1]);f.addColorStop(0,`rgba(${C.ice},.26)`);f.addColorStop(1,`rgba(${C.ice},0)`);g.fillStyle=f;g.beginPath();[a,b,d,e].forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.fill()}
function draw(t){if(!W)return;g.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
  for(const s of stars){g.fillStyle=`rgba(210,232,255,${s[2]})`;g.fillRect(s[0]*W,s[1]*H,s[3],s[3])}
  // desk top
  const e=ring(2.05,-1.2).map(proj);g.beginPath();e.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));const f=g.createLinearGradient(0,e[54][1],0,e[18][1]);f.addColorStop(0,'#1b4567');f.addColorStop(1,'#081a2c');g.fillStyle=f;g.fill();
  g.globalCompositeOperation='lighter';
  line(ring(2.05,-1.2),C.ice,.85,1.6);line(ring(2.05,-1.32),C.ice,.25,1);line(ring(1.1,-1.2),C.ice,.4,1);line(ring(.55,-1.2),C.ice,.7,1.2);
  for(let i=0;i<48;i++){const a=i/48*2*Math.PI+t*.03,r=i%4?1.94:1.84;line([[r*Math.cos(a),-1.2,r*Math.sin(a)],[2*Math.cos(a),-1.2,2*Math.sin(a)]],C.ice,.4,.8)}
  const rest=[0,1,2,3,4].filter(i=>i!==S.m),pos=[[-1.5,-.55,.3],[-1.72,1.3,.3],[1.5,-.55,.3],[1.72,1.3,.3]];slots=[];
  rest.forEach((m,i)=>{const c=pos[i];if(i%2===0){line(ring(.24,-1.2,32,c[0],c[2]),C.ice,.7,1);beam(c,.4,c[1]+.2)}holo[m](place(c,.36,yaw*.6+t*.25+i),t,false);
    const q=proj(c),l=proj([c[0],c[1]-(i%2?.42:.86),c[2]]);slots.push([q[0],q[1],m]);g.fillStyle='#c4d8ea';g.font='500 14px Barlow,sans-serif';g.textAlign='center';g.fillText(M[m],Math.max(72,Math.min(W-72,l[0])),Math.min(H-10,l[1]+(i%2?14:22)))});
  beam([0,0,0],1.05,.95);holo[S.m](place([0,S.m===3?.1:.22,0],S.m>2?.85:1.05,yaw+t*.18),t,true)}
function size(){W=cv.clientWidth;H=cv.clientHeight;if(!W)return;cv.width=W*devicePixelRatio;cv.height=H*devicePixelRatio;U=Math.min(W/4.7,H/3.45);draw(0)}
let id=null,sx,sy,mv=0;
cv.onpointerdown=e=>{id=e.pointerId;sx=e.clientX;sy=e.clientY;mv=0;cv.setPointerCapture(id)};
cv.onpointermove=e=>{if(id===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;mv+=Math.abs(dx)+Math.abs(dy);yaw+=dx*.009;if(e.pointerType==='mouse')tilt=Math.max(.15,Math.min(.95,tilt+dy*.004));sx=e.clientX;sy=e.clientY;if(still)draw(0)};
cv.onpointerup=e=>{id=null;if(mv<8){const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,h=slots.map(s=>[Math.hypot(s[0]-x,s[1]-y),s[2]]).sort((a,b)=>a[0]-b[0])[0];if(h[0]<Math.max(44,U*.5))pick(h[1])}};
cv.onpointercancel=()=>id=null;
$('panel').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;S[k]=+e.target.value;calc(k);show();if(still)draw(0)});
$('tabs').innerHTML=M.map(m=>`<button type="button">${m}</button>`).join('');document.querySelectorAll('#tabs button').forEach((b,i)=>b.onclick=()=>pick(i));
const start=d=>{for(const k in S)if(typeof d?.[k]==='number')S[k]=d[k];let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;stars=Array.from({length:190},()=>[rnd(),rnd(),.15+rnd()*.7,rnd()<.12?2:1]);
  calc();size();pick(S.m);new ResizeObserver(size).observe(cv);new ResizeObserver(()=>{chart();over()}).observe(document.querySelector('main'));tick();setInterval(tick,1000);sky();let sw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==sw){sw=innerWidth;sky()}});addEventListener('hashchange',route);live();document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{pick(+b.dataset.go);location.hash='lab'});route();
  let on=false;new IntersectionObserver(e=>on=e[0].isIntersecting).observe(cv);if(!still)requestAnimationFrame(function f(t){if(on&&!window.__stop)draw(t/1000);requestAnimationFrame(f)})};
window.claude?.hot?.snapshot?.(()=>({...S}));window.claude?.hot?.ready?window.claude.hot.ready(start):start();
}
