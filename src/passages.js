// Each walk begins under the player's control. Use the same local
// coordinates as the corresponding link, including the height of a gallery.
import {bedside} from './arrival.js'
const {PI,sin,cos}=Math
const rib=PI/12
export const passages={
 FirstClimb:{
    hall:5,from:bedside,title:'The pillar by the bed',
    note:'Hold E or Climb beside the sleeping bag. Release to hang in the flutes of the column. Hold again to reach the gallery.'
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
    note:'Hold E or Climb to reach the pedestal from the water. Along the stair, look for a place to climb out onto the pavement.'
 },
 HighWater:{
    hall:0,from:[.13,24,20.045,-.49,0],phase:103,title:'Above the rising tide',
    note:'Step off the open gallery. Tap E or Climb as you fall to catch the lip, or let the tide take you and swim for the stair.'
 }
}
