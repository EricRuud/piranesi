const {min,max,sign,sqrt}=Math
export function flux(up,down,bottom,top,width){
 const high=max(up,down),low=min(up,down)
 const wet=max(0,min(high,top)-bottom)
 // Submerged area carries the entire pressure difference. Integrate the
 // square-root velocity over the exposed part of the aperture.
 const flooded=max(0,min(low,top)-bottom)
 const free=wet>flooded?2/3*((high-bottom-flooded)**1.5-(high-bottom-wet)**1.5):0
 return .62*width*sqrt(19.62)*sign(up-down)*(flooded*sqrt(high-low)+free)
}
