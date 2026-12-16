'use strict'
const get=id=>document.getElementById(id)
const clock=n=>{
 n=Math.round(n)
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n<3600?1:0).map((v,i)=>i?String(v).padStart(2,'0'):v).join(':')
}
function predict(model,x){
 return model.trees.reduce((result,tree)=>{
  let node=tree[0]
  while(node[0]>=0)node=tree[x[node[0]]<=node[1]?node[2]:node[3]]
  return result+model.rate*node[4]
 },model.start)
}
function render({history,models}){
 const inputs=['volume','pace','long'].map(get)
 const initial=inputs.map((_,j)=>Math.round(history.slice(-4).reduce((sum,r)=>sum+r[j],0)/4))
 let unit='mi'
 try{if(localStorage.getItem('stride-unit')==='km')unit='km'}catch{}
 const factor=()=>unit==='mi'?1.609344:1
 const distance=n=>Number((n/factor()).toFixed(1))+' '+unit
 const speed=n=>clock(n*factor())+' / '+unit
 let race=0,metric=0,week=11
 for(const m of models)if(Math.abs(predict(m,m.check[0])-m.check[1])>.01)throw Error('Model mismatch')
 get('track').innerHTML=Array.from({length:18},(_,i)=>'<rect x="'+(10+i*7)+'" y="-110" width="'+(380-i*14)+'" height="'+(478-i*14)+'" rx="'+(190-i*7)+'" fill="none" stroke="'+(i===5?'#d4fc58':'#6778ff')+'" stroke-width="'+(i===5?4:1.6)+'"/>').join('')
 function update(){
  const m=models[race]
  const [km,pace,longest]=inputs.map(i=>+i.value)
  const seconds=predict(m,[km,pace,longest])
  get('v').textContent=distance(km)
  get('p').textContent=speed(pace)
  get('l').textContent=distance(longest)
  get('finish').textContent=clock(seconds)
  get('split').textContent=speed(seconds/m.distance)+' · '+distance(m.distance)
  get('band').textContent=clock(seconds-m.radius)+' – '+clock(seconds+m.radius)
  inputs.forEach((v,i)=>v.setAttribute('aria-valuetext',get(['v','p','l'][i]).textContent))
  const delta=Math.round(seconds-predict(m,initial))
  get('change').textContent=(delta?clock(Math.abs(delta))+(delta>0?' slower':' faster')+' than the starting estimate.':'Same as the starting estimate.')+(longest/km>.54||longest/km<.24?' Unusual long-run share. Less reliable.':'')
 }
 inputs.forEach(i=>i.oninput=()=>{
  if(i===inputs[2])inputs[0].value=Math.max(+inputs[0].value,+i.value)
  if(i===inputs[0])inputs[2].value=Math.min(+inputs[2].value,+i.value)
  update()
 })
 function reset(){inputs.forEach((v,i)=>v.value=initial[i]);update()}
 get('reset').onclick=reset
 function meters(id,labels,values){
  get(id).innerHTML=labels.map((l,i)=>'<div class="meter"><span>'+l+'</span><b>'+values[i].toFixed(1)+' s</b></div><div class="bar"><i style="width:'+Math.max(0,values[i]/Math.max(...values)*100)+'%"></i></div>').join('')
 }
 function report(){
  const m=models[race]
  get('race').textContent=['5K','10K','Half marathon'][race]
  meters('bench',['Training mean','Linear regression','Gradient boosting'],m.mae)
  meters('importance',['Weekly distance','Training pace','Weekly longest day'],m.importance)
  const diff=m.mae[1]-m.mae[2]
  get('gain').textContent='Boosting has '+Math.abs(diff).toFixed(1)+' s '+(diff>0?'less':'more')+' average error than linear regression.'
  const [train,cal,test]=m.counts.map(n=>n.toLocaleString('en-US'))
  get('size').textContent=test
  get('sample').textContent='For this distance, '+train+' runners trained the model (March–August), '+cal+' calibrated intervals (September–October) and '+test+' tested predictions (November–December). Each runner belongs to only one group.'
  get('coverage').textContent=Math.round(m.coverage*m.counts[2]).toLocaleString('en-US')+' of '+test+' results fell inside the 90% interval ('+(m.coverage*100).toFixed(1)+'%).'
  const low=Math.floor(Math.min(...m.results.flatMap(r=>r.slice(0,2)))/300)*5
  const high=Math.ceil(Math.max(...m.results.flatMap(r=>r.slice(0,2)))/300)*5
  const xy=n=>(n/60-low)/(high-low)
  let svg='<g font-size="10" fill="#34384e" text-anchor="middle">'
  for(let i=0;i<5;i++){
   const tick=low+i*(high-low)/4,x=46+i*73,y=201-i*45
   svg+='<path d="M46 '+y+'H338M'+x+' 21V201" stroke="#dedfee"/><text x="'+x+'" y="217">'+tick+'</text><text x="29" y="'+(y+3)+'">'+tick+'</text>'
  }
  svg+='<text x="192" y="239">Recorded time (min)</text><text transform="translate(9 110) rotate(-90)">Prediction (min)</text></g><path d="M46 201L338 21" stroke="#15182d" stroke-dasharray="4 3"/>'
  get('plot').innerHTML=svg+m.results.map(([a,b,n])=>'<circle cx="'+(46+292*xy(a))+'" cy="'+(201-180*xy(b))+'" r="'+(1.4+Math.sqrt(n)*.7)+'" fill="#354bd0" opacity=".55"><title>'+n+' runner(s) · Recorded '+clock(a)+' / predicted '+clock(b)+'</title></circle>').join('')
 }
 function select(i){
  week=i
  const [km,pace,long]=history[i]
  get('week').textContent='Week '+(i+1)+' · '+distance(km)+' · '+speed(pace)+' · Longest day '+distance(long)
  Array.from(get('bars').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
 }
 function bars(){
  const vals=history.map(r=>r[metric]),max=Math.max(...vals),min=metric?Math.min(...vals)-20:0
  get('bars').replaceChildren()
  vals.forEach((v,i)=>{
   const b=document.createElement('button')
   b.innerHTML='<i style="height:'+((v-min)/(max-min)*80)+'%"></i>'+(i+1)
   b.title='Week '+(i+1)+' · '+(metric?speed(v):distance(v))
   b.setAttribute('aria-label',b.title)
   b.onclick=()=>select(i)
   get('bars').append(b)
  })
  select(week)
 }
 document.querySelectorAll('.tabs').forEach((tab,k)=>Array.from(tab.children).forEach((b,i)=>b.onclick=()=>{
  Array.from(tab.children).forEach(btn=>btn.setAttribute('aria-pressed',b===btn))
  if(k){metric=i;bars()}else{race=i;update();report()}
 }))
 function useUnit(u){
  unit=u
  document.querySelectorAll('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.unit===u))
  try{localStorage.setItem('stride-unit',unit)}catch{}
  update();bars()
 }
 document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>useUnit(b.dataset.unit))
 reset();useUnit(unit);report()
 get('loading').hidden=true
 get('lab').hidden=false
}
fetch('./public-models.json').then(r=>r.json()).then(render).catch(()=>get('loading').textContent='Could not load the models. Reload to try again.')
