// Compute diffuse sky and reflected sunlight coefficients independently, so
// clouds can cover the sun without extinguishing the entire hall. Integrate
// the first four spherical harmonics of the incoming radiance field. Direct
// sun is evaluated at each pixel in Three.js. Y is up. One unit is one metre.
#include "../marble/tracer.hpp"
#include <chrono>

struct Lobe {
 V moment{};
 float mean=0;
 void add(V dir,float l){mean+=l;moment+=dir*(2.f*l);}
 void scale(float f){moment=moment*f;mean*=f;}
};
struct Sample {Lobe sky,sun;float occupied=0,coverage=0;};
float jitter(uint32_t i,uint32_t s){return phase(i*15485863u+86028121u*s+97127u);}
V sphere(float y,float a){
 float r=std::sqrt(std::max(0.f,1.f-y*y));
 return {r*std::sin(a),y,r*std::cos(a)};
}
int main(int argc,char **argv){
 if(argc!=5){std::cerr<<"bounce hall.mesh hall.bin resolution samples\n";return 1;}
 auto start=std::chrono::steady_clock::now();
 BVH b(argv[1]);
 Id res=std::atoi(argv[3]),count=std::atoi(argv[4]);
 if(res<4||res>128||count<4)return 2;
 std::vector<Sample> field(res*res*res);
 V sun=unit({.51f,1.f,-.38f});
 float spacing=48.f/res;
 std::vector<V> dirs(count);
 for(Id j=0;j<count;j++)dirs[j]=sphere(2.f*(j+.5f)/count-1.f,j*PHI*TAU);
 std::atomic<Id> done{0};
 parallel(field.size(),[&](Id k){
   // x changes fastest, then z, then the height of the slice
   V center=V{.5f+k%res,.5f+k/(res*res),.5f+(k/res)%res}*spacing-V{24,8,24};
   Sample rec{};
   float a=jitter(k,12)*TAU,c=std::cos(a),s=std::sin(a);
   for(Id j=0;j<count;j++){
     V q=dirs[j],dir0{q.x*c+q.z*s,q.y,q.z*c-q.x*s},dir=dir0;
     Id seed=k*count+j;
     V pos=center+V{jitter(seed,17)-.5f,jitter(seed,19)-.5f,jitter(seed,23)-.5f}*(spacing*.32f);
     float throughput=1.f,sky=0,reflected=0;
     bool inside=false;
     for(Id bounce=0;bounce<5;bounce++){
       Hit hit=b.intersect(pos,dir,175.f,.0001f);
       if(hit.tri<0){
         sky+=throughput*(.14f+.86f*std::sqrt(sat(dir.y)));
         break;
       }
       V n=b.triangles[hit.tri].normal();
       if(dot(n,dir)>0){
         if(bounce==0){inside=true;break;}
         n=n*(-1.f);
       }
       pos+=dir*hit.distance+n*.0015f;
       throughput*=pos.y<-.4f?.43f:.68f;
       // Finite disc for penumbra on a bright patch of floor or cornice.
       V da=Frame(sun).transform(cosine(jitter(seed,5*bounce+27)*.00023f,jitter(seed,5*bounce+29)));
       float nl=dot(n,da);
       if(nl>.0001f&&b.intersect<true>(pos,da,180.f,.0001f).tri<0)
         reflected+=throughput*nl;
       if(bounce==0)rec.coverage+=1.f/(1.f+hit.distance);
       dir=Frame(n).transform(cosine(jitter(seed,5*bounce+33),jitter(seed,5*bounce+34)));
     }
     if(inside){rec.occupied+=1;continue;}
     rec.sky.add(dir0,sky);
     rec.sun.add(dir0,reflected);
   }
   float inv=1.f/std::max(float(count)-rec.occupied,1.f);
   rec.occupied/=count;
   rec.coverage*=inv;
   rec.sky.scale(inv);rec.sun.scale(inv);
   field[k]=rec;
   Id step=field.size()/16;
   if((++done)%step==0){
     double elapsed=std::chrono::duration<double>(std::chrono::steady_clock::now()-start).count();
     std::cerr<<argv[1]<<" "<<done/step<<"/16  "<<elapsed<<" s\n";
   }
 });
 std::ofstream out(argv[2],std::ios::binary);
 out.write((char*)field.data(),sizeof(Sample)*field.size());
 return out.good()?0:3;
}
