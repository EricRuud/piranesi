// One impression for every named hall. Choose a moment and an existing
// surveyed sightline. The live camera opens at the same position and tide.
import {atlas} from './atlas.js'
import {arrival} from './arrival.js'

const leaves=[
 ['The flood at the springing of the arches',116,'study7'],
 ['The watchers in the water'],
 ['The horned pair',14],
 ['Under a wing',18],
 ['The Angel among the thorns',16],
 ['Where the mist comes through',62,'middle',23],
 ['The weight of the hands',54],
 ['The little tin',14],
 ['A finger to the lips',24,'study0'],
 ['Rooks on the stones',64,'study0',4.58],
 ['Shingle',8,'study1'],
 ['The pupils in the corner',11,'study0'],
 ['A place to alight',92],
 ['The empty plinth',20],
 ['The players',18],
 ['The Trumpeter',54],
 ['The first broken span'],
 ['The lake beneath the ruins'],
 ['An elephant bears a castle',16],
 ['A forest of coral',70],
 ['The pair by their nest',11,'study1'],
 ['Light on the dish',38],
 ['The nest in the marble',24],
 ['The moon beyond the door',76,'study3'],
 ['The catch',9,'study0'],
 ['Through the first arcade',67],
 ['The drowned flight',14,'study0'],
 ['Between the ribs',73,'study0'],
 ['Looking east',42],
 ['The water divides',21,'study0'],
 ['The third crossing',73],
 ['A low vault in winter',14,'middle',7.8,true],
 ['Beneath the dome',18],
 ['An aisle of narrow arches',56],
 ['The southern flood',97],
 ['The shadow of the bridge',83],
 ['Water under the gallery',101],
 ['The incoming tide',75],
 ['The far parapet',22],
 ['The broken ceiling',48],
 ['The well below the oculus',24,'study1'],
 ['The high passage',18],
 ['The dark spiral',72],
 ['The Hierophant',20],
 ['Coral beads and flowers',14],
 ['The offerings in the alcove',18],
 ['The white arm',8],
 ['Debris by the sea stair',34],
 ['A cloud on the threshold',73,'middle',53.1],
 ['The second Gardener',14,'study0']
]
export const folio=Object.fromEntries(leaves.map(([title,tide=73,view='middle',time=7.8,snow=false],i)=>{
 const {x,y,z,pitch,yaw,phase,hatched}=arrival(atlas[i],tide,view)
 const key='Hall'+String(i+1).padStart(2,'0')
 return [key,[title,[i,x,y,z,pitch,yaw,phase,time,+!!hatched,+snow]]]
}))
