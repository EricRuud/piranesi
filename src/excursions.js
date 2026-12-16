// The rows double as a contact sheet. See tools/survey/album.mjs.
export const itineraries=[
 ['Finding a handhold',['FirstClimb','Carving','GreatApe','Cleft','WallReturn','Ruins','BridgeWalk']],
 ['The upper galleries',['Ascent','ArchWalk','RailVault','TwoStoreys','DomeWalk','NarrowWalk','ArcadeWalk']],
 ['Into the tide',['Shaft','SeaStairs','Scull','Impact','HighWater','RiverMouth','Soundings']],
 ['Through the cloud',['LanternStair','Seven','Cistern','River','SpringLake','NoonGate','CloudHall']],
 ['Above the roofs',['Suspended','DayBearer','SunHand','MoonCage','WingClock','SixTurns','RingOfHours']],
 ['The western road',['SunDoor','Meridian','HighOrchard','WindLoom','RoseWindow','Firmament','Deluge']],
 ['Sea creatures and music',['Leviathan','WhaleEye','TideOrgan','HollowBell','RibVault','SouthernSky','Choir']]
]

// Keep browsing separate from travelling. Only Begin changes where the
// walker stands or which walk Shift + R will repeat.
export function bindAlbum($,passages){
 const book=$('album'),group=$('itinerary'),grid=$('thumbnails'),choice=$('passage')
 for(const [i,[title]] of itineraries.entries()){
    const option=document.createElement('option')
    option.value=String(i)
    option.textContent=title
    group.append(option)
 }
 let ready=false
 function show(){
    const row=Number(group.value)
    grid.innerHTML=''
    for(const [col,name] of itineraries[row][1].entries()){
       const button=document.createElement('button'),print=document.createElement('span')
       button.type='button'
       button.setAttribute('aria-pressed',String(choice.value===name))
       print.style.backgroundPosition=(col/6*100)+'% '+(row/6*100)+'%'
       button.append(print,passages[name].title)
       button.onclick=()=>{
          choice.value=name
          book.open=false
          choice.onchange()
          $('beginWalk').focus?.({preventScroll:true})
          choice.scrollIntoView({block:'center'})
       }
       grid.append(button)
    }
 }
 group.onchange=show
 choice.onchange=()=>{
    $('passageNote').textContent=passages[choice.value].note
    if(book.open)book.ontoggle()
 }
 book.ontoggle=()=>{
    if(!book.open)return
    if(!ready){
       const image=window.assets?.['paths.jpg']||'assets/paths.jpg'
       grid.style.setProperty?.('--walks','url("'+image+'")')
       ready=true
    }
    group.value=String(Math.max(0,itineraries.findIndex(([,names])=>names.includes(choice.value))))
    show()
 }
}
