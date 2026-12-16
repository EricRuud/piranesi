// The mouths of the air chambers are cut at nine heights. Flood and
// ebb open opposite ranks. A neighbouring pair can breathe together.
const {abs,min,max,exp,sqrt}=Math
const holes=[-1.48,-.87,-.29,.24,1.19,2.56,4.58,6.73,8.75]
const notes=[1,9/8,4/3,3/2,5/3,2,9/4,8/3,3]
export const pipes=[]
for(const side of [-1,1])for(let j=0;j<holes.length;j++){
 const u=j/8
 const ratio=notes[j]*(side<0?1:.75)
 const bore=29/ratio
 pipes.push({side,j,x:side*(7.05+1.99*j),z:-14.7-4.1*u*(2-u),
   lip:holes[j],width:.42+max(0,holes[j])*.12,bore,
   top:10.5+bore,r:.73-.18*u,hz:110*ratio})
}
export function breath(pipe,{height,north,south}){
 const flux=(north-south)*.5
 const head=(height-pipe.lip)/pipe.width
 const pressure=max(0,-pipe.side*flux)
 return sqrt(pressure/(75+pressure))*exp(-1.12*head*head)
}
export function pipeWalls(n,piers){
 if(n< -1||n>=5)return
 for(const {x,z,r,top} of pipes)if(top>n*12)piers.push({x,z,r:r+.14,height:min(12,top-12*n)})
}
