// Each walk begins under the player's control. Use the same local
// coordinates as the corresponding link, including the height of a gallery.
import {approach} from './gash.js'
import {bedside} from './arrival.js'
const {PI,sin,cos}=Math
const rib=PI/12
export const passages={
 FirstClimb:{
    hall:5,from:bedside,title:'The pillar by the bed',
    note:'Look for the bands of stone beside the sleeping bag. Hold E or Climb to reach up. Release to rest on a band. Hold again to reach the gallery.'
 },
 Carving:{
    hall:5,from:[-10.66,0,12,.086,-PI/2],title:'The player of cymbals',
    note:'Hold E or Climb to pass from the pedestal to the folds of stone. Let go to rest. At the crown, press Space or Descend, then hold S to climb back down.'
 },
 GreatApe:{
    hall:6,from:[-4.62,0,0,.081,PI/2],title:'In the palm of the great ape',
    note:'Hold E or Climb to follow the ledges of the carving. Stop on a ledge to look around. Use Space or Descend to retrace each pull, then hold S to reach the pedestal.'
 },
 Cleft:{
    hall:39,from:[-7.051,0,-8.461,-.055,1.856],title:'Beneath the fallen Gardener',
    note:'Hold E or Climb in the gap between the fallen stones. Follow the courses up until you can stand beside the Gardener.'
 },
 WallReturn:{
    hall:5,from:[19,0,10,.148,-PI/2],title:'Under the eastern gallery',
    note:'Face the seams in the wall. Hold E or Climb to follow them under the projecting stones and up through the gap in the gallery. Release to hang. Hold S to go down.'
 },
 Ruins:{
    hall:16,from:[-1.17,0,-2.4,-.11,PI/2],title:'The broken arch',
    note:'Hold E or Climb to scramble up the fallen blocks. Follow the surviving pier to its broken crown.'
 },
 Ascent:{
    hall:0,from:[3.52,0,-16.2,-.055,0],title:'Two marks of gold',
    note:'Walk towards the gold on the north wall. Press Space or Leap and catch to take hold, then climb to the upper pavement.'
 },
 ArchWalk:{
    hall:5,from:[-8.84,24,20.6,-.1,0],title:'Over the keystone',
    note:'Press Space or Leap to arch. Let the view turn, then walk straight over the arch. Leap again at the far column.'
 },
 RailVault:{
    hall:5,from:[-12.33,24,2.82,-.1,-PI/2],title:'Across the balustrade',
    note:'Press Space or Leap to arch once to spring from the rail. If you slip off the side, tap E or Climb to catch the edge.'
 },
 BridgeWalk:{
    hall:30,from:[6.48,0,3.12,-.1,0],title:'The bridge between the piers',
    note:'Hold E or Climb until you clear the parapet. Walk to midspan. Press Space or Hang from rail and move sideways.'
 },
 TwoStoreys:{
    hall:12,from:[-6.2,0,-6,-.1,PI/2],title:'Two storeys',
    note:'Keep holding E or Climb past the first landing. Descend one storey at a time, stopping to look around on the lower walk.'
 },
 DomeWalk:{
    hall:26,from:[11.78*sin(rib),0,11.78*cos(rib),-.1,rib],title:'The eye of the dome',
    note:'Hold E or Climb beyond the circular walk to reach the eye. Look for carved shells above the piers on the way down.'
 },
 NarrowWalk:{
    hall:25,from:[3.6,0,4.14,-.1,-PI/2],title:'The narrow coping',
    note:'Hold E or Climb to pull yourself onto the coping. Walk along the stone. Mind the drop at your side.'
 },
 ArcadeWalk:{
    hall:33,from:[2.8,0,8.81,-.1,-PI/2],title:'Under the barrel vault',
    note:'Hold E or Climb until you reach the side arcade. Follow the parapet past the figures.'
 },
 Shaft:{
    hall:40,from:[0,0,7.22,-.974,0],title:'Down the spiral',
    note:'Press Space or Take the stairs at the lip. Move forward to descend. Reverse to climb back towards the light.'
 },
 SeaStairs:{
    hall:0,from:[-9,0,2.21,.225,0],title:'The drowned stair',
    note:'Hold E or Climb to reach the pedestal from the water. Release, then hold again to climb the folds of the Angel. Use Space to return to the ledge and S to climb down.'
 },
 CloudHall:{
    hall:17,from:approach,clock:0,title:'The Clouds above the Nineteenth Eastern Hall',
    note:'Walk straight ahead along the northern side. If the marble hands catch you, wait for the wind to change. Release the movement keys and press Space to climb back.'
 },
 Impact:{
    hall:0,from:[-18.2,0,1,-.256,0],phase:83.42,tide:true,title:'The western breaker',
    note:'Wait on the pavement. The wave will come from your left. Let it lift you off your feet, then feel for the floor as it passes.'
 },
 Scull:{
    hall:0,from:[-.35,0,14.5,-.214,0],phase:99,tide:true,title:'Out of my depth',
    note:'Release the movement keys to tread water. Swim with W. Hold Shift as you move for a faster crawl. The northern tide will follow.'
 },
 HighWater:{
    hall:0,from:[.13,24,20.045,-.49,0],phase:103,title:'Above the rising tide',
    note:'Step off the open gallery. Tap E or Climb as you fall to catch the lip, or let the tide take you and swim for the stair.'
 }
}
