// Inside face of the paired stone piers where the arches spring from
// the capital. Each course ends just under a finger hold. The bottom
// course is flush with the abacus, the last with the gallery handrail.
const {abs,max,min,sign}=Math
function ramp(t){
 t=min(1,max(0,t))
 return t*t*(3-2*t)
}
export function projection(h){
 return 1.73-.42*ramp((h-16.64)/2.1)-.66*ramp((h-20.6)/3.29)
}
// Cross galleries project over the doorway. Put a stepped corbel under
// each end. The little string courses project beyond the rough stone.
export const jamb=7.18
export function corbelFace(h){
 return 21.53-1.63*ramp((h-20.48)/2.24)
}
export function corbels(box,ornament){
 for(const s of [-1,1])for(const d of [-1,1]){
    const x=s*jamb
    for(let i=0;i<12;i++){
       const top=17.136+.5*i
       const face=corbelFace(top),depth=22.82-face
       const w=1.8+.064*(i%2)+.255*ramp((i-6)/5)
       box(x,top-.248,d*(face+.5*depth+.03),w,.491,depth-.06,i%3?0xe0d2b7:0xc4b69d)
       box(x,top-.036,d*(face+.5*depth),w+.088,.091,depth,0xfff1d5)
       for(const edge of [-1,1])box(x+edge*(w/2-.095),top-.284,d*(face+.061),.084,.394,.089,0xb5a387)
    }
    box(x,22.82,d*21.32,2.35,.372,2.97,0xd3c7ad)
    ornament(x,d)
 }
}
export function springing(box,x,z){
 const s=sign(x)
 box(x,16.197,z,3.246,.204,3.62,0xe3d7c1)
 for(const d of [-1,1]){
    const end=abs(z)===18&&d===sign(z)
    box(x-s*1.224,16.482,z+d*1.714,1.013,.386,1.191,0xe3d7c1)
    // The two inner reveals widen towards the entablature. Their
    // outer counterparts terminate at the transverse gallery.
    for(let j=0;j<15;j++){
       const top=17.136+j*.5
       const r=projection(top)
       const centre=end?1.49:1.58+.68*ramp((top-18.9)/2.97)
       const width=end?.55:.97+.084*(j%2)
       const side=z+d*centre
       const stone=j%3===1?0xd6c8ae:0xe3d7c1
       box(x-s*(r-.467),top-.248,side,.878,.486,2*width,stone)
       box(x-s*(r-.071),top-.033,side,.142,.092,2*width+.056,0xfff3d8)
       for(const edge of [-1,1]){
          box(x-s*(r-.082),top-.285,side+edge*(width-.084),.136,.392,.112,0xb9ab96)
       }
    }
    // A solid newel receives the rail at the head of each climb.
    const centre=end?1.49:2.26
    const width=end?.5:.627
    const side=z+d*centre
    box(x-s*.412,24.773,side,.431,1.33,2*width,0xe3d7c1)
    box(x-s*.41,25.495,side,.495,.248,2*width+.12,0xfff3d8)
    for(const edge of [-1,1])box(x-s*.619,24.77,side+edge*(width-.101),.052,1.19,.105,0xb9ab96)
 }
}
