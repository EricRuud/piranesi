// Both the material pass and the depth reconstruction must agree on
// the same piece of stone, including when it is seen across a doorway.
// The paired spirals rise 12 m. The original galleries begin at 24 m.
export const elevation=`
uniform float byHeight;
// For a supersampled proof, retain the pitch and pen size of the
// destination plate. The live view has a one-to-one pixel ratio.
#ifndef PLATE_SCALE
#define PLATE_SCALE 1.0
#endif
float sunlightAtHeight(vec3 p){
 vec2 edge=abs(p.xz-vec2(-72.,-144.))-vec2(48.,24.);
 vec2 nave=abs(p.xz+vec2(240.))-vec2(120.);
 float west=max(p.x+360.,abs(p.z+288.)-168.);
 float outer=smoothstep(0.,5.,min(west,min(max(edge.x,edge.y),max(nave.x,nave.y))));
 float landing=mix(12.,24.,outer);
 return byHeight*(1.-night)*smoothstep(landing-8.,landing-.75,p.y);
}
`
const cuts=`
// Analytic cut at a single pitch. Integrate the narrow stroke over a
// pixel, and return the signed departure from the average coverage.
// Consequently changes of line spacing don't also change the exposure.
float incision(float x,float dx,float width){
 float d=abs(fract(x+.5)-.5);
 float a=max(.024,dx*.73);
 float r=width*.5;
 float area=clamp((r-d+a)/(2.*a),0.,1.)-clamp((a-r-d)/(2.*a),0.,1.);
 return (area-width)*(1.-smoothstep(.294,.51,dx));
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
 // The soft nib and the pixel footprint contribute independent
 // variances. Keep the nib fixed in the final print, even when a
 // proof uses several smaller samples inside a single output pixel.
 float f=dx*PLATE_SCALE;
 float a=sqrt(.0016+.56*f*f+.214*dx*dx);
 float d=abs(fract(x+j+.5)-.5);
 float w=width*(.94+.26*cos(2.249*x));
 float r=w*.5;
 // A smooth cumulative kernel has no abrupt change at the edge of
 // a stroke. Remove its mean before fading beyond the sampling limit.
 float area=smoothstep(-a,a,r-d)-smoothstep(-a,a,-r-d);
 return (area-w)*(1.-smoothstep(.322,.508,f));
}
float ruling(float t,float width,float pitch,float irregular){
 float fp=max(.000001,length(vec2(dFdx(t),dFdy(t))));
 float power=-log2(fp*(pitch+.44)*PLATE_SCALE);
 // Avoid arbitrarily fine rulings where the projected gradient
 // vanishes momentarily on a curving limb.
 power=min(8.,power);
 float rate=exp2(floor(power));
 float x=t*rate,dx=fp*rate;
 float blend=smoothstep(.09,.91,fract(power));
 float first=cutLine(x,dx,width,irregular);
 float second=cutLine(2.*x,2.*dx,width,irregular);
 return mix(first,second,blend)*inversesqrt(1.-1.32*blend*(1.-blend));
}
float cutPlate(vec3 lit,vec3 normal,vec3 grain,float fog){
 if(engraved<.5||mirror>.5)return 1.;
 vec3 q=platePoint;
 vec3 n=abs(normal);
 float y=dot(lit,vec3(.257,.655,.088));
 float shade=1.-smoothstep(.115,.585,y);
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
 upright=smoothstep(.09,.91,upright);
 #endif
 // In an eroded patch the graver changes direction in groups. Break a
 // long ruling at the scale of a hand and resume it at a different angle.
 float broken=.53*sin(dot(q,vec3(8.2,-4.3,7.8)))+.41*cos(dot(q,vec3(3.14,14.58,-5.12)));
 float chip=clamp(.42+roll*3.9+.49*broken+.22*wobble,0.,1.);
 float a=ruling(up,.092+.155*shade,4.08,.89*roll+.11*broken);
 float b=ruling(across,.088+.145*shade,3.98,-.67*roll);
 float c=ruling(diagonal,.084+.13*shade,4.76,.75*roll);
 float mainCut=mix(b,a,upright);
 float crossCut=mix(a,b,upright);
 float textureBias=clamp(.5+2.7*roll+.22*wobble,.0,1.);
 // A light plane gets one family of lines. The pencil returns across
 // the grain in shadow, with pressure changing over a patch of stone.
 float pressure=smoothstep(.48,.89,shade+.22*broken+.51*roll);
 float layers=mix(mainCut,c,.72*smoothstep(.52,1.,chip));
 layers+=pressure*((.08+.5*textureBias)*crossCut+(.32-.25*textureBias)*c);
 float strength=(.134+.51*shade+.18*pressure)*(1.-.81*fog)*(1.-.37*night);
 // Lift the point unevenly at the lit ends of a stroke. Use the
 // carving's coordinates so these gaps stay put when the camera moves.
 strength*=.62+.38*smoothstep(.08,.61,shade+.32*broken-.19*wobble);
 float scuff=(.034*(chip-.45)+.079*roll+.026*broken)*shade;
 // Leave glints in the darkest cuts, particularly on feathers and small
 // reliefs that would vanish into a wall of equally dense crosshatching.
 float reserve=0.;
 #if defined(TRAVELLER)
 // Fine short marks for faces. A coarse architectural crosshatch
 // through both eyes reads like a mesh at conversational distance.
 if(st.x< -4.5&&st.x> -5.5){
    layers=ruling(q.x+.31*q.z+.008*sin(58.*q.y+23.*q.x),.19,3.53,roll);
    strength*=.46;
    scuff*=.28;
 }else if(st.x< -2.){
    float line=ruling(across+.007*sin(31.*q.x+8.*q.y),.1+.115*shade,3.12,.41*roll);
    float accent=ruling(diagonal,.105+.091*shade,3.37,-.32*roll);
    layers=line+.37*pressure*accent;
    bool cornea=st.x> -4.5&&st.x< -2.5&&st.y>.5&&st.y<1.5;
    strength*=cornea?0.:.245;
    scuff*=.21;
 }else{
    // Fabric folds run down from the shoulder or waist. Turn the
    // parallel strokes with the cloth and cross only in the dark.
    float seam=q.x+.63*q.z+.28*q.y+.011*sin(27.*q.y+18.*q.x);
    layers=ruling(seam,.095+.103*shade,3.71,.27*roll)+.33*pressure*c;
    strength*=.61;
 }
 reserve=.032*shade;
 #elif defined(BIRD) || defined(FISH)
 reserve=(.093+.208*max(0.,normal.y))*shade;
 strength*=.69;
 #elif defined(RELIEF)
 reserve=.093*shade*max(0.,dot(normal,normalize(vec3(.47,.82,-.43))));
 strength*=.63;
 #elif defined(STATUE)
 float lightCatch=dot(normal,normalize(vec3(.47,.82,-.43)));
 reserve=shade*(.023+.097*max(0.,lightCatch)+.04*max(0.,normal.y));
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
 vec2 pixel=PLATE_SCALE/vec2(textureSize(viewTex,0));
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
 vec3 local=textureLod(viewTex,uv,1.67+log2(PLATE_SCALE)).rgb;
 float light=dot(local,vec3(.257,.655,.088));
 float broad=dot(textureLod(viewTex,uv,3.7+log2(PLATE_SCALE)).rgb,vec3(.257,.655,.088));
 float key=clamp(l+.32*(l-light)+.23*(light-broad),0.,1.);
 // Keep the same exposure on either side of a doorway. Atmospheric
 // perspective belongs to the air between the eye and the finished ink.
 float tone=.082+.925*smoothstep(.027,.462,key)+.21*(key-broad);
 float fade=1.-.51*smoothstep(34.,106.,dist);
 tone=mix(tone,.087+.96*pow(key,.69),night);
 float border=(.462*edge+.316*silhouette)*(.82+.34*grit);
 float burr=clamp((light-l-.024)*2.16,0.,.36);
 // A narrow nib deposits a little ink on adjoining fibres. Filter
 // coverage before the contrast curve. Stop at the outline of the
 // subject so the sky and the unprinted sea never bleed into paper.
 float spread=0.;
 if(mark>=.035){
   vec4 adjacent=vec4(textureLod(viewTex,uv-dx,0.).a,textureLod(viewTex,uv+dx,0.).a,
                     textureLod(viewTex,uv-dy,0.).a,textureLod(viewTex,uv+dy,0.).a);
   vec4 same=step(vec4(.035),adjacent);
   vec4 gap=abs(vec4(west,east,south,north)-z);
   same*=1.-smoothstep(vec4(.023),vec4(.11),gap/max(.000001,1.-z));
   spread=dot(same,adjacent-mark)*.076;
 }
 float stroke=clamp((mark+spread-.5)*(1.044+.266*grit),-.38,.61);
 float fibre=.043*(grit-.5)+.024*(noise(gl_FragCoord.xy*.41)-.5);
 float white=clamp(tone-stroke-fade*(border+burr)+fibre,0.,1.);
 if(mark<.035){
   // Draw through the soft planes with a much finer point. Keep dark
   // contours at the silhouette and only a hairline at internal creases.
   white=clamp(l+.118*(l-light)-.13*edge-.31*silhouette+.55*fibre,0.,1.);
 }
 white=mix(white,smoothstep(.07,.93,white),.42*(1.-night));
 vec3 paper=vec3(.997,.998,1.);
 vec3 ink=vec3(.022,.021,.024);
 vec3 printColor=mix(ink,paper,white);
 if(mark<.035)printColor=clamp(printColor+color-vec3(l),.009,1.);
 return printColor;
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
 float power=-log2(max(.00001,foot)*pitch*PLATE_SCALE);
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
