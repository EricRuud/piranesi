import {court,landing,vertical} from './vertical.js'
import {western} from './reaches.js'
import {channel} from './soundings.js'
// x increases to the east, z to the south. A coordinate is an interpretation,
// while the notes identify the textual anchors for each room.
export const span = 48
// The First Vestibule has one great stair up. Leave the opposite
// corner open between the two guardians of the south-east.
export function sideStair(h,side){
  return h.name.includes('Vestibule')&&h.kind!=='ruin'&&(h.kind!=='bulls'||side<0)
}
export const atlas = [
  [-2,-2,'Ninth Vestibule','Three tides ascend the stairs in succession. The Woman carrying a Beehive stands fifteen metres up the western wall.','tides'],
  [0,0,'First Vestibule','Eight nine-metre Minotaurs guard the origin of the House. Look between the pair at the south-east corner.','bulls'],
  [-1,0,'First Western Hall','Two Horned Giants struggle free of the wall on either side of the eastern door.','giants'],
  [0,-1,'First Northern Hall','A winged horse and its colt face an old man holding a model ship. Crows descend from the high statues.','horse'],
  [0,-2,'Second Northern Hall','The Angel caught on a rose bush conceals a collection of journals in the north-east corner.','journals'],
  [0,-3,'Third Northern Hall','A bed among the statues, beneath a sky full of birds. A boy raises a pair of cymbals.','bed'],
  [0,-5,'Fifth Northern Hall','The Gorilla rests on its knuckles. Its expression suggests both endurance and peace.','ape'],
  [-3,-2,'Third North-Western Hall','The small red biscuit tin and the carefully sorted bones lie in a niche.','tin'],
  [-4,-2,'Fourth North-Western Hall','At the western threshold, the Faun raises a finger to his lips. Beyond him is the Fifth North-Western Hall.','faun'],
  [-6,-2,'Sixth North-Western Hall','Rooks gather to feed. A yellow slash marks a doorway. Faint white directions cross the paving nearby.','rooks'],
  [-7,-2,'Twenty-Fourth Vestibule','A bank of marble pebbles partly blocks the descending stairs. Someone carried the whitest stones to the north-east corner.','beach'],
  [-4,0,'Fourth Western Hall','A fox presides over a lesson in the north-west corner. Below the pavement a yellow leaf floats on the tide.','fox'],
  [-6,0,'Sixth Western Hall','Birds crowd the shoulders of the statues and the high cornices.','flock'],
  [-2,1,'Second South-Western Hall','An empty plinth marks a place of regular meetings.','meeting'],
  [-3,1,'Third South-Western Hall','The first entries in the unfinished catalogue of statues were made in these halls.','catalogue'],
  [1,-2,'Second North-Eastern Hall','The birds alight on three pairs of carvings, from a Trumpeter and a Ship to a child with a flower and a sack of grain.','trumpet'],
  [2,0,'Derelict Halls','East of the Minotaurs the upper storeys have begun to fall. Shafts of light reach the broken pavement.','ruin'],
  [19,0,'Drowned Halls','The tides cannot reach these freshwater lakes. Water lilies mark the shallows above the broken masonry.','lake'],
  [0,38,'Thirty-Eighth Southern Hall','Look for the Elephant carrying a Castle. The route to the Coral Halls runs south and west from here.','south'],
  [-1,39,'Coral Halls','The sea is long gone. Branches of coral still grow like antlers from the stone figures.','coral'],
  [-37,36,'Forty-Third Vestibule','A film of water reaches the albatross nest. Visit the pair after the egg hatches, or go below at the lowest ebb to see what the sea leaves behind.','nest'],
  [-52,0,'Fifty-Second Western Hall','A shaft of light falls on the Woman with a Dish.','gold'],
  [-88,0,'Eighty-Eighth Western Hall','Herring gulls nest among the statues. Strips of paper are woven into their nests.','gulls'],
  [-192,0,'192nd Western Hall','In this windowless hall a crowd of statues turns towards a single moonlit door in the east.','moon'],
  [-1,-2,'Eighth Vestibule','A place for fishing from the steps. Seven fish, four lobsters and an old bucket trap lie by the water.','fish'],
  [1,1,'First South-Eastern Hall','The eastern light pales as the first fallen blocks appear.','east'],
  [-1,-1,'First North-Western Hall','The way west winds through these halls.','nw'],
  [-2,-1,'Second North-Western Hall','Another doorway opens north towards the joining tides.','nw2'],
  [-5,-2,'Fifth North-Western Hall','Look back to the eastern door for the Faun.','nw5'],
  [-8,-2,'Eighteenth North-Western Hall','Beyond the marble beach lies a hall of fresh water.','water'],
  [-37,37,'Thirty-Seventh South-Western Hall','The Forty-Third Vestibule gives access to the sea beneath this hall.','sw'],
  [-1,1,'First South-Western Hall','One of the first halls of the catalogue.','sw1'],
  [0,1,'First Southern Hall','The long southern passage leads towards the coral.','s1'],
  [0,2,'Second Southern Hall','The Sixth Vestibule brings the waters here.','s2'],
  [1,2,'Sixth Vestibule','The southern flood climbs this stair.','six'],
  [0,-8,'Eighth Northern Hall','Strong tides reach this hall from two directions.','n8'],
  [-1,-8,'Tenth Vestibule','The northern waters enter here.','ten'],
  [1,-8,'Twelfth Vestibule','Here the eastern tide climbs the stairs.','twelve'],
  [-3,2,'Twenty-Second Vestibule','A tide from here can be heard in the south-western halls.','twentytwo'],
  [20,-20,'Twentieth North-Eastern Hall','A broken ceiling has changed the weather.','ruin'],
  [18,18,'Eighteenth South-Eastern Hall','Look across the open court to a distant bank of windows.','court'],
  [12,12,'Twelfth South-Eastern Hall','The doorway leads into the Seventeenth Vestibule.','flight'],
  [12,13,'Seventeenth Vestibule','The birds spiral into the air like smoke from a chimney.','swirl'],
  [0,19,'Nineteenth Southern Hall','The Hierophant stands among the southern statues.','hierophant'],
  [6,6,'Sixth South-Eastern Hall','One empty plinth has become a resting place.','child'],
  [-14,14,'Fourteenth South-Western Hall','The northern alcove is a place of remembrance.','alcove'],
  [-45,0,'Forty-Fifth Vestibule','Sea life has made a home of the western steps.','mussels'],
  [-77,0,'Seventy-Eighth Vestibule','Falling stone gathers at the base of the stairs.','ruin'],
  [21,-21,'Twenty-First North-Eastern Hall','Clouds gather where the roof once stood.','ruin'],
  [19,19,'Nineteenth South-Eastern Hall','A second Gardener attends to the rose bush.','pruning']
].map(([x,z,name,note,kind])=>({x,z,storey:0,name,note,kind}))
const index=new Map(atlas.map(h=>[h.x+','+h.z,h]))
const words='Zero First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth Thirteenth Fourteenth Fifteenth Sixteenth Seventeenth Eighteenth Nineteenth Twentieth'.split(' ')
export const address=h=>[h.x,h.z,h.storey??0].join(',')
export function hall(x,z,storey=0){
  if(!Number.isInteger(storey))throw new RangeError('A storey must be an integer')
  if(storey||court(x,z))return landing(x,z,storey)
  const named=index.get(x+','+z)
  if(named)return named
  const d=Math.abs(x)+Math.abs(z)
  const n=words[d] || d+([11,12,13].includes(d%100)?'th':({1:'st',2:'nd',3:'rd'}[d%10]||'th'))
  const direction=z===0?(x<0?'Western':'Eastern'):(z<0?'North':'South')+(x===0?'ern':x<0?'-Western':'-Eastern')
  const uncharted=x&&z?direction+' Gallery · '+Math.abs(x)+(x>0?'E':'W')+' '+Math.abs(z)+(z>0?'S':'N'):n+' '+direction+' Hall'
  const kind=(x>=17&&x<=23&&Math.abs(z)<4)?'lake':x>1&&Math.abs(z)<5?'ruin':z>=39&&x<0&&x>-8?'coral':'hall'
  return {x,z,storey:0,name:kind==='lake'?'Drowned Halls':kind==='coral'?'Coral Halls':uncharted,kind,note:'An unrecorded stretch of the House. The route and numbering here are conjectural.'}
}
export function at(x,z,storey=0){return hall(Math.round(x/span),Math.round(z/span),storey)}
export const cycle=180
// Inferred dry routes. The sea still moves beneath the paving stones.
// The full ninth-vestibule spring tide remains the reference clock.
const highGround=new Set(['bed','child','alcove','tin','meeting','catalogue','rooks','fox','hierophant','water','court'])
export const sheltered=kind=>highGround.has(kind)
export function tide(t,kind){
  if(kind==='court')return {height:-9,name:'Dry well',surge:0}
  if(kind==='lake'||kind==='coral')return {height:kind==='lake'?1.45:-9,name:kind==='lake'?'Still water':'Dry hall',surge:0}
  t=((t%cycle)+cycle)%cycle
  const rise=(a,b)=>{let u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
  const first=rise(32,72),second=rise(83,101),third=rise(108,120)
  const swell=second*(1-rise(104,115))+.94*third*(1-rise(121,136))
  // Water withdraws between the eastern and western arrivals. A gentle
  // tide follows the long ebb before the next day's eastern wash.
  const ebb=1.92*(rise(75,79)-rise(79,83))
  const minor=.805*(rise(155,162)-rise(162,171))-1.68*(rise(149,154)-rise(154,161))
  const wind=-1.85+2.08*first+2.65*second+14*third-16.1*rise(122,144)-2.63*rise(144,180)
  const h=wind-ebb+minor
  if(kind==='nest'){
    // The wind exposes the lower pavement before the albatross arrives.
    // Keep the receding and returning halves joined across midnight.
    const retreat=1.-rise(22,56)+rise(146,180)
    const level=.048-.11*Math.log1p(Math.exp((.048-wind)/.11))-6.48*retreat
    return {height:level,name:level<=-8?'Lowest tide':wind>0?'Shallow wash':t<32?'Low tide':t<72?'Eastern tide':'Ebb tide',surge:0}
  }
  if(sheltered(kind)){
    const dry=-2.35+2.61*Math.tanh((h+1.85)/28)
    // Ordinary washes cannot reach the bedding or the empty plinth.
    // The confluence overtops both sills. The northern hall lies higher.
    if(kind==='bed'||kind==='meeting'){
       const north=kind==='bed'
       const fill=north?rise(109,120):rise(104,108)*.16+rise(108,120)*.84
       const depth=fill*(1-rise(122,143))
       if(depth>0)return {height:dry+((north?3.65:16.25)-dry)*depth,
          name:t>=122?'Ebb':t>=120?'Joined tides':'Rising flood',surge:swell*(north?.27:1)}
    }
    return {height:dry,name:'Dry hall',surge:0}
  }
  return {height:h,name:t<32?'Low tide':t<76?'Eastern tide':t<83?'Ebb tide':t<108?'Western tide':t<120?'Northern tide':t<122?'Joined tides':t>=155&&t<165?'Shallow tide':'Ebb tide',surge:swell}
}

// There is a single reflecting plane. Only blend its height in the
// approach to an open arch. Dry stone has a shorter run-up than open
// water. The lake and the dry coral galleries keep their own level
// right up to the sill, so the entire transition is on the other side.
function approach(kind){
 if(kind==='lake'||kind==='coral')return 0
 return sheltered(kind)||kind==='nest'?5:10
}
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
// Share one opening for the tide and the bank of mist. The position
// belongs to the walker, so looking around never changes the weather.
export function throughArch(h,pos,range){
 const width=range(h.kind)
 if(!width)return
 const x=pos.x-h.x*span,z=pos.z-h.z*span
 const across=Math.abs(x)>Math.abs(z)
 const d=Math.min(24,Math.abs(across?x:z)),side=Math.abs(across?z:x)
 if(d<=24-width||side>=8.84)return
 const nx=h.x+(across?Math.sign(x):0),nz=h.z+(across?0:Math.sign(z))
 const next=hall(nx,nz,court(nx,nz)?h.storey:0)
 if(vertical(h)&&!vertical(next)&&(pos.y<-.31||pos.y>18.5))return
 // At the threshold the full 6.52 m half-width must agree on both sides.
 // Farther in, taper the influence before the next niche or stair.
 const clear=3.64+2.88*smooth((d-17)/7)
 const aperture=smooth((8.84-side)/(8.84-clear))
 return {next,f:aperture*smooth((d-24+width)/(width+range(next.kind)))}
}
let section
export function middleGauge(t){
 section??=channel(cycle,tide)
 return section(t,3)
}
function soundings(t,h,pos,sea){
 section??=channel(cycle,tide)
 const x=pos.x/span,z=pos.z/span
 // The interior has open sides. Blend the gauges in world space, even
 // out past the jambs. Match the prescribed sea at the three outer faces.
 const reach=smooth((-7.5-x)*2)*smooth((z+9.5)*2)*smooth((-2.5-z)*2)
 const row=Math.max(0,Math.min(6,z+9)),i=Math.floor(row)
 const a=section(t,i),b=section(t,i+1),u=smooth(row-i)
 const height=a.height+u*(b.height-a.height)
 const local=Math.min(1,Math.max(0,z-h.z+.5)),gauge=section(t,h.z+9)
 const q=gauge.north+local*(gauge.south-gauge.north)
 const depth=Math.max(1,12+height-.64)
 const currentZ=reach*.92*Math.tanh(q/(depth*span))
 return {...sea,height:sea.height+reach*(height-sea.height),currentZ}
}
function openWater(t,h,pos){
 const here=tide(t,h.kind)
 const opening=throughArch(h,pos,approach)
 if(!opening)return here
 const {next,f}=opening,there=tide(t,next.kind)
 if(there.height===here.height&&there.surge===here.surge)return here
 return {...here,height:here.height+(there.height-here.height)*f,surge:here.surge+(there.surge-here.surge)*f}
}

export function localTide(t,h,pos){
 const sea=openWater(t,h,pos)
 return western(h.x,h.z)?soundings(t,h,pos,sea):sea
}
