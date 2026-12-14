// A capriccio. Ink lines are cut in multiple directions, with deeper bites on
// the shadow faces. All marks are fixed at print time, not on the render loop.
import {writeFile} from 'node:fs/promises'
let seed=1314
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const n=x=>Math.round(x*10)/10,ink='#211a12',paper='#f1e4c9'
let art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 425" width="1000" height="425"><defs>'
for(let i=0;i<5;i++){
 art+='<pattern id="cut'+i+'" patternUnits="userSpaceOnUse" width="53" height="53" patternTransform="rotate('+[18,-23,16,28,-17][i]+')"><path fill="'+paper+'" d="M0 0h53v53H0z"/>'
 for(let j=0;j<=i;j++){
   let p='',count=[6,11,12,16,22][j]
   for(let k=0;k<count;k++){
     const y=n(k*53/count)
     p+='M0 '+y+'q16 '+n(rand()*2-1)+' 33 '+n(rand()*1.6-1)+'L53 '+y
   }
   art+='<path d="'+p+'" stroke="'+ink+'" stroke-width="'+[.46,.72,.79,1.11,1.3][j]+'" transform="rotate('+[0,90,0,90,0][j]+' 26.5 26.5)" fill="none"/>'
 }
 art+='</pattern>'
}
art+='</defs><g stroke="'+ink+'" fill="none" stroke-linejoin="round" stroke-linecap="round">'
function line(d,w=1,f='none'){art+='<path d="'+d+'" stroke-width="'+n(w)+'" fill="'+(typeof f==='number'?'url(#cut'+f+')':f)+'"/>'}
function stroke(x,y,a,b,w=.7){
  const j=rand()*2-.9
  line('M'+n(x-j)+' '+n(y)+'Q'+n((x+a)*.5+j)+' '+n((y+b)*.5-j)+' '+n(a+j)+' '+n(b),w*(.45+rand()))
}
function rect(x,y,w,h,f,d=1){line('M'+n(x)+' '+n(y)+'h'+n(w)+'v'+n(h)+'h'+n(-w)+'Z',d,f)}
function arch(x,y,r,b,t,tone){
 const p=(a,h)=>n(x+Math.cos(a)*h)+' '+n(y-Math.sin(a)*h)
 line('M'+n(x-r-t)+' '+b+'V'+y+'a'+(r+t)+' '+(r+t)+' 0 0 1 '+2*(r+t)+' 0V'+b+'h-'+t+'V'+y+'a'+r+' '+r+' 0 0 0 -'+2*r+' 0V'+b+'Z',1.3,tone)
 for(let j=0;j<5;j++){
  let h=r+t*[.04,.24,.27,.87,.94][j]+rand()
  line('M'+p(Math.PI,h)+'A'+n(h)+' '+n(h)+' 0 0 1 '+p(0,h),j===0?2:.8)
 }
 let count=2*Math.floor(r/10)+9
 for(let k=0;k<=count;k++){
   const a=k*Math.PI/count
   line('M'+p(a,r-2)+'L'+p(a,r+t+rand()*5),rand()+.7)
   if(k%3===1)line('M'+p(a+.028,r+1)+'L'+p(a+.02,r+t*.62),.6)
 }
 for(const s of [-1,1]){
  const a=x+(s<0?-r-t:r)
  for(let h=y;h<b;h+=Math.round(t*.49)+4)stroke(a,h,a+t+3,h-1,1.25)
  rect(a-6,y-5,t+12,6,0)
  rect(a-4,y+2,t+9,7,3)
  rect(a-2,y+10,t+4,3,1)
  for(let j=1;j<8;j++)stroke(a+j*1.19,y+14,a+j*1.19,b)
 }
}
function stairs(x,y,d,h,k,shade){
 let path='M'+x+' '+y
 for(let j=0;j<k;j++)path+='h'+d+'v-'+h
 line(path+'v21L'+x+' '+(y+42)+'Z',1.4,shade)
 for(let j=0;j<k;j++){
    let a=x+j*d,b=y-j*h
    stroke(a-2,b+2,a+d+3,b+2,1.9)
    if(j%4===0)stroke(a,b,a,b-26,1.5)
 }
 for(let j=0;j<3;j++)stroke(x,y-25+j*3,x+k*d,y-h*k-25+j*2,1.45)
}
function figure(x,y,h,s){
 art+='<g transform="translate('+x+' '+y+') scale('+s*h/22+' '+h/22+')">'
 line('M0 0l1-8 -4 6 -2-1 4-8 -1-5 3-2 -1-3 2-1 2 3 -1 2 4 5 4-2 -4 4 -4-3 1 5 -1 8Z',.6,ink)
 art+='</g>'
}
art+='<g opacity=".42">'
for(let i=0;i<65;i++){
 const x=rand()*900,y=rand()*245
 stroke(x,y,x+40+rand()*180,y-40*rand(),.42)
}
for(let i=0;i<6;i++)arch(220+i*122,233,52,387,11,0)
for(let i=0;i<5;i++)arch(380+i*74,173,31,229,7,0)
stairs(358,312,8,4,34,0)
art+='</g>'
arch(531,212,155,421,38,1)
stairs(721,340,-11,5,24,2)
arch(704,277,103,446,32,2)
rect(664,-20,66,175,2)
for(let i=0;i<8;i++)stroke(665,9+i*20,732,4+i*20,1.3)
line('M525 105L1100 4V63L572 126Z',2,3)
for(let i=0;i<11;i++)stroke(537,104+i*2.3,1053,12+i*4,1.25)
arch(326,187,204,456,61,3)
arch(310,184,191,458,47,1)
for(let i=0;i<53;i++)stroke(548,151+i*5,610,143+i*5,1)
stairs(203,414,13,6,31,2)
figure(385,328,22,1);figure(415,316,17,-1);figure(543,260,12,1)
line('M-20 55L238 160V186L-20 115Z',2,3)
for(let i=0;i<7;i++)stroke(-5,54+i*6,239,163+i*3,1.9)
arch(483,193,355,461,103,3)
for(const x of [5,837]){
 rect(x,204,146,231,3,2)
 for(let i=0;i<8;i++){
  const b=214+i*30
  stroke(x,b,x+146,b+5,2.1);stroke(x,b-3,x+136,b+3,1.2)
  stroke(x+37+i%2*42,b,x+41+i%2*42,b+30,1.4)
 }
 for(let i=0;i<4;i++)rect(x-9*i,201-i*9,146+i*18,9,i%2?1:4)
}
for(let i=0;i<5;i++)line('M136 '+(106+i*2)+'Q438 '+(269+i*2)+' 857 '+(66+i*2),i===2?2:1)
for(const [x,y,k] of [[212,0,35],[769,0,32],[739,79,18],[174,176,19]]){
 for(let i=0;i<k;i++){
   const a=x+Math.round(Math.sin(i*.15)*3),b=y+i*8
   line('M'+a+' '+b+'c-5 0 -4 12 0 12s5 -12 0 -12Zm0 8v7',1+rand()*1.6)
 }
}
stairs(1010,262,-17,8,22,4)
figure(829,171,32,-1)
line('M-10 335L336 398 490 450H-10Z',2,4)
line('M1010 260L541 428H1010Z',2,4)
for(let i=0;i<88;i++){
 const x=rand()*903,y=365+rand()*60
 stroke(x,y,x+rand()*140,y+rand()*3,rand()*2.1)
}
for(const [x,y] of [[426,211],[448,205],[402,231],[403,202],[438,220]])line('M'+x+' '+y+'q6 -1 8 4q1 -5 8 -7q-4 3 -7 9Z',.6,ink)
art+='</g></svg>'
await writeFile('assets/portico.svg',art)
