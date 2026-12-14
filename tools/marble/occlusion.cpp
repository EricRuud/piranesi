#include "tracer.hpp"
#include <chrono>
// Store near crevice visibility separately from diffuse sky access. The runtime
// combines both with the marble's own grain; never bake in the movable sun.
int main(int argc,char** argv){
 if(argc!=4){std::cerr<<"occlusion input.mesh output.float sample_count\n";return 1;}
 auto start=std::chrono::steady_clock::now();
 BVH b(argv[1]);
 Id samples=std::max(8,atoi(argv[3]));
 std::vector<V> result(b.p.size());
 std::vector<V> rays;
 for(Id j=0;j<samples;j++)rays.push_back(cosine((j+.5f)/samples,fract(j*PHI)));
 parallel(b.p.size(),[&](Id i){
    V n=b.n[i],p=b.p[i]+n*.00028f;
    Frame base(n);
    float offset=phase(i)*TAU;
    float c=std::cos(offset),s=std::sin(offset);
    V a=base.x*c+base.y*s,bb=base.y*c-base.x*s;
    V value{};
    for(V r:rays){
      V d=a*r.x+bb*r.y+n*r.z;
      Hit hit=b.intersect(p,d,1.85f);
      float far=hit.tri<0?1.f:1.f-1.f/(1.f+hit.distance*2.8f);
      float near=hit.tri<0?1.f:1.f-1.f/(1.f+hit.distance*61.f);
      value+=V{far,near,hit.tri<0?1.f:0.f};
    }
    result[i]=value/float(samples);
 });
 std::ofstream out(argv[2],std::ios::binary);
 out.write((char*)result.data(),sizeof(V)*result.size());
 double t=std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count();
 std::cerr<<argv[1]<<" "<<b.p.size()<<" verts, "<<samples<<" samples/vert in "<<t<<"s\n";
}
