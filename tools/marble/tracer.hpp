// Small offline two-sided triangle tracer for stone visibility and irradiance.
// Input positions and indices are exported from the same surfaces used at runtime.
#pragma once
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <limits>
#include <numeric>
#include <thread>
#include <vector>
using Id=uint32_t;
struct V {
  float x,y,z;
  float operator[](int i)const{return i==0?x:i==1?y:z;}
  float &operator[](int i){return i==0?x:i==1?y:z;}
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator*(float f)const{return {x*f,y*f,z*f};}
  V operator/(float f)const{return (*this)*(1/f);}
  V &operator+=(V b){*this=*this+b;return *this;}
  float max()const{return std::max(x,std::max(y,z));}
  float min()const{return std::min(x,std::min(y,z));}
  int longest()const{return x>y?(x>z?0:2):(y>z?1:2);}
};
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline V unit(V a){return a/std::sqrt(std::max(1.e-32f,dot(a,a)));}
inline V vmin(V a,V b){return {std::min(a.x,b.x),std::min(a.y,b.y),std::min(a.z,b.z)};}
inline V vmax(V a,V b){return {std::max(a.x,b.x),std::max(a.y,b.y),std::max(a.z,b.z)};}
inline float sat(float f){return std::clamp(f,0.f,1.f);}
struct Frame {
  V n,x,y;
  explicit Frame(V up):n(up),x(unit(cross(n,std::abs(n.y)<.9f?V{0,1,0}:V{1,0,0}))),y(cross(n,x)){}
  V transform(V a)const{return x*a.x+y*a.y+n*a.z;}
};
static constexpr float TAU=6.28318530718f;
static constexpr float PHI=.61803398875f;
inline float fract(float x){return x-std::floor(x);}
inline float phase(Id i){
 i^=i>>16; i*=0x7feb352d; i^=i>>15; i*=0x846ca68b; i^=i>>16;
 return (i>>8)*5.960464478e-8f;
}
inline V cosine(float radial,float turn){
 float r=std::sqrt(radial), a=TAU*turn;
 return {r*std::cos(a),r*std::sin(a),std::sqrt(1.f-radial)};
}
struct Face{Id a,b,c;};
struct Tri{V a,b,c;V normal()const{return unit(cross(b,c));}};
struct AABB{
 V lo{1e20f,1e20f,1e20f},hi{-1e20f,-1e20f,-1e20f};
 void grow(V a){lo=vmin(lo,a);hi=vmax(hi,a);}
 void merge(const AABB& b){lo=vmin(lo,b.lo);hi=vmax(hi,b.hi);}
 float area()const{V d=hi-lo;return d.x*d.y+d.y*d.z+d.z*d.x;}
};
struct Node{
 AABB bounds;
 Id start=0;
 uint16_t count=0,axis=0;
};
struct Hit{float distance;int tri=-1;};
struct BVH{
 std::vector<Tri> triangles;
 std::vector<Node> nodes;
 std::vector<V> p,n;
 std::vector<Face> faces;
 std::vector<V> centre;
 std::vector<AABB> boxes;
 std::vector<Id> ids;
 explicit BVH(const char* path){
   std::ifstream fin(path,std::ios::binary);
   fin.exceptions(std::ifstream::failbit|std::ifstream::badbit);
   Id a,b;
   fin.read((char*)&a,4);fin.read((char*)&b,4);
   p.resize(a);faces.resize(b);
   fin.read((char*)p.data(),sizeof(V)*a);fin.read((char*)faces.data(),sizeof(Face)*b);
   n.resize(a);
   centre.resize(b);boxes.resize(b);ids.resize(b);
   for(Id i=0;i<b;i++){
     auto f=faces[i];
     auto q=p[f.a],r=p[f.b],s=p[f.c];
     V e=cross(r-q,s-q);
     n[f.a]+=e;n[f.b]+=e;n[f.c]+=e;
     boxes[i].grow(q);boxes[i].grow(r);boxes[i].grow(s);
     centre[i]=(q+r+s)/3.f;ids[i]=i;
   }
   for(auto& j:n)j=unit(j);
   nodes.reserve(b);nodes.emplace_back();split(0,0,b);
   for(Id i:ids){
     auto f=faces[i];V v=p[f.a];
     triangles.push_back({v,p[f.b]-v,p[f.c]-v});
   }
   centre.clear();boxes.clear();
 }
 void split(Id node,Id start,Id end){
   AABB bounds,mid;
   for(Id i=start;i<end;i++){
     bounds.merge(boxes[ids[i]]);mid.grow(centre[ids[i]]);
   }
   nodes[node].bounds=bounds;
   const Id total=end-start;
   if(total<=5){nodes[node].start=start;nodes[node].count=total;return;}
   // Binned surface-area heuristic. Keep coplanar slab triangles together.
   constexpr int count=12;
   float cost=std::numeric_limits<float>::infinity();
   int axis=(mid.hi-mid.lo).longest();float threshold=0;
   for(int a=0;a<3;a++){
     float extent=mid.hi[a]-mid.lo[a];
     if(extent<1e-7f)continue;
     AABB bins[count];int sizes[count]={};
     float step=count/extent;
     for(Id i=start;i<end;i++){
       Id id=ids[i];
       int k=std::clamp(int((centre[id][a]-mid.lo[a])*step),0,count-1);
       bins[k].merge(boxes[id]);sizes[k]++;
     }
     float left[count]={};
     AABB l,r;int nl=0,nr=0;
     for(int i=0;i<count-1;i++){
       if(sizes[i]){l.merge(bins[i]);nl+=sizes[i];}
       left[i]=nl?l.area()*nl:0;
     }
     for(int i=count-1;i>=1;i--){
       if(sizes[i]){r.merge(bins[i]);nr+=sizes[i];}
       float score=left[i-1]+(nr?r.area()*nr:0);
       if(score<cost&&nr>0&&nr<int(total)){
         cost=score;axis=a;threshold=mid.lo[a]+float(i)/step;
       }
     }
   }
   auto it=std::partition(ids.begin()+start,ids.begin()+end,[&](Id i){return centre[i][axis]<threshold;});
   Id k=it-ids.begin();
   if(k==start||k==end)k=(start+end)/2;
   Id child=nodes.size();
   nodes[node].start=child;nodes[node].axis=axis;
   nodes.resize(child+2);
   split(child,start,k);split(child+1,k,end);
 }
 template<bool any=false>
 Hit intersect(V pos,V dir,float limit=1e6f,float eps=.000005f)const{
   Hit hit{limit};
   V inv{1.f/(dir.x+1e-24f),1.f/(dir.y+1e-24f),1.f/(dir.z+1e-24f)};
   Id stack[128];int size=0;stack[size++]=0;
   while(size){
     const auto &node=nodes[stack[--size]];
     V t1=(node.bounds.lo-pos)*inv,t2=(node.bounds.hi-pos)*inv;
     float low=std::max(eps,vmin(t1,t2).max()),high=std::min(hit.distance,vmax(t1,t2).min());
     if(high<low)continue;
     if(node.count){
       for(Id i=node.start;i<node.start+node.count;i++){
         const auto &tri=triangles[i];
         V h=cross(dir,tri.c);float a=dot(h,tri.b);
         if(std::abs(a)<1.e-16f)continue;
         V s=pos-tri.a;
         float invD=1.f/a,u=dot(s,h)*invD;
         if(u<0||u>1)continue;
         V q=cross(s,tri.b);float v=dot(dir,q)*invD;
         if(v<0||u+v>1)continue;
         float d=dot(tri.c,q)*invD;
         if(d>=eps&&d<hit.distance){
            hit={d,int(i)};
            if(any)return hit;
         }
       }
     }else{
       bool neg=dir[node.axis]<0;
       stack[size++]=node.start+!neg;
       stack[size++]=node.start+neg;
     }
   }
   return hit;
 }
};
template<typename Function> void parallel(Id length,Function f){
 int n=std::clamp(std::getenv("HOUSE_THREADS")?std::atoi(std::getenv("HOUSE_THREADS")):3,1,8);
 std::atomic<Id> next{0};std::vector<std::thread> workers;
 for(int i=0;i<n;i++)workers.emplace_back([&]{
   for(;;){
     Id k=next.fetch_add(16);
     if(k>=length)return;
     for(Id j=k;j<std::min(length,k+16);j++)f(j);
   }
 });
 for(auto& worker:workers)worker.join();
}
