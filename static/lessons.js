(() => {
  const cols = [...document.querySelectorAll('#broadcast [data-col]')]
  for (const btn of cols) btn.addEventListener('click',()=>{
    const col=btn.dataset.col
    cols.forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.col===col)))
    const cap=document.querySelector('#broadcast figcaption')
    const [x,w,p]=cols.filter(item=>item.dataset.col===col).map(item=>Array.from(item.children,y=>y.textContent))
    cap.textContent='Column '+(Number(col)+1)+' · The same weight ('+w[0]+') is reused for all three rows. '+x.map((v,i)=>v+' × '+w[i]+' = '+p[i]).join('   ·   ')
  })
  const grid=document.getElementById('kv-grid')
  if (!grid) return
  const choices=Array.from(document.querySelectorAll('[data-step]'))
  const show=i=>{
    choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    const total=i+4
    grid.innerHTML=Array.from({length:4},(_,layer)=>'<div><strong>Layer '+(layer+1)+'</strong>'+Array.from({length:6},(_,j)=>'<span class="'+(j>=total?'unused':!i||j===total-1?'fresh':'saved')+'">'+(j>=total?'·':'K'+(j+1)+' V'+(j+1))+'</span>').join('')+'</div>').join('')
    document.getElementById('kv-output').textContent=(i?'Each layer adds one key and one value for the new position, shown in blue.':'Four prompt positions, with a key and a value in each layer.')+' The four-layer example now uses '+(total*128)+' bytes. The same '+total+' positions took '+total*24+' KiB in my separate 24-layer CPU check.'
  }
  choices.forEach((b,j)=>b.addEventListener('click',()=>show(j)))
  show(0)
})()
;(()=>{
const q=document.getElementById('look-lesson'),group=document.getElementById('lesson-progress'),all=document.getElementById('all-lessons')
if(!q)return
const blocks=Array.from(document.querySelectorAll('.course-block'))
function filter(){
 let n=0
 for(const section of blocks){
  let count=0
  for(const li of section.querySelectorAll('li')){
   li.hidden=!(li.textContent+' '+section.querySelector('summary').firstChild.textContent).toLowerCase().includes(q.value.toLowerCase().trim())||!!group.value&&group.value!==li.dataset.stage
   if(!li.hidden)count++
  }
  n+=count;section.hidden=!count;section.open=(q.value||group.value)?count>0:section===blocks[0]
 }
 document.getElementById('lesson-count').textContent=n?n+' topic'+(n===1?'':'s'):'No matching topics. Try another term or choose all stages.'
 all.disabled=!n
 update()
}
function update(){const expanded=blocks.filter(b=>!b.hidden).every(b=>b.open);all.textContent=expanded?'Collapse all':'Expand all';all.setAttribute('aria-expanded',String(expanded))}
blocks.forEach(b=>b.ontoggle=update)
all.onclick=()=>{const open=all.getAttribute('aria-expanded')!=='true';blocks.forEach(b=>b.open=open);update()}
q.oninput=group.onchange=filter
function reveal(){const el=document.getElementById(location.hash.slice(1));if(el?.matches('[data-stage]')){el.closest('details').open=true;el.scrollIntoView()}}
window.addEventListener('hashchange',reveal);reveal()
})()
