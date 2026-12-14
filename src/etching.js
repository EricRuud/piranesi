const cuts=`
// Analytic cut at a single pitch. Integrate the narrow stroke over a
// pixel, and return the signed departure from the average coverage.
// Consequently changes of line spacing don't also change the exposure.
float incision(float x,float dx,float width){
 float d=abs(fract(x+.5)-.5);
 float a=max(.021,dx*.51);
 float r=width*.5;
 float area=clamp((r-d+a)/(2.*a),0.,1.)-clamp((a-r-d)/(2.*a),0.,1.);
 return (area-width)*(1.-smoothstep(.373,.60,dx));
}
`
// Two passes share the existing RGBA8 view target. RGB retains the original
// light (including for reflection and refraction). A is reserved for the
// engraved strokes. Zero means sky or liquid and bypasses the print pass.
export const burin=`
uniform float engraved;
varying vec3 platePoint;

${cuts}
// Powers of two share every second stroke. Cross-fade nested sets as
// perspective changes, keeping their origins fixed to the carving.
float cutLine(float x,float dx,float width,float offset){
 float j=.051*sin(x*1.724)+offset+.046*cos(x*.623);
 return incision(x+j,dx,width*(.95+.175*cos(2.249*x)));
}
float ruling(float t,float width,float pitch,float irregular){
 float fp=max(.000001,length(vec2(dFdx(t),dFdy(t))));
 float power=-log2(fp*pitch);
 float rate=exp2(floor(power));
 float x=t*rate,dx=fp*rate;
 float blend=smoothstep(.09,.91,fract(power));
 float first=cutLine(x,dx,width,irregular);
 float second=cutLine(2.*x,2.*dx,width,irregular);
 return mix(first,second,blend)*inversesqrt(1.-1.54*blend*(1.-blend));
}
float cutPlate(vec3 lit,vec3 normal,vec3 grain,float fog){
 if(engraved<.5||mirror>.5)return 1.;
 vec3 q=platePoint;
 vec3 n=abs(normal);
 float y=dot(lit,vec3(.257,.655,.088));
 float shade=1.-smoothstep(.09,.89,y);
 float roll=grain.r-grain.g*.45-.32;
 float wobble=sin(dot(q,vec3(2.24,3.86,-2.33)))+.58*sin(dot(q,vec3(-7.66,5.14,2.74)));
 // Uprights have a long ruling along the shaft. Soffits and ledges
 // receive a fan of shallower strokes. The two need not meet at 90°.
 float up=q.x+.733*q.z+.023*q.y+.008*wobble;
 float across=q.y+.212*q.x-.274*q.z+.008*wobble;
 float diagonal=.77*q.y+.597*q.z-.78*q.x+.014*wobble;
 float upright=1.-smoothstep(.27,.74,n.y);
 #if defined(PAVEMENT)
 across=q.z+.126*q.x+.011*wobble;
 up=q.x-.273*q.z;
 #elif defined(STATUE) || defined(BIRD) || defined(TRAVELLER) || defined(KELP) || defined(FISH) || defined(BOTANY)
 // On sculpted surfaces, bow a family of cuts over the volumes. The
 // coordinate belongs to the moving part, including on individual limbs.
 vec3 bend=sin(q.yzx*vec3(5.7,8.6,7.1)+q.zxy*vec3(1.96,3.11,-2.17));
 up=q.x+.71*q.z+.31*q.y+.075*bend.x+.033*bend.z;
 across=q.y-.428*q.z+.24*q.x+.047*bend.y-.068*bend.z;
 diagonal=q.y*.94+q.z*.47-q.x+.063*bend.x;
 upright=.128+.66*upright;
 #endif
 // In an eroded patch the graver changes direction in groups. Break a
 // long ruling at the scale of a hand and resume it at a different angle.
 float broken=.53*sin(dot(q,vec3(8.2,-4.3,7.8)))+.41*cos(dot(q,vec3(3.14,14.58,-5.12)));
 float chip=clamp(.42+roll*3.9+.49*broken+.22*wobble,0.,1.);
 float a=ruling(up,.175+.255*shade,3.81,.89*roll+.11*broken);
 float b=ruling(across,.157+.266*shade,3.58,-.67*roll);
 float c=ruling(diagonal,.143+.221*shade,4.28,.75*roll);
 float mainCut=mix(b,a,upright);
 float crossCut=mix(a,b,upright);
 float textureBias=clamp(.5+2.7*roll+.22*wobble,.0,1.);
 float layers=mix(mainCut,c,chip*.68)+(.047+.49*textureBias*shade*shade)*crossCut+(.41-.34*textureBias)*shade*c;
 float strength=(.163+.281*shade)*(1.-.75*fog);
 float scuff=(.054*(chip-.45)+.13*roll+.038*broken)*shade;
 // Leave glints in the darkest cuts, particularly on feathers and small
 // reliefs that would vanish into a wall of equally dense crosshatching.
 float reserve=0.;
 #if defined(BIRD) || defined(FISH) || defined(TRAVELLER)
 reserve=(.093+.208*max(0.,normal.y))*shade;
 strength*=.69;
 #elif defined(RELIEF)
 reserve=.093*shade*max(0.,dot(normal,normalize(vec3(.47,.82,-.43))));
 strength*=.63;
 #elif defined(STATUE)
 float lightCatch=dot(normal,normalize(vec3(.47,.82,-.43)));
 reserve=shade*(.042+.169*max(0.,lightCatch)+.052*max(0.,normal.y));
 strength*=.84;
 #elif defined(PAVEMENT)
 reserve=.132*shade*max(0.,normal.y);
 strength*=.74;
 #endif
 return clamp(.5+strength*layers+scuff-reserve,.04,.99);
}
`

export const impression=`
uniform float engraved;
// Work in reciprocal camera depth to make a planar slope cancel out.
// A discontinuity in this second difference describes an occluding
// contour or a crease. Ink it on the nearer face, never on the sky.
float rim(float center,float a,float b){
 float curvature=abs(a+b-2.*center);
 float foreground=max(center-min(a,b),0.);
 return min(curvature,foreground*1.8)/max(center,.000001);
}
vec3 printPlate(vec2 uv,vec3 color,float mark,float z,float dist,float grit){
 vec2 pixel=1./vec2(textureSize(viewTex,0));
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 float center=inverseView[3].w+(2.*z-1.)*inverseView[2].w;
 float k=inverseView[2].w*2.;
 float west=textureLod(depthTex,uv-dx,0.).r;
 float east=textureLod(depthTex,uv+dx,0.).r;
 float south=textureLod(depthTex,uv-dy,0.).r;
 float north=textureLod(depthTex,uv+dy,0.).r;
 float a=rim(center,center+k*(west-z),center+k*(east-z));
 float b=rim(center,center+k*(south-z),center+k*(north-z));
 float edge=smoothstep(.002,.019,max(a,b));
 float silhouette=smoothstep(.041,.22,max(a,b));
 float l=dot(color,vec3(.257,.655,.088));
 vec3 local=textureLod(viewTex,uv,1.67).rgb;
 float light=dot(local,vec3(.257,.655,.088));
 float broad=dot(textureLod(viewTex,uv,3.7).rgb,vec3(.257,.655,.088));
 float key=clamp(l+.32*(l-light)+.23*(light-broad),0.,1.);
 float tone=.114+.907*pow(key,.68)+.053*(key-.31);
 tone+=.101*(key-broad)-.083*smoothstep(.16,.58,broad)*(1.-smoothstep(.49,.79,broad));
 float fade=1.-.79*smoothstep(21.,82.,dist);
 // Preserve empty paper in sun. Let shadows join into broad dark masses
 // close to the eye. Reduce the pull on a moonless wall.
 float nearField=1.-smoothstep(4.,36.,dist);
 float body=1.-smoothstep(.26,.63,key);
 tone+=(.063+.048*nearField)*smoothstep(.41,.83,key);
 tone-=(.064+.181*nearField)*body*(1.-.81*night);
 float border=(.329*edge+.251*silhouette)*(.71+.43*grit);
 float burr=clamp((light-l-.035)*1.7,0.,.29);
 float stroke=clamp((mark-.5)*(.73+.51*grit),-.33,.53);
 float fibre=.122*(grit-.5)+.038*(noise(gl_FragCoord.xy*.41)-.5);
 float white=clamp(tone-stroke-fade*(border+burr)+fibre,.019,1.);
 vec3 paper=vec3(.968,.943,.861);
 vec3 ink=vec3(.052,.045,.041);
 return mix(ink,paper,white);
}
`

// The sea shares the inks of the House, but the printing surface is
// moving. Pull each stroke back along the horizontal particle orbit.
// Use unperturbed ray differentials for spacing. Foam and ripples
// may bend the cut, but never cause the line set to switch abruptly.
export const runningInk=`
${cuts}
uniform highp sampler3D drift;
float swellMark(float x,float foot,float pitch,float width,float offset){
 float power=-log2(max(.00001,foot)*pitch);
 float rate=exp2(floor(power));
 float t=x*rate;
 float blend=smoothstep(.06,.94,fract(power));
 return mix(incision(t+offset+.061*sin(t*1.717),rate*foot,width),
            incision(2.*t+offset+.061*sin(t*3.434),2.*rate*foot,width),blend);
}
vec3 inkSea(vec3 rgb,vec2 q,vec2 slope,float clock,float chop,float crest,float foam,
            float trail,float amplitude,float foot,float grit){
 vec4 flow=textureLod(drift,vec3(q,clock)/9.6+vec3(.5/128.,.5/128.,.5/96.),0.);
 vec2 displacement=(flow.xy-.50196)*.12814;
 float compression=(flow.z-.50196)*.6623;
 float spindrift=flow.w*(.37+.63*surge)*(1.-lake);
 // A cut follows the long wave front. Keep its bearing independent of
 // the tide clock so a new direction of swell cannot rotate the entire sea.
 vec2 axis=vec2(.247,.969);
 vec2 side=vec2(-axis.y,axis.x);
 vec2 s=q-displacement*amplitude;
 float warp=dot(slope,axis);
 float width=clamp(foot,0.,.46);
 float v=dot(s,side),u=dot(s,axis);
 float eddy=noise(vec2(v*.93,u*2.)+vec2(.05,.21)*clock)-.5;
 float split=noise(vec2(2.*v,12.*u)+vec2(.17,-.12)*clock)-.5;
 float grain=noise(s*vec2(7.,18.)+clock*vec2(.12,.26))-.5;
 float driftLine=dot(displacement,axis)*amplitude;
 float d=u-.32*chop+.223*eddy+.036*sin(2.3*v+1.39*u+.49*clock);
 float other=u-.27*v+.172*eddy+.056*sin(v*3.1+clock*.613)-.24*chop;
 float y=dot(rgb,vec3(.257,.655,.088));
 float ink=clamp(.87-y,0.,1.);
 float stretch=clamp(.11*crest+.48*spindrift+.12*trail,0.,.76);
 float streak=clamp(warp*1.16+compression*.73,-.45,.45);
 float varied=.15*grain+.73*eddy+.48*split+streak;
 float primary=swellMark(d,foot,3.13,.147+.26*ink,varied);
 float crossCut=swellMark(other,foot,3.93,.147+.2*ink,.74*grain-.43*varied);
 // Line segments end independently, particularly in the path of
 // reflected light. Short curved flecks collect on the crests.
 float density=smoothstep(-.36,.31,split+compression+eddy);
 float filament=swellMark(d-.12*other,foot,5.3,.197,.12*sin(13.*other)+.51*varied);
 float layer=mix(crossCut,primary,density)+filament*(.18+foam);
 // Two stationary bearings on the sea, seen in foreshortening. A turn
 // of the head changes the weighting, never the position of either cut.
 vec2 acrossView=normalize(inverseView[0].xz);
 float oblique=smoothstep(.29,.924,abs(dot(acrossView,axis)));
 float sideCut=swellMark(v+.083*u+.142*eddy-.198*chop,foot,3.38,.142+.247*ink,split+.55*grain);
 layer=mix(layer,sideCut*(.36+.81*density)+.13*filament,oblique);
 float white=.03+1.062*pow(clamp(y,0.,1.),1.13);
 white+=.4*compression+.19*warp+.14*spindrift+.089*(grit-.5);
 white-=.74*driftLine+.05*eddy*(1.-lake);
 white-=(.231+.185*ink)*layer*(1.-stretch)*(1.-smoothstep(.068,.45,width));
 white+=stretch*(.4+.29*filament);
 white=mix(white,1.,.74*smoothstep(.72,1.21,y));
 vec3 paper=vec3(.958,.946,.897);
 // Prussian blue in the grooves, a weaker blue wash in the half
 // tones. Reserve the original cream paper for broken crests and foam.
 float dye=clamp(.21+.9*max(layer,0.)+.27*ink-.166*stretch,0.,1.);
 vec3 pigment=mix(vec3(.034,.058,.086),vec3(.005,.205,.535),dye);
 return mix(pigment,paper,clamp(white,.015,1.));
}
`
