// Orthographic relief plates. Bake local ambient visibility and tangent
// normals separately so the carvings still pick up the hall's changing light.
#include "tracer.hpp"
#include <chrono>
struct Pixel{float x=0,y=0,ambient=0,z=0;};
int main(int argc,char** argv){
 if(argc!=5){std::cerr<<"impression input.mesh output.float width samples\n";return 1;}
 auto start=std::chrono::steady_clock::now();
 BVH b(argv[1]);
 Id w=atoi(argv[3]),h=w*3/2, samples=std::max(4,atoi(argv[4]));
 std::vector<Pixel> result(w*h);
 std::vector<V> rays;
 for(Id j=0;j<samples;j++)rays.push_back(cosine((j+.5f)/samples,fract(j*PHI)));
 parallel(w*h,[&](Id i){
    Pixel value;
    float offset=phase(i)*TAU;
    float c=std::cos(offset),s=std::sin(offset);
    // Subpixel samples keep the tips of drapery and fine ornament intact.
    for(Id l=0;l<4;l++){
      float x=((i%w+.125f+.25f*l)/w-.5f)*3.5f;
      float y=(i/w+.125f+.25f*((l*3+1)%4))/h*5.25f;
      Hit z=b.intersect({x,y,3},{0,0,-1});
      if(z.tri<0)continue;
      auto f=b.faces[b.ids[z.tri]];
      V p={x,y,3.f-z.distance};
      auto t=b.triangles[z.tri];
      V d=p-t.a;
      float det=t.b.x*t.c.y-t.b.y*t.c.x;
      float u=(d.x*t.c.y-d.y*t.c.x)/det,v=(t.b.x*d.y-t.b.y*d.x)/det;
      V n=unit(b.n[f.a]*(1-u-v)+b.n[f.b]*u+b.n[f.c]*v);
      if(n.z<0)n=n*(-1.f);
      Frame base(n);
      V a=base.x*c+base.y*s,bb=base.y*c-base.x*s;
      value.z+=p.z*.25f;
      value.x+=n.x*.25f;value.y+=n.y*.25f;
      p.z+=.0005f;
      p+=n*.00045f;
      for(Id j=l;j<samples;j+=4){
        V r=rays[j];
        V dir=a*r.x+bb*r.y+n*r.z;
        Hit hit=b.intersect(p,dir,3.5f);
        float visibility=hit.tri<0?1.f:1.f-1.f/(1.f+hit.distance*.53f);
        value.ambient+=visibility*(1.f+.45f*dir.y)/samples;
      }
    }
    result[i]=value;
 });
 std::ofstream out(argv[2],std::ios::binary);
 out.write((char*)result.data(),sizeof(Pixel)*result.size());
 double t=std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count();
 std::cout<<argv[1]<<" "<<w<<"x"<<h<<", "<<samples<<" rays/texel in "<<t<<"s\n";
}
