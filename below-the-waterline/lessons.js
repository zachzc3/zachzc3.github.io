// All teaching content lives here. Question ids are "<lesson id>-<index>": keep ids and question order stable, saved answers depend on them.
const LAYERS=[
{id:'surface',n:'The surface',q:'What does the reader see?',b:'The tenth that shows on the page.'},
{id:'pressure',n:'Pressure',q:'Why is there a story here?',b:'Where the world leans on a person until something gives.'},
{id:'society',n:'People',q:'How do they live with each other?',b:'Power, money, belief and breakfast.'},
{id:'rules',n:'Rules',q:'What is different, and what does it cost?',b:'Magic, technology, monsters and their limits.'},
{id:'bedrock',n:'Bedrock',q:'What is it all standing on?',b:'Land, history, logic and meaning.'},
{id:'habits',n:'Working habits',q:'How do you build without drowning?',b:'How to start, when to stop, what to borrow.'}];

const LESSONS=[
{id:'reveal',l:'surface',s:'Show a tenth',t:'Show a tenth and know more than you show',
p:['The usual advice is that a world is an iceberg: a little shows, the rest holds it up. N.K. Jemisin teaches it with a warning attached. The hidden part is nothing to be afraid of, and the ratio is a habit, not a law.',
'The practical choice is how much you explain. A close first-person story can explain almost nothing, because the narrator would never stop to define their own life. A distant narrator can explain often. Jemisin\'s advice is that the stranger the world, the more you should immerse the reader in it.'],
x:[['The Hunger Games','Katniss lives inside Panem, so we learn the reaping by dreading it with her.'],['The Lord of the Rings','A distant narrator, a prologue about hobbits and appendices. Explaining openly works when the voice has earned it.']],
w:'The paragraph where a character thinks about something they have known since childhood, purely so the reader can hear it.',
q:['What does your narrator take for granted that would stun a reader?','Which fact can you cut from the page and still let the reader feel?','What is the latest possible moment the reader needs the biggest truth?'],
c:['Chapter one opens with two pages on how the kingdom was founded. The prose is good. What is the problem?','Nobody needs it yet. Let someone want something first, then release the history at the moment it gets in their way.']},

{id:'names',l:'surface',s:'Names carry history',t:'Let names and slang do the explaining',
p:['A name is the cheapest worldbuilding there is. It can tell you who conquered whom, what people fear and what they refuse to say aloud, all in one word.',
'Consistency matters more than invention. Names from one place should sound like they share a mouth. People also shorten, joke about and avoid words. If everyone uses the official term for the terrible thing, it is not frightening them.'],
x:[['The Handmaid\'s Tale','"Offred" is "Of Fred". The whole system of ownership sits inside a name.'],['Never Let Me Go','Kathy says "carer" and "donation" in an ordinary voice. The gentle words are the horror.']],
w:'Apostrophes and rare consonants in place of a culture. If you cannot say it aloud twice, the reader will skip it.',
q:['What do ordinary people call the strange thing, as opposed to its official name?','Which word is never said, and what do people say instead?','Which place name is left over from people who are gone?'],
c:['Guards, priests and children all call the monster "the Entity". What is missing?','Register. Children would have a rhyme for it, guards a joke, priests a title. Different names show different relationships to the same fear.']},

{id:'strange',l:'surface',s:'Strange needs ordinary',t:'Set the strange thing beside something ordinary',
p:['A reader can only measure strangeness against something they know. If every detail is alien, nothing stands out, and the effort of learning it all replaces the feeling you wanted.',
'So spend your strangeness in one place. Keep meals, weather, jealousy and bad bosses recognisable, then let one thing be wrong. The critic Darko Suvin called that new thing the novum. Its job is to make us look at our own society differently.'],
x:[['The Lottery','A pleasant village, a summer morning, a list of names. Shirley Jackson keeps it all ordinary until the stones.'],['Spirited Away','A bathhouse for spirits still has shifts, a strict boss and floors to scrub.']],
w:'Strangeness with no baseline: three moons, six limbs, a new calendar and a new word for "chair" on page one.',
q:['What is the most boring, normal thing in your world?','What is the single detail that tells a reader something is wrong?','Which invented things could be ordinary without losing anything?'],
c:['A reader says your opening was "really imaginative" and stopped on page four. What might have happened?','The learning curve was too steep. Keep one strange thing, make the rest familiar, and give them a person to hold on to.']},

{id:'engine',l:'pressure',s:'The world starts fights',t:'Build a world that cannot stay peaceful',
p:['A setting is a backdrop if the plot could move somewhere else unchanged. A strong world has a fault line in it: something everybody needs that only some can have, or a rule that keeps order by hurting someone.',
'Put that fault line in before the plot. Then you do not have to invent conflict, because ordinary people following their interests will produce it for you.'],
x:[['Dune','Spice makes space travel possible and is found on one planet. Every house, guild and empire has to care about Arrakis.'],['Snowpiercer','The last people alive share one train. The class system is the floor plan, so the only way to rise is to walk forward.']],
w:'A beautiful, balanced world that a villain must arrive from outside to disturb.',
q:['What does everybody need that not everybody can have?','Who would suffer if the world simply carried on as it is?','What would break first if nobody intervened for ten years?'],
c:['You could move your plot to modern Chicago and change only the names. What does that tell you?','The world is scenery. Find the pressure that exists only here, and make the central choice impossible anywhere else.']},

{id:'lens',l:'pressure',s:'One pair of eyes',t:'Filter the whole world through someone who wants something',
p:['Nobody notices a world evenly. A thief sees exits, a farmer sees soil, a grieving parent sees every child the right age. Description becomes character when it is bent by want.',
'This also protects you from encyclopaedia writing. If the person on the page has no reason to notice a thing, save it. And let them be wrong: a narrator\'s mistaken belief about the world is one of the best ways to hide its truth in plain sight.'],
x:[['Piranesi','The narrator loves the endless House and trusts it completely. We see the cage by seeing how contented they are.'],['The Remains of the Day','Not a fantasy at all, but the model for it: a butler describes a great house and cannot face what it was used for.']],
w:'The floating camera that sweeps over the city describing districts nobody in the scene is looking at.',
q:['What would your main character notice first in a strange room, and why?','What do they believe about this world that is false?','Who sees the same place in the opposite way?'],
c:['Your burglar enters a palace and admires the tapestries for a paragraph. What would you change?','Make them see it as a burglar: what is heavy, what is watched, what will not be missed until morning.']},

{id:'wants',l:'pressure',s:'Every side has a reason',t:'Give every side a reason that sounds good to them',
p:['A faction is a group of people who agree about what to be afraid of. Write down what each group wants, what it fears and what it tells itself, and most plots will arrive on their own.',
'The test is simple. Could someone decent join them? If no sane person ever would, they are furniture. The most disturbing institutions are full of kind people with good explanations.'],
x:[['A Song of Ice and Fire','Nearly every house can explain why its claim is just, and several of them are partly right.'],['The Ones Who Walk Away from Omelas','Everyone knows what the city\'s happiness costs. Le Guin shows how reasonable staying can sound.']],
w:'An evil empire that does evil because it is an evil empire.',
q:['What does the worst group in your world honestly believe it is protecting?','What would make a good person join them?','Which two groups want the same thing and still cannot work together?'],
c:['Readers say the cult is "cartoonish". What is the fastest repair?','Show what it gives its members. A meal, a reason, someone who remembers their name. Then show the bill.']},

{id:'power',l:'society',s:'Follow the power',t:'Ask who decides, who pays and who is blamed',
p:['Every society has a story about why the people on top belong there. Work out that story, then work out how it is enforced when somebody stops believing it.',
'Pay most attention to the difference between the official order and the real one. The law says one thing, the clerk does another, and everyone local knows which to rely on.'],
x:[['The Broken Earth trilogy','Orogenes can still earthquakes. The society that depends on them fears them, trains them and owns them.'],['Nineteen Eighty-Four','Power works on language and memory as well as bodies. Newspeak aims to make dissent unsayable.']],
w:'A king, a council and a rebellion, with no tax collector, clerk or neighbour who informs.',
q:['Who holds power officially, and who holds it on a Tuesday afternoon?','What story justifies it, and who teaches that story to children?','What happens to the first person who says no?'],
c:['If your powerful mages can level cities, why do they obey a king?','You need an answer, because readers will ask. Dependence, faith, hostages, rivalry between mages, or the king is a convenience and the mages rule.']},

{id:'scarcity',l:'society',s:'Follow the money',t:'Find the thing there is never enough of',
p:['Scarcity shapes people faster than ideology does. Whatever runs short will turn up in manners, crime, marriage, insults and prayer.',
'You do not need an economic model. You need to know what is scarce, who controls it, how ordinary people get by, and what the smugglers carry.'],
x:[['Dune','On Arrakis water is so precious that spitting before someone is a mark of respect, and the dead are rendered for theirs.'],['Mad Max: Fury Road','Water, fuel and bullets each belong to a different warlord. That is nearly the entire political map, and it is enough.']],
w:'Cities with no farms, armies with no supplies and inns that always have stew.',
q:['What is scarce here, and who is standing in front of it?','What would a poor person do for it that a rich person would never hear about?','How does the shortage show up in manners or insults?'],
c:['A city of a million sits in a frozen waste. What is the first question a sceptical reader asks?','What do they eat? Whatever the answer is, the people who supply it have enormous power. That is a story.']},

{id:'belief',l:'society',s:'What they worship',t:'Make belief change what people do before noon',
p:['A religion is more than a list of gods. It is what people do with the dead, what they will not eat, whom they forgive, and what they do when they are sure nobody is looking.',
'Decide whether the belief is true in your world, then decide who knows. A true faith run by liars and a false faith run by saints are both better than a pantheon chart.'],
x:[['Dune','The Bene Gesserit plant useful prophecies on distant worlds in advance. Paul comes to know this and steps into the legend anyway.'],['American Gods','Gods live on belief, so forgotten ones drive cabs and run cons. One rule turns theology into survival.']],
w:'Seven gods with seven domains, and not one character who has ever kept a fast or broken one.',
q:['What do people do with their dead, and what are they afraid would happen otherwise?','What small daily act would mark someone as a believer, or a fraud?','Is it true? Who knows?'],
c:['Your world has a detailed pantheon, and no scene would change if you deleted it. What now?','Give it a cost. A forbidden day, a debt, a vow somebody must keep at the worst moment.']},

{id:'daily',l:'society',s:'An ordinary Tuesday',t:'Know how an ordinary day goes before you ruin it',
p:['Readers believe in a world when they believe someone has to clean it. Who empties the bins, what do children play, what does a cheap meal taste like, what is considered rude?',
'This is also how horror and tragedy get their force. A routine teaches the reader what normal is. Then you can break one step of it and say nothing, and they will feel it.'],
x:[['A Quiet Place','Sand paths, marked floorboards, a board game with soft pieces. You learn the danger by watching the housekeeping.'],['The Lord of the Rings','We get the Shire\'s birthday party and its gossip first, so there is something to lose.']],
w:'Only ever showing festivals, coronations and battles.',
q:['What is the first thing your character does every morning that we would not?','What do children play at here, and what does the game reveal?','Which step in the routine could go missing to frighten a reader?'],
c:['The invasion in chapter two leaves readers cold. What was missing from chapter one?','Something worth losing. Show a normal day with a small pleasure in it, then let the invasion take that.']},

{id:'cost',l:'rules',s:'Limits beat powers',t:'Spend more time on what it costs than what it does',
p:['Brandon Sanderson\'s second law is written as a formula: limitations are greater than powers. What a person cannot do, or can do only at a price, makes the scenes.',
'Sanderson\'s first law covers payoffs. You can solve a problem with magic only as well as the reader understands that magic. Leave it mysterious and it can create wonder or trouble, but it should not rescue anyone. The same holds for technology, psychic gifts and government departments.'],
x:[['Fullmetal Alchemist','Alchemy demands equivalent exchange. Two brothers try to bring back their mother, and pay with their bodies.'],['The Wheel of Time','Men who channel go mad. The power the world needs is the power it most fears.']],
w:'Tiredness as the only cost. If a nap fixes it, it was never a price.',
q:['What does it cost, and who pays when the user does not?','What can it never do, however badly someone wants it?','What would a desperate person trade to use it once more?'],
c:['Cornered in the finale, your hero discovers a new ability and wins. Why does it feel cheap?','The reader did not understand it beforehand, so nothing was earned. Plant the ability and its price early, then make using it hurt.']},

{id:'deeper',l:'rules',s:'Deepen before you add',t:'Push one idea further before you add another',
p:['Sanderson\'s third law is to expand what you have before adding something new. The lecture notes give three ways: extrapolate the consequences, interconnect it with everything else, and streamline by merging things that do the same job.',
'One power that has reshaped farming, crime, medicine and marriage feels larger than twelve powers that only appear in fights.'],
x:[['Avatar: The Last Airbender','Four elements, taken seriously. Waterbending leads to healing, and then, horribly, to bloodbending.'],['Mistborn','Swallow a metal, gain one specific ability. Pushing and pulling on metal becomes flight, combat and theft.']],
w:'A new creature, order or power every time the middle of the book sags.',
q:['Which two things in your world could be merged into one?','What is the cruellest use of your best idea?','Who uses it for something dull, like plumbing or tax?'],
c:['You have vampires, a secret society, a cursed book and a time loop. What is the first move?','Merge. Perhaps the society keeps the book, and the book is the loop. Each join removes something to explain and adds a reason.']},

{id:'ripple',l:'rules',s:'One change, many ripples',t:'Change one thing and follow it into the kitchen',
p:['Pick one difference and ask "and then what?" until you reach somewhere surprising. First come the obvious effects, then how people adapt to those, then who makes a living from the adaptation.',
'Jemisin\'s version is "Element X": something rare or impossible here that is common there. Her warning is that a new element should create new problems, and never solve them all.'],
x:[['Children of Men','No child has been born for years. Schools stand derelict, suicide kits are advertised, and the world mourns a teenager because he was the youngest person alive.'],['A Quiet Place','The creatures hunt by sound. From that one rule come sign language, sand paths and the terror of giving birth.']],
w:'A world with cheap resurrection where people still hold funerals, and no one has remarked on it.',
q:['If this one thing is true, what job exists that does not exist here?','What everyday object or custom has disappeared because of it?','What is the third consequence, the one nobody in the world saw coming?'],
c:['In your world the dead can be questioned for one hour. What have you changed besides murder trials?','Inheritance, espionage, last words, grief, and how murderers treat the body. Follow whichever one makes you uncomfortable.']},

{id:'dread',l:'rules',s:'Rules for the unknown',t:'In horror, explain how it behaves and never quite why',
p:['Fear needs rules. If anything can happen, the reader has nothing to brace for. If they know it only moves when the lights go out, they will watch every bulb in the story.',
'So be strict about behaviour and stingy about origin. Let characters learn the pattern, rely on it, then find the one line of it they misread. An answer should make things worse, not smaller.'],
x:[['It Follows','It walks straight at you, it never stops, and you can pass it on. Those rules are clear. What it is, nobody ever says.'],['The Ring','A tape, a phone call, seven days. The deadline does the work long before the well is explained.']],
w:'The late chapter in which a professor explains the demon\'s name, age and weakness.',
q:['What are the two or three things it always does?','Which rule have the characters misunderstood?','What question will you deliberately leave unanswered, and why does it hurt more open?'],
c:['Your monster was terrifying until readers learned it came from a lab accident. Why did the fear leave?','The explanation was smaller than the dread. If you must explain, pick a cause that implicates someone or opens a worse question.']},

{id:'place',l:'bedrock',s:'Land comes first',t:'Let the land decide how people live',
p:['Start with water, weather and what grows. From those you get where towns sit, what houses are made of, who trades with whom and who gets raided. Jemisin builds her workshop world in that order: planet, climate, then people shaped by both.',
'It works at any size. A single house has a geography: the room that is always cold, the stair that announces you, the one window facing the road.'],
x:[['The Broken Earth trilogy','A continent that keeps trying to kill its people produces stockpiles, caste roles and laws for the end of the world.'],['The Shining','Snow closes the road. The Overlook needs no locked doors, because the mountain is the lock.']],
w:'A map drawn for its looks, where rivers split on their way to the sea and deserts sit beside rainforest for no reason.',
q:['What does the land or building make difficult every single day?','What are homes made of, and what are they built to keep out?','Where can nobody go, and who has tried?'],
c:['Your isolated village is an hour from a city. Why has no one left or called for help?','Geography has to answer, or a rule must. Close a road, flood a valley, or make leaving cost something they will not pay.']},

{id:'history',l:'bedrock',s:'Scars, not timelines',t:'Put history in scars, not in timelines',
p:['The past matters where it is still touching somebody. A ruin used as a sheep pen, a holiday whose meaning has been forgotten, a family that does not cross that bridge.',
'You need three or four events, not three thousand years. For each one, know what happened, what people say happened, and who benefits from the difference.'],
x:[['The Lord of the Rings','Weathertop is a broken ring of stones on a hill. Aragorn knows it was once a great watchtower. The loss is in the gap.'],['It','Derry\'s disasters recur about every twenty-seven years. The town\'s habit of looking away is part of the monster.']],
w:'Ten thousand years of kings in which nothing was ever invented, forgotten or lied about.',
q:['What happened here that nobody will discuss with a stranger?','What is the official version, and who wrote it?','What ordinary object is left over from the disaster?'],
c:['You have written a 4,000-year timeline. Which parts belong in the story?','Only the events still causing trouble for someone on the page. Keep those, and let the rest give you confidence.']},

{id:'consistency',l:'bedrock',s:'Keep your promises',t:'Break physics if you like, but never your own rules',
p:['Tolkien argued that a story-maker builds a secondary world, and that it holds only while it follows its own laws. Anyone can say "the green sun". The work is making a world in which a green sun is believable.',
'Readers forgive the impossible and punish the inconsistent. An exception is fine if you planned it, and the moment it appears should feel like a discovery instead of a patch.'],
x:[['Groundhog Day','The day resets and only Phil remembers. The film never explains it and never cheats, so nobody minds.'],['Earthsea','To know a thing\'s true name is to have power over it. Trust, danger and intimacy all follow from that rule.']],
w:'A threat that can do anything when the hero is alone and nothing when the plot needs them alive.',
q:['What are the three rules you will never break?','Where have you already bent one for convenience?','If there is an exception, where did you hint at it?'],
c:['The ghosts cannot cross running water, but one appears on a ferry. How do you save the scene?','Either move it, or make the breach the point. Someone notices, is frightened by it, and the reason matters later.']},

{id:'meaning',l:'bedrock',s:'What it is about',t:'Build the world around the question you cannot shake',
p:['The worlds that last are arguments. The strange element is a way of taking something true and making it visible: grief, class, work, what parents do to children.',
'You do not need a message. You need a question, and a world built so that nobody in it can avoid answering. When you are stuck between two details, choose the one that presses on the question.'],
x:[['The Handmaid\'s Tale','Atwood limited herself to things people had already done somewhere in history. The invented country makes them visible.'],['Annihilation','Area X changes whatever enters it. It is also a portrait of a marriage, and a self, coming apart.']],
w:'Symbols that stand for exactly one thing. If it can be decoded, it can be dismissed.',
q:['What question does this world force everyone to answer?','What in your own life does the strange thing resemble?','Which character gives the answer you disagree with, and gives it well?'],
c:['Everything in your world is clever, and an early reader shrugs. What might be absent?','A reason for it to be this world. Ask what the strange element is about, then cut what does not press on that.']},

{id:'start',l:'habits',s:'Where to begin',t:'Start from one room or from the whole map, but choose',
p:['Top-down builders begin with the planet and work inward. They get coherence, and may wait a long time for a story. Bottom-up builders begin with one street and invent outward. They can write today, and will have contradictions to mend.',
'For short fiction, start from the room. Build only what the scene touches, write down each fact as you commit to it, and check the list before you add the next one.'],
x:[['Discworld','Terry Pratchett called building from the bottom up the more fruitful way. Ankh-Morpork grew as its stories needed it.'],['Middle-earth','Tolkien was making languages and legends long before The Hobbit. The depth is real, and it took a lifetime.']],
w:'Waiting until the world is finished before you write the first scene.',
q:['What is the one place you could describe right now?','What are the five facts a first chapter would commit you to?','Which big question can stay open until a later draft?'],
c:['It has been six months, and you have a map, two calendars and no scene. What do you do today?','Write one person wanting one thing in one place. Whatever you need to invent for that scene is the next bit of worldbuilding.']},

{id:'stop',l:'habits',s:'When to stop',t:'Stop when the next fact would not change a scene',
p:['Sanderson calls the trap worldbuilder\'s disease: the building becomes so pleasant that the book never arrives. Jemisin gives similar advice about research, which is to set a time limit.',
'A useful test for any fact is to ask which scene it changes. If none, put it in a drawer. You are allowed to build for pleasure, as long as you know that is what you are doing.'],
x:[['The Silmarillion','Jemisin\'s own example of breaking the iceberg rule: the hidden part, published. Tolkien never finished it. His son edited it into a book after his death.'],['It Follows','A whole film from a few rules and one suburb. Nothing else was needed.']],
w:'Revising the magic system again because chapter nine is hard.',
q:['Which fact are you proudest of that no scene uses?','What are you avoiding writing by building instead?','What is the smallest version of this world that still works?'],
c:['How do you know whether a detail belongs in the story or the notebook?','Remove it and reread the scene. If a choice, a fear or a joke disappears, it belongs. If only information disappears, notebook.']},

{id:'borrow',l:'habits',s:'Borrow with care',t:'Borrow from the real world properly or not at all',
p:['Everything is borrowed. The weak version takes the costume: the robes, the food, the accents. The strong version takes the cause, asking why people there did it that way, and lets your own world answer differently.',
'Jemisin is blunt about this: do not rely on stereotypes or myths, and do not forget the social sciences. Read people writing about their own culture. If you use a real belief, especially a living one, find out who it belongs to.'],
x:[['Earthsea','Le Guin drew on Taoist ideas of balance and made most of the islanders brown-skinned, against the fantasy habit of the time.'],['The Broken Earth trilogy','It draws on real geology and real histories of oppression, without being a copy of any single one.']],
w:'One invented nation standing for one real one, with a single trait shared by everybody in it.',
q:['What real place, job or period are you borrowing from, and what have you read about it?','Why did the real people do it that way? Does that reason exist in your world?','Who in this culture disagrees with it?'],
c:['Your desert nation is proud, mystical and good with swords. What is wrong?','It is a stereotype with a map. Give it arguments, bureaucrats, regional jokes and people who hate the desert.']}
];

const STUDIES=[
{n:'Arrakis',w:'Dune, Frank Herbert',k:'Science fiction',one:'The substance that makes empire possible exists on one desert planet.',cost:'Whoever holds it is never safe, and the people who live there are in the way.',hold:'Ecology, religion, money and war are all the same subject. Pull any thread and spice comes with it.',steal:'Make your scarcest thing matter to every faction for a different reason.',l:['scarcity','engine','belief']},
{n:'The Stillness',w:'The Broken Earth trilogy, N.K. Jemisin',k:'Fantasy',one:'The land suffers repeated, civilisation-ending disasters, and some people can control earthquakes.',cost:'The people who could save everyone are feared, controlled and used.',hold:'Laws, architecture and family life all assume the next catastrophe is coming.',steal:'Ask what a society would do to the people it cannot survive without.',l:['place','power','ripple']},
{n:'Gilead',w:'The Handmaid\'s Tale, Margaret Atwood',k:'Dystopia',one:'Births have collapsed, and a theocracy has taken ownership of the women who can still have children.',cost:'Everyone is watched, including those who built it.',hold:'The narrator remembers the time before, so each loss is measured against a life like ours.',steal:'Keep one witness who remembers normal.',l:['names','meaning','lens']},
{n:'Derry',w:'It, Stephen King',k:'Horror',one:'Something under the town feeds, sleeps for about twenty-seven years, and wakes.',cost:'Children vanish, and the adults do not quite notice.',hold:'The town\'s history and its silence are evidence. The place is an accomplice.',steal:'Let the community\'s reaction be more frightening than the creature.',l:['history','dread','daily']},
{n:'Area X',w:'Annihilation, Jeff VanderMeer',k:'Horror',one:'A stretch of coast has been closed off, and whatever enters it is altered.',cost:'You cannot study it without becoming part of it.',hold:'The narrator is a biologist, so the impossible arrives in careful observations.',steal:'Give your unknown to the person most trained to explain it, then let the training fail.',l:['dread','lens','strange']},
{n:'The House',w:'Piranesi, Susanna Clarke',k:'Fantasy',one:'The world is an endless set of halls lined with statues, with tides in the lower floors.',cost:'It takes your memory of anywhere else.',hold:'It has tides, birds and the dead to care for, all recorded by someone who loves it.',steal:'A narrator\'s affection can hide a horror better than any locked door.',l:['lens','reveal','consistency']},
{n:'Earthsea',w:'A Wizard of Earthsea, Ursula K. Le Guin',k:'Fantasy',one:'Everything has a true name, and knowing it gives power over the thing.',cost:'Magic can upset the balance of the world, and pride is how you find out.',hold:'One idea governs spells, friendship and death, across islands divided by sea.',steal:'Choose a magic whose misuse is the same as your hero\'s flaw.',l:['cost','names','place']},
{n:'Ankh-Morpork',w:'The Discworld novels, Terry Pratchett',k:'Comic fantasy',one:'A fantasy city treated as a real one, with a newspaper, a watch and a guild for thieves.',cost:'It holds together because one very intelligent tyrant keeps every side in balance.',hold:'Every absurd idea is followed to its practical conclusion.',steal:'Take a genre joke seriously and ask who does the paperwork.',l:['start','deeper','power']}
];

const ANGLES=[
['profit','Who makes a living from it?'],['pays','Who pays for it, and do they know?'],['crime','How would a criminal use it?'],['law','What did someone have to ban?'],
['kids','What are children told about it?'],['poor','What is the cheap, dangerous version?'],['gone','What ordinary thing no longer exists?'],['lie','What does everyone lie about?'],
['limit','Where does it stop working?'],['scene','Which scene can only happen because of it?']];

const SPARKS=[
['A lighthouse town','A company dormitory','A school with no graduates','A pilgrim road','A city built on a frozen lake','A hospital that only opens at night','A river port','A colony of mapmakers','A radio station in the desert','A prison with no guards','A village that moves each winter','A housing estate with one empty house','A monastery that keeps accounts','An island of retired soldiers'],
['where debts pass to whoever attends the funeral','where nobody may say how many people live there','where sleep can be sold','where the dead send letters, always late','where every child is raised by someone else\'s parents','where one hour of each day is never spoken of','where lying leaves a mark on the skin','where the animals left all at once','where memory lasts exactly one year','where names are rented','where rain has to be invited','where someone must always stay awake','where the same stranger arrives every spring','where mirrors are licensed'],
['and someone has started to profit from it.','and today it failed for the first time.','and the only person who understands it wants to leave.','and the newcomers think it is a joke.','and the rule was written by someone still alive.','and the price has just gone up.','and a child has found the exception.','and the neighbours have begun to copy it.','and nobody remembers agreeing to it.','and it turns out to be working.','and the records do not match.','and stopping would be worse.']
];

const EXAMPLE={name:'Saltmouth (example)',kind:'Horror',premise:'A harbour town where someone must always stay awake, because the thing in the water only comes ashore when everyone is asleep.',
entries:[
{id:'e1',k:'Rule',n:'Someone is always awake',t:'If the whole town sleeps at once, it walks up the slipway. It has happened twice.',f:''},
{id:'e2',k:'Power',n:'The Watch families',t:'Four families share the nights. They pay no rates and are never refused credit.',f:'e1'},
{id:'e3',k:'Object',n:'Grey tea',t:'Keeps you awake for three nights. On the fourth you start answering people who are not there.',f:'e1'},
{id:'e4',k:'Event',n:'The short night of 1931',t:'Officially a gas leak. Eleven houses on Quay Street were never reoccupied.',f:'e1'},
{id:'e5',k:'Secret',n:'It has learned to wait',t:'It no longer needs the whole town asleep. Only the street.',f:'e4'}],
answers:{'dread-0':'It comes at low tide, it comes up the slipway, and it goes to the nearest sleeper.','dread-1':'They think the harbour light keeps it away. The light is how it counts them.','daily-1':'A game called Last Eyes. The first to blink has to lie down while the others walk round them.','names-0':'The lodger.','scarcity-0':'Sleep. The Watch families decide who gets a full night.'},tests:[]};
