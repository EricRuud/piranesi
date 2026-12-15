from body import *
import sys
def figure(name,q=1.):
    m=Form(q)
    if name in ('trampled','centaur'):
        import gash
        getattr(gash,name)(m)
        p,f=m.merge()
        return p*.001,f
    if name in ('flowerchild','digging','pruning','mice','waves'):
        import observations
        if name in ('digging','pruning'):observations.gardener(m,name=='pruning')
        else:getattr(observations,name)(m)
        p,f=m.merge()
        return p*.001,f
    if name in ('family','shoulder','companions','wonder','ship','cymbals'):
        import congregation
        getattr(congregation,name)(m)
        p,f=m.merge()
        return p*.001,f
    if name in ('horse','colt','elephant','ape','fox','squirrel'):
        import animals
        getattr(animals,name)(m)
        p,f=m.merge()
        return p*.001,f
    if name in ('giant','faun','bull','aurochs'):
        import threshold
        getattr(threshold,name)(m)
        p,f=m.merge()
        if name in ('bull','aurochs'):
            height=p[:,1]
            p[:,0]*=1.09+.188*gauss(height-1460,303)+.125*gauss(height-301,317)
            p[:,2]*=1.+.184*gauss(height-1499,362)
            p[:,1]+=p[:,0]*.067*gauss(height-1400,428)
        if name=='faun':
            p[:,0]+=57*gauss(p[:,1]-938,401)-16*smooth((p[:,1]-1201)/410)
            p[:,1]+=p[:,0]*(.081*gauss(p[:,1]-993,301)-.063*smooth((p[:,1]-1330)/480))
        if name=='giant':
            # The wall holds the wrists and hips fast as the torso twists.
            fixed=smooth((p[:,2]+204)/226)
            p[:,0]-=93*fixed*smooth((p[:,1]-1074)/597)
            p[:,1]+=p[:,0]*.132*fixed
            p[:,2]+=41*fixed*gauss(p[:,1]-1268,197)
        return p*.001,f
    if name=='outstretched':
        # A figure on the staircase in the Forty-Fifth Vestibule. The free
        # arm has survived above the black mass of shellfish on the trunk.
        R=woman(m,'hive',(-.108,.147,-.141),omit_arms=True)
        arm(m,[-205,1541,0],[-299,1236,8],[-174,978,177],[.36,-.66,.53],[-.31,-.68,-.73],-1,.572)
        arm(m,[207,1549,-2],[511,1636,105],[765,1789,197],[.85,.64,.29],[-.41,.61,.79],1,.375)
        p,f=m.merge()
        y=p[:,1]
        p[:,0]-=72*smooth((y-1211)/584)-42*gauss(y-981,295)
        p[:,1]+=.053*p[:,0]*smooth((y-1294)/318)
        return p*.001,f
    if name in ('player','rival'):
        import attributes
        move=name=='player'
        R=woman(m,'king',(.49,-.17,.106) if move else (.436,.17,-.12))
        attributes.king(m,R,name)
        p,f=m.merge()
        h=p[:,1]
        t=smooth((h-689)/936)
        p[:,2]+=(144 if move else 47)*t
        p[:,1]-=(.19 if move else .073)*t*p[:,2]
        p[:,0]+=(-43 if move else 31)*t
        return p*.001,f
    R=woman(m,name)
    if name in ('sage','king','gardener','trumpet'):
        from attributes import attributes
        attributes(m,name,R)
    if name in ('angel','trumpet'):
        from wings import wings
        wings(m,name)
    p,f=m.merge()
    # Contrapposto. Offset hips, counter-rotate shoulders, then lift the
    # free side of the pelvis. The attribute follows the upper body.
    h=p[:,1]
    lean={"angel":.091,"dish":-.057,"hive":.024}.get(name,.045)
    p[:,0]+=lean*612*smooth((h-974)/763)-48*smooth(h/974)
    p[:,1]+=p[:,0]*(.066*gauss(h-982,322)-lean*smooth((h-1022)/482))
    return p*.001,f
if __name__=='__main__':
    name,out=sys.argv[1:3]
    q=float(sys.argv[3]) if len(sys.argv)>3 else 1.
    p,f=figure(name,q)
    print(name,len(p),len(f),p.min(axis=0),p.max(axis=0))
    raw(out,p,f)
