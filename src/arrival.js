// Atlas landings. Coordinates are local to each hall. Keep these identical in
// the playable version and the headless camera survey.
import {aboveLake,approach} from './gash.js'
import {tide} from './atlas.js'
// At the long edge of the sleeping bag, on the pillow side of the bed.
export const bedside=[-10.04,0,17.66,-.382,.16]
const middle={
 tides:[-.35,2.13,14.5,.159,0],
 bulls:[.07,2.13,6.417,.26,Math.PI],
 giants:[6.54,2.13,0,.151,-Math.PI/2],
 moon:[-3,2.13,0,.176,-Math.PI/2],
 lake:[-1.25,2.7,16,.08,.11],
 coral:[2.12,2.13,9,.24,.53],
 journals:[13,2.13,-13,.162,-.78],
 faun:[-14.9,2.13,8.3,.195,1.55],
 fox:[-11.29,2.13,-10.44,.162,.78],
 tin:[-18.64,1.88,17.61,-.333,.218],
 bed:[-3.2,2.13,17.89,.073,1.149],
 nest:[-6.89,1.8,16.2,-.331,-.267],
 alcove:[-15.13,2.6,-15.8,-.248,.161],
 child:[-14.57,1.91,-18.19,-.26,.237],
 horse:[-1.7,2.13,2.08,.202,1.276],
 ape:[-1.22,2.13,3,.226,1.234],
 fish:[-2.07,2.13,11.62,-.28,.053],
 meeting:[2.28,2.13,2.91,.05,-1.167],
 catalogue:[-2.91,3.71,.34,.046,1.517],
 south:[-1.81,2.72,2.77,.192,1.252],
 gold:[-1.63,2.13,3.54,.245,1.132],
 gulls:[-4.48,4.49,2.19,.235,1.106],
 rooks:[-.91,2.13,4.04,-.29,-.191],
 nw:[1.55,2.13,14.17,.19,.126],
 s1:[.31,2.13,17.6,.177,.059],
 court:[.324,2.07,15.68,.247,.037],
 ten:[-.52,2.21,18.5,.205,.016],
 twentytwo:[2.29,2.07,8.77,.216,.233],
 sw:[-3.93,2.14,9.91,.212,-.31],
 n8:[-1.014,2.13,15.6,.231,-.028],
 nw2:[-2.13,2.69,16.9,.175,.024],
 sw1:[2.86,2.13,15.21,.172,.14],
 flight:[1.3,2.13,9.4,.34,.111],
 east:[-2.07,2.13,6.34,.21,-.166],
 s2:[.0,2.05,15.1,.121,0],
 twelve:[-1.067,2.13,14.8,.091,-.066],
 nw5:[14.42,2.13,-3.79,.103,-2.02],
 water:[1.281,2.13,8.78,.192,.149],
 six:[.165,2.13,17,.236,.043],
 flock:[-2.4,2.13,13.71,.38,.388],
 beach:[1.56,2.13,15.42,-.178,.218],
 mussels:[-.86,2.13,11.83,-.104,.632],
 trumpet:[-2.1,2.13,-10.91,.26,1.417],
 hierophant:[-1.57,2.13,4.72,.295,-1.14],
 swirl:[5.66,2.13,11.13,.454,.393],
 ruin:[1,2.45,17,.146,.064]
}
const special={
 hive:[-14.2,17,11,.105,Math.PI/2],
 upper:[-15.5,26.2,13,-.082,-.48],
 lower:[-1.16,-5.77,-9.69,.036,.172]
}
// The camera follows the particular vista of each route, from the shafts
// above the stair to the ribs of the upper gallery and the ruins below.
const east=[14.07,26.089,-2.26,.221,1.883]
const court=[6.382,28.937,21.14,.135,.316]
const upperArc=[-5.91,34.28,2.68,-.551,-.73]
const west=[-14.08,27.38,-11.69,-.349,-2.16]
const crown=[1.131,37.04,3.12,1.224,.24]
const sky=[8.09,31.872,-8.67,.482,2.357]
const bench=[-15.11,26.73,-2.54,.104,.998]
const cornice=[14.22,26.12,15.029,.111,.127]
const heights={
 tides:[-14.67,25.77,14.46,-.142,-.579],bulls:court,giants:east,horse:crown,
 journals:west,bed:sky,ape:bench,tin:cornice,faun:upperArc,rooks:[-5.973,29.721,21.141,.139,-.35],
 fox:east,flock:[-3.813,34.743,8.714,-.234,-.247],meeting:sky,catalogue:crown,trumpet:west,
 lake:[1.2,24.47,12.016,-.96,.171],ruin:[-4.72,25.743,5.19,-.629,-.65],
 nest:upperArc,gold:cornice,gulls:west,fish:crown,east:[.515,32.197,21.94,.077,.02],nw:bench,nw2:sky,
 nw5:west,water:[1.14,24.637,3.942,-1.318,.296],sw:upperArc,sw1:crown,s1:cornice,
 s2:east,six:sky,n8:bench,ten:upperArc,twentytwo:court,court:sky,flight:court,
 swirl:[1.39,26.91,3.107,-1.249,.34],hierophant:west,child:east,alcove:bench,mussels:sky
}
const lookingEast=[11.314,-6.324,-11.479,.146,1.262]
const gallery=[-8.465,-6.53,-11.172,.22,.19]
const beneath=[-.7,-5.302,-9.489,.389,3.232]
const longView=[5.09,-4.177,4.78,.117,.147]
const arches=[6.339,-4.442,9.64,.105,2.714]
const depths={
 bulls:beneath,giants:lookingEast,horse:gallery,journals:arches,ape:longView,tin:gallery,
 faun:lookingEast,rooks:arches,beach:[4.264,-4.93,-10.381,.282,2.488],fox:gallery,flock:longView,meeting:lookingEast,
 catalogue:arches,trumpet:gallery,lake:[-.33,-2.119,9.744,.23,.21],
 ruin:[-1.83,-5.38,2.736,.198,-.323],south:longView,nest:[-1.971,-6.83,-10.981,-.418,.014],
 gold:arches,gulls:gallery,fish:[-.68,-4.182,-7.437,.24,3.138],east:lookingEast,nw:arches,nw2:longView,
 water:gallery,sw:lookingEast,sw1:arches,s1:longView,s2:gallery,six:beneath,
 ten:arches,twentytwo:lookingEast,court:longView,flight:gallery,swirl:beneath,
 hierophant:arches,child:lookingEast,alcove:longView,mussels:beneath
}
export function arrival(room,phase,view='middle'){
 if(view==='cloud'&&aboveLake(room)){
    const [x,feet,z,pitch,yaw]=approach
    return {x,y:feet+1.67,z,pitch,yaw,deck:feet+1.67,afloat:false,phase}
 }
 const close=view.startsWith('study')&&studies[room.kind]?.[Number(view.slice(5))]
 if(close){
    const [,x,y,z,pitch,yaw,stage=phase,hatched=false]=close
    return {x,y,z,pitch,yaw,deck:y,afloat:false,phase:stage,hatched}
 }
 // The ruined Vestibule retains its sea stair. Other ruins are halls,
 // with an open floor where those steps would have been.
 const stair=room.kind==='ruin'&&room.name.includes('Vestibule')
 const ruins=room.kind==='ruin'?(stair?[.62,1.76,12.73,.047,.088]:
    room.z===-20?[-2.17,2.28,8.67,.348,-.343]:
    room.z===-21?[1.83,2.17,15.2,.136,.235]:null):null
 const vista=view==='upper'?heights[room.kind]:view==='lower'?(stair?beneath:depths[room.kind]):view==='middle'?ruins:null
 const [x,deck,z,pitch,yaw]=vista||special[view]||middle[room.kind]||[0,2.13,14.5,.105,0]
 const afloat=!special[view]
 const y=afloat?Math.max(deck,tide(phase,room.kind).height+.96):deck
 return {x,y,z,pitch,yaw,afloat,deck,phase}
}

// Optional views are deliberately close. Their bearings are taken from
// inspected camera studies. Only named tide presets change the clock.
const studies={
 flight:[['Through the doorway',1.13,2.22,20.05,.307,3.194]],
 swirl:[
   ['The whole flock',3.94,3.14,15.7,.471,.243],
   ['Inside the spiral',.17,2.45,.26,1.407,.171],
   ['Above the waves · northern tide',.6,18.52,13.23,.167,.068,120]
 ],
 pruning:[['The rose bush · low tide',-4.07,3.16,3.57,.126,.926,14]],
 trumpet:[
   ['A child with a flower · eastern tide',-7.,5.124,12.94,-.151,1.142,71],
   ['Grain and mice · eastern tide',6.424,4.91,13.1,-.396,-1.165,71],
   ['A ship on small waves · low tide',4.61,3.82,-9.87,-.061,-1.135,14]
 ],
 rooks:[['Rooks at my feet',-.384,.55,3.541,-.122,.033],['Marks by the door',5.09,1.596,-18.31,-.329,-.288],['The chalk exchange · low tide',5.88,1.063,-19.47,-1.198,0,14]],
 flock:[['The reader’s shoulder',7.403,6.403,.19,-.162,-1.461]],
 tides:[
   ['The marble bees',-19.953,19.556,11.147,-.08,1.398],
   ['The sparrows · low tide',.1,2.13,15.2,.47,.072,11.8],
   ['On the Gardener · rising tide',-6.84,6.511,-11.711,-.164,1.22,46],
   ['On the hive · eastern tide',-19.493,19.423,11.084,-.27,1.488,74],
   ['Face of the Angel',-6.35,8.15,2.44,.076,.825],
   ['The open lantern',.12,38.4,2.,1.298,.21],
   ['Under the arches',-1.16,-5.77,-9.69,.036,.172],
   ['Rising sea · northern',-.35,14.4,14.5,.055,0,116],
   ['The flood · joined',-.35,17.88,14.5,.072,0,122]
 ],
 bulls:[
   ['The south-east guardian',5,5.4,10,.26,-2.79],
   ['Between the Minotaurs · low tide',5.93,1.861,6.51,.384,-2.344,14],
   ['The distant lights · low tide',13.41,1.88,13.587,.044,-2.335,14],
   ['Beneath the stair · low tide',-15.91,.834,9.114,.096,-3.121,14],
   ['The hollow · eastern tide',-16.2,.873,8.961,.088,-3.211,69]
 ],
 giants:[['The northern Giant',14.8,2.76,-9.66,.11,-1.47]],
 horse:[['The model ship',6.72,6.44,3.01,-.153,-.571]],
 journals:[
   ['In the roses',17.71,3.75,-17.17,-.038,-.58],
   ['Behind the Angel',21.215,5.552,-19.751,-.443,.218]
 ],
 bed:[
   ['The sleeping place',-7.06,1.338,17.83,-.368,.861],
   ['The cymbals',-3.44,3.21,13.4,.132,1.335]
 ],
 tin:[['The writing on the tin',-19.58,1.85,16.24,-1.118,.12]],
 ape:[['The brow of the Gorilla',-3.481,6.671,2.318,-.093,1.314]],
 faun:[['The Faun’s warning',-18.74,4.89,8.31,.065,1.191]],
 beach:[
   ['A question in pebbles · low tide',7.56,4.94,-14.44,-1.391,0,10],
   ['Marble shingle · low tide',-.27,1.043,15.74,-.271,.234,8],
   ['Starfish · low tide',-1.345,.332,14.713,-.417,.006,9]
 ],
 fox:[
   ['The pupils',-13.9,2.4,-16.65,.098,1.348],
   ['Carved niches',16.33,2.41,-17.7,.064,0],
   ['A yellow leaf · low tide',3.5,-1.75,-1.188,-.848,0,10]
 ],
 catalogue:[['Across the board',-7.82,4.35,.41,-.452,1.31],['The white knight',-8.17,4.08,.63,-.451,1.04]],
 lake:[['Water lilies',.31,1.916,11.51,-.32,.677]],
 south:[['The Castle',-7.71,7.313,2.71,-.254,.429]],
 coral:[
   ['The crown',-6.48,7.53,2.42,-.081,.808],
   ['Coral fingers',-6.22,5.61,.49,.043,1.36]
 ],
 nest:[
   ['By the egg · low tide',-5.87,1.46,14.39,-.661,.124,11],
   ['The pair · low tide',-5.94,.76,15.17,-.094,0,11],
   ['The star · low tide',-7.99,.91,13.97,-.273,-1.066,10],
   ['After the egg hatches',-5.92,.975,14.75,-.273,.053,undefined,true],
   ['Seaweed in the wind · lowest tide',-1.971,-6.83,-10.981,-.418,.014,4],
   ['The returning sea · rising tide',-1.71,-6.22,-10.87,-.071,-.096,30]
 ],
 gulls:[['The papers',-8.655,7.601,.483,-.73,.625]],
 moon:[
   ['The crowd',-6.11,3.48,0,.338,1.57],
   ['The father and child',-9.636,2.639,-3.945,-.053,1.788],
   ['The companions',-10.53,2.74,3.29,.204,1.499],
   ['Moon · eastern tide',-7.25,.89,.05,.092,-1.57,76]
 ],
 fish:[['The catch · low tide',-3.107,1.086,12.995,-.591,.452,9],
   ['By the bucket · low tide',-2.418,.221,12.158,-.279,1.034,11],
   ['The shoal',-.57,-3.56,-8.33,.055,3.27]],
 water:[['The falling water',-.02,5.68,3.751,-.038,.031]],
 court:[
   ['The oculus',1.12,3.19,1.55,1.361,.463],
   ['The well below the oculus',1.13,3.62,2.83,-1.27,.31],
   ['From the first flight',-3,-6.75,1.22,.65,-1.25]
 ],
 nw:[['The flooded stair · low tide',0,2.3,6.36,-.79,0,14]],
 nw2:[['The open vault',.218,4.266,6.32,1.06,.067]],
 child:[['Coral beads',-15.48,1.674,-19.41,-.276,-.698]],
 alcove:[['The offerings',-15.83,3.81,-16.61,-.538,.043]],
 mussels:[['The white arm',-3.214,3.27,8.48,.177,.786],['Mussel bed · low tide',-2.04,.388,9.46,-.464,.081,8]]
}
export function viewpoints(room){
 const menu=[['middle','Middle Halls']]
 if(aboveLake(room))menu.push(['cloud','Walk into the cloud above'])
 if(room.kind==='tides')menu.push(['hive','Beehive niche'])
 for(const [i,[caption]] of (studies[room.kind]||[]).entries())menu.push(['study'+i,caption])
 if(room.kind!=='moon'&&room.kind!=='coral')menu.push(['upper','Upper Halls'],['lower','Lower Halls'])
 return menu
}
