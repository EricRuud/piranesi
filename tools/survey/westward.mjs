// Sample the in-game flight or render its consecutive frames locally.
// node tools/survey/westward.mjs <directory> [width] [fps, 0 for proofs] [first shot] [last shot]
// Each batch has a bounded lifetime. A stopped render resumes at the first
// missing frame, provided the scene, shaders, lens and timing agree.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,existsSync,rmSync,writeFileSync,readFileSync,statfsSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {cuts,westDuration,westFrame} from '../../src/westward.js'
const [folder,width='960',rate='0',first='0',last=String(cuts.length-1)]=process.argv.slice(2)
const fps=Number(rate),size=Number(width),out=Number(process.env.SURVEY_OUTPUT_WIDTH||size)
if(!folder||!Number.isInteger(size)||!Number.isInteger(out)||out<160||!Number.isInteger(fps)||fps<0||out>size)throw Error('See usage in westward.mjs')
const end=process.env.SURVEY_DEADLINE?Date.parse(process.env.SURVEY_DEADLINE):Infinity
if(!(end>Date.now()))throw Error('Render deadline has passed')
const dest=resolve(folder)
mkdirSync(dest,{recursive:true})
const hash=createHash('sha256')
for(const file of [
 ...readdirSync('src').filter(f=>f.endsWith('.js')).sort().map(f=>'src/'+f),
 ...readdirSync('assets').filter(f=>/\.(gz|glb|jpg)$/.test(f)&&!['leaves.gz','paths.jpg'].includes(f)).sort().map(f=>'assets/'+f),
 'tools/survey/scene.mjs','tools/survey/render.py','tools/survey/westward.mjs'
])hash.update(file).update(readFileSync(file))
const renderer=hash.digest('hex')
const temporal=!!fps&&process.env.SURVEY_AA==='1'
const quality=Number(process.env.SURVEY_QUALITY||96)
const config=JSON.stringify({size,out,fps,cuts,westDuration,renderer,temporal,quality})
const manifest=join(dest,'cuts.json')
if(existsSync(manifest)&&readFileSync(manifest,'utf8')!==config)throw Error('Choose a different directory for a new flight')
writeFileSync(manifest,config)
const dir=mkdtempSync(join(tmpdir(),'western-view-'))
try{
 for(const [i,shot] of cuts.entries()){
    if(i<Number(first)||i>Number(last))continue
    const sequence=[],n=fps?fps*shot.seconds:3
    for(let k=0;k<n;k++){
       const number=fps?shot.at*fps+k:i*n+k
       const time=shot.at+(fps?k/fps:(shot.seconds-.01)*k/(n-1))
       const {args,lamp}=westFrame(time)
       const file=join(dest,String(number).padStart(5,'0')+'.jpg')
       sequence.push({args,file,lamp})
    }
    // Keep the history across an entire take. On a partial restart or
    // a very long shot, replay the approach off screen for the filter.
    for(let start=0;start<n;){
       if(existsSync(sequence[start].file)){start++;continue}
       let next=start+1
       while(next<n&&next-start<360&&!existsSync(sequence[next].file))next++
       if(Date.now()>=end)throw Error('End of render window')
       const {bavail,bsize}=statfsSync(dest)
       if(bavail*bsize<8*1024**3)throw Error('Less than 8 GiB free')
       const preroll=temporal?sequence.slice(Math.max(0,start-10),start)
          .map((f,k)=>({...f,file:join(dir,'warm-'+k+'.jpg')})):[]
       const batch=sequence.slice(start,next)
       const env={...process.env,SURVEY_WIDTH:String(size),SURVEY_TMP:dir,SURVEY_LAMP:String(+batch[0].lamp),
          SURVEY_AA:temporal?'1':'0',SURVEY_EVENING:shot.effect==='evening'?'1':'0'}
       writeFileSync(join(dir,'queue.json'),JSON.stringify([...preroll,...batch]))
       const t=Date.now()
       execFileSync(process.execPath,['tools/survey/scene.mjs','sequence'],{env,stdio:'inherit'})
       execFileSync('python3',['tools/survey/render.py'],{env,stdio:'inherit'})
       console.log(JSON.stringify({at:new Date().toISOString(),shot:i,title:shot.title,through:batch.at(-1).file,msPerFrame:Math.round((Date.now()-t)/batch.length)}))
       start=next
    }
 }
}finally{rmSync(dir,{recursive:true,force:true})}
