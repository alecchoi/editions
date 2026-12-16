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
 let race=0,metric=0,week=11
 for(const m of models)if(Math.abs(predict(m,m.check[0])-m.check[1])>.01)throw Error('Model mismatch')
 get('track').innerHTML=Array.from({length:18},(_,i)=>'<rect x="'+(10+i*7)+'" y="-110" width="'+(380-i*14)+'" height="'+(478-i*14)+'" rx="'+(190-i*7)+'" fill="none" stroke="'+(i===5?'#d4fc58':'#6778ff')+'" stroke-width="'+(i===5?4:1.6)+'"/>').join('')
 function update(){
  const m=models[race]
  const [km,pace,longest]=inputs.map(i=>+i.value)
  const seconds=predict(m,[km,pace,longest])
  get('v').textContent=km+' km'
  get('p').textContent=clock(pace)+' / km'
  get('l').textContent=longest+' km'
  get('finish').textContent=clock(seconds)
  get('split').textContent=clock(seconds/m.distance)+' / km'
  get('band').textContent=clock(seconds-m.radius)+' – '+clock(seconds+m.radius)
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
  meters('importance',['Weekly distance','Training pace','Weekly long run'],m.importance)
  get('gain').textContent='Boosting reduces average error by '+(m.mae[1]-m.mae[2]).toFixed(1)+' s versus linear regression.'
  get('coverage').textContent=Math.round(m.coverage*400)+' of 400 results fell inside the 90% interval ('+(m.coverage*100).toFixed(1)+'%).'
  const low=Math.floor(Math.min(...m.results.flat())/300)*5
  const high=Math.ceil(Math.max(...m.results.flat())/300)*5
  const xy=n=>(n/60-low)/(high-low)
  let svg='<g font-size="10" fill="#34384e" text-anchor="middle">'
  for(let i=0;i<5;i++){
   const tick=low+i*(high-low)/4,x=46+i*73,y=201-i*45
   svg+='<path d="M46 '+y+'H338M'+x+' 21V201" stroke="#dedfee"/><text x="'+x+'" y="217">'+tick+'</text><text x="29" y="'+(y+3)+'">'+tick+'</text>'
  }
  svg+='<text x="192" y="239">Simulated finish (min)</text><text transform="translate(9 110) rotate(-90)">Prediction (min)</text></g><path d="M46 201L338 21" stroke="#15182d" stroke-dasharray="4 3"/>'
  get('plot').innerHTML=svg+m.results.map(([a,b])=>'<circle cx="'+(46+292*xy(a))+'" cy="'+(201-180*xy(b))+'" r="2" fill="#354bd0" opacity=".55"><title>Simulated '+clock(a)+' / predicted '+clock(b)+'</title></circle>').join('')
 }
 function select(i){
  week=i
  const [km,pace,long]=history[i]
  get('week').textContent='Week '+(i+1)+' · '+km+' km · '+clock(pace)+'/km · Long run '+long+' km'
  Array.from(get('bars').children).forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
 }
 function bars(){
  const vals=history.map(r=>r[metric]),max=Math.max(...vals),min=metric?Math.min(...vals)-20:0
  get('bars').replaceChildren()
  vals.forEach((v,i)=>{
   const b=document.createElement('button')
   b.innerHTML='<i style="height:'+((v-min)/(max-min)*80)+'%"></i>'+(i+1)
   b.title='Week '+(i+1)+' · '+(metric?clock(v)+'/km':v+' km')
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
 reset();bars();report()
 get('loading').hidden=true
 get('lab').hidden=false
}
fetch('./models.json').then(r=>r.json()).then(render).catch(()=>get('loading').textContent='Could not load the models. Reload to try again.')
