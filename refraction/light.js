'use strict';
const $=q=>document.querySelector(q);
const canvas=$('canvas'), art=$('.art'), photo=$('img'), pages=[...document.querySelectorAll('.page')], titles=pages.map(s=>s.firstElementChild),menu=[...document.querySelectorAll('nav button')],pause=$('#pause'),next=$('#next');
const vertex=`
attribute vec2 uv;
uniform vec3 angle;
uniform float time;
uniform float chapter;
varying vec3 v,n;
varying float ao;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 path(float t){
 if(chapter<.5) return vec3(sin(t)+2.*sin(2.*t),2.*cos(2.*t)-cos(t),1.08*sin(3.*t));
 if(chapter<1.5) return vec3(2.5*sin(t),2.5*cos(t),1.28*sin(6.*t+time*.36));
 return vec3(2.35*sin(t),1.56*sin(2.*t),1.04*cos(t));
}
vec3 turn(vec3 a){
 a.xy=rot(angle.z)*a.xy;
 a.yz=rot(angle.x)*a.yz;
 a.xz=rot(angle.y)*a.xz;
 return a;
}
void main(){
 float t=uv.x;
 vec3 c=path(t),dir=normalize(path(t+.004)-path(t-.004));
 vec3 axis=normalize(cross(dir,vec3(0.,0.,1.)));
 float a=uv.y; vec3 normal=axis*cos(a)+cross(dir,axis)*sin(a);
 float r=chapter<.5?.815:chapter<1.5?.52:.91;
 r*=1.+.037*sin(3.*t+time*.6);
 vec3 pt=c+normal*r;
 v=turn(pt); n=turn(normal);
 ao=clamp(.65+.16*dot(c,normal),.26,1.);
 float scale=chapter<.5?4.16:chapter<1.5?3.9:3.64;
 gl_Position=vec4(v.xy/scale,-v.z*.14,1.-v.z*.035);
}`;
const fragment=`
precision highp float;
varying vec3 v,n;
varying float ao;
uniform float chapter;
uniform float time;
uniform vec2 pointer;
const vec3 black=vec3(.008,.015,.059);
const vec3 ice=vec3(.9,.96,1.);
vec3 env(vec3 d){
 float u=d.x, h=d.y+.14*d.z+.06*sin(5.*d.x+time*.3);
 vec3 sky=mix(vec3(.18,.28,.53),ice,smoothstep(.04,.77,h));
 sky=mix(sky,vec3(1.),smoothstep(.75,.78,h));
 vec3 floor=mix(black,vec3(.50,.68,.94),smoothstep(.01,.85,-h));
 floor=mix(floor,vec3(.07,.18,.98),smoothstep(.66,.93,-h));
 vec3 base=mix(floor,sky,smoothstep(-.018,.035,h));
 float f=u+.31*h+.11*d.z;
 base=mix(base,black,smoothstep(.025,.055,abs(f-.14))*(1.-smoothstep(.18,.21,abs(f-.14)))*smoothstep(.3,.4,d.z));
 base=mix(base,black,smoothstep(.73,.82,-d.z));
 base+=vec3(.66,.72,.95)*exp(-45.*abs(h+.22))*smoothstep(-.7,.1,u);
 base+=vec3(1.35)*smoothstep(.63,.7,abs(u))*(1.-smoothstep(.73,.78,abs(u)))*smoothstep(-.62,.12,h);
 base+=ice*exp(-65.*abs(f+.54))*smoothstep(-.66,.35,h);
 base+=vec3(.68,.77,1.)*pow(max(0.,dot(d,normalize(vec3(.3,1.,-.91)))),12.);
 return base;
}
void main(){
 vec3 N=normalize(n),eye=normalize(vec3(v.xy*.035,-1.));
 vec3 R=reflect(eye,N);
 R=normalize(R+vec3(pointer*.14,0.)+v*.035);
 vec3 col=env(R);
 float edge=1.-clamp(dot(N,-eye),0.,1.);
 vec3 through=refract(eye,N,.68);
 vec3 T=refract(through,-N,1.42);
 vec3 glass=env(normalize(T+.24*R));
 col=mix(col,glass,.42*smoothstep(.07,.13,edge)*(1.-smoothstep(.46,.51,edge)));
 if(chapter>.5&&chapter<1.5){
 vec3 rainbow=.5+.5*cos(vec3(0.,4.18,2.09)+R.x*4.+R.z*2.+v.y*2.+time*.35);
 col=mix(col,col*rainbow*1.6+.24*rainbow,.86);
 }else if(chapter>1.5){
 col=mix(col,vec3(.06,.3,1.)*col*1.33,.81);
 }
 col*=.36+.72*ao;
 col+=vec3(.15,.23,.52)*edge*edge;
 col=mix(col,ice,smoothstep(.73,.94,edge));
 col=mix(col,black,.66*smoothstep(.93,.99,edge));
 gl_FragColor=vec4(col,1.);
}`;
function init(){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
 if(!gl)return;
 const program=gl.createProgram();
 function shader(k,s){
 const sh=gl.createShader(k);gl.shaderSource(sh,s);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
 gl.attachShader(program,sh);
 }
 shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 let data=[],indices=[];
 const L=256,W=60;
 for(let i=0;i<=L;i++)for(let j=0;j<=W;j++){
 data.push(i/L*Math.PI*2,j/W*Math.PI*2);
 let a=i*(W+1)+j,b=a+W+1;
 if(i<L&&j<W)indices.push(a,b,a+1,b,b+1,a+1);
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(program,'uv');
 gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 const un=k=>gl.getUniformLocation(program,k),angle=un('angle'),motion=un('time'),chapter=un('chapter'),ptr=un('pointer');
 gl.enable(gl.DEPTH_TEST);
 art.classList.add('live');
 return (c,t,rx,ry,rz,x,y)=>{
 const size=Math.min(1280,Math.ceil(art.clientWidth*Math.min(devicePixelRatio,2)));
 if(canvas.width!==size)canvas.width=canvas.height=size;
 gl.viewport(0,0,size,size);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform1f(chapter,c);gl.uniform1f(motion,t);gl.uniform2f(ptr,x,y);
 gl.uniform3f(angle,rx,ry,rz);
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
 };
}
let paint;
try{paint=init()}catch(e){console.warn(e)}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();art.classList.remove('live');paint=null});
canvas.addEventListener('webglcontextrestored',()=>{paint=init();dirty=true});
const media=matchMedia('(prefers-reduced-motion: reduce)'),narrow=matchMedia('(max-aspect-ratio:11/10)');
let paused=media.matches,dirty=true;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){const a=clamp(t);return a*a*(3-2*a)}
let active=-1,p=0,clock=0,old=0,x=0,y=0,mx=0,my=0,drag=null,spin=0;
function updatePause(){
 pause.classList.toggle('stopped',paused);
 pause.lastElementChild.textContent=paused?'Play motion':'Pause motion';dirty=true;
}
pause.onclick=()=>{paused=!paused;updatePause()};
updatePause();
media.onchange=()=>{paused=media.matches;updatePause()};
function go(i){scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*i*.5,behavior:paused?'instant':'smooth'})}
menu.forEach((b,i)=>b.onclick=()=>go(i));
next.onclick=()=>go((active+1)%3);
addEventListener('pointermove',e=>{
 if(drag!==null){spin+=(e.clientX-drag)*.011;drag=e.clientX;dirty=true}
 mx=e.clientX/innerWidth*2-1;my=1-2*e.clientY/innerHeight;
});
art.onpointerdown=e=>{drag=e.clientX;art.setPointerCapture(e.pointerId)};
art.onlostpointercapture=()=>drag=null;
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
 spin+=e.key==='ArrowRight'?.14:-.14;
 dirty=true;
 }
});
addEventListener('scroll',()=>dirty=true,{passive:true});
function measure(){
 titles.forEach(h=>{
 h.style.fontSize='';
 if(!narrow.matches&&h===titles[1])return;
 h.style.fontSize=(parseFloat(getComputedStyle(h).fontSize)*innerWidth*.948/h.offsetWidth)+'px';
 });
 dirty=true;
}
addEventListener('resize',measure);measure();
function frame(now){
 requestAnimationFrame(frame);
 if((paused&&!dirty)||now-old<1000/55)return;
 const dt=Math.min(.09,(now-old)*.001);old=now;
 let target=clamp(scrollY/(document.documentElement.scrollHeight-innerHeight));
 let delta=target-p;
 p=paused||Math.abs(delta)<.00025?target:p+delta*(1-Math.exp(-dt*12));
 if(!paused){clock+=dt;x+=(mx-x)*.08;y+=(my-y)*.08}
 let c=Math.round(p*2),local=paused?0:p*2-c;
 if(active!==c){
 active=c;
 pages.forEach((s,i)=>s.setAttribute('aria-hidden',i!==c));
 menu.forEach((b,i)=>{if(c===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
 next.firstElementChild.textContent=c===2?'↑':'↓';
 next.lastElementChild.textContent=['Scroll to explore','Next study','Start again'][c];
 photo.src=['fold.webp','split.webp','return.webp'][c];
 }
 const tr=paused?0:smooth((Math.abs(local)-.16)/.34),m=narrow.matches;
 const out=tr*Math.sign(local),u=paused?+(c>0):smooth((p-.12)/.26),v=paused?+(c>1):smooth((p-.62)/.26);
 function color(a,b,d){return 'rgb('+a.map((k,i)=>Math.round(k*(1-u)+b[i]*(u-v)+d[i]*v)).join(',')+')'}
 $('main').style.backgroundColor=color([22,58,250],[235,242,252],[2,5,21]);
 const ink=u-v>.27?"#081e86":"#fcfdff";
 $('main').style.color=ink;
 pages[c].style.opacity=1-tr;
 pages[c].style.transform='translate3d('+(-out*54)+'vw,0,0)';
 const tx=m?0:[-21,21,-9][c];
 const ty=m?2:[-4,-4,-10][c];
 const s=c===0?Math.min(innerWidth*(m?.85:.45),innerHeight*(m?.515:.76))/art.clientWidth:m?1:[1,1.08,.94][c];
 art.style.transform='translate(calc(-50% + '+(tx*(1-tr))+'vw),calc(-50% + '+(ty*(1-tr))+'vh)) scale('+(s+tr*1.35)+')';
 art.style.opacity=1-.76*smooth((tr-.85)/.15);
 const a=.1+.14*Math.sin(clock*.38)+.3*y+local*1.7;
 const b=.18+.2*Math.sin(clock*.29)+.38*x+spin+local*4;
 const z=[Math.PI+.21,.33,-.55][c]+.24*Math.sin(clock*.19)+local*1.67;
 if(paint)paint(c,clock,a,b,z,x,y);
 else photo.style.transform='rotate('+(z-[Math.PI+.21,.33,-.55][c]+spin)+'rad)';
 dirty=false;
}
requestAnimationFrame(frame);
