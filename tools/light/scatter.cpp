// Cache low-order scattering in the density grid. The real-time integrator
// evaluates first scattering with the actual eye direction, using the optical
// depth to the sun and the diffuse terms cached here. Horizontal wrap only.
#include "../marble/tracer.hpp"
#include <chrono>
constexpr int W=128,H=64,len=W*W*H;
constexpr float cell=.75f;
constexpr V sun{.4306f,.8439f,-.3207f};
struct Sky {
 float density;
 float sunlight;
 float ambient;
 float bounced;
};
std::vector<Sky> field(len);
float scalar(V q,int slot){
 int x=std::floor(q.x),z=std::floor(q.z),y=std::floor(q.y);
 float u=q.x-x,v=q.z-z,w=q.y-y;
 if(y<0||y+1>=H)return 0;
 float value=0.f;
 for(int j=0;j<2;j++)for(int k=0;k<2;k++){
   int i=((y+j)*W+((z+k)&127))*W;
   auto get=[&](int xx){
     auto &s=field[i+(xx&127)];
     return slot==0?s.density:s.sunlight;
   };
   value+=((1-u)*get(x)+u*get(x+1))*(j?w:1-w)*(k?v:1-v);
 }
 return value;
}
float transmission(V p,V d){
 float optical=0;
 for(int i=0;i<143;i++){
    if(p.y<0||p.y>=H-1||optical>11)break;
    optical+=scalar(p,0)*.45f;
    p+=d*(.45f/cell);
 }
 return std::exp(-optical);
}
float hg(float cosTheta,float g){
 float q=1+g*g-2*g*cosTheta;
 return (1-g*g)/(q*std::sqrt(q));
}
int main(int argc,char**argv){
 if(argc!=4){std::cerr<<"scatter cloud.f32 result.f32 samples\n";return 1;}
 std::ifstream input(argv[1],std::ios::binary);
 for(Sky& p:field)input.read((char*)&p.density,4);
 if(!input)return 2;
 auto start=std::chrono::steady_clock::now();
 auto pos=[](Id i){return V{float(i%W),float(i/(W*W)),float((i/W)%W)};};
 parallel(len,[&](Id i){
    field[i].sunlight=transmission(pos(i)+sun*.3f,sun);
 });
 const int samples=std::max(4,std::atoi(argv[3]));
 std::atomic<int> done{0};
 parallel(len,[&](Id i){
    V p=pos(i);
    Sky& s=field[i];
    if(s.density>.00045f){
      float offset=phase(i)*TAU,sky=0,sunBounce=0;
      for(int j=0;j<samples;j++){
        float y=(j+.5f)*2.f/samples-1,r=std::sqrt(1-y*y);
        float a=offset+TAU*fract(j*PHI);
        V d{r*std::sin(a),y,r*std::cos(a)};
        float tau=1;
        float g=hg(dot(sun,d),.54f);
        V q=p+d*phase(i*137+j);
        for(int k=0;k<99;k++){
          if(q.y<0||q.y>=H-1||tau<.002f)break;
          float sigma=scalar(q,0);
          if(sigma>.0001f){
            float alpha=1.f-std::exp(-sigma*cell);
            sunBounce+=g*scalar(q,1)*alpha*tau;
            tau*=1.f-alpha;
          }
          q+=d;
        }
        sky+=tau*(.14f+.86f*std::sqrt(sat(y)));
      }
      s.ambient=sky/samples;
      s.bounced=sunBounce/samples;
    }
    if(++done%(len/8)==0){
       double t=std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count();
       std::cerr<<done/(len/8)<<"/8 "<<t<<"s\n";
    }
 });
 std::ofstream out(argv[2],std::ios::binary);
 out.write((char*)field.data(),sizeof(Sky)*len);
 return out.good()?0:3;
}
