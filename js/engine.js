// Browser versions of the QHUB:R calculations. Integrators and power controller follow the files in python/.
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),dot3=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const Engine={
  verlet(q,p,dt,F){const f=F(q),h=p.map((v,i)=>v+.5*dt*f[i]),n=q.map((v,i)=>v+dt*h[i]),g=F(n);return[n,h.map((v,i)=>v+.5*dt*g[i])]},
  ruth(q,p,dt,F){const t=1/(2-2**(1/3));for(const w of[t,1-2*t,t])[q,p]=Engine.verlet(q,p,w*dt,F);return[q,p]},
  rk4(q,p,dt,F){const ad=(a,b,s)=>a.map((v,i)=>v+s*b[i]),a=F(q),p2=ad(p,a,dt/2),b=F(ad(q,p,dt/2)),p3=ad(p,b,dt/2),c=F(ad(q,p2,dt/2)),p4=ad(p,c,dt),d=F(ad(q,p3,dt));
    return[q.map((v,i)=>v+dt/6*(p[i]+2*p2[i]+2*p3[i]+p4[i])),p.map((v,i)=>v+dt/6*(a[i]+2*b[i]+2*c[i]+d[i]))]},
  energy:(q,p)=>.5*dot3(p,p)+.5*dot3(q,q),
  run(steps,dt,method='verlet'){let q=[1,.5,-.3],p=[0,.2,.1];const E0=this.energy(q,p),err=[0],path=[q],F=q=>q.map(v=>-v);let max=0;
    for(let i=0;i<steps;i++){[q,p]=this[method](q,p,dt,F);const d=this.energy(q,p)-E0;err.push(d);path.push(q);max=Math.max(max,Math.abs(d))}
    return{E0,E:E0+err[steps],err,path,max,rel:max/E0,time:steps*dt}},
  verdict:(r,tol)=>r.time<2*Math.PI?'Undecided':r.rel<=tol?'Safe':'Hold',

  // Kerr geodesic, units G = M = c = 1. In Mino time r and theta separate, so velocity Verlet applies directly.
  horizon:a=>1+Math.sqrt(1-a*a),
  isco(a){const z=1+Math.cbrt(1-a*a)*(Math.cbrt(1+a)+Math.cbrt(1-a)),y=Math.sqrt(3*a*a+z*z);return 3+y-Math.sqrt((3-z)*(3+z+2*y))},
  circL:(a,r)=>(r*r-2*a*Math.sqrt(r)+a*a)/(r**.75*Math.sqrt(r**1.5-3*Math.sqrt(r)+2*a)),
  kerr(a,r0,tilt,speed,N=9000,h=.0025){const L0=this.circL(a,r0)*speed,L=L0*Math.cos(tilt),Q=(L0*Math.sin(tilt))**2,D=r=>r*r-2*r+a*a;
    const A=(r0*r0+a*a)**2-D(r0)*a*a,B=2*a*r0*L,C0=a*a*L*L-D(r0)*(r0*r0+Q+L*L),E=(B+Math.sqrt(B*B-A*C0))/A,K=Q+(L-a*E)**2,k=a*a*(1-E*E);
    const Rf=r=>(E*(r*r+a*a)-a*L)**2-D(r)*(r*r+K),Tf=t=>Q-Math.cos(t)**2*(k+L*L/Math.sin(t)**2);
    const F=([r,t])=>[.5*(4*E*r*(E*(r*r+a*a)-a*L)-(2*r-2)*(r*r+K)-2*r*D(r)),k*Math.cos(t)*Math.sin(t)+L*L*Math.cos(t)/Math.sin(t)**3];
    const dph=(r,t)=>a*(E*(r*r+a*a)-a*L)/D(r)-a*E+L/Math.sin(t)**2,rh=this.horizon(a);
    let q=[r0,Math.PI/2],p=[0,L0*Math.sin(tilt)],ph=0,bad=0,out='Stable orbit',lo=r0,hi=r0;const path=[],rs=[r0];
    const xyz=(r,t,f)=>{const s=Math.sqrt(r*r+a*a)*Math.sin(t);return[s*Math.cos(f),r*Math.cos(t),s*Math.sin(f)]};path.push(xyz(r0,q[1],0));
    for(let i=0;i<N;i++){const o=q;[q,p]=this.verlet(q,p,h,F);if(!(q[0]>rh*1.01)){out='Falls in';rs.push(rh);break}
      ph+=h*dph((o[0]+q[0])/2,(o[1]+q[1])/2);path.push(xyz(q[0],q[1],ph));rs.push(q[0]);lo=Math.min(lo,q[0]);hi=Math.max(hi,q[0]);
      bad=Math.max(bad,Math.abs(p[0]**2-Rf(q[0]))/q[0]**4,Math.abs(p[1]**2-Tf(q[1]))/(Q+L*L));if(q[0]>60){out='Escapes';break}}
    if(out==='Stable orbit'&&E>=1)out='Escapes';return{out,E,L,Q,path,rs,rh,bad,lo,hi,turns:ph/2/Math.PI}},

  // Signed distance from a point to the nearest wall of a regular tetrahedron (positive means inside)
  tetra:[[0,1,0],[Math.sqrt(8)/3,-1/3,0],[-Math.sqrt(2)/3,-1/3,Math.sqrt(2/3)],[-Math.sqrt(2)/3,-1/3,-Math.sqrt(2/3)]],
  depth(x){return 1/3+Math.min(...this.tetra.map(v=>dot3(v,x)))},
  gate:(d,u)=>d>u?'Safe':d<-u?'Hold':'Undecided',

  // Closed-loop power control on eight simulated GPUs. budget in watts, load 0..1
  power(budget,load,cycles=300){const util=Array.from({length:8},(_,i)=>cl(load*100+(i-3.5)*5,5,100));let lim=util.map(()=>450),I=0;const hist=[];let g;
    for(let c=0;c<=cycles;c++){g=lim.map((l,i)=>l*(.3+.6*util[i]/100));const draw=g.reduce((s,v)=>s+v,0);hist.push(draw);if(c===cycles)break;const err=budget-draw,al=Math.max(0,1-Math.abs(draw/budget-.9));
      const s=g.map((d,i)=>{const w=Math.max(0,1-util[i]/100)+(d<lim[i]*.4&&util[i]<20?.2:0);return Math.min(1,util[i]/120)*(1-Math.min(1,w))*cl((85-45-util[i]*.3)/40,0,1)*al});
      I=cl(I+err*.1,-2000,2000);const u=.4*err+.05*I,w=s.map(v=>1/Math.max(.1,v)),W=w.reduce((x,y)=>x+y,0);lim=lim.map((l,i)=>cl(l+cl(u*w[i]/W,-50,50),250,700))}
    return{lim,g,hist,draw:hist[cycles],budget}}
};
