// Each western vault has a stone compass. Its three counts use coprime
// periods, so adjacent vaults always differ, even at very great distances.
// Use the same compass in the register and on the low portico floor.
const stones=[
 ['Lapis','#214881'],
 ['Porphyry','#922f29'],
 ['Malachite','#146552'],
 ['Amber','#b06016'],
 ['Amethyst','#664387']
]
const mod=(x,n)=>(x%n+n)%n
export function compass(i,base){
 const level=base<0?(base+1)/11-1:base===0?0:(base-7)/11+1
 const points=5+mod(i*3+level,8)
 const beads=3+mod(i*2+level*3,7)
 const ink=mod(i+level*2,5)
 const [mineral,colour]=stones[ink]
 return {points,beads,colour,mineral,code:points<<16|beads<<8|ink,
   label:mineral+' · '+points+' points · '+beads+' pearls'}
}

export function rubbing({points,beads,colour}){
 const sector=180/points
 let ink='<circle r="98"/><circle r="93"/><circle r="74"/><circle r="69"/>'
 const x=(31*Math.sin(sector*Math.PI/180)).toFixed(2)
 const y=(-31*Math.cos(sector*Math.PI/180)).toFixed(2)
 for(let j=0;j<points;j++){
    ink+='<g transform="rotate('+j*360/points+')"><path fill="'+colour+'" d="M0 -68L'+x+' '+y+' 0 0 -'+x+' '+y+'Z"/><path stroke="#ead9af" d="M0 -65V-15"/></g>'
 }
 for(let j=0;j<beads;j++)ink+='<circle transform="rotate('+j*360/beads+')" cy="-83" r="5" fill="'+colour+'"/>'
 return '<svg viewBox="-102 -102 204 204" aria-hidden="true" stroke="'+colour+'" fill="none" stroke-width="3">'+
   ink+'<circle r="15" fill="#ead9af"/><circle r="7" fill="'+colour+'"/></svg>'
}

// Derivative width in the unfolded disc coordinates keeps the tips and
// rings quiet at grazing angles. Only the little pavement discs use this.
export const inlayGLSL=`
#ifdef PAVEMENT
vec3 inlay(vec2 p,vec3 key,vec3 stone){
 vec3 k=floor(key*255.+.5);
 float a=atan(p.x,p.y+.000001),r=length(p);
 float aa=clamp(length(fwidth(p))*.55,.0005,.12);
 // The coloured inks belong to the register. Translate each ink to
 // a different value in the stone rubbing on the pavement.
 vec3 pigment=vec3(.081+.066*k.b);
 vec3 silver=vec3(.616),ivory=vec3(.925),ebony=vec3(.041);
 float sector=3.14159265/k.r;
 float t=mod(a+sector,2.*sector)-sector;
 vec2 edge=vec2(.31*sin(sector),.31*cos(sector)-.68);
 vec2 v=r*vec2(sin(t),cos(t));
 float line=dot(vec2(abs(v.x),v.y-.68),normalize(vec2(-edge.y,edge.x)));
 vec3 enamel=mix(pigment*.62,pigment*1.28,smoothstep(-aa,aa,v.x));
 float trim=min(abs(line),abs(v.x));
 enamel=mix(silver,enamel,smoothstep(.007-aa,.007+aa,trim));
 vec3 slab=mix(enamel,ivory,smoothstep(.004-aa,.004+aa,line));
 slab=mix(slab,pigment,smoothstep(.693-aa,.693+aa,r));
 float q=mod(a+3.14159265/k.g,6.2831853/k.g)-3.14159265/k.g;
 float bead=length(r*vec2(sin(q),cos(q))-vec2(0.,.83));
 slab=mix(slab,ivory,1.-smoothstep(.048-aa,.048+aa,bead));
 slab=mix(slab,ivory,1.-smoothstep(.15-aa,.15+aa,r));
 slab=mix(slab,pigment,1.-smoothstep(.07-aa,.07+aa,r));
 float border=min(min(abs(r-.695),abs(r-.74)),min(abs(r-.93),abs(r-.98)));
 border=min(min(abs(r-.15),abs(bead-.055)),border);
 slab=mix(slab,silver,1.-smoothstep(.012-aa,.012+aa,border));
 float joint=min(abs(r-.719),abs(r-.956));
 slab=mix(slab,ebony,1.-smoothstep(.009-aa,.009+aa,joint));
 return slab*clamp(.88+1.38*(stone-.62),.46,1.2);
}
#endif
`
