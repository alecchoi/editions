const el = selector => document.querySelector(selector);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tall=matchMedia('(max-aspect-ratio: 4/5)');
const title=el('h1'), road=el('.road'), light=el('.splice'), valley=el('.valley img');
const frames=[...document.querySelectorAll('section')], strips=[...document.querySelectorAll('.image')];
const mix=(from,to,p)=>from+(to-from)*p;
function span(n,a=0,b=1){return Math.max(0,Math.min(1,(n-a)/(b-a)))}
function ease(n,a,b){const k=span(n,a,b);return k*k*(3-2*k)}
let w,h,letters,waiting=false,areas;
function measure(){
 w=el('.frame').offsetWidth;
 h=el('.frame').offsetHeight;
 letters=title.offsetWidth;
 areas=frames.map(section=>[section.offsetTop,section.offsetHeight-h]);
 update();
}
function update(){
 waiting=false;
 const small=tall.matches;
 const value=i=>reduced.matches?[0,1,1][i]:span((scrollY-areas[i][0])/areas[i][1]);
 const p=value(0), spread=ease(p,.02,.78), twist=ease(p,.08,.91);
 const aside=1-spread;
 const radius=small?w*.41:Math.min(w*.30,h*.352);
 road.style.clipPath='circle('+mix(radius,Math.hypot(w,h)*.58,spread)+'px at 50% 50%)';
 road.style.opacity=1-ease(p,.34,.82);
 road.firstElementChild.style.transform='translateY('+(-9*spread)+'%) scale('+(1+.28*spread)+')';
 light.style.transform='translateX('+(-65/7*100*spread)+'%)';
 light.firstElementChild.style.transform='translateY('+(15*spread)+'%)';
 el('.intro').style.opacity=1-span(p,.015,.22);
 valley.style.transform='scale('+(1+.65*aside)+') translate('+(-15*aside)+'%,'+(-4*aside)+'%)';
 const length=mix(Math.min(w*.81,h*1.52),w*.55,twist);
 title.style.left=w*.5+'px';
 title.style.top=mix(.50*h,Math.max(108,.17*h),twist)+'px';
 title.style.transform='translate(-50%,-50%) scale('+length/letters+')';
 const appear=ease(p,.66,1);
 el('.noon').style.opacity=appear;
 el('.noon').style.transform='translateY('+(1-appear)*7+'vh)';
 const t=value(1), slide=ease(t,0,.53), lift=ease(t,.58,.97);
 const x=[0,.18,.76,1];
 strips.forEach((s,i)=>{
  const left=x[i]*w;
  s.style.left=left+'px';
  s.style.width=(w*(x[i+1]-x[i])+1)+'px';
  s.style.transform='translateY('+((1-slide)*[.56,.15,.78][i]*100)+'%)';
  s.style.clipPath='inset(0 '+(small?0:[0,31,100][i]*lift)+'% '+(small?30*lift:0)+'% 0)';
  const img=s.firstElementChild;
  img.style.left=-left+'px';
  img.style.objectPosition=mix(50,small?9:50,lift)+'% center';
  img.style.transform='translateY('+((1-slide)*[-17,-6,-25][i]-(small?14*lift:0))+'%) scale('+(1+(1-slide)*.3+.04*lift)+')';
 });
 el('.underlay').style.opacity=1-slide;
 el('.field').style.opacity=1-ease(t,0,.3)+lift;
 el('.detour-caption').style.opacity=ease(lift,.63,1);
 el('.cross').style.transform='rotate('+(lift*115)+'deg)';
 const end=value(2);
 el('.last img').style.transform='translateY('+mix(-8,8,end)+'%) scale('+mix(1.35,1,end)+')';
 el('.sun-red').style.opacity=.8*(1-end);
 el('.sun-sign').style.transform='translate(-50%,-50%) scale('+mix(9,1,end)+')';
 el('.last-title').style.transform='translateY('+mix(100,0,ease(end,0,.9))+'%)';
 el('.last-title').style.opacity=ease(end,.14,.72);
}
function tick(){if(!waiting){waiting=true;requestAnimationFrame(update)}}
measure();
document.fonts.ready.then(measure);
addEventListener('resize',measure);
reduced.addEventListener('change',measure);
addEventListener('scroll',tick,{passive:true});
