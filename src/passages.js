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
    hall:0,from:[3.52,0,-16.2,-.055,0],title:'Two cut chevrons',
    note:'Walk towards the two chevrons on the north wall. Press Space or Leap and catch to take hold, then climb to the upper pavement.'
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
 LanternStair:{
    address:[-1,-3,0],from:[10,0,21.05,.14,-.62],title:'The Lantern Stair',
    note:'Press Space to take the stair. Hold W to climb, S to descend and Shift to hurry. Press Space again to step off at the polished stripe. The other stair lies across the western bridge.'
 },
 Seven:{
    address:[-1,-3,7],from:[4,84,-2.82,-.47,.018],title:'Seven galleries down',
    note:'Look down from the bridge. Cross west to the crowned King, or walk over the open edge into the tide. Hold X to dive. Stop swimming to rise through a gap.'
 },
 Cistern:{
    address:[-1,-3,0],from:[6.1,0,-1.61,-.18,-.38],phase:141,tide:true,title:'The returning water',
    note:'Watch the cistern drain as the tide falls. Swim beneath the crossings with X held down. Release it in an opening and use Space at the edge of the stone to climb out.'
 },
 Suspended:{
    address:[-4,-4,7],from:[-16,84,8,.26,-PI/2],title:'Five flights on chains',
    note:'Space takes the first stair. Hold W to the landing. Move across to the parallel stair and take it in the opposite direction. Five flights lead to the height of the crown.'
 },
 River:{
    address:[-7,-4,1],from:[-5,17.18,-11,.29,1.48],phase:96,tide:true,title:'The three hanging lakes',
    note:'Walk forward down the steps into the lake. Two higher reservoirs feed the fall. Face east to climb out and follow the river south to the sea.'
 },
 RiverMouth:{
    address:[-7,-3,0],from:[0,0,-1,.34,1.04],phase:138,tide:true,title:'Where the river meets the sea',
    note:'A spout descends from the north. When the northern tide floods the last trough the spout disappears. Watch it return on the ebb.'
 },
 SpringLake:{
    address:[-7,-6,5],from:[-5,65.18,-11,-.16,1.03],phase:75,tide:true,title:'The unstill lake',
    note:'Go west into the spring. Follow the vein of blue south to find the next lake or walk east down the steps to the spiral.'
 },
 DayBearer:{
    address:[-5,-4,7],from:[1,84,-9,.39,.02],title:'She who carries the day',
    note:'Walk north towards the giant, then take the eastern bridge to the outer spiral. Climb three turns and come back west to reach her hand.'
 },
 NoonGate:{
    address:[-3,-5,7],from:[12,84,0,.032,PI/2],title:'Out of the Gate of Noon',
    note:'Go west through the low portico. Walk straight to the giant in the sun. The spirals on the outer walks return to the middle pavement.'
 },
 SunHand:{
    address:[-5,-5,10],from:[18.8,120,-1.46,.29,0],title:'The open hand',
    note:'Hold E to climb the cuff. Walk west up the arm, a little to the north. At the shoulder, climb the second clasp to the gate in the crown.'
 },
 Choir:{
    address:[-5,-5,-8],from:[6,-94,7,.32,.29],lamp:true,title:'The drowned choir',
    note:'Swim to hold depth. Hold Z or ↑ to rise, X or ↓ to dive. Surface through gaps in the bridges. Press L to put out the lamp or light it again.'
 },
 MoonCage:{
    address:[-5,-7,17],from:[0,204,14,.49,1.123],title:'The moon in the cage',
    note:'Follow the diagonal beneath the chains to the west walk. Take the spiral on the south walk above the next bank of clouds, or descend to the high road.'
 },
 WingClock:{
    address:[-3,-7,22],from:[0,264,5,.41,.57],title:'The winged clock',
    note:'The hand never moves. Take the slanting walk to the Angel, then turn west and follow the outer walk south to the Gate of Noon. Press K to mark a place on your way back.'
 },
 Meridian:{
    address:[-11,-5,7],from:[.8,84,18,.456,.02],title:'The Engine of Heaven',
    note:'Go north along the inlaid line beneath the wheeling instrument. The little grey world hangs three flights above the crossing. The river lies east.'
 },
 SunDoor:{
    address:[-8,-6,7],from:[9,84,0,.04,PI/2],title:'Beyond the three lakes',
    note:'Keep west under the low marble roof. The first opening is a quarter of a kilometre across. The middle road continues west to the cypresses.'
 },
 Firmament:{
    address:[-53,-5,7],from:[0,84,-16,.842,.02],clock:12,title:'The house of stars',
    note:'Look up through the open crown at the heart of the starry dome. Follow the walk north to see the four ties holding it over the road.'
 },
 TideOrgan:{
    address:[-25,-6,0],from:[0,0,19.27,.432,0],phase:59,tide:true,title:'The organ of the three tides',
    note:'Turn on sound. Follow the rising notes on the left as the flood moves through the pipes. On the ebb a deeper voice answers from the right.'
 },
 Soundings:{
    address:[-11,-5,0],from:[0,0,13,.17,0],phase:103,tide:true,title:'The nine soundings',
    note:'Follow the line of arches into the sea. Watch the rising water cover the lower walkway. The stairs are two more crossings to the south.'
 },
 SouthernSky:{
    address:[-46,-6,-34],from:[-.06,-405,23.06,.69,.012],lamp:true,clock:0,title:'The southern sky',
    note:'Turn out the lamp with L. Follow the seven rays into the circle of Angels. Swim north to keep your depth, then rise with Z to see their backs.'
 },
 RibVault:{
    address:[-18,-6,-23],from:[.18,-272.14,20.8,.196,.047],lamp:true,clock:11,title:'The rib vault',
    note:'Swim north between the paired ribs. Follow the points of light to the end of the spine. L puts out the lamp. Hold Z to rise, X to dive.'
 },
 HollowBell:{
    address:[-11,-6,-12],from:[2,-141,21,.52,.08],lamp:true,title:'Inside the drowned bell',
    note:'Stay still to hold your depth. Swim north under the open rim. The lamp reveals the curved walls. Hold X to dive out of the bell before rising with Z.'
 },
 HighOrchard:{
    address:[-18,-5,7],from:[.9,84,14,.13,.03],title:'The orchard of gulls',
    note:'Walk north through the double row of cypresses. Listen for the birds in the branches. At the compass take the eastern road to the river.'
 },
 Leviathan:{
    address:[-16,-5,20],from:[3,240,.55,.043,1.287],clock:19,title:'The whale above the orchard',
    note:'Follow the diagonal path towards the whale. At the far end turn north along the gallery to look into the crystal eye. The two spiral stairs are at the ends of the crossing.'
 },
 WhaleEye:{
    address:[-18,-6,20],from:[-19.4,240,21,.047,-1.57],clock:17,title:'The eye of the whale',
    note:'Go up to the low rail to look into the crystal eye. The processional road passes between the stone supports two floors below. Follow the balcony south to return to the crossing.'
 },
 Deluge:{
    address:[-11,-5,7],from:[.3,84,-7,-.117,-.02],clock:54,title:'A shower over the meridian',
    note:'Look along the polished walk beneath the turning spheres. Follow the rain as it passes over the crossing. Its reflection in the stone lasts longer than the shower.'
 },
 SixTurns:{
    address:[-39,-6,7],from:[0,84,19,.09,-1.51],clock:4,title:'Six turns round the pendulum',
    note:'Space takes the great stair. Hold W to climb and Shift to run. Three turns bring you to the ring. Three more lead to the pin at the top. S retraces your steps.'
 },
 RingOfHours:{
    address:[-39,-6,18],from:[0,216,10.03,-1.12,.03],clock:6,title:'The ring of hours',
    note:'Look down the wire to the swinging weight. Back away from the opening until you reach the stair. Press Space and hold S to descend.'
 },
 RoseWindow:{
    address:[-32,-5,7],from:[.07,84,3,.42,0],clock:48,title:'The rose of the afternoon',
    note:'Go north towards the suspended window. Walk to the centre of the ring of Angels. Look down and watch the glass divide the light on the paving.'
 },
 WindLoom:{
    address:[-25,-5,7],from:[-.93,84,16,.28,-.034],title:'The loom of the wind',
    note:'Follow the passage of wind through the silk. Look for diagonal paths to the four outer corners. Each leads back to a spiral court.'
 },
 HighWater:{
    hall:0,from:[.13,24,20.045,-.49,0],phase:103,title:'Above the rising tide',
    note:'Step off the open gallery. Tap E or Climb as you fall to catch the lip, or let the tide take you and swim for the stair.'
 }
}
