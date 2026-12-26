'use strict'
const moods=['Calm','Good','Okay','Scattered','Tired']
function face(n){
const colors=["#a1cdb2","#ffce55","#ff9e72","#c0acec","#98c5e0"]
const bloom=(petals,deep,tilt=0)=>{
 const x=[]
 for(let j=0;j<petals*2;j++){
  let a=Math.PI*j/petals+tilt,r=33-(j%2)*deep
  x.push([36+r*Math.cos(a),36+r*Math.sin(a)])
 }
 return x.map(([a,b],i)=>{let [c,d]=x[(i+1)%x.length];return (i?'':'M'+[(x[x.length-1][0]+a)/2,(x[x.length-1][1]+b)/2])+'Q'+[a,b]+' '+[(a+c)/2,(b+d)/2]}).join('')+'Z'
}
const shape=[
 `<path d="M12 49C0 47 2 29 13 27C9 14 22 7 30 11C38-1 55 5 56 18C68 19 73 31 65 40C72 53 59 63 49 60C45 71 26 70 24 60C17 63 9 58 12 49Z"/>`,
 `<path d="${bloom(12,13,-Math.PI/2)}"/>`,
 '<path d="M7 37C4 20 15 9 30 8C51 4 63 17 65 37C66 55 56 64 38 64C18 65 8 58 7 37Z"/>',
 '<path d="M11 28Q-1 8 22 16Q28 -5 38 15Q57 -6 54 22Q77 18 60 35Q82 53 55 51Q61 76 40 58Q24 79 23 54Q-4 65 12 43Q-9 34 11 28Z"/>',
 '<path d="M6 38Q7 22 23 16Q46 4 58 22Q79 50 56 60Q24 70 10 56Q2 49 6 38Z"/>'
][n]
const expressions=[
 '<path d="M21 32q4 5 8 0m14 0q4 5 8 0M31 42q5 5 10 0"/>',
 '<path d="M23 32q3-5 6 0m14 0q3-5 6 0M29 39q7 11 14 0"/>',
 '<path d="M25 31v3m21-3v3M33 43h7"/>',
 '<path d="M21 30q6-6 9 0t-4 5q-4 0-1-3m17 0q5-7 9-1t-4 5q-4 0-1-3M30 46q3-6 6-3t6-1"/>',
 '<path d="M18 35q4 4 9 0m13 0q4 4 9 0"/><ellipse cx="33" cy="44" rx="2.3" ry="3"/><path d="M54 15h7l-7 8h7M61 4h6l-6 6h6" stroke-width="1.9"/>'
][n]
return `<svg viewBox="0 0 72 72" aria-hidden="true" class="face"><g fill="${colors[n]}">${shape}</g><g fill="none" stroke="#293832" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${expressions}</g></svg>`
}

window.SaturnFaces = {moods,face}
