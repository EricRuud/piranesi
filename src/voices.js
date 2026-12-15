// Original, local exchanges. Each branch reads the same observations that
// are made on foot. Revisits remember the last meeting for this session.
export function exchange(key,seen){
 const back=['Ask about something else','ask'],bye=['Leave the plinth','']
 const response=(line,...choices)=>({line,choices})
 switch(key){
 case 'ask':{
   const options=[['Why this empty plinth?','absent'],['What can you see from above?','above']]
   if(seen.has('pebbles'))options.push(['I found a name written in stones.','name'])
   else if(seen.has('chalk'))options.push(['Who wrote on the pavement?','trail'])
   else options.push(['Were those your yellow marks?','marks'])
   if(seen.has('hive')||seen.has('summit'))options.push(['I climbed above the sea.','heights'])
   const line=seen.has('met')?'Have you got the times written down this time?':
     'There you are. I could hear an echo all the way down the passage. Are the new shoes holding up? Good. Now, have you brought me those observations?'
   seen.add('met')
   return response(line,...options,bye)
 }
 case 'absent':return response('It’s dry, it’s level and I can lay your maps out on it. You’re wondering what stood here, aren’t you?',
    ['A woman listening to the stone.','echo'],['I would leave it empty.','empty'])
 case 'echo':return response('Yes, possibly. Listen, how many stars did you count through that doorway?',back,bye)
 case 'empty':return response('Excellent. Then we can get down to work.',back,bye)
 case 'above':return response('Look for the gold chevrons at the right of the north arch. The seams in the stone take a hand very well. Climb until you feel a breeze across your knuckles.',back,bye)
 case 'heights':return response(seen.has('hive')?'The hive, yes. A useful height for a sighting. Did you happen to look out of a window while you were up there?':'That’s quite a climb. How much of the sky could you see from up there?',
   ['I was looking at the Statues.','climbers'],back)
 case 'climbers':return response('I rather thought you might be. Take the map with you next time.',back,bye)
 case 'marks':return response('I carry no chalk. Look at the paving near the northern door of the Sixth North-Western Hall. The rooks were walking over something there this morning.',back,bye)
 case 'trail':return response('Someone who wants an answer. Look in the north-east corner of the Twenty-Fourth Vestibule, one doorway west. Go when the water is low.',back,bye)
 case 'name':seen.add('reported');return response('In stones? Good God. You didn’t leave an answer, did you?',
    ['I will remember it.','remember'],['I want to know who wrote it.','writer'])
 case 'remember':seen.add('promise');return response('Just promise me you won’t write back. It’s important.',back,bye)
 case 'writer':return response('I know exactly who it is. If you see anyone, get away. Come straight here.',back,bye)
 default:throw Error('Unknown conversation')
 }
}
// Silent delivery for the close-up. Vowel groups open the jaw, longer
// pauses separate clauses, and questions lift one eyebrow at the end.
// Build the score once per reply so waiting on a choice stays quiet.
export function delivery(line,start){
 const beats=[]
 let next=start+.16
 for(const word of line.split(/\s+/)){
   const sounds=word.toLowerCase().replace(/e\b/,'').match(/[aeiouy]+/g)||['']
   const length=.145+.072/sounds.length
   for(const sound of sounds){
     beats.push({at:next,length,amount:/[ao]/.test(sound)?.96:/[ei]/.test(sound)?.64:.46})
     next+=length
   }
   if(word.endsWith('?'))beats.at(-1).question=true
   next+=/[.?!]$/.test(word)?.33:/[,;]$/.test(word)?.18:.032
 }
 return t=>{
   let jaw=0,brow=0,weight=0
   for(const b of beats){
     const dt=t-b.at
     if(dt<-.42)break
     if(dt>.73)continue
     if(dt>0&&dt<b.length)jaw=b.amount*Math.sin(Math.PI*dt/b.length)**2
     if(b.question)brow=Math.max(brow,Math.exp(-((dt-.09)**2)/.109))
     weight=Math.max(weight,Math.exp(-((dt-.1)**2)/.067))
   }
   return {jaw,brow,weight}
 }
}
export function reading(kind){
 if(kind==='home')return ['The Third Northern Hall','One of the birds has turned round in its sleep. I know this by the little scrape of its feet. I have lain awake listening for the other foot to move.\n\nMy Journals are safe behind the Angel, one Hall to the south.']
 if(kind==='chalk')return ['White and blue chalk','A visitor has left directions back to the hall with the Minotaurs. A longer message asks after someone who went missing. A blue reply begs the writer to go away. There are traces of another warning, almost rubbed out.']
 return ['Marble letters in the north-east corner','Are you Matthew Rose Sorensen?']
}
