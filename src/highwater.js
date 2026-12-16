// Open reservoirs and the cistern at the foot of the stair. Reconstruct the bed from the
// opaque pass and intersect only the rectangular mouths of the four
// pools. There is one interface per level, no full-screen
// mirror allocated to a distant or hidden pool.
export const poolLight=`
uniform vec4 highPools[4];
float highPoolHit(vec3 ray,float distanceToStone,out vec4 pool){
 pool=vec4(0.);
 if((highPools[0].z<0.&&highPools[3].z<0.)||abs(ray.y)<.00001)return -1.;
 float limit=distanceToStone;
 for(int i=0;i<4;i++){
    vec4 cell=highPools[i];
    float t=(cell.z-eye.y)/ray.y;
    if(t<=.002||t>=limit||cell.z<0.||cell.z<level+.014)continue;
    vec2 local=eye.xz+ray.xz*t-cell.xy;
    vec2 bounds=i==3?vec2(2.99,2.49):vec2(5.98,7.98);
    if(any(greaterThan(abs(local),bounds)))continue;
    limit=t;pool=cell;
 }
 return limit<distanceToStone?limit:-1.;
}
vec3 highSurface(vec4 pool,vec3 ray,float hit,float back,vec2 uv){
 vec3 point=eye+ray*hit;
 vec2 p=point.xz-pool.xy;
 // The first spring and the two landings have different footprints.
 vec2 source=pool.x> -100.?vec2(0.,2.34):pool.y< -270.?vec2(0.,-6.91):vec2(0.,1.3);
 vec2 outflow=p-source;
 float radius=length(outflow);
 vec2 outward=outflow/max(radius,.001);
 vec2 current=vec2(0.,.15+.42*smoothstep(1.,7.8,p.y))+
    outward*pool.w*(1.-smoothstep(0.,5.,radius));
 vec3 storm=textureLod(swell,vec3(.185*p-current*.16,time*.148),0.).rgb-.5;
 vec3 comb=textureLod(swell,vec3(.45*p+storm.yz*.21,time*.31),0.).rgb-.5;
 vec2 slope=storm.gb*.32+comb.gb*.093;
 slope+=outward*pool.w*.143*cos(radius*6.37-6.7*time)*exp(-.43*radius);
 float wake=0.;
 for(int j=0;j<5;j++){
    float age=time-ripples[j].z;
    vec2 d=point.xz-ripples[j].xy;
    float r=length(d);
    float power=ripples[j].w*exp(-5.*abs(r-age*1.92)-.66*r);
    slope+=d/max(.01,r)*.35*power*sin(12.*r-age*21.);
    wake+=power;
 }
 vec3 normal=normalize(vec3(slope.x,1.,slope.y));
 vec3 sky=mix(vec3(.208,.48,.69),vec3(.84,.916,.98),.31+.66*overcast);
 if(ray.y>0.){
    // From below, confine the clear view to Snell's window. Beyond
    // its critical angle the bed is reflected back into the pool.
    vec3 air=refract(ray,-normal,1.333);
    float window=smoothstep(.64,.72,dot(ray,normal));
    vec2 trial=screenRay(point-eye+air*4.);
    vec2 sq=abs(trial-.5);
    float valid=1.-smoothstep(.41,.5,max(sq.x,sq.y));
    vec3 above=mix(sky,textureLod(viewTex,clamp(trial,.002,.998),.53).rgb,valid);
    float column=min(hit,15.);
    vec3 inside=mix(vec3(.015,.126,.162),above,window);
    return mix(vec3(.028,.32,.38),inside,exp(-vec3(.304,.109,.097)*column));
 }
 vec3 bent=refract(ray,normal,.75188);
 float thickness=min(10.,back-hit);
 vec2 trial=screenRay(point-eye+bent*min(3.8,thickness));
 vec2 edge=abs(trial-.5);
 float border=1.-smoothstep(.418,.499,max(edge.x,edge.y));
 vec2 glass=mix(uv,trial,.76*border);
 vec3 floorP=pos(glass,textureLod(depthTex,glass,0.).r);
 if(floorP.y>point.y-.008||dot(floorP-point,ray)<0.){
    glass=uv;
    floorP=eye+ray*back;
 }
 float depth=min(9.,length(point-floorP));
 vec3 bed=throughWater(glass,point,ray,normal,min(3.8,thickness)*border,.32);
 vec3 trans=exp(-vec3(.79,.295,.246)*depth);
 vec3 sunPath=refract(-sun,vec3(0.,1.,0.),.75188);
 vec2 light= floorP.xz+sunPath.xz/sunPath.y*max(0.,point.y-floorP.y);
 float caustic=textureLod(swell,vec3(light/8.,time*.092),0.).a;
 bed*=vec3(.57,.96,.94)+vec3(.28,.65,.49)*pow(1.83*caustic,2.);
 vec3 water=mix(vec3(.015,.294,.334),bed,trans);
 // Screen-space reflection of the far lip, piers, traveller and spray.
 // Unresolved rays leave through the sky. Reject samples that land
 // below the pool, or that would reflect the near bank twice.
 vec3 reflected=reflect(ray,normal),echo=sky;
 float previous=.04;
 for(int j=0;j<14;j++){
    float d=.15+float(j)*(.18+.092*float(j));
    vec3 probe=point+reflected*d;
    vec2 tap=screenRay(probe-eye);
    vec2 offset=abs(tap-.5);
    if(max(offset.x,offset.y)>.496)break;
    vec3 q=pos(tap,textureLod(depthTex,tap,0.).r);
    if(length(q-eye)>length(probe-eye)){previous=d;continue;}
    if(q.y<point.y-.016||dot(q-point,reflected)<.0)break;
    float hi=d,lo=previous;
    for(int k=0;k<4;k++){
       float mid=.5*(lo+hi);
       vec3 target=point+reflected*mid;
       vec2 st=screenRay(target-eye);
       vec3 other=pos(st,textureLod(depthTex,st,0.).r);
       if(length(other-eye)>length(target-eye))lo=mid;
       else{hi=mid;tap=st;q=other;}
    }
    float good=(1.-smoothstep(.26,.82,length(q-point-reflected*hi)))*
       (1.-smoothstep(.416,.495,max(offset.x,offset.y)));
    echo=mix(sky,textureLod(viewTex,tap,.81).rgb,good);
    break;
 }
 float cosine=clamp(-dot(ray,normal),0.,1.);
 float fresnel=.036+.88*pow(1.-cosine,4.4);
 vec3 result=mix(water,echo,fresnel);
 float shine=pow(max(0.,dot(reflected,sun)),256.);
 result+=vec3(1.,.92,.74)*shine*1.36*(1.-overcast);
 float turbulence=pool.w*exp(-(pool.y< -270.?1.28:.61)*radius)*1.58+wake*.87;
 float foam=smoothstep(.51,.91,turbulence+.74*storm.r+.47*comb.r);
 return mix(result,vec3(.77,.94,.91),foam*.83);
}
`
