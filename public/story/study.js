'use strict'
const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const isExport=document.documentElement.classList.contains('printing')
const main=one('main')
const resize=()=>{if(!isExport)main.style.zoom=Math.min(1.15,document.documentElement.clientWidth/1400)}
resize()
window.addEventListener("resize",resize)
function draft(paired){
 const w=paired?315:514
 const line=(x,y,w,h=7,color='#c8d8c6')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h/2}" fill="${color}"/>`
 const play=(x,y,r,c)=>`<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><path d="M-3 -5 V5 L5 0Z" fill="#fffdf3"/></g>`
 return `<svg viewBox="0 0 572 365" xmlns="http://www.w3.org/2000/svg">
 <rect x="1" y="1" width="570" height="363" rx="21" fill="#fafaf2" stroke="#94ad97" stroke-width="1.7"/>
 <circle cx="36" cy="27" r="11" fill="#799781"/><path d="M18 35 L53 19" stroke="#799781" stroke-width="3"/>
 ${line(61,23,63,9,'#8aa593')+line(224,23,38)+line(278,23,40)+line(333,23,38)}
 <circle cx="533" cy="27" r="10" fill="#c8d8c6"/>
 <path d="M2 52H570" stroke="#a8b9ab"/>
 ${line(29,75,174,15,'#799781')+line(465,79,78)}
 <rect x="28" y="114" width="${w}" height="227" rx="12" fill="#fff" stroke="#9fb2a2"/>
 ${line(46,134,84,9,'#799781')+line(w-56,129,65,18,'#799781')}
 ${Array.from({length:7},(_,i)=>line(46+(w-60)/6*i,163,22,17,i===2?'#799781':'#e5ede2')).join('')}
 ${[208,243,278,313].map((y,i)=>`<circle cx="54" cy="${y}" r="7" fill="${i?'#fff':'#afc7ac'}" stroke="#89a287"/>${line(77,y-4,[96,128,110,80][i],7,i===1&&paired?'#699076':'#c8d8c6')}${paired?(i?play(312,y,11,i===1?'#d85b2d':'#aac0ad'):''):line(453,y-3,59)}`).join('')}
 ${paired?`<rect x="360" y="114" width="184" height="145" rx="13" fill="#ffebd4" stroke="#d45528" stroke-width="2"/>
 <path d="M369 237L412 192L438 229L475 189L536 243" fill="none" stroke="#c79c69" stroke-width="1.7"/>
 <text x="374" y="161" fill="#1f4937" font-size="33" font-family="DM" font-weight="550" letter-spacing="-2">25:00</text>
 ${line(377,220,84,24,'#1d4938')}
 <rect x="360" y="271" width="184" height="70" fill="white" stroke="#9fb2a2" rx="12"/>
 ${line(373,283,90)}${[0,1,2,3,4].map(i=>`<circle cx="${388+i*32}" cy="314" r="9" fill="#b3cbb4"/>`).join('')}
 <path d="M327 239C367 244 329 196 370 196m-7-5 8 5-8 5" fill="none" stroke="#d24d22" stroke-width="2.5" stroke-linecap="round"/>`:`<rect x="16" y="281" width="538" height="66" rx="14" fill="#ffe9d3" stroke="#d45528" stroke-width="2"/>
 <text x="36" y="326" fill="#1f4937" font-size="34" font-family="DM" font-weight="540" letter-spacing="-2">25:00</text>
 ${line(155,311,270,6,'#dab896')+play(510,314,18,'#1d4938')}`}
 </svg>`
}
one('.fixedTimer').innerHTML=draft(false);one('.paired').innerHTML=draft(true)
one('.rings').innerHTML=Array.from({length:8},(_,i)=>`<i style="width:${53+i*9}%;transform:rotate(${i*88+37}deg)"></i>`).join('')
one('.friends').innerHTML=moods.map((name,i)=>`<button aria-pressed="false">${face(i)}<span>${name}</span></button>`).join('')
const friends=all('.friends button'),characters=all('.friends svg')
let touch=-1,selected=-1
friends.forEach((el,i)=>{
 el.onclick=()=>{
  selected=selected===i?-1:i
  friends.forEach((x,k)=>x.setAttribute('aria-pressed',selected===k?'true':'false'))
  one('#playMood').textContent=selected===-1?'Try a face':moods[selected]+' selected in this demo. Tap again to clear.'
 }
 el.onmouseenter=()=>touch=i;el.onmouseleave=()=>touch=-1
})
const run=one('.on'),cursor=one('#cursor'),ping=one('#ping')
const seconds=Array.from({length:6},(_,i)=>{
 const el=document.createElement("img");el.src='img/seconds-'+i+'.webp';el.alt=''
 el.style.cssText='position:absolute;left:56.666667%;top:32.62136%;width:16.11111%;height:8.932039%;border-radius:0;opacity:0'
 one('#demo').insertBefore(el,ping);return el
})
const limit=x=>Math.max(0,Math.min(1,x))
const ease=t=>t*t*(3-2*t)
function taskFrame(time){
 const t=time%7700,clicked=t>=1270&&t<7220,p=ease(limit((t-350)/870)),q=limit((t-1150)/600),x=47.91,y=66.82
 run.style.opacity=clicked?1:0
 seconds.forEach((el,i)=>el.style.opacity=clicked&&i===Math.floor((t-1270)/1000)?1:0)
 cursor.style.display=t>185&&t<2190?'block':'none'
 cursor.style.left=(x-.48+(1-p)*13)+'%';cursor.style.top=(y-.36+(1-p)*15)+'%'
 cursor.style.opacity=limit((t-185)/270)*limit((2190-t)/400)
 cursor.style.transform='scale('+(1-.22*Math.sin(q*Math.PI))+')';cursor.style.transformOrigin='top left'
 ping.style.display=q>0&&q<1?'block':'none';ping.style.left=x+'%';ping.style.top=y+'%'
 ping.style.transform='scale('+(.35+q)+')';ping.style.opacity=1-q
}
function moodFrame(time){
 characters.forEach((el,i)=>{
  const phase=((time+3200-i*360)%3200)/3200
  const lift=phase<.36?Math.sin(Math.PI*phase/.36)**2:0
  const bump=touch===i?1:lift
  el.style.transform=`translateY(${-10*bump}%) rotate(${(i%2===0?-1:1)*(bump*9)}deg) scale(${1+.06*bump})`
 })
}
window.frame={taskFrame,moodFrame}
const pref=window.matchMedia('(prefers-reduced-motion:reduce)')
let paused=pref.matches,raf=0,t0=performance.now(),visible=new Set()
function animate(t){
 if(visible.has('launch'))taskFrame(t-t0)
 if(visible.has('feeling'))moodFrame(t-t0)
 if(!paused&&visible.size)raf=requestAnimationFrame(animate)
}
function play(reset){
 cancelAnimationFrame(raf)
 if(reset)t0=performance.now()
 one('#motion').textContent=paused?'Play motion':'Pause motion'
 one('#motion').setAttribute('aria-pressed',paused?'true':'false')
 document.documentElement.classList.toggle('still',paused)
 if(!paused&&visible.size)raf=requestAnimationFrame(animate)
}
const zoom=one('#zoom')
if(!isExport){
 all('.big').forEach(fig=>{
  const im=fig.querySelector('img')
  fig.tabIndex=0;fig.setAttribute('role','button');fig.setAttribute('aria-label','Enlarge image. '+im.alt)
  fig.onclick=()=>{const large=zoom.querySelector('img');large.src=im.src;large.alt=im.alt;zoom.showModal();zoom.querySelector('div').scrollLeft=0}
  fig.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();fig.click()}}
 })
 zoom.querySelector('button').onclick=()=>zoom.close()
 zoom.onclick=e=>{if(e.target===zoom)zoom.close()}
 one('#motion').onclick=()=>{paused=!paused;play(false)}
 pref.onchange=()=>{paused=pref.matches;play(false)}
 const watch=new IntersectionObserver(entries=>{for(let e of entries){
  let n=e.target.classList[0];if(e.isIntersecting)visible.add(n);else visible.delete(n)
 }play(true)})
 watch.observe(one('.launch'));watch.observe(one('.feeling'))
 document.addEventListener('scroll',()=>one('#read').style.width=limit(scrollY/(document.documentElement.scrollHeight-innerHeight))*100+'%',{passive:true})
 play(false)
}
