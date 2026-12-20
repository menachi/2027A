/** Extended seed catalog: science fiction, fantasy, action and adventure. Plots contain spoilers. */
import { cast, reviews, wiki, type SeedMovie } from "./helpers";

export const SCIFI_ADVENTURE_MOVIES: SeedMovie[] = [
  {
    title: "Star Wars",
    year: 1977,
    director: "George Lucas",
    genre: "Sci-Fi",
    description:
      "A farm boy on a desert planet is swept into a galactic civil war when two droids carrying stolen plans for the Empire's planet-destroying battle station land on his doorstep. With an old Jedi knight, a smuggler and his giant co-pilot, he sets out to rescue a captured princess and help the rebels strike back. The space fantasy that started a saga.",
    plot: `Princess Leia, a leader of the Rebel Alliance, hides the stolen plans of the Death Star inside the droid R2-D2 before Darth Vader captures her. R2-D2 and C-3PO escape to the desert planet Tatooine, where they are sold to the moisture farmer Owen Lars and his nephew Luke Skywalker. R2-D2 seeks out the hermit Obi-Wan Kenobi, who tells Luke that his father was a Jedi Knight betrayed by Vader and gives him his father's lightsaber. When Imperial troops kill his aunt and uncle, Luke joins Obi-Wan, and they hire the smuggler Han Solo and the Wookiee Chewbacca in a spaceport cantina. They arrive to find Leia's home planet Alderaan destroyed by the Death Star, and their ship, the Millennium Falcon, is pulled aboard the station by a tractor beam. Luke and Han rescue Leia while Obi-Wan disables the tractor beam and lets Vader strike him down. At the rebel base, the plans reveal a weakness: a small exhaust port. In the attack, rebel fighters are destroyed one by one until Luke, guided by Obi-Wan's voice, turns off his targeting computer and uses the Force. Han returns in time to drive Vader off, and Luke's shot destroys the Death Star. Luke and Han are awarded medals.`,
    cast: cast(
      ["Mark Hamill", "Luke Skywalker"],
      ["Harrison Ford", "Han Solo"],
      ["Carrie Fisher", "Princess Leia Organa"],
      ["Peter Cushing", "Grand Moff Tarkin"],
      ["Alec Guinness", "Ben \"Obi-Wan\" Kenobi"],
      ["Anthony Daniels", "C-3PO"],
      ["Kenny Baker", "R2-D2"],
      ["Peter Mayhew", "Chewbacca"],
      ["David Prowse", "Darth Vader"],
      ["James Earl Jones", "Darth Vader (voice)"]
    ),
    source: wiki("Star_Wars_(film)"),
    reviews: reviews(
      ["dave", 5, "Pure adventure. The trench run still gets my heart pounding."],
      ["alice", 4, "Simple story, unforgettable world. Han Solo steals every scene."],
      ["erin", 4, "The effects show their age in places, but the magic doesn't."]
    ),
  },
  {
    title: "The Empire Strikes Back",
    year: 1980,
    director: "Irvin Kershner",
    genre: "Sci-Fi",
    description:
      "After the Empire overruns the rebels' ice-planet base, Luke Skywalker seeks out the Jedi Master Yoda in a swamp to complete his training, while Han Solo and Princess Leia flee across the galaxy pursued by Darth Vader. A darker, more emotional sequel with one of the most famous revelations in film history.",
    plot: `Three years after the Death Star's destruction, the rebels hide on the ice planet Hoth. Imperial walkers attack the base, and the rebels scatter. Guided by the ghost of Obi-Wan, Luke flies to the swamp world Dagobah, where a small, eccentric creature turns out to be the Jedi Master Yoda, who trains him to feel the Force. Han, Leia, Chewbacca and C-3PO escape in the Millennium Falcon, whose hyperdrive is broken, hiding in an asteroid field and inside a giant space slug, as Han and Leia fall in love. They head for Cloud City, run by Han's old friend Lando Calrissian, but Lando has been forced to betray them to Vader. Han is frozen in carbonite and handed to the bounty hunter Boba Fett. Sensing his friends in danger, Luke leaves his training against Yoda's advice. He duels Vader, who cuts off his hand and reveals that he is Luke's father, inviting him to rule the galaxy with him. Luke lets himself fall rather than join him and is rescued by Leia and Lando, who has turned against the Empire. Luke is fitted with a mechanical hand as his friends prepare to rescue Han.`,
    cast: cast(
      ["Mark Hamill", "Luke Skywalker"],
      ["Harrison Ford", "Han Solo"],
      ["Carrie Fisher", "Princess Leia Organa"],
      ["Billy Dee Williams", "Lando Calrissian"],
      ["Anthony Daniels", "C-3PO"],
      ["David Prowse", "Darth Vader"],
      ["James Earl Jones", "Darth Vader (voice)"],
      ["Peter Mayhew", "Chewbacca"],
      ["Kenny Baker", "R2-D2"],
      ["Frank Oz", "Yoda"]
    ),
    source: wiki("The_Empire_Strikes_Back"),
    reviews: reviews(
      ["frank", 5, "The best of the saga. That ending was a shock and still lands."],
      ["bob", 5, "Yoda is a puppet and I believe in him completely."],
      ["carol", 4, "Darker and richer than the first, though it ends on a cliffhanger."]
    ),
  },
  {
    title: "Alien",
    year: 1979,
    director: "Ridley Scott",
    genre: "Horror",
    description:
      "The crew of a commercial space freighter answers a mysterious signal from a desolate moon and brings back an alien creature that hunts them one by one through the dark corridors of their ship. Their employer has secrets of its own. A tense, claustrophobic sci-fi horror classic that introduced Ellen Ripley.",
    plot: `The towing ship Nostromo, carrying ore back to Earth, wakes its seven crew members from hibernation to investigate a transmission from a nearby moon. Captain Dallas, Kane and Lambert find a derelict alien spacecraft containing a fossilized pilot and a chamber full of eggs. A creature bursts from an egg and attaches itself to Kane's face. Against Warrant Officer Ripley's order to respect quarantine, the science officer Ash lets them back on board. The creature eventually falls off, and Kane seems fine until, during a meal, a small alien bursts out of his chest and escapes. It grows rapidly and kills the engineer Brett, then Dallas in the air ducts. Ripley, now in command, discovers that the company's secret orders told Ash to bring the organism back, with the crew considered expendable. Ash attacks her and is revealed to be an android; Parker destroys him, and his remains confirm that the crew cannot kill the creature. Ripley sets the ship to self-destruct and plans to escape in the shuttle, but the alien kills Parker and Lambert. She escapes with the ship's cat, Jones, only to find the creature hiding aboard the shuttle; she puts on a spacesuit, opens the hatch and blasts it into space with the engines.`,
    cast: cast(
      ["Tom Skerritt", "Dallas"],
      ["Sigourney Weaver", "Ellen Ripley"],
      ["Veronica Cartwright", "Lambert"],
      ["Harry Dean Stanton", "Brett"],
      ["John Hurt", "Kane"],
      ["Ian Holm", "Ash"],
      ["Yaphet Kotto", "Parker"]
    ),
    source: wiki("Alien_(film)"),
    reviews: reviews(
      ["erin", 5, "Slow-burn terror. The chestburster scene is still horrifying."],
      ["dave", 5, "Ripley is one of the greatest movie heroes, and she isn't even the lead until halfway."]
    ),
  },
  {
    title: "Aliens",
    year: 1986,
    director: "James Cameron",
    genre: "Sci-Fi",
    description:
      "Ellen Ripley wakes from decades in hypersleep to learn that families have colonized the moon where her crew found the alien. When contact with the colony is lost, she returns with a squad of cocky colonial marines and finds a nest of creatures. A relentless action sequel that turns Ripley into a protective warrior.",
    plot: `Ripley's escape shuttle is found after fifty-seven years adrift. The company doubts her story and revokes her license, and reveals that the moon LV-426 is now home to a terraforming colony. When the colony goes silent, company representative Carter Burke persuades Ripley to accompany a unit of colonial marines, along with the android Bishop, whom she distrusts. The colony is deserted except for Newt, a young girl who has survived alone in the ducts. The marines' first assault on the alien nest beneath the atmosphere processor is a disaster, the inexperienced Lieutenant Gorman freezes, and the dropship crashes, stranding the survivors. Corporal Hicks takes charge, and they barricade themselves inside while the reactor threatens to explode. Ripley discovers that Burke sent the colonists to the derelict ship and plans to bring back alien embryos inside her and Newt; he releases facehuggers on them. The aliens attack, killing Burke and most of the marines. Bishop proves loyal by crawling through a narrow conduit to remotely fly a second dropship down. When Newt is captured, Ripley goes into the hive alone, rescues her and faces the alien queen. The queen stows away on the dropship and tears Bishop in half; Ripley fights her in a cargo-loading exoskeleton and blasts her out of an airlock.`,
    cast: cast(
      ["Sigourney Weaver", "Ellen Ripley"],
      ["Michael Biehn", "Corporal Dwayne Hicks"],
      ["Paul Reiser", "Carter Burke"],
      ["Lance Henriksen", "Bishop"],
      ["Carrie Henn", "Rebecca \"Newt\" Jorden"],
      ["Bill Paxton", "Private Hudson"],
      ["William Hope", "Lieutenant Gorman"],
      ["Jenette Goldstein", "Private Vasquez"]
    ),
    source: wiki("Aliens_(film)"),
    reviews: reviews(
      ["frank", 5, "A rare sequel that matches the original by changing genre."],
      ["bob", 4, "Non-stop tension. The power loader fight is iconic."],
      ["alice", 4, "Ripley and Newt are the heart of it."]
    ),
  },
  {
    title: "Terminator 2: Judgment Day",
    year: 1991,
    director: "James Cameron",
    genre: "Sci-Fi",
    description:
      "A reprogrammed cyborg is sent back in time to protect a teenage boy, the future leader of humanity's resistance against the machines, from a nearly indestructible liquid-metal assassin. With the boy's mother, broken out of a psychiatric hospital, they try to stop the apocalypse before it begins. A landmark action sequel with groundbreaking effects.",
    plot: `In a future war between humans and the machines of Skynet, two cyborgs are sent back to 1995 Los Angeles. One, the shape-shifting liquid-metal T-1000, is to kill the ten-year-old John Connor. The other, a T-800 model like the one that once hunted his mother, has been reprogrammed by the adult John to protect him. Sarah Connor is locked in a psychiatric hospital because of her warnings about Judgment Day. The T-800 saves John from the T-1000 in a mall, and John orders the machine not to kill anyone. They break Sarah out of the hospital. She learns that the Cyberdyne engineer Miles Dyson is building Skynet from the remains of the first Terminator and tries to kill him, but cannot bring herself to do it. Instead, Dyson agrees to help destroy his research, and dies blowing up the Cyberdyne building as police storm it. The T-1000 pursues them to a steel mill, where after a brutal fight the T-800 knocks it into molten steel. Because the T-800's own chip must not survive, it asks to be lowered into the steel, and Sarah faces the future with new hope that it can be changed.`,
    cast: cast(
      ["Arnold Schwarzenegger", "The Terminator"],
      ["Linda Hamilton", "Sarah Connor"],
      ["Edward Furlong", "John Connor"],
      ["Robert Patrick", "T-1000"],
      ["Earl Boen", "Dr. Peter Silberman"],
      ["Joe Morton", "Miles Dyson"]
    ),
    source: wiki("Terminator_2:_Judgment_Day"),
    reviews: reviews(
      ["dave", 5, "The T-1000 effects still look incredible. Perfect action pacing."],
      ["erin", 4, "Linda Hamilton's transformation is the real highlight."]
    ),
  },
  {
    title: "Blade Runner",
    year: 1982,
    director: "Ridley Scott",
    genre: "Sci-Fi",
    description:
      "In a rain-soaked, neon-lit Los Angeles of 2019, a weary detective is ordered to hunt down four bioengineered replicants who have escaped to Earth to find their maker and demand more life. As he tracks them, he falls for a replicant who does not know she is one. A moody neo-noir about memory and what it means to be human.",
    plot: `Replicants, artificial humans made by the Tyrell Corporation for dangerous off-world work, are banned from Earth. Rick Deckard, a retired "blade runner," is forced back to duty to find four Nexus-6 replicants led by Roy Batty, who have killed humans to come to Earth. At the Tyrell headquarters, Deckard tests Tyrell's assistant Rachael with the Voight-Kampff empathy test and discovers she is a replicant implanted with the memories of Tyrell's niece. He tracks and kills Zhora, a replicant working as a snake dancer, and Rachael saves him from Leon by shooting him. Deckard and Rachael become lovers. Batty and Pris use the lonely genetic designer J. F. Sebastian to reach Tyrell, and when Tyrell tells Batty that his four-year lifespan cannot be extended, Batty kills him. In Sebastian's apartment, Deckard kills Pris, and Batty hunts him across the rooftops. When Deckard slips and hangs from a ledge, Batty, whose life is running out, pulls him to safety and speaks of the wonders he has seen, which will be lost like tears in rain, before he dies. Deckard returns to take Rachael away, and finds a small origami unicorn left by his colleague Gaff.`,
    cast: cast(
      ["Harrison Ford", "Rick Deckard"],
      ["Rutger Hauer", "Roy Batty"],
      ["Sean Young", "Rachael"],
      ["Edward James Olmos", "Gaff"],
      ["M. Emmet Walsh", "Bryant"],
      ["Daryl Hannah", "Pris"],
      ["William Sanderson", "J. F. Sebastian"],
      ["Brion James", "Leon Kowalski"],
      ["Joe Turkel", "Dr. Eldon Tyrell"],
      ["Joanna Cassidy", "Zhora"]
    ),
    source: wiki("Blade_Runner"),
    reviews: reviews(
      ["carol", 5, "The atmosphere is unmatched. Rutger Hauer's final speech is poetry."],
      ["bob", 3, "Looks amazing, but the pacing is very slow."],
      ["frank", 5, "Every frame could be a painting."]
    ),
  },
  {
    title: "2001: A Space Odyssey",
    year: 1968,
    director: "Stanley Kubrick",
    genre: "Sci-Fi",
    description:
      "From the dawn of humanity to a mission to Jupiter, a mysterious black monolith appears at turning points in human evolution. On the voyage, the ship's calm, all-knowing computer begins to turn against the astronauts. A visually overwhelming, nearly wordless epic about technology, intelligence and humanity's place in the universe.",
    plot: `Millions of years ago, a tribe of starving hominids encounters a black monolith; soon after, one of them learns to use a bone as a weapon, which he throws into the air in a cut to an orbiting satellite. In 1999, Dr. Heywood Floyd travels to the Moon, where a monolith buried four million years ago has been excavated at the crater Tycho; when sunlight hits it, it emits a piercing radio signal aimed at Jupiter. Eighteen months later, the spaceship Discovery One heads to Jupiter with astronauts Dave Bowman and Frank Poole awake, three scientists in hibernation, and the HAL 9000 computer controlling the ship. HAL reports a fault in an antenna unit that turns out to be fine, and the astronauts privately discuss disconnecting him; HAL reads their lips. He kills Poole during a spacewalk, shuts off the hibernating crew's life support and refuses to let Bowman back in. Bowman forces his way in through the emergency airlock and disconnects HAL's memory as the computer pleads and sings. A recorded briefing reveals the mission's true purpose. Near Jupiter, Bowman finds another monolith and is pulled through a corridor of light into a strange neoclassical room, where he sees himself grow old. He is transformed into a Star Child floating above the Earth.`,
    cast: cast(
      ["Keir Dullea", "Dr. David Bowman"],
      ["Gary Lockwood", "Dr. Frank Poole"],
      ["William Sylvester", "Dr. Heywood Floyd"],
      ["Daniel Richter", "Moon-Watcher"],
      ["Douglas Rain", "HAL 9000 (voice)"]
    ),
    source: wiki("2001:_A_Space_Odyssey_(film)"),
    reviews: reviews(
      ["alice", 4, "Hypnotic and strange. HAL is creepier than any monster."],
      ["dave", 2, "I respect it, but I was bored for long stretches."],
      ["erin", 5, "Nothing else feels like it. The ending is pure cinema."]
    ),
  },
  {
    title: "E.T. the Extra-Terrestrial",
    year: 1982,
    director: "Steven Spielberg",
    genre: "Sci-Fi",
    description:
      "A gentle alien botanist is accidentally left behind on Earth and hidden by a lonely suburban boy and his siblings. As the boy and the alien form a deep bond, they try to help it phone home while government agents close in. A tender, magical family adventure about friendship and growing up.",
    plot: `An alien spaceship collecting plant samples in a California forest flees from government agents, leaving one of its crew behind. The creature hides in a suburban tool shed, where ten-year-old Elliott lures it inside with candy and keeps it hidden in his room. Elliott shares the secret with his older brother Michael and little sister Gertie, while their mother Mary, recently abandoned by their father, notices nothing. The alien, whom they call E.T., learns English from television and Gertie, and a psychic bond grows between him and Elliott, who feels what E.T. feels. E.T. builds a communicator from a Speak & Spell and other household objects to phone home. On Halloween, Elliott takes him to the forest disguised under a sheet, and E.T. makes Elliott's bicycle fly across the moon. E.T. falls ill, and government scientists led by a man known as Keys take over the house. E.T. appears to die and Elliott says goodbye, but the alien revives as his ship returns. Elliott, Michael and their friends escape with him on bicycles, which take flight over the police roadblock. In the forest, E.T. says goodbye, touching Elliott's forehead and promising he will be right there, and the spaceship departs, leaving a rainbow in the sky.`,
    cast: cast(
      ["Henry Thomas", "Elliott"],
      ["Dee Wallace", "Mary"],
      ["Peter Coyote", "Keys"],
      ["Robert MacNaughton", "Michael"],
      ["Drew Barrymore", "Gertie"],
      ["C. Thomas Howell", "Tyler"]
    ),
    source: wiki("E.T._the_Extra-Terrestrial"),
    reviews: reviews(
      ["carol", 5, "Pure childhood magic. The bike scene and the music are perfect."],
      ["frank", 4, "Still makes grown adults cry."]
    ),
  },
  {
    title: "Jurassic Park",
    year: 1993,
    director: "Steven Spielberg",
    genre: "Sci-Fi",
    description:
      "A billionaire builds a theme park on a remote island filled with living dinosaurs cloned from ancient DNA and invites experts to approve it before opening. When a corrupt employee shuts down the security systems during a storm, the dinosaurs escape and the visitors must survive the night. A thrilling adventure with landmark visual effects.",
    plot: `After a worker is killed by a velociraptor, investors in John Hammond's secret project demand an inspection. Hammond brings paleontologists Alan Grant and Ellie Sattler, mathematician Ian Malcolm and the lawyer Donald Gennaro to Isla Nublar, where his scientists have cloned dinosaurs using DNA from mosquitoes preserved in amber, filling gaps with frog DNA and making all the animals female to prevent breeding. Malcolm warns that life will find a way. Hammond's grandchildren Lex and Tim join the tour. The disgruntled programmer Dennis Nedry, bribed to steal embryos, shuts down the park's security systems and is killed by a Dilophosaurus. With the electric fences down, the Tyrannosaurus breaks out, attacks the tour vehicles, eats Gennaro and injures Malcolm. Grant leads the children through the park overnight, discovering hatched eggs: the dinosaurs are breeding. Sattler and the game warden Muldoon restart the power, but the raptors escape and kill Muldoon. Grant and the children reach the visitor center, where Lex, recognizing the UNIX system, restores the door locks. Cornered by raptors in the main hall, the survivors are saved when the T. rex attacks them. Hammond agrees that the park cannot be endorsed, and they are flown off the island.`,
    cast: cast(
      ["Sam Neill", "Dr. Alan Grant"],
      ["Laura Dern", "Dr. Ellie Sattler"],
      ["Jeff Goldblum", "Dr. Ian Malcolm"],
      ["Richard Attenborough", "John Hammond"],
      ["Bob Peck", "Robert Muldoon"],
      ["Martin Ferrero", "Donald Gennaro"],
      ["BD Wong", "Dr. Henry Wu"],
      ["Joseph Mazzello", "Tim Murphy"],
      ["Ariana Richards", "Lex Murphy"],
      ["Samuel L. Jackson", "Ray Arnold"],
      ["Wayne Knight", "Dennis Nedry"]
    ),
    source: wiki("Jurassic_Park_(film)"),
    reviews: reviews(
      ["erin", 5, "The T. rex in the rain is one of the great movie moments."],
      ["bob", 4, "The kitchen raptor scene is perfect suspense."],
      ["alice", 4, "The effects still hold up better than most new movies."]
    ),
  },
  {
    title: "The Lord of the Rings: The Fellowship of the Ring",
    year: 2001,
    director: "Peter Jackson",
    genre: "Fantasy",
    description:
      "A young hobbit inherits a plain gold ring that turns out to be the One Ring of the Dark Lord Sauron. To keep it from its master, he sets out from his quiet village with his friends and a wizard, and a fellowship of nine is formed to carry it to the fires where it was made. The epic first chapter of Tolkien's trilogy.",
    plot: `Ages ago, the Dark Lord Sauron forged a ring to rule all others and was defeated, but the Ring survived. It passed to the creature Gollum and then to the hobbit Bilbo Baggins, who on his 111th birthday leaves the Shire and, reluctantly, leaves the Ring to his nephew Frodo. The wizard Gandalf discovers that it is the One Ring and sends Frodo, with his gardener Sam, toward Bree; their friends Merry and Pippin join them. Pursued by the Ringwraiths, they are guided by the ranger Strider, really Aragorn, heir to the throne of Gondor. Frodo is stabbed by the Witch-king and is saved by the elf Arwen, who carries him to Rivendell. Gandalf, meanwhile, has been imprisoned by the corrupted wizard Saruman and escapes. At a council led by Elrond, Frodo volunteers to take the Ring to Mount Doom in Mordor, and a fellowship of nine is formed: the four hobbits, Gandalf, Aragorn, the elf Legolas, the dwarf Gimli and Boromir of Gondor. In the mines of Moria, Gandalf falls fighting a Balrog. In Lothlórien, the elf queen Galadriel resists the Ring's temptation. Boromir tries to take the Ring from Frodo and dies defending Merry and Pippin from orcs, who capture them. Frodo leaves for Mordor alone, but Sam refuses to let him go without him.`,
    cast: cast(
      ["Elijah Wood", "Frodo Baggins"],
      ["Ian McKellen", "Gandalf"],
      ["Liv Tyler", "Arwen"],
      ["Viggo Mortensen", "Aragorn"],
      ["Sean Astin", "Samwise Gamgee"],
      ["Cate Blanchett", "Galadriel"],
      ["John Rhys-Davies", "Gimli"],
      ["Billy Boyd", "Peregrin \"Pippin\" Took"],
      ["Dominic Monaghan", "Meriadoc \"Merry\" Brandybuck"],
      ["Orlando Bloom", "Legolas"],
      ["Christopher Lee", "Saruman"],
      ["Hugo Weaving", "Elrond"],
      ["Sean Bean", "Boromir"],
      ["Ian Holm", "Bilbo Baggins"]
    ),
    source: wiki("The_Lord_of_the_Rings:_The_Fellowship_of_the_Ring"),
    reviews: reviews(
      ["frank", 5, "The perfect fantasy adaptation. The Shire feels real."],
      ["carol", 5, "Moria and the Balrog are incredible. Boromir's death wrecked me."],
      ["dave", 4, "A lot of walking, but what a world."]
    ),
  },
  {
    title: "Harry Potter and the Philosopher's Stone",
    year: 2001,
    director: "Chris Columbus",
    genre: "Fantasy",
    description:
      "On his eleventh birthday, an orphan who lives in a cupboard under his relatives' stairs learns that he is a wizard, famous in the magical world for surviving an attack by a dark lord. At Hogwarts School of Witchcraft and Wizardry he makes friends, learns magic and uncovers a plot to steal a stone that grants immortality. A family fantasy adventure.",
    plot: `Harry Potter, orphaned as a baby, is raised by his cruel aunt and uncle, the Dursleys. On his eleventh birthday the giant Rubeus Hagrid tells him he is a wizard whose parents were murdered by the dark wizard Voldemort, whose curse failed on Harry and left him with a lightning-shaped scar. At Hogwarts, Harry is sorted into Gryffindor house with his new friend Ron Weasley and the clever Hermione Granger, makes an enemy of Draco Malfoy, and becomes the youngest Quidditch player in a century. The three discover a three-headed dog guarding a trapdoor and learn that it protects the Philosopher's Stone, which can make its owner immortal. Suspecting that the sinister potions master Severus Snape wants to steal it for Voldemort, they go through the trapdoor themselves, passing a deadly plant, a room of flying keys and a giant game of wizard's chess, in which Ron sacrifices himself. Harry faces alone the thief: not Snape, but the nervous Professor Quirrell, who carries Voldemort's face on the back of his head. Quirrell cannot touch Harry because his mother's love protects him, and the stone ends up in Harry's pocket through the Mirror of Erised. Dumbledore awards Gryffindor the points that win the House Cup.`,
    cast: cast(
      ["Daniel Radcliffe", "Harry Potter"],
      ["Rupert Grint", "Ron Weasley"],
      ["Emma Watson", "Hermione Granger"],
      ["Robbie Coltrane", "Rubeus Hagrid"],
      ["Richard Harris", "Albus Dumbledore"],
      ["Maggie Smith", "Minerva McGonagall"],
      ["Alan Rickman", "Severus Snape"],
      ["Ian Hart", "Quirinus Quirrell"],
      ["Tom Felton", "Draco Malfoy"]
    ),
    source: wiki("Harry_Potter_and_the_Philosopher%27s_Stone_(film)"),
    reviews: reviews(
      ["alice", 4, "Cozy and magical. The casting is perfect, especially Rickman."],
      ["erin", 3, "Very faithful, sometimes too faithful. Feels like a checklist of the book."]
    ),
  },
  {
    title: "Mad Max: Fury Road",
    year: 2015,
    director: "George Miller",
    genre: "Action",
    description:
      "In a post-apocalyptic desert wasteland, a rebel war-rig driver flees a tyrant with his five captive wives, and a haunted drifter is dragged into the chase. Almost the entire film is one spectacular, practical-effects pursuit across the sand. A furious, visionary action movie with a surprisingly emotional core.",
    plot: `Max Rockatansky, haunted by visions of people he failed to save, is captured by the War Boys of Immortan Joe, a warlord who controls water at the Citadel, and used as a living blood bag for the sickly War Boy Nux. Imperator Furiosa, one of Joe's lieutenants, sets out in an armored War Rig for fuel, but diverts toward the Green Place, the land of her childhood, carrying Joe's five wives, who are escaping a life as breeding stock. Joe's army chases them, with Max strapped to the front of Nux's car. After a sandstorm, Max escapes, and after a fight he joins Furiosa and the wives. Nux, failing to prove himself to Joe, is befriended by Capable and changes sides. Angharad, one of the wives, falls under a vehicle and dies. Furiosa finds the Vuvalini, the women of her clan, and learns that the Green Place has become a poisoned swamp. Instead of crossing the salt flats to nothing, Max suggests going back to take the Citadel, now unguarded. In the final chase, Furiosa kills Joe, and Nux sacrifices himself to block the canyon with the War Rig. Max gives his blood to save the wounded Furiosa. At the Citadel, the people welcome Furiosa and the water is released, and Max disappears into the crowd.`,
    cast: cast(
      ["Tom Hardy", "Max Rockatansky"],
      ["Charlize Theron", "Imperator Furiosa"],
      ["Nicholas Hoult", "Nux"],
      ["Hugh Keays-Byrne", "Immortan Joe"],
      ["Rosie Huntington-Whiteley", "The Splendid Angharad"],
      ["Riley Keough", "Capable"],
      ["Zoë Kravitz", "Toast the Knowing"],
      ["Abbey Lee", "The Dag"],
      ["Courtney Eaton", "Cheedo the Fragile"]
    ),
    source: wiki("Mad_Max:_Fury_Road"),
    reviews: reviews(
      ["dave", 5, "Two hours of insane practical stunts. The guitar truck!"],
      ["frank", 5, "Furiosa is the real hero. Best action movie of the decade."],
      ["bob", 3, "Spectacular, but the story is basically there and back."]
    ),
  },
  {
    title: "Die Hard",
    year: 1988,
    director: "John McTiernan",
    genre: "Action",
    description:
      "A New York cop visits his estranged wife's Christmas party at a Los Angeles office tower just as a gang of thieves posing as terrorists takes the building. Barefoot and alone, he fights them floor by floor while police and the FBI bungle the response outside. A witty, explosive action classic, and an endless debate about Christmas movies.",
    plot: `NYPD detective John McClane flies to Los Angeles on Christmas Eve hoping to reconcile with his wife Holly, who works for the Nakatomi Corporation, and joins her office party on the 30th floor of Nakatomi Plaza. A team led by the cultured Hans Gruber seizes the building and takes the partygoers hostage. McClane, who was changing his shoes, escapes barefoot. Gruber claims political demands, but his real goal is to steal $640 million in bearer bonds from the vault; he executes executive Joseph Takagi. McClane kills one of the thieves, Tony, enraging Tony's brother Karl, and uses a police radio to contact Sergeant Al Powell, a patrol officer who becomes his ally from outside. The police's attack on the building fails, the coked-up executive Ellis is killed trying to negotiate, and a TV reporter reveals McClane's family on air, so Hans learns Holly is his wife. The FBI cuts the building's power, which is exactly what Hans needs to open the last lock of the vault. McClane, his feet cut by broken glass, finds that Hans plans to blow up the roof with the hostages on it as a diversion and gets them back downstairs. He confronts Hans, who is holding Holly, with a gun taped to his back, shoots him, and Hans falls from the building. When Karl reappears, Powell shoots him.`,
    cast: cast(
      ["Bruce Willis", "John McClane"],
      ["Alan Rickman", "Hans Gruber"],
      ["Alexander Godunov", "Karl"],
      ["Bonnie Bedelia", "Holly Gennaro McClane"],
      ["Reginald VelJohnson", "Sgt. Al Powell"],
      ["Paul Gleason", "Deputy Chief Dwayne T. Robinson"],
      ["William Atherton", "Richard Thornburg"],
      ["Hart Bochner", "Harry Ellis"],
      ["De'voreaux White", "Argyle"]
    ),
    source: wiki("Die_Hard"),
    reviews: reviews(
      ["frank", 5, "Yes, it's a Christmas movie. Rickman is the best villain of the 80s."],
      ["carol", 4, "Funny, tense and McClane is wonderfully human."],
      ["dave", 5, "The template every action movie copied."]
    ),
  },
  {
    title: "Raiders of the Lost Ark",
    year: 1981,
    director: "Steven Spielberg",
    genre: "Adventure",
    description:
      "In 1936, the archaeologist and adventurer Indiana Jones is recruited to find the legendary Ark of the Covenant before the Nazis, who believe it will make their army invincible. From Nepal to Cairo to a remote island, he races his French rival and the Nazis through traps, snakes and chases. A thrilling throwback to the adventure serials.",
    plot: `Indiana Jones escapes from a booby-trapped temple in Peru with a golden idol, only to have it taken by his rival, the French archaeologist René Belloq, and flees a giant rolling boulder and angry warriors. Back in the United States, Army intelligence tells him the Nazis are excavating the lost city of Tanis in Egypt in search of the Ark of the Covenant. To find it, Indy needs the headpiece of the Staff of Ra, owned by his former lover Marion Ravenwood, who runs a bar in Nepal. The Gestapo agent Toht attacks the bar, it burns down, and Marion joins Indy. In Cairo, Marion seems to die in an explosion, and with his friend Sallah, Indy uses the headpiece to find that the Nazis are digging in the wrong place. He locates the Well of Souls, a chamber full of snakes, and finds the Ark, but Belloq and the Nazis take it and seal him inside with Marion, who is alive. They escape, Indy recaptures the Ark in a desperate chase on a truck, and it is loaded onto a ship, which is stopped by a German submarine. On an island, Belloq opens the Ark in a ritual: spirits pour out and destroy the Nazis while Indy and Marion keep their eyes shut. In Washington, the Ark is crated and stored in a vast government warehouse.`,
    cast: cast(
      ["Harrison Ford", "Indiana Jones"],
      ["Karen Allen", "Marion Ravenwood"],
      ["Paul Freeman", "René Belloq"],
      ["Ronald Lacey", "Arnold Toht"],
      ["John Rhys-Davies", "Sallah"],
      ["Denholm Elliott", "Marcus Brody"],
      ["Alfred Molina", "Satipo"],
      ["Wolf Kahler", "Colonel Dietrich"]
    ),
    source: wiki("Raiders_of_the_Lost_Ark"),
    reviews: reviews(
      ["bob", 5, "The ultimate adventure movie. The opening ten minutes are perfect."],
      ["erin", 4, "Marion is a great match for Indy. The face-melting finale terrified me as a kid."]
    ),
  },
  {
    title: "Arrival",
    year: 2016,
    director: "Denis Villeneuve",
    genre: "Sci-Fi",
    description:
      "When twelve mysterious alien spacecraft land around the world, a linguist is recruited by the U.S. military to find a way to communicate with the visitors before global tensions spiral into war. As she learns their circular written language, her experience of time begins to change. A thoughtful, emotional science-fiction drama about language, loss and choice.",
    plot: `Linguistics professor Louise Banks is haunted by what seem to be memories of her daughter Hannah, who died young of a rare illness. When twelve shell-shaped alien vessels appear across the globe, Colonel Weber brings Louise and physicist Ian Donnelly to the craft in Montana. Inside, behind a glass wall, two seven-limbed creatures, whom Ian names Abbott and Costello, write in circular logograms. Louise teaches them basic words and slowly learns their language. When she asks their purpose, the answer appears to be "offer weapon," and China, led by General Shang, and other nations prepare to attack the ships. Rogue soldiers plant a bomb on the Montana craft, and Abbott is fatally injured while saving Louise and Ian. Costello tells Louise that they have come to help humanity, because in three thousand years they will need humanity's help, and that the "weapon" is their language itself, which allows its speaker to perceive time non-linearly. Louise realizes that her visions of Hannah are of the future, a daughter she will have with Ian. In a vision of a gala years later, Shang tells her the private words of his dying wife she once used to convince him; in the present she calls Shang and says them, and he stands down. The nations share their findings, the ships leave, and Louise, knowing the future, chooses to embrace it anyway.`,
    cast: cast(
      ["Amy Adams", "Louise Banks"],
      ["Jeremy Renner", "Ian Donnelly"],
      ["Forest Whitaker", "Colonel G. T. Weber"],
      ["Michael Stuhlbarg", "Agent David Halpern"],
      ["Tzi Ma", "General Shang"]
    ),
    source: wiki("Arrival_(film)"),
    reviews: reviews(
      ["carol", 5, "Smart, quiet sci-fi with a twist that reframes everything. Amy Adams is superb."],
      ["dave", 4, "Gorgeous and patient. The ending hit me hard."],
      ["frank", 3, "Interesting ideas, but a little too slow for me."]
    ),
  },
  {
    title: "The Martian",
    year: 2015,
    director: "Ridley Scott",
    genre: "Sci-Fi",
    description:
      "During a storm on Mars, an astronaut is struck by debris and left behind, presumed dead, by his crew. Alone with limited supplies and years before any rescue could arrive, the resourceful botanist must science his way to survival, while NASA and his crewmates scramble to bring him home. A funny, optimistic survival story about problem solving.",
    plot: `A violent dust storm forces the Ares III crew to abandon their Mars mission, and botanist Mark Watney is hit by an antenna and lost; Commander Melissa Lewis is forced to leave without him. Watney wakes up wounded but alive in the Martian base, the Hab, with food for a fraction of the four years until the next mission. He grows potatoes in Martian soil fertilized with the crew's waste, makes water by burning hydrazine, and records sarcastic video logs. On Earth, NASA spots movement in satellite images, and Watney drives a rover to dig up the old Pathfinder probe to communicate. NASA director Teddy Sanders hides the news from the crew, but flight director Mitch Henderson tells them. The Hab's airlock blows out and destroys his crops, and a rushed supply probe explodes on launch. The China National Space Administration offers a secret booster. The young astrodynamicist Rich Purnell finds a trajectory that lets the crew's ship Hermes slingshot around Earth and return to Mars, and the crew agrees to mutiny to save him. Watney drives to the Schiaparelli crater and launches in a stripped-down ascent vehicle that falls short; Lewis goes out on a tether while Watney punctures his glove to propel himself toward her, and she catches him. Back on Earth, Watney teaches astronaut candidates.`,
    cast: cast(
      ["Matt Damon", "Mark Watney"],
      ["Jessica Chastain", "Commander Melissa Lewis"],
      ["Kristen Wiig", "Annie Montrose"],
      ["Jeff Daniels", "Teddy Sanders"],
      ["Michael Peña", "Rick Martinez"],
      ["Kate Mara", "Beth Johanssen"],
      ["Sean Bean", "Mitch Henderson"],
      ["Sebastian Stan", "Chris Beck"],
      ["Aksel Hennie", "Alex Vogel"],
      ["Chiwetel Ejiofor", "Vincent Kapoor"],
      ["Donald Glover", "Rich Purnell"]
    ),
    source: wiki("The_Martian_(film)"),
    reviews: reviews(
      ["alice", 5, "So much fun. A survival movie where the hero is optimistic and funny."],
      ["bob", 4, "Love how much it celebrates science and teamwork."],
      ["erin", 4, "Damon carries it alone for most of the film. Great disco soundtrack jokes."]
    ),
  },
  {
    title: "Avatar",
    year: 2009,
    director: "James Cameron",
    genre: "Sci-Fi",
    description:
      "On the lush alien moon Pandora, a paralyzed former Marine operates a genetically engineered alien body to infiltrate the native Na'vi people for a mining corporation. Living among them, he falls for a Na'vi hunter and must choose a side when the corporation moves to destroy their home. A visually groundbreaking 3D epic.",
    plot: `In 2154, the RDA corporation is mining the valuable mineral unobtanium on Pandora, a moon whose atmosphere is toxic to humans and whose ten-foot-tall blue Na'vi inhabitants resist the intrusion. Jake Sully, a paraplegic former Marine, takes the place of his dead twin brother in the Avatar Program, which lets humans control Na'vi-human hybrid bodies. Working with scientist Grace Augustine, he is separated in the jungle and saved by Neytiri, daughter of the Omaticaya clan's leaders. Colonel Miles Quaritch promises Jake his legs back if he gathers intelligence. Jake is accepted into the clan, learns their ways, tames a flying banshee and falls in love with Neytiri, discovering their connection to Eywa, the network of life on Pandora. The clan's home, a giant tree, sits on a rich unobtanium deposit. When negotiations fail, RDA administrator Parker Selfridge orders the attack and Hometree is destroyed, killing Neytiri's father. Jake regains the Na'vi's trust by taming the great predator Toruk and unites the clans. In a huge battle, the planet's wildlife joins the fight, Neytiri kills Quaritch, and the humans are expelled. Grace dies of a wound despite the Na'vi's efforts, but Jake's consciousness is permanently transferred into his avatar body.`,
    cast: cast(
      ["Sam Worthington", "Jake Sully"],
      ["Zoe Saldaña", "Neytiri"],
      ["Stephen Lang", "Colonel Miles Quaritch"],
      ["Michelle Rodriguez", "Trudy Chacón"],
      ["Sigourney Weaver", "Dr. Grace Augustine"],
      ["Giovanni Ribisi", "Parker Selfridge"],
      ["Joel David Moore", "Norm Spellman"],
      ["CCH Pounder", "Mo'at"],
      ["Wes Studi", "Eytukan"],
      ["Laz Alonso", "Tsu'tey"]
    ),
    source: wiki("Avatar_(2009_film)"),
    reviews: reviews(
      ["dave", 4, "Visually overwhelming. Pandora is an amazing world."],
      ["carol", 3, "Beautiful, but the story is very familiar."]
    ),
  },
  {
    title: "Memento",
    year: 2000,
    director: "Christopher Nolan",
    genre: "Thriller",
    description:
      "A man who cannot form new memories hunts the killer of his wife, using Polaroid photos, notes and tattoos on his body to keep track of what he learns. The story is told backwards in short segments, so the audience shares his confusion. An ingenious neo-noir puzzle about memory, self-deception and grief.",
    plot: `Leonard Shelby suffers from anterograde amnesia after an attack in which his wife was raped and, he believes, killed; he cannot remember anything for more than a few minutes. He hunts the man responsible, known only as "John G.," relying on a system of Polaroid photographs, notes and tattoos. The color scenes run in reverse order, beginning with Leonard shooting a man named Teddy, while black-and-white scenes run forward, showing Leonard on the phone in a motel room recounting the story of Sammy Jankis, a man with the same condition whose diabetic wife died when he repeatedly gave her insulin. Leonard meets Natalie, a bartender whose drug-dealer boyfriend Jimmy has disappeared; she uses Leonard's condition to have him drive off a man threatening her. Teddy, who claims to be a friend, seems to be manipulating Leonard as well. The two timelines meet: Leonard kills Jimmy, and Teddy, an undercover cop, tells him that the real attacker was killed a year earlier with Teddy's help, that Leonard forgot and keeps hunting new John G.'s, and that the Sammy Jankis story about the insulin is really Leonard's own. Rather than accept it, Leonard burns photos and writes down Teddy's license plate as the next clue, deliberately setting himself up to kill him.`,
    cast: cast(
      ["Guy Pearce", "Leonard Shelby"],
      ["Carrie-Anne Moss", "Natalie"],
      ["Joe Pantoliano", "John Edward \"Teddy\" Gammell"],
      ["Mark Boone Junior", "Burt"],
      ["Stephen Tobolowsky", "Sammy Jankis"],
      ["Harriet Sansom Harris", "Mrs. Jankis"],
      ["Jorja Fox", "Leonard's wife"]
    ),
    source: wiki("Memento_(film)"),
    reviews: reviews(
      ["frank", 5, "The structure is genius and it's not a gimmick: it is the story."],
      ["alice", 4, "Needed two viewings, worth both."],
      ["bob", 3, "Clever, but I spent more time decoding it than feeling it."]
    ),
  },
  {
    title: "The Prestige",
    year: 2006,
    director: "Christopher Nolan",
    genre: "Thriller",
    description:
      "In Victorian London, two rival stage magicians are locked in an escalating war of sabotage and obsession after a trick goes fatally wrong. Each is desperate to discover the secret of the other's greatest illusion, a man who seems to teleport across the stage, whatever the cost. A twisty period mystery built like a magic trick.",
    plot: `Robert Angier and Alfred Borden begin as assistants to a magician, with engineer John Cutter designing the illusions. During a water-tank escape, Angier's wife Julia drowns, and Angier blames Borden, who tied a riskier knot that night. The two become bitter rivals, sabotaging each other's shows; Angier shoots off two of Borden's fingers during a bullet-catch trick, and Borden ruins Angier's tricks in return. Borden marries Sarah and creates "The Transported Man," in which he seems to walk into one door and out of another across the stage. Angier performs a version using a drunken double, but cannot match the original. He sends his assistant Olivia to spy on Borden and steals Borden's diary, which leads him to Colorado Springs to the inventor Nikola Tesla. Tesla builds him a machine that, it turns out, creates a duplicate of anything placed in it. Angier's new act is sensational, and each night he drops through a trapdoor into a tank of water where his duplicate drowns. Borden, investigating backstage, witnesses Angier drowning and is convicted of murder and hanged. Borden's secret was that he was really identical twins sharing one life; the surviving brother shoots Angier, who reveals the truth behind his machine before dying among the tanks of drowned bodies.`,
    cast: cast(
      ["Hugh Jackman", "Robert Angier"],
      ["Christian Bale", "Alfred Borden"],
      ["Michael Caine", "John Cutter"],
      ["Scarlett Johansson", "Olivia Wenscombe"],
      ["Rebecca Hall", "Sarah Borden"],
      ["Piper Perabo", "Julia McCullough"],
      ["Andy Serkis", "Mr. Alley"],
      ["David Bowie", "Nikola Tesla"]
    ),
    source: wiki("The_Prestige_(film)"),
    reviews: reviews(
      ["erin", 5, "Every clue is there in plain sight. Incredible on rewatch."],
      ["dave", 4, "Jackman and Bale are both great. The ending is dark."]
    ),
  },
  {
    title: "Jaws",
    year: 1975,
    director: "Steven Spielberg",
    genre: "Thriller",
    description:
      "When a giant great white shark begins attacking swimmers off a New England resort island, the new police chief wants to close the beaches, but the mayor refuses to lose summer tourism. Eventually the chief, a young oceanographer and a grizzled shark hunter head out to sea to kill it. The original summer blockbuster, terrifying and witty.",
    plot: `On Amity Island, a young woman is killed by a shark during a night swim. Police chief Martin Brody, a New Yorker afraid of the water, wants to close the beaches, but Mayor Larry Vaughn insists on keeping them open for the profitable summer season. After a young boy, Alex Kintner, is killed in front of a crowd, his mother offers a bounty, and fishermen catch a tiger shark the town quickly declares the killer. Oceanographer Matt Hooper examines the first victim and says the attacker was much bigger. On the Fourth of July weekend the shark enters a pond and nearly kills Brody's son. Brody and Hooper hire the professional shark hunter Quint, and the three set out on Quint's boat, the Orca. They tag the huge shark with barrels, and one night Quint tells the story of surviving the sinking of the USS Indianapolis. The shark attacks the boat repeatedly; Hooper's anti-shark cage is destroyed but he escapes, Quint is eaten, and the Orca sinks. Clinging to the mast, Brody jams a compressed-air tank in the shark's jaws and shoots it with a rifle, blowing it to pieces. Brody and Hooper paddle back toward shore.`,
    cast: cast(
      ["Roy Scheider", "Chief Martin Brody"],
      ["Robert Shaw", "Quint"],
      ["Richard Dreyfuss", "Matt Hooper"],
      ["Lorraine Gary", "Ellen Brody"],
      ["Murray Hamilton", "Mayor Larry Vaughn"]
    ),
    source: wiki("Jaws_(film)"),
    reviews: reviews(
      ["bob", 5, "Two notes of music and I'm scared of the water again."],
      ["carol", 5, "Quint's Indianapolis speech is one of the greatest monologues."],
      ["frank", 4, "The less you see the shark, the scarier it is."]
    ),
  },
  {
    title: "The Princess Bride",
    year: 1987,
    director: "Rob Reiner",
    genre: "Fantasy",
    description:
      "A grandfather reads a sick boy a storybook full of fencing, fighting, giants, monsters and true love: a farmhand turned masked pirate sets out to rescue his beloved from her arranged marriage to a scheming prince. A witty, romantic fairy-tale adventure that gently mocks its genre while delivering everything it promises.",
    plot: `A grandfather visits his sick grandson and reads him a book. In the kingdom of Florin, Buttercup loves the farmhand Westley, who answers every request with "As you wish." He leaves to seek his fortune and is reported killed by the Dread Pirate Roberts. Years later, Buttercup is forced into an engagement with Prince Humperdinck and is kidnapped by the Sicilian schemer Vizzini, the Spanish swordsman Inigo Montoya, who seeks the six-fingered man who killed his father, and the gentle giant Fezzik. A masked man in black pursues them, beats Inigo in a duel, knocks out Fezzik and defeats Vizzini in a battle of wits with poison. He is Westley, now the Dread Pirate Roberts. Buttercup and Westley cross the Fire Swamp, but Humperdinck captures them; Westley is taken to the Pit of Despair, where the prince's six-fingered henchman Count Rugen tortures him, and Humperdinck kills him. Inigo and Fezzik bring Westley's body to Miracle Max, who declares him only mostly dead and revives him. They storm the castle during the wedding; Inigo kills Rugen, Westley bluffs Humperdinck into surrender, and the four ride away. The boy asks his grandfather to come back and read it again tomorrow, and the grandfather answers, "As you wish."`,
    cast: cast(
      ["Cary Elwes", "Westley"],
      ["Mandy Patinkin", "Inigo Montoya"],
      ["Chris Sarandon", "Prince Humperdinck"],
      ["Christopher Guest", "Count Tyrone Rugen"],
      ["Wallace Shawn", "Vizzini"],
      ["André the Giant", "Fezzik"],
      ["Fred Savage", "The Grandson"],
      ["Robin Wright", "Buttercup"],
      ["Peter Falk", "The Grandfather"],
      ["Billy Crystal", "Miracle Max"],
      ["Carol Kane", "Valerie"]
    ),
    source: wiki("The_Princess_Bride_(film)"),
    reviews: reviews(
      ["alice", 5, "Funny, romantic and endlessly quotable. Inigo is the best."],
      ["erin", 5, "The sword fight on the cliffs is a delight."],
      ["dave", 4, "Silly in the best way."]
    ),
  },
];
