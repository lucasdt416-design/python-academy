// The story of Python Foundations: the Shattered Archipelago, Corvane the Archivist and the Hush.
// The full story bible, with the reasons behind it, is docs/plan/story.md. This file is the words the
// learner reads: a short scene when a unit opens, a line of story on each lesson's first card, a scene
// when a unit is finished, and lines the Practice Arena can use for each unit's creature.
//
// Rules (docs/plan/story.md section 6): the story never tells the learner what the code must do (the
// lesson does that), never blocks a lesson, and can always be skipped. Lines stay short: one idea each,
// at most 220 characters, so a scene reads in under a minute. Companions talk (the owner, 2026-12-04):
// Pip is eager and a little boastful, Wick dry and warm, Nori calm and brief, Quill fast and excitable.

export type SpeakerId = 'narrator' | 'moss' | 'pip' | 'wick' | 'nori' | 'quill' | 'oriel' | 'brindle' | 'sela' | 'tamsin' | 'dov' | 'ansel' | 'ren' | 'ilse' | 'corvane' | 'lark' | 'tumble' | 'kit';
export type Speaker = {name: string; role: string};
export type Line = {who: SpeakerId; text: string};
export type Region = {
 /** The place this unit is set in. */
 name: string;
 /** Who meets the learner there. */
 guide: SpeakerId;
 /** One sentence: what the Hush has done here. Shown under the region name. */
 trouble: string;
 /** The scene when the unit opens. */
 intro: Line[];
 /** The scene when every lesson in the unit is finished. */
 outro: Line[];
 /** For the Practice Arena: the creature while hushed, and once woken. */
 arena: {hushed: string; woken: string};
};

export const WORLD = {
 name: 'the Shattered Archipelago',
 hub: 'Firstlight Village',
 villain: 'corvane' as SpeakerId,
 tagline: 'Code that runs can break. That is how you know it is alive.',
};

export const SPEAKERS: Record<SpeakerId, Speaker> = {
 narrator: {name: '', role: ''},
 moss: {name: 'Moss', role: 'Village inventor'},
 pip: {name: 'Pip', role: 'Your companion'},
 wick: {name: 'Wick', role: 'Your companion'},
 nori: {name: 'Nori', role: 'Your companion'},
 quill: {name: 'Quill', role: 'Your companion'},
 oriel: {name: 'Oriel', role: 'Riddle keeper of the Shoals'},
 brindle: {name: 'Brindle', role: 'Quartermaster of Hoardhollow'},
 sela: {name: 'Sela', role: 'Bell-ringer of the Cliffs'},
 tamsin: {name: 'Tamsin', role: 'Bridge keeper'},
 dov: {name: 'Dov', role: 'Harbor toolmaker'},
 ansel: {name: 'Ansel', role: 'Ferryman of the moor'},
 ren: {name: 'Ren', role: 'Codebreaker'},
 kit: {name: 'Kit', role: 'Your rival'},
 ilse: {name: 'Ilse', role: 'Forge-master'},
 corvane: {name: 'Corvane', role: 'The Archivist'},
 lark: {name: 'Lark', role: 'Page of the Quiet Archive'},
 tumble: {name: 'Tumble', role: 'Clockwork card-sorter'},
};

export const REGIONS: Record<string, Region> = {
 'py.u01': {
  name: 'Firstlight Village', guide: 'moss',
  trouble: 'Every lamp in the village went dark on the same night, mid-flicker.',
  intro: [
   {who: 'narrator', text: 'The islands used to be one land. Now they float apart, linked by bridges and ferries and the lamps that keep the dark back.'},
   {who: 'moss', text: 'Last night every lamp in Firstlight stopped. Not broken. Stopped, halfway through a flicker, like someone pressed pause.'},
   {who: 'moss', text: 'Each lamp runs a little program. Mine are written in Python. If you can write one line that runs, you can wake one up.'},
   {who: 'pip', text: 'Hi! I am Pip. I sneezed a spark on your sleeve. Sorry. Also, not sorry. It looked good on you.'},
   {who: 'moss', text: 'Start with a story. A lamp that can say where it is and what it sees is a lamp that is awake.'},
   {who: 'wick', text: 'And I am Wick. Moss’s kiln, mostly. I have been warm for ninety years and I do not intend to stop now. Let us go.'},
  ],
  outro: [
   {who: 'narrator', text: 'One by one, the lamps on the square blink back to life. Each one is telling a story you wrote.'},
   {who: 'moss', text: 'You did that. Now look out at the water. See that grey haze over the Shoals? That is not fog.'},
   {who: 'pip', text: 'Grey haze. I do not like it. It smells like nothing. Things should smell like something.'},
   {who: 'moss', text: 'Something is pausing the whole archipelago, a piece at a time. People call it the Hush. Go and find out who is behind it.'},
  ],
  arena: {hushed: 'The Inkwisp is frozen mid-sentence, a word stuck half-written in the air.', woken: 'The Inkwisp finishes its sentence and scribbles a thank-you across the sky.'},
 },
 'py.u02': {
  name: 'Tallywater Shoals', guide: 'oriel',
  trouble: 'The Hush has made the Shoals’ counting stones lie, so no tide table can be trusted.',
  intro: [
   {who: 'narrator', text: 'The ferry drops you at Tallywater, where the sea is shallow enough to wade and every stone is carved with a number.'},
   {who: 'oriel', text: 'A visitor. Good. I keep the riddles here, and the riddles keep the tides. Lately my numbers come out wrong.'},
   {who: 'oriel', text: 'A grey stranger walked the shore last week. Since then, two plus two has been… negotiable.'},
   {who: 'oriel', text: 'Prove you can count, and decide, and I will trust you with a riddle. Fail and I will still like you. Slightly less.'},
   {who: 'pip', text: 'I can count to eleven. Twelve if I use my tail.'},
  ],
  outro: [
   {who: 'oriel', text: 'Every verdict right, and no branch taken twice. The stones agree with themselves again.'},
   {who: 'oriel', text: 'The grey stranger left something behind. A card, in very neat handwriting.'},
   {who: 'corvane', text: '“Stop writing. Every line you run is a line that can break. — C.”'},
   {who: 'wick', text: 'Neat handwriting. I have never trusted neat handwriting.'},
  ],
  arena: {hushed: 'The Forkfin hangs in the shallows, unable to choose which way to swim.', woken: 'The Forkfin picks a branch and darts off, then circles back to you.'},
 },
 'py.u03': {
  name: 'The Wheelwood', guide: 'oriel',
  trouble: 'Paths in the Wheelwood loop back on themselves, and some never end at all.',
  intro: [
   {who: 'narrator', text: 'Oriel’s map leads into the Wheelwood, a forest whose paths bend in perfect circles.'},
   {who: 'oriel', text: 'A loop is a fine thing. A loop with no way out is a cage. The Hush has been building cages.'},
   {who: 'wick', text: 'My flame keeps leaning left, then right, then left. Either this wood is a loop or I need a new wick.'},
   {who: 'oriel', text: 'Walk it with me. Count every step, and always know how you will stop.'},
  ],
  outro: [
   {who: 'narrator', text: 'Your loops finish. The paths straighten, and at the far edge of the wood you can see the towers of Hoardhollow.'},
   {who: 'oriel', text: 'Every loop ended because you wrote how it ends. Remember that. Whoever made the Hush did not.'},
   {who: 'pip', text: 'We walked in a circle for an hour before you fixed it. I counted. Eleven times. Then I used my tail.'},
  ],
  arena: {hushed: 'The Rootloop circles the same tree, again and again, with no reason to stop.', woken: 'The Rootloop breaks the circle, stretches, and settles beside your team.'},
 },
 'py.u04': {
  name: 'Hoardhollow Keep', guide: 'brindle',
  trouble: 'The Hush erased the keep’s inventory, and nobody can find anything.',
  intro: [
   {who: 'brindle', text: 'Hoardhollow has fed three islands for a hundred years. This morning the ledgers were blank. Every page.'},
   {who: 'brindle', text: 'Grain in the east room? Rope in the cellar? Who knows! I am a quartermaster who cannot find his own boots.'},
   {who: 'brindle', text: 'Help me keep track of things again. Lists for what we carry, a book of rooms, and a record of where we have already looked.'},
   {who: 'nori', text: 'Hello. I am Nori. I found boots in the well. I think they are his.'},
  ],
  outro: [
   {who: 'brindle', text: 'Every room named, every item counted, and nobody searched the same room twice. Splendid.'},
   {who: 'brindle', text: 'One more thing turned up in the stores. A crate stamped with an old seal: an open book and a closed lock.'},
   {who: 'moss', text: '(over the lamp-link) That is the seal of the Archive. Nobody has seen it since the Shattering.'},
   {who: 'wick', text: 'An open book and a closed lock. Somebody wants to read everything and let nothing out.'},
  ],
  arena: {hushed: 'The Shelfmole clutches a pile of things it can no longer name.', woken: 'The Shelfmole sorts its hoard onto neat shelves and offers you the shiniest one.'},
 },
 'py.u05': {
  name: 'Callwing Cliffs', guide: 'sela',
  trouble: 'The warning bells on the cliffs have gone silent, and storms arrive unannounced.',
  intro: [
   {who: 'narrator', text: 'On the Callwing Cliffs, bells hang from every ledge. Each one warns of something different: wind, rain, lightning, ships.'},
   {who: 'sela', text: 'Each bell rings when it is called, and only then. That is the whole trick. Now none of them answer.'},
   {who: 'quill', text: 'Oh! Oh! You are the one who wakes things! I am Quill. I live in this bell. Well, I did, before it stopped. Can you call it? Please?'},
   {who: 'sela', text: 'Give each bell one job, a name to call it by, and an answer to send back. Then the cliffs can talk again.'},
  ],
  outro: [
   {who: 'sela', text: 'Listen. Wind bell, rain bell, ship bell, all on call. The cliffs can see a storm coming again.'},
   {who: 'quill', text: 'Storm coming from the west in about an hour. I can tell. I can always tell. Now everyone else can too!'},
   {who: 'corvane', text: '(a voice from the grey) You fix things quickly, apprentice. I fixed things quickly once. Ask Moss how that ended.'},
   {who: 'moss', text: '(over the lamp-link, after a long pause) Head to Cinderbridge. I will explain when you get there. I promise.'},
  ],
  arena: {hushed: 'The Echobell hangs silent, waiting to be called.', woken: 'The Echobell hears its name and rings, loud and clear.'},
 },
 'py.u06': {
  name: 'Cinderbridge Market', guide: 'tamsin',
  trouble: 'The market’s ledger keeps crashing, and the bridge will not open until it balances.',
  intro: [
   {who: 'tamsin', text: 'Nobody crosses until the market ledger balances. Those are the rules, and lately the ledger crashes every hour.'},
   {who: 'moss', text: '(over the lamp-link) I owe you the truth. Before the Shattering, the archipelago was one land, kept running by one great program: the Keystone.'},
   {who: 'moss', text: 'Its keeper was my friend Corvane. Brilliant. Careful about everything except asking for help.'},
   {who: 'tamsin', text: 'Lovely history. The crash report is on the counter. Read it from the bottom up, like everybody else.'},
   {who: 'nori', text: 'Bottom first. Slowly. A crash always leaves a trail if you are patient.'},
  ],
  outro: [
   {who: 'narrator', text: 'You follow the ledger’s crash report to its last line, then keep going. Under it is an older report, carved into the bridge itself.'},
   {who: 'narrator', text: 'It is the crash that broke the world. The line it points to was a fix, written alone, at night, never tested. It is signed C.'},
   {who: 'moss', text: 'Corvane never blamed anyone else out loud. They just decided nobody should ever write code again.'},
   {who: 'pip', text: 'That is so sad. They broke something by accident and then stopped making anything at all?'},
   {who: 'wick', text: 'Clay cracks in the kiln sometimes, little one. You do not stop firing pots. You learn why it cracked.'},
  ],
  arena: {hushed: 'The Snagback hides inside a crash report, bristling whenever you come near.', woken: 'The Snagback climbs out of the traceback, blinking, and lets you read it.'},
 },
 'py.u07': {
  name: 'Gearwharf Harbor', guide: 'dov',
  trouble: 'The Hush stopped the harbor’s great tools, and nobody remembers how to borrow them.',
  intro: [
   {who: 'dov', text: 'Gearwharf has a tool for everything: tides, distances, dates, dice. Nobody builds their own wrench here. We borrow.'},
   {who: 'dov', text: 'But the Hush has locked the tool racks, and folk have forgotten how to ask for what they need.'},
   {who: 'nori', text: 'This box was at the bottom of the harbor. Someone borrowed it and never brought it back. I always bring things back.'},
   {who: 'dov', text: 'Learn to import. Then learn to make tools of your own. That is how a harbor grows.'},
  ],
  outro: [
   {who: 'dov', text: 'The racks are open and the cranes are turning. You even left a tool of your own on the shelf for the next person.'},
   {who: 'quill', text: 'Your tool is on the shelf with your name on it! I checked. Twice. Three times.'},
   {who: 'dov', text: 'The tides have measured something odd, mind. The grey is thickest to the north, over the sunken library.'},
  ],
  arena: {hushed: 'The Kitshell sits clamped shut around a tool it cannot hand over.', woken: 'The Kitshell opens up and hands you exactly the tool you asked for.'},
 },
 'py.u08': {
  name: 'Ferrymoor', guide: 'ansel',
  trouble: 'Ferries keep charging the wrong fare at the edges, and passengers are stranded.',
  intro: [
   {who: 'ansel', text: 'I have rowed this moor for forty years. Never sunk once. Do you know why?'},
   {who: 'ansel', text: 'Every rule gets tested before a passenger trusts it. Every edge. The child who turns twelve today, the barrel that weighs exactly the limit.'},
   {who: 'ansel', text: 'A fix you have not tested is a guess, apprentice. Your friend Corvane learned that the hard way.'},
   {who: 'ansel', text: 'You want to reach the Archive? Then prove you can change things without breaking them.'},
   {who: 'wick', text: 'Forty years and never sunk. I like him already.'},
  ],
  outro: [
   {who: 'ansel', text: 'Tested at the edges, tidied without changing a single fare. Get in the boat.'},
   {who: 'corvane', text: '(a voice from the grey) Tests. Of course. I never… Come to the Archive, then. See what I have saved.'},
   {who: 'nori', text: 'That voice. It sounded less sure than before.'},
  ],
  arena: {hushed: 'The Twicewatch has frozen mid-check, unsure whether anything is true.', woken: 'The Twicewatch checks you twice, nods, and joins the team.'},
 },
 'py.u09': {
  name: 'The Drowned Stacks', guide: 'moss',
  trouble: 'Corvane’s outer archive, where everything paused by the Hush is stored and never opened.',
  intro: [
   {who: 'narrator', text: 'The ferry slides over a drowned library. Through the clear water you see shelves, and on the shelves, paused things.'},
   {who: 'narrator', text: 'A lamp from Firstlight. A bell from the cliffs. A whole ferry, mid-crossing. All saved. None of them running.'},
   {who: 'moss', text: '(over the lamp-link, quietly) This is what Corvane wants for everything. Saved perfectly, and never used again.'},
   {who: 'pip', text: 'There is a lamp from our square down there. It is still mid-flicker. It looks lonely.'},
   {who: 'moss', text: 'Some of these saves are damaged. Load what you can, skip what you must, and say what you skipped.'},
  ],
  outro: [
   {who: 'narrator', text: 'Loaded, read and saved again, the paused things stir. A lamp flickers. A ferry finishes its crossing.'},
   {who: 'narrator', text: 'Deep in the stacks you find a scroll of messages, all in Corvane’s neat hand, in a code you cannot read yet.'},
   {who: 'quill', text: 'It is a cipher! I love a cipher! I cannot read it either, but I love it.'},
  ],
  arena: {hushed: 'The Keepfin is curled tight around a save file that will not open.', woken: 'The Keepfin lets the file go and reads it back to you, word for word.'},
 },
 'py.u10': {
  name: 'Signalspire', guide: 'ren',
  trouble: 'The Hush speaks in coded messages, and the Spire is drowning in them.',
  intro: [
   {who: 'ren', text: 'You are the one with the scroll? Excellent. I have been decoding the grey’s chatter for a month.'},
   {who: 'ren', text: 'Every order Corvane sends has a pattern. Ticket codes, timestamps, names. Find the pattern and you can read all of them at once.'},
   {who: 'ren', text: 'Tidy the text first. Then teach it to recognise shapes. Then check that the shape is honest.'},
   {who: 'quill', text: 'Ren talks almost as fast as me. Almost.'},
  ],
  outro: [
   {who: 'ren', text: 'There. Every message sorted by time and speaker. And look at the last ones, all addressed to one place.'},
   {who: 'ren', text: 'The Keystone. Corvane is going to pause the last shard of it, under Firstlight. If that stops, every island stops with it.'},
   {who: 'pip', text: 'Firstlight is home. Moss is there. We have to go back.'},
   {who: 'nori', text: 'We will. But not alone.'},
  ],
  arena: {hushed: 'The Glyphweaver picks at a message it can no longer read.', woken: 'The Glyphweaver pulls one thread, and the message falls neatly into place.'},
 },
 'py.u11': {
  name: 'The Kindred Forge', guide: 'ilse',
  trouble: 'The forge can only make one thing at a time, and Firstlight needs a whole team.',
  intro: [
   {who: 'ilse', text: 'Moss sent word. You need a team that can hold off the Hush while you mend the Keystone. One hero will not do.'},
   {who: 'ilse', text: 'So we forge a blueprint, not a hero. Make it once, and make as many as you need from it.'},
   {who: 'ilse', text: 'Build them from smaller parts: a pack, a set of skills. And know when a plain list does the job better. A forge is not for showing off.'},
   {who: 'wick', text: 'A forge after my own heart. Hot, honest, and no showing off.'},
  ],
  outro: [
   {who: 'narrator', text: 'Pip, Wick, Nori and Quill stand with a whole party of new heroes, every one built from the blueprint you designed.'},
   {who: 'ilse', text: 'Many hands, one design. That is what Corvane forgot. Go home, apprentice. Firstlight needs you.'},
   {who: 'quill', text: 'Team! We are a team! I have always wanted to be a team.'},
  ],
  arena: {hushed: 'The Tesserstag stands perfectly still, its parts no longer fitting together.', woken: 'The Tesserstag clicks back together, piece by piece, and lifts its head.'},
 },
 'py.u12': {
  name: 'The Keystone', guide: 'corvane',
  trouble: 'The last shard of the Keystone, under Firstlight, is about to be paused forever.',
  intro: [
   {who: 'narrator', text: 'Beneath Firstlight, in a cave lit only by your lamps, the last shard of the Keystone hums. Grey frost creeps across it.'},
   {who: 'corvane', text: 'You came. Good. Then you can watch. Once this is paused, nothing will ever break again.'},
   {who: 'corvane', text: 'Every program can fail. I proved that. My fix shattered a world. The only safe code is code that never runs.'},
   {who: 'moss', text: 'And the only safe lamp is one that never lights? Corvane, you did not fail because you wrote code. You failed because you wrote it alone, and never tested it.'},
   {who: 'corvane', text: 'Then show me. Plan it, build it, test it, and explain it. If it holds, I will lift the Hush.'},
   {who: 'pip', text: 'You can do this. We all saw you do it eleven times. Twelve if you count my tail.'},
  ],
  outro: [
   {who: 'narrator', text: 'Your program runs. It is planned, it is tested, and you can explain every part of it. The shard stops shaking.'},
   {who: 'corvane', text: 'It held. And when it broke, you knew why, and you fixed it in the open.'},
   {who: 'corvane', text: '… Teach me how you wrote those tests.'},
   {who: 'wick', text: 'Well. Pull up a chair, Archivist. There is room by the fire.'},
   {who: 'narrator', text: 'The grey lifts from every island at once. Across the archipelago, lamps flicker on, mid-sentence, as if they had never stopped.'},
  ],
  arena: {hushed: 'The Archwarden is frosted grey, humming one low note.', woken: 'The Archwarden rings like a bell, and every lamp on the islands answers.'},
 },
};

/** After the Keystone: Corvane's own library, the Quiet Archive, opens on the map (app/world.tsx). It
 *  teaches sorting, the first topic no unit covers yet. Shown in the map panel, never on a lesson page. */
export const ARCHIVE = {
 name: 'The Quiet Archive',
 trouble: 'Every card in the catalogue was shuffled in the Shattering, so nothing Corvane paused can be found.',
 sealed: 'A grey door, sealed from the inside. It will not open while the Hush holds the Keystone.',
 intro: [
  {who: 'narrator', text: 'Behind Corvane’s grey door, shelves climb into the dark. Cards lie everywhere, like snow that forgot how to melt.'},
  {who: 'corvane', text: 'This is where I kept everything I paused. Every lamp, every bell, every creature, on a card. Then the Shattering shuffled them all.'},
  {who: 'lark', text: 'Hi. Lark. I shelve things. Or I did, before I got paused mid-reach. My arm still thinks it is holding a book.'},
  {who: 'tumble', text: '*click* SORTER ONLINE. *whirr* I compare two cards. I swap two cards. Please give me cards.'},
  {who: 'quill', text: 'So many cards! If we sort them, can we find anything? Like, anything? Like the weather from three years ago?'},
  {who: 'corvane', text: 'If they are in order, we can find each thing I paused, and wake it. Properly, this time. Tested.'},
 ] as Line[],
};

/** The finale at the Quiet Archive: the Hush itself rises from the shuffled cards, and everyone the
 * learner has met comes to help. Fought with review questions from every town at once. */
export const FINALE = {
 before: [
  {who: 'narrator', text: 'The sorted cards begin to glow. Then every card still out of order lifts off the floor at once, and folds into a shape.'},
  {who: 'corvane', text: 'That is the Hush. Not a spell I cast: everything I paused, all of it, holding its breath. It does not want to be woken.'},
  {who: 'kit', text: 'Told you I was coming. Embi, front and centre! We’ve got your back, apprentice.'},
  {who: 'moss', text: 'Everything you learned in every town is in your hands now. One question at a time, just like the first lamp.'},
  {who: 'pip', text: 'Ready when you are! Let’s wake them all up.'},
 ] as Line[],
 after: [
  {who: 'narrator', text: 'The last card settles into place. All across the archipelago, lamps flicker on, bells ring, and the creatures shake the grey off their backs.'},
  {who: 'corvane', text: 'You did what I couldn’t. You woke them properly. Tested. I will help keep it that way, if the islands will have me.'},
  {who: 'kit', text: 'Okay. Fine. You’re the best apprentice Moss ever had. Second best is still pretty good, right?'},
  {who: 'moss', text: 'I knew it the day you lit that first lamp. The archipelago is awake, and so are you: you can program. Keep going: there are always more islands.'},
  {who: 'pip', text: 'We did it! We did it! Where shall we go next?'},
 ] as Line[],
};

/** One line of story for each lesson, shown above its first card. Keyed by lesson id. */
export const LESSON_BEATS: Record<string, string> = {
 // Unit 1, Firstlight Village
 'hello': 'The first lamp on the square is dark. Give it something to say.',
 'variables': 'Moss needs to know who is doing the fixing, and with what.',
 'input': 'A villager wants to know your name before they trust you with their lamp.',
 'choices': 'Two lanes split at the well. The lamp should react to whichever you pick.',
 'adventure': 'Put it all together and the whole square lights up.',
 // Unit 2, Tallywater Shoals
 'py.arithmetic': 'Oriel’s first riddle: share a chest of coins fairly between the tide-keepers.',
 'py.int-float': 'The counting stones disagree about halves. Settle it.',
 'py.convert-input': 'Players shout their answers. The stones only accept numbers.',
 'py.compare': 'Oriel hides a secret number. Too high, or too low?',
 'py.boolean-logic': 'Close enough counts on the Shoals, but only if you can say how close.',
 'py.elif': 'Oriel’s verdict: exactly one ruling for every guess.',
 // Unit 3, The Wheelwood
 'py.while-loops': 'The first path circles the same oak. Keep walking until you find the way.',
 'py.loop-termination': 'A path the Hush built never ends. Make sure yours always does.',
 'py.for-range': 'A staircase of roots climbs the tallest tree. Count your steps.',
 'py.accumulate': 'Oriel keeps score of every round in the wood. Keep a running total.',
 'py.nested-loops': 'Oriel’s map of the clearings is a grid. Walk it row by row.',
 // Unit 4, Hoardhollow Keep
 'py.lists': 'Brindle hands you an empty bag. Pack it for the road.',
 'py.indexing': 'The supply list is in order. Pick out the first and the last.',
 'py.iterate-lists': 'Market day in the keep. Go through every treasure once.',
 'py.dicts': 'Every room in Hoardhollow has a name and a store. Rebuild the book of rooms.',
 'py.sets': 'Two searchers have been through the keep. Which rooms has nobody checked?',
 // Unit 5, Callwing Cliffs
 'py.functions': 'Sela’s first bell: give it a name, then ring it as often as you like.',
 'py.parameters': 'One bell for every storm, if it knows which storm and where.',
 'py.return-values': 'A bell that hears something should send an answer back.',
 'py.scope': 'Each bell keeps its own counts. Hand values in and out instead of reaching across.',
 'py.decompose': 'The storm hits. Split the defence into small jobs, one bell each.',
 // Unit 6, Cinderbridge Market
 'py.tracebacks': 'Tamsin’s ledger has crashed again. Read the report from the bottom up.',
 'py.debug-strategy': 'The tally never crashes, but it is wrong. Something is off by one.',
 'py.try-except': 'Traders type anything at the counter. The ledger must not fall over.',
 'py.raise': 'Some trades break the market’s rules. Refuse them, and say why.',
 'py.validate-input': 'Tamsin asks until the answer makes sense. The bridge stays shut until then.',
 'py.game-loop': 'Tamsin built a practice lock for apprentices. It opens, it jams, or you walk away: the loop decides.',
 // Unit 7, Gearwharf Harbor
 'py.import': 'Dov points at the round tower. Borrow the harbor’s maths tools to measure it.',
 'py.random': 'The harbor’s dice decide who unloads first. Make chance repeatable.',
 'py.math-module': 'Nori found a buoy far out. How far is it, as the gull flies?',
 'py.datetime': 'The cranes need a schedule on real dates, across month ends and all.',
 'py.own-modules': 'Leave a tool of your own on Dov’s shelf for the next apprentice.',
 // Unit 8, Ferrymoor
 'py.assert-tests': 'Ansel will not trust a rule until a test proves it.',
 'py.test-cases': 'Which passengers would a careless rule get wrong? Pick them.',
 'py.boundaries': 'The fare changes at certain ages. Test right on the edge.',
 'py.type-hints': 'Label the fare box, so the next ferryman knows what goes in.',
 'py.refactor': 'Ansel’s till works but repeats itself. Tidy it without changing a fare.',
 // Unit 9, The Drowned Stacks
 'py.text-files': 'The first shelf holds a lamp’s saved scores. Read them, and write a summary.',
 'py.json': 'A paused hero’s save game. Load it, add what they found, save it again.',
 'py.csv': 'A table of results from a tournament nobody finished. Read it.',
 'py.missing-data': 'This save is damaged. Load what you can, and say what you skipped.',
 'py.save-between-runs': 'The Stacks forget everything at high tide. Write the record down before the water comes, and read it back after.',
 // Unit 10, Signalspire
 'py.string-methods': 'Ren’s first job: clean up the messy messages before reading them.',
 'py.regex-basics': 'Corvane’s orders carry ticket codes. Spot every one.',
 'py.regex-groups': 'Pull the time and the speaker out of each order in the log.',
 'py.validate-formats': 'The Spire’s sign-up form must turn away anything that only looks right.',
 'py.multiline-strings': 'The spire sends the same notice to every island, with each name filled in. Write it once, fill it a hundred times.',
 'py.html-as-text': 'Signalspire wants a guide to every island, one page each, linked from the first. Pages are only text.',
 'py.escaping': 'Someone keeps signing the spire’s guestbook with tags that rewrite the notices. Show their words, never run them.',
 'py.command-loop': 'The spire’s keeper takes orders by the line: add, done, list. Read each one, and say plainly when it makes no sense.',
 // Unit 11, The Kindred Forge
 'py.classes': 'Ilse’s blueprint: design a hero once, then forge a whole party.',
 'py.methods': 'Give the heroes actions of their own: blows, potions, and rules about both.',
 'py.composition': 'A hero is built from parts. Start with a pack that knows its limit.',
 'py.app-structure': 'The Forge splits its work: one smith keeps the ledger, another talks to the customers. Neither does the other’s job.',
 'py.when-not-oop': 'Not everything needs the forge. Know when a list will do.',
 // Unit 12, The Keystone
 'py.final-brief': 'Corvane’s challenge: plan a program that holds. Choose it well.',
 'py.final-milestones': 'One stone at a time: build the keystone in pieces that each hold on their own.',
 'py.final-review': 'Show the Keystone to the islands. Test it, let them try it, and tell them how it works.',
};

export const regionFor = (unit: string | undefined | null): Region | null => (unit && REGIONS[unit]) || null;
export const beatFor = (lesson: string): string | null => LESSON_BEATS[lesson] ?? null;
