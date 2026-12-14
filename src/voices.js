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
   const line=seen.has('met')?'I saved your place. What have you seen since we parted?':
     'There you are. I heard the echo of your steps long before I saw you. For a while I thought there were two of you.'
   seen.add('met')
   return response(line,...options,bye)
 }
 case 'absent':return response('The dust on it is untouched. I come here to imagine the figure that ought to stand there. What would you put on it?',
    ['A woman listening to the stone.','echo'],['I would leave it empty.','empty'])
 case 'echo':return response('Then let her tilt her head a little to the west. That is where the water speaks first in this room.',back,bye)
 case 'empty':return response('Good. Tomorrow we can imagine someone else.',back,bye)
 case 'above':return response('Look for the gold chevrons at the right of the north arch. The seams in the stone take a hand very well. Climb until you feel a breeze across your knuckles.',back,bye)
 case 'heights':return response(seen.has('hive')?'You reached the hive? I can count the bees from here only in my imagination. What is it like, to find one so close to an eye?':'So you have seen the backs of the heads. I often wonder why the sculptors took such care there.',
   ['Perhaps they expected us to climb.','climbers'],back)
 case 'climbers':return response('Then we should be very careful where we put our feet.',back,bye)
 case 'marks':return response('I carry no chalk. Look at the paving near the northern door of the Sixth North-Western Hall. The rooks were walking over something there this morning.',back,bye)
 case 'trail':return response('Someone who wants an answer. Look in the north-east corner of the Twenty-Fourth Vestibule, one doorway west. Go when the water is low.',back,bye)
 case 'name':return response('A name is an odd thing to write in stones. It takes all morning to lay one out. The sea can take it away in a moment.',
    ['I will remember it.','remember'],['I want to know who wrote it.','writer'])
 case 'remember':seen.add('promise');return response('Then something will remain after the tide. I should like that.',back,bye)
 case 'writer':return response('I have seen the handwriting before, but never the hand. There is fresh yellow dust on the north door.',back,bye)
 default:throw Error('Unknown conversation')
 }
}
export function reading(kind){
 if(kind==='chalk')return ['White and blue chalk','A visitor has left directions back to the hall with the Minotaurs. A longer message asks after someone who went missing. A blue reply begs the writer to go away. There are traces of another warning, almost rubbed out.']
 return ['Marble letters in the north-east corner','Are you Matthew Rose Sorensen?']
}
