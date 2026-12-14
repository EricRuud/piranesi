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
