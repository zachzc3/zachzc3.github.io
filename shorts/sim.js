/* Shorts mode: the same game models as the four cross-era sims, run with a seeded random source so a matchup
   replays with the same 10,000 games every time you press Play. */
(function(root){
'use strict';
function seeded(str){
  let h=1779033703^str.length;
  for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19}
  let a=(h^h>>>16)>>>0;
  return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
}
function gauss(R){return function(){let u=0,v=0;while(!u)u=R();while(!v)v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}}
function Phi(z){const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p}

/* NFL and NBA: the sites' blend of the Elo spread and the points-rating spread, neutral site */
function projPts(a,b,M,minTotal){
  const eloSp=(a.eloEnd-b.eloEnd)*M.perElo;
  const base=(a.mu+b.mu)/2,pa=base+a.off-b.def,pb=base+b.off-a.def;
  return{sp:(eloSp+(pa-pb))/2,total:Math.max(minTotal,pa+pb)};
}
function simNFL(a,b,M,R,N){
  const n=gauss(R),{sp,total}=projPts(a,b,M,14),out=mk(N);
  for(let i=0;i<N;i++){
    const m=sp+n()*M.sd,t=Math.max(Math.abs(m)+3,total+n()*10);
    let x=Math.max(0,Math.round((t+m)/2)),y=Math.max(0,Math.round((t-m)/2)),ot=0;
    if(x===y){ot=1;if(R()<1/(1+Math.exp(-sp/6)))x+=3;else y+=3}
    put(out,i,x,y,ot);
  }
  return out;
}
function simNBA(a,b,M,R,N){
  const n=gauss(R),{sp,total}=projPts(a,b,M,120),out=mk(N);
  for(let i=0;i<N;i++){
    const m=sp+n()*M.sd,t=Math.max(Math.abs(m)+60,total+n()*16);
    let x=Math.round((t+m)/2),y=Math.round((t-m)/2),ot=0;
    if(x===y){ot=1;const bb=Math.max(4,Math.round(10+n()*3)),w=1+Math.floor(R()*7);if(R()<1/(1+Math.exp(-sp/5))){x+=bb+w;y+=bb}else{y+=bb+w;x+=bb}}
    put(out,i,x,y,ot);
  }
  return out;
}
/* College football: the site's blend model, neutral site, era setting "split" (the two seasons' own scoring levels) */
function simCFB(a,b,M,R,N){
  const n=gauss(R),mu=(a.mu+b.mu)/2,ptsA=mu+a.o-b.d,ptsB=mu+b.o-a.d,sP=ptsA-ptsB,sE=(a.e-b.e)*M.eloPts;
  const sp=(sP+sE)/2,total=Math.max(18,ptsA+ptsB),sd=M.sd,out=mk(N);
  for(let i=0;i<N;i++){
    const m=sp+sd*n(),t=Math.max(14,total+11*n());
    let x=Math.max(0,Math.round((t+m)/2)),y=Math.max(0,Math.round((t-m)/2)),ot=0;
    if(x===y){ot=1;if(R()<Phi(sp/sd))x+=R()<.6?7:3;else y+=R()<.6?7:3}
    put(out,i,x,y,ot);
  }
  return out;
}
/* Baseball: the site's blend of run ratings and Elo, one game on a neutral field, runs drawn inning-free from a negative binomial */
function simMLB(a,b,M,R,N){
  const n=gauss(R);
  const rpois=l=>{const L=Math.exp(-l);let k=0,p=1;do{k++;p*=R()}while(p>L);return k-1};
  const rgamma=k=>{const d=k-1/3,c=1/Math.sqrt(9*d);for(;;){let x,v;do{x=n();v=1+c*x}while(v<=0);v=v*v*v;const u=R();if(u<1-.0331*x*x*x*x||Math.log(u)<.5*x*x+d*(1-v+Math.log(v)))return d*v}};
  const rnb=l=>rpois(rgamma(M.nbR)*l/M.nbR);
  const env=(a.mu+b.mu)/2,ra=env*a.off*b.def,rb=env*b.off*a.def,tot=ra+rb,x=Math.pow(tot,.287);
  const pe=1/(1+Math.pow(10,-(a.eloEnd-b.eloEnd)/400)),rho=Math.pow(pe/(1-pe),1/x),ea=tot*rho/(1+rho),eb=tot/(1+rho);
  const la=Math.sqrt(ra*ea),lb=Math.sqrt(rb*eb),out=mk(N);
  for(let i=0;i<N;i++){
    let p=rnb(la),q=rnb(lb),inn=9;
    while(p===q&&inn<30){p+=rpois(la/9);q+=rpois(lb/9);inn++}
    if(p===q){if(R()<la/(la+lb))p++;else q++}
    put(out,i,p,q,inn>9?1:0);
  }
  return out;
}
function mk(N){return{N,sa:new Int16Array(N),sb:new Int16Array(N),ot:new Uint8Array(N)}}
function put(o,i,x,y,ot){o.sa[i]=x;o.sb[i]=y;o.ot[i]=ot}
function summary(o,upto){
  const N=upto==null?o.N:upto;let wa=0,ta=0,tb=0,ot=0;
  for(let i=0;i<N;i++){if(o.sa[i]>o.sb[i])wa++;ta+=o.sa[i];tb+=o.sb[i];ot+=o.ot[i]}
  return{n:N,wa,wb:N-wa,pA:N?wa/N:0,avgA:N?ta/N:0,avgB:N?tb/N:0,ot:N?ot/N:0};
}
const SIMS={nfl:simNFL,nba:simNBA,cfb:simCFB,mlb:simMLB};
function simulate(lg,a,b,M,seedKey,N){return SIMS[lg](a,b,M,seeded(seedKey),N||10000)}
const api={seeded,gauss,Phi,simulate,summary};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShortsSim=api;
})(typeof window!=='undefined'?window:globalThis);
