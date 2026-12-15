// A view through the high window beyond the eastern door. The disc and
// its corona are sampled along the same rays as the water reflection.
export const moonDirection=`const vec3 moonDir=vec3(.96453,.26399,0.);`
export const moonlight=`
uniform sampler2D luna;
${moonDirection}
float starField(vec2 q){
  vec2 cell=floor(q);
  vec3 h=fract(cell.xyx*vec3(.1713,.1099,.1937));
  h+=dot(h,h.zyx+33.3);
  vec3 seed=fract((h.zyx+h.xxy)*h.yzz);
  float glow=1.-smoothstep(.002,.104,length(fract(q)-.17-seed.xy*.66));
  return glow*pow(seed.z,14.);
}
vec3 midnight(vec3 ray){
  vec3 up=vec3(-moonDir.y,moonDir.x,0.);
  float d=dot(ray,moonDir);
  vec2 tangent=vec2(ray.z,dot(ray,up));
  vec2 p=tangent/.0687;
  float r=length(p);
  float a=max(0.,d);
  vec3 sky=vec3(.036,.073,.153)+vec3(.089,.136,.165)*exp(-3.3*abs(ray.y));
  if(d<0.)return sky;
  sky+=vec3(.106,.177,.26)*pow(a,18.);
  sky+=vec3(.25,.349,.506)*exp(-r*1.37);
  sky+=vec3(.19,.22,.258)*exp(-max(0.,r-1.)*7.);
  vec2 q=tangent*113.;
  sky+=vec3(.71,.82,.93)*(starField(q)+.35*starField(q*1.49+.4))*smoothstep(1.45,4.3,r);
  float textureValue=texture2D(luna,.499*p+.5).r;
  vec3 disc=vec3(.303,.346,.398)+vec3(.76,.717,.623)*textureValue;
  return mix(sky,disc,1.-smoothstep(.98,1.012,r));
}
`
