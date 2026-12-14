// Worn chalk and marble letters are placed on the pavement in world units.
// A character is a series of strokes on an eight by eight grid.
import {letters} from './keepsakes.js'
import {Surface,blend} from './natural.js'
const alphabet={...letters,D:'00085887716000',G:'870717001070848444',J:'7888817001',K:'0008 880480',O:'107081877818070110',V:'084088',W:'0820456088',X:'0880 0088',Z:'08880080','?':'0718788785744342 4041'}
function strokes(text,cx,cz,w,h,visit){
 const x=cx-w*(text.length*5.5-1.5)
 for(const [i,char] of [...text].entries()){
   for(const line of (alphabet[char]||'').split(' ')){
     const pos=j=>[x+w*(11*i+Number(line[j])),cz-h*Number(line[j+1])]
     for(let j=0;j+3<line.length;j+=2)visit(pos(j),pos(j+2))
   }
 }
}
let shingle,chalk
export function beachLetters(put,M,random){
 if(shingle)return put(shingle,M.botany,0,0,0,1,1,1,0xffffff)
 const g=new Surface()
 function write(a,b){
   const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.081)
   for(let i=0;i<n;i++){
     const [x,z]=blend(a,b,i/n),w=.038+.026*random()
     const c=.89+.26*random()
     g.oval([x+.026*(random()-.5),.022,z+.032*(random()-.5)],[w,.023+.02*random(),.053],[c,c*.972,c*.87],8,.21*random())
   }
 }
 strokes('ARE YOU',7.56,-15.92,.057,.076,write)
 strokes('MATTHEW ROSE',7.56,-15.04,.057,.076,write)
 strokes('SORENSEN?',7.56,-14.16,.057,.076,write)
 put(shingle=g.geometry(),M.botany,0,0,0,1,1,1,0xffffff)
}
export function messages(put,M,rand){
 if(chalk)return put(chalk,M.botany,0,0,0,1,1,1,0xffffff)
 const g=new Surface()
 const ivory=[1.37,1.31,1.16],blue=[.173,.417,.704]
 function trace(color,fade=0){
   return (a,b)=>{
     const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.011)
     for(let j=0;j<3;j++)for(let i=0;i<n;i++){
       if(rand()<fade)continue
       const c=blend(color,[.57,.511,.381],.29*rand()+.55*fade)
       const dx=b[0]-a[0],dz=b[1]-a[1],r=(.001+.0015*rand())/(Math.hypot(dx,dz)||1)
       const v0=rand()-.5
       g.grid(1,1,(u,v)=>{
          const [x,z]=blend(a,b,(i+v)/n),w=(u-.5+v0)*r
          return [[x-w*dz+.002*rand(),.003+j*.0004,z+w*dx+.002*rand()],c,[-1,v]]
       })
     }
   }
 }
 // Scraps of the exchange, interpreted in short phrases.
 for(const [i,s] of ['I AM LOOKING','FOR SOMEONE','WHO VANISHED','CAN YOU HELP','ME FIND HIM?'].entries())
   strokes(s,5.43,-20.09+i*.118,.0058,.0104,trace(ivory,.088))
 for(const [i,s] of ['GO BACK','PLEASE','THE FLOOD'].entries())
   strokes(s,6.43,-20.04+i*.225,.009,.016,trace(blue,i===2?.69:.08))
 put(chalk=g.geometry(),M.botany,0,0,0,1,1,1,0xffffff)
}
