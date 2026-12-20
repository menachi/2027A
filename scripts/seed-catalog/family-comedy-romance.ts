/** Extended seed catalog: animation, comedy, musicals, romance and family fantasy. Plots contain spoilers. */
import { cast, reviews, wiki, type SeedMovie } from "./helpers";

export const FAMILY_COMEDY_ROMANCE_MOVIES: SeedMovie[] = [
  {
    title: "The Lion King",
    year: 1994,
    director: "Roger Allers and Rob Minkoff",
    genre: "Animation",
    description:
      "A lion cub, heir to the throne of the African Pride Lands, is tricked by his jealous uncle into believing he caused his father's death and flees into exile. Raised by a carefree meerkat and warthog, he must eventually return to face his past and reclaim his place. A Disney animated musical with Shakespearean echoes.",
    plot: `In the Pride Lands, King Mufasa and Queen Sarabi present their newborn son Simba to the animals. Mufasa teaches Simba about the circle of life, but his brother Scar, who wanted the throne, plots against them with a pack of hyenas. Scar lures Simba and his friend Nala into an elephant graveyard, where Mufasa rescues them. Then Scar leaves Simba in a gorge and has the hyenas start a wildebeest stampede; Mufasa saves his son, but Scar throws him to his death. Scar convinces Simba that he is responsible and tells him to run away forever, then claims the throne. Simba collapses in the desert and is rescued by Timon and Pumbaa, who teach him to live without worries, "hakuna matata." Years later, the grown Nala finds Simba and tells him the Pride Lands have been ruined under Scar's rule. Simba refuses to return, until the mandrill Rafiki leads him to see his father's spirit in the clouds, telling him to remember who he is. Simba returns and confronts Scar, who reveals that he killed Mufasa. In the battle, Simba throws Scar from Pride Rock, and the hyenas he betrayed turn on him. Simba takes his place as king, and the land recovers; later he and Nala present their own cub.`,
    cast: cast(
      ["Matthew Broderick", "Simba (adult)"],
      ["Jonathan Taylor Thomas", "Simba (young)"],
      ["James Earl Jones", "Mufasa"],
      ["Jeremy Irons", "Scar"],
      ["Moira Kelly", "Nala (adult)"],
      ["Niketa Calame", "Nala (young)"],
      ["Nathan Lane", "Timon"],
      ["Ernie Sabella", "Pumbaa"],
      ["Robert Guillaume", "Rafiki"],
      ["Rowan Atkinson", "Zazu"],
      ["Whoopi Goldberg", "Shenzi"],
      ["Cheech Marin", "Banzai"]
    ),
    source: wiki("The_Lion_King"),
    reviews: reviews(
      ["alice", 5, "The opening sunrise and the music still give me goosebumps."],
      ["bob", 4, "Mufasa's death traumatized a generation, me included."],
      ["erin", 5, "Scar is the best Disney villain."]
    ),
  },
  {
    title: "Finding Nemo",
    year: 2003,
    director: "Andrew Stanton",
    genre: "Animation",
    description:
      "An overprotective clownfish father sets out across the ocean to rescue his only son, who has been captured by a diver and placed in a dentist's aquarium in Sydney. Along the way he is helped by a cheerful blue tang with no short-term memory. A funny and moving Pixar adventure about letting go.",
    plot: `After a barracuda kills his wife and all but one of their eggs, the clownfish Marlin becomes deeply protective of his only son, Nemo, who has a smaller fin. On his first day of school, Nemo swims out to a boat to defy his father and is caught by a scuba diver. Marlin searches desperately and meets Dory, a friendly regal blue tang with short-term memory loss. Together they escape a group of sharks who are trying to give up eating fish, retrieve the diver's mask from a deep trench with an anglerfish, and read the address on it: P. Sherman, 42 Wallaby Way, Sydney. They cross a field of jellyfish, ride the East Australian Current with surfer-dude sea turtles, and are swallowed by a whale that blows them into Sydney Harbour. Meanwhile, Nemo is in a dentist's office aquarium, where the scarred Moorish idol Gill and the other tank fish plan an escape before Nemo is given to the dentist's niece Darla, who kills fish by shaking their bags. The pelican Nigel carries Marlin and Dory to the dentist's office, and Nemo escapes down a drain. Father and son are reunited in the ocean, and Nemo saves Dory and a school of fish trapped in a fishing net, teaching Marlin to trust him. Marlin lets Nemo go to school, and the tank fish escape into the harbor in plastic bags.`,
    cast: cast(
      ["Albert Brooks", "Marlin"],
      ["Ellen DeGeneres", "Dory"],
      ["Alexander Gould", "Nemo"],
      ["Willem Dafoe", "Gill"],
      ["Brad Garrett", "Bloat"],
      ["Allison Janney", "Peach"],
      ["Geoffrey Rush", "Nigel"],
      ["Barry Humphries", "Bruce"],
      ["Andrew Stanton", "Crush"]
    ),
    source: wiki("Finding_Nemo"),
    reviews: reviews(
      ["carol", 5, "Gorgeous, funny and surprisingly emotional for parents."],
      ["frank", 4, "Dory is a comedy treasure."]
    ),
  },
  {
    title: "WALL-E",
    year: 2008,
    director: "Andrew Stanton",
    genre: "Animation",
    description:
      "Centuries after humans abandoned a trash-covered Earth, a lonely trash-compacting robot keeps working alone, collecting treasures and watching an old musical. When a sleek probe robot arrives looking for plant life, he follows her across the galaxy to a giant spaceship where humanity has grown idle. A nearly wordless Pixar love story with a message.",
    plot: `By 2805, Earth is a wasteland of garbage, and humanity lives aboard giant starliners run by the Buy n Large corporation. One small robot, WALL-E, still compacts trash into towers, collects curiosities, keeps a pet cockroach and watches a videotape of Hello, Dolly!, longing for someone to hold hands with. A spaceship drops EVE, a sleek probe robot searching for vegetation. WALL-E falls for her and shows her his treasures, including a seedling he found; EVE takes it inside her body and shuts down, and her ship takes her back. WALL-E clings to the ship and arrives at the Axiom, where the humans have become obese and dependent on hover chairs and screens, served by robots. The plant should trigger the return to Earth, but the ship's autopilot, AUTO, has secret orders that Earth is a lost cause and tries to destroy it. The captain, fascinated by what he learns of Earth, fights AUTO for control, while WALL-E and EVE, helped by a group of malfunctioning robots, struggle to put the plant in the holo-detector. WALL-E is crushed holding the device open, the captain switches AUTO off, and the Axiom returns to Earth. EVE repairs WALL-E, but his memory is gone, until she holds his hand and kisses him with a spark. The humans begin farming and rebuilding.`,
    cast: cast(
      ["Ben Burtt", "WALL-E"],
      ["Elissa Knight", "EVE"],
      ["Jeff Garlin", "Captain B. McCrea"],
      ["Fred Willard", "Shelby Forthright"],
      ["John Ratzenberger", "John"],
      ["Kathy Najimy", "Mary"],
      ["Sigourney Weaver", "Ship's computer"]
    ),
    source: wiki("WALL-E"),
    reviews: reviews(
      ["erin", 5, "The first forty minutes with almost no dialogue are pure magic."],
      ["bob", 4, "A sweet robot romance with real things to say about consumerism."],
      ["dave", 3, "Loved the Earth half, the ship half less so."]
    ),
  },
  {
    title: "Up",
    year: 2009,
    director: "Pete Docter",
    genre: "Animation",
    description:
      "A grumpy 78-year-old widower ties thousands of balloons to his house and floats away to fulfill his late wife's dream of living beside a waterfall in South America. He discovers too late that an eager young wilderness scout is on his porch. A funny, touching Pixar adventure about grief, friendship and new adventures.",
    plot: `As a boy, Carl Fredricksen idolizes the explorer Charles Muntz and meets Ellie, a girl who shares his dream of adventure in Paradise Falls, South America. A montage follows their life together, their marriage, their inability to have children and the savings they keep spending on emergencies, until Ellie dies. Years later, the elderly Carl refuses to sell his house to developers, and after he hits a construction worker he is ordered into a retirement home. Instead, he ties thousands of balloons to the house and floats away, only to find Russell, a young Wilderness Explorer seeking his last badge for helping the elderly, on his porch. After a storm, they land near Paradise Falls and must walk the floating house to the falls. They befriend a giant, colorful bird Russell names Kevin and Dug, a talking dog with a collar that translates his thoughts. Dug's pack belongs to Muntz, now old and living in his airship, obsessed for decades with capturing the bird to restore his reputation. Muntz captures Kevin. Carl, discovering in Ellie's adventure book that she considered their life together the real adventure, throws his furniture out to free the house and goes to rescue Kevin and Russell. Muntz falls to his death, the house drifts away, and Carl attends Russell's badge ceremony as the boy's surrogate father figure.`,
    cast: cast(
      ["Ed Asner", "Carl Fredricksen"],
      ["Christopher Plummer", "Charles F. Muntz"],
      ["Jordan Nagai", "Russell"],
      ["Bob Peterson", "Dug"],
      ["Delroy Lindo", "Beta"],
      ["Jerome Ranft", "Gamma"],
      ["John Ratzenberger", "Construction Foreman Tom"],
      ["Elie Docter", "Young Ellie"]
    ),
    source: wiki("Up_(2009_film)"),
    reviews: reviews(
      ["alice", 5, "The first ten minutes are the saddest thing Pixar ever made."],
      ["frank", 4, "Dug the dog steals the show."],
      ["carol", 4, "A sweet adventure, though the villain part is weaker."]
    ),
  },
  {
    title: "Inside Out",
    year: 2015,
    director: "Pete Docter",
    genre: "Animation",
    description:
      "Inside the mind of an eleven-year-old girl, five personified emotions, Joy, Sadness, Fear, Anger and Disgust, run her life from a control headquarters. When her family moves to a new city, Joy and Sadness are swept out of headquarters and must find their way back through her memories. A clever, moving Pixar film about growing up.",
    plot: `Riley Andersen's mind is run by Joy, Sadness, Fear, Anger and Disgust, with Joy in charge, keeping her life happy. Her core memories power islands of her personality, such as Family, Hockey and Goofball. When Riley's family moves from Minnesota to San Francisco, the new house is small, the moving van is lost, and Riley struggles. Sadness keeps touching happy memories and turning them sad. In a struggle over a core memory, Joy and Sadness are sucked out of headquarters into long-term memory, leaving Anger, Fear and Disgust in charge. Riley's personality islands begin to collapse. Joy and Sadness travel through Imagination Land and the subconscious with Bing Bong, Riley's forgotten imaginary friend, toward the Train of Thought. Anger gives Riley the idea to run away back to Minnesota, and she takes the bus. Joy and Bing Bong fall into the Memory Dump, where forgotten memories fade, and Bing Bong sacrifices himself so Joy can escape. Joy realizes that a happy memory began as a sad one, when Riley's parents and friends comforted her after a lost game: Sadness lets others know when someone needs help. Back at headquarters, Joy lets Sadness take control; Riley gets off the bus, returns home and cries to her parents, creating a new core memory that is both happy and sad. A new, larger control panel lets the emotions work together.`,
    cast: cast(
      ["Amy Poehler", "Joy"],
      ["Phyllis Smith", "Sadness"],
      ["Richard Kind", "Bing Bong"],
      ["Bill Hader", "Fear"],
      ["Lewis Black", "Anger"],
      ["Mindy Kaling", "Disgust"],
      ["Kaitlyn Dias", "Riley Andersen"],
      ["Diane Lane", "Mom"],
      ["Kyle MacLachlan", "Dad"]
    ),
    source: wiki("Inside_Out_(2015_film)"),
    reviews: reviews(
      ["erin", 5, "Taught me more about emotions than any therapy. Bing Bong!"],
      ["dave", 4, "Incredibly clever concept and very funny."]
    ),
  },
  {
    title: "Coco",
    year: 2017,
    director: "Lee Unkrich",
    genre: "Animation",
    description:
      "A Mexican boy who dreams of becoming a musician, despite his family's generations-old ban on music, is accidentally transported to the Land of the Dead on the Day of the Dead. There he must find his ancestors' blessing to return home before sunrise, with the help of a charming trickster. A colorful, emotional Pixar film about family and memory.",
    plot: `In the town of Santa Cecilia, twelve-year-old Miguel Rivera secretly idolizes the late singer Ernesto de la Cruz, though his family of shoemakers has banned music ever since his great-great-grandmother Imelda's husband left her to pursue a musical career. On the Day of the Dead, Miguel's grandmother destroys his guitar. Believing he is de la Cruz's descendant, he steals the singer's guitar from his tomb to enter a talent show, and is cursed into the Land of the Dead, where his dead relatives meet him. To return home before sunrise, he needs a family member's blessing, but Imelda will only give it if he gives up music. Miguel runs off to find de la Cruz, helped by Héctor, a down-and-out skeleton who is fading because no one among the living remembers him and who wants Miguel to put his photo on an ofrenda. Miguel reaches de la Cruz, but learns that the star poisoned his partner Héctor and stole his songs, including "Remember Me." De la Cruz throws them both into a pit, where Miguel realizes that Héctor is his real great-great-grandfather, who was trying to return to his family when he died. The family exposes de la Cruz, Imelda forgives Héctor, and Miguel returns home with their blessing. He sings "Remember Me" to his great-grandmother Coco, Héctor's daughter, who remembers her father before she dies, saving him from being forgotten.`,
    cast: cast(
      ["Anthony Gonzalez", "Miguel Rivera"],
      ["Gael García Bernal", "Héctor"],
      ["Benjamin Bratt", "Ernesto de la Cruz"],
      ["Alanna Ubach", "Mamá Imelda"],
      ["Renée Victor", "Abuelita"],
      ["Ana Ofelia Murguía", "Mamá Coco"],
      ["Edward James Olmos", "Chicharrón"]
    ),
    source: wiki("Coco_(2017_film)"),
    reviews: reviews(
      ["carol", 5, "I sobbed at Remember Me. The Land of the Dead is stunning."],
      ["alice", 5, "Beautiful music and a big heart."],
      ["bob", 4, "The twist about de la Cruz is well handled."]
    ),
  },
  {
    title: "Shrek",
    year: 2001,
    director: "Andrew Adamson and Vicky Jenson",
    genre: "Animation",
    description:
      "A grumpy ogre whose swamp is overrun by fairy-tale creatures exiled by a tiny tyrant makes a deal to get it back: he must rescue a princess from a dragon-guarded castle. With a talking donkey who won't stop talking, he sets out and discovers that the princess has a secret of her own. An irreverent animated parody of fairy tales.",
    plot: `Shrek, an ogre who enjoys his solitary life in a swamp, is invaded by dozens of fairy-tale characters, banished there by Lord Farquaad of Duloc. Shrek, accompanied by a chatty Donkey he rescued from Farquaad's guards, goes to Duloc to demand his swamp back. Farquaad, who wants to marry a princess to become a king, makes a deal: Shrek must rescue Princess Fiona from a castle guarded by a dragon. Shrek and Donkey cross a bridge over lava and find Fiona, while the dragon, a female, falls for Donkey. Fiona is disappointed that her rescuer is an ogre and not a knight, but on the journey back she and Shrek grow closer. Fiona hides each night at sunset, and Donkey discovers why: a curse turns her into an ogre at night, which can be broken only by true love's kiss. Shrek overhears part of the conversation, misunderstands it as Fiona calling him a monster, and hands her over to Farquaad. Donkey sets him straight, and with the dragon they fly to Duloc to interrupt the wedding at sunset. Fiona turns into an ogre in front of everyone, Farquaad orders them seized, and the dragon swallows him. Shrek and Fiona kiss; she remains an ogre, which turns out to be her true form, and they marry in the swamp.`,
    cast: cast(
      ["Mike Myers", "Shrek"],
      ["Eddie Murphy", "Donkey"],
      ["Cameron Diaz", "Princess Fiona"],
      ["John Lithgow", "Lord Farquaad"]
    ),
    source: wiki("Shrek"),
    reviews: reviews(
      ["frank", 4, "Funny for kids and adults. Donkey never stops being hilarious."],
      ["erin", 3, "Some of the pop-culture jokes feel dated now."]
    ),
  },
  {
    title: "Spider-Man: Into the Spider-Verse",
    year: 2018,
    director: "Bob Persichetti, Peter Ramsey and Rodney Rothman",
    genre: "Animation",
    description:
      "Brooklyn teenager Miles Morales is bitten by a radioactive spider just as a crime lord's experiment tears open the boundaries between dimensions, bringing several other Spider-People into his world. They have to help Miles become the hero he can be before they can get home. A visually inventive animated film styled like a living comic book.",
    plot: `Miles Morales, a teenager who has just started at an elite boarding school, struggles with the expectations of his father Jefferson, a police officer, and spends time with his cool uncle Aaron. While spray-painting with Aaron in an abandoned subway tunnel, Miles is bitten by a genetically altered spider. He returns and finds Spider-Man, Peter Parker, fighting to stop the Kingpin's particle collider, which Kingpin built to reach parallel universes where his dead wife and son still live. Peter gives Miles a USB drive to shut the collider down, but Kingpin kills Peter in front of him. A tired, middle-aged Peter B. Parker from another dimension appears in Miles's world, and they discover that other Spider-People were pulled in too: Gwen Stacy, Spider-Man Noir, the anime-style Peni Parker with her robot, and Spider-Ham. They will die if they stay, so they must use the collider to return home. Miles cannot control his powers and is left behind; he discovers that his uncle Aaron is the Prowler, Kingpin's enforcer. Aaron is shot by Kingpin when he refuses to kill Miles. With encouragement from his father, Miles takes his "leap of faith," creates his own suit, sends the others home and defeats Kingpin, who is arrested. Miles becomes the new Spider-Man of his world.`,
    cast: cast(
      ["Shameik Moore", "Miles Morales"],
      ["Jake Johnson", "Peter B. Parker"],
      ["Hailee Steinfeld", "Gwen Stacy"],
      ["Mahershala Ali", "Aaron Davis / Prowler"],
      ["Brian Tyree Henry", "Jefferson Davis"],
      ["Lily Tomlin", "May Parker"],
      ["Liev Schreiber", "Wilson Fisk / Kingpin"],
      ["Nicolas Cage", "Spider-Man Noir"],
      ["Kimiko Glenn", "Peni Parker"],
      ["John Mulaney", "Spider-Ham"],
      ["Kathryn Hahn", "Doctor Octopus"]
    ),
    source: wiki("Spider-Man:_Into_the_Spider-Verse"),
    reviews: reviews(
      ["dave", 5, "The best superhero movie I've seen. Every frame looks like a comic."],
      ["bob", 5, "The leap of faith scene is incredible."],
      ["alice", 4, "Funny and heartfelt, though the visuals are a lot at once."]
    ),
  },
  {
    title: "Groundhog Day",
    year: 1993,
    director: "Harold Ramis",
    genre: "Comedy",
    description:
      "An arrogant TV weatherman sent to a small Pennsylvania town to cover the annual Groundhog Day festival finds himself reliving the same day over and over. After exploiting it, despairing of it and trying everything to escape, he starts to use the endless day to become a better man. A smart, funny and surprisingly profound romantic comedy.",
    plot: `Phil Connors, a cynical Pittsburgh TV weatherman, travels with producer Rita Hanson and cameraman Larry to Punxsutawney to cover the groundhog festival on February 2. A blizzard he failed to predict traps them in town. The next morning his alarm clock plays the same song at 6:00 a.m., and it is February 2 again. Day after day the same events repeat, and only Phil remembers. At first he delights in the consequences-free freedom, eating, stealing money and seducing women using what he learns each day. He tries to win Rita by learning her preferences, but each perfect evening ends in a slap. Despairing, he kidnaps the groundhog and drives off a cliff, and tries many other ways to die, but always wakes up in the same bed. He confesses the truth to Rita, who spends the day with him. Phil then begins to use his time differently: he learns the piano and ice sculpture, reads, and every day saves townspeople from accidents, such as a boy falling from a tree and a man choking. He tries but fails to save an old homeless man from dying. At the evening party, the whole town adores him, and Rita bids for him at a charity auction. They spend the night together, and he wakes up on February 3 beside her.`,
    cast: cast(
      ["Bill Murray", "Phil Connors"],
      ["Andie MacDowell", "Rita Hanson"],
      ["Chris Elliott", "Larry"],
      ["Stephen Tobolowsky", "Ned Ryerson"]
    ),
    source: wiki("Groundhog_Day_(film)"),
    reviews: reviews(
      ["frank", 5, "Funny and secretly a philosophy lesson. Murray is perfect."],
      ["carol", 4, "The best time-loop movie. The piano scene makes me smile."],
      ["erin", 4, "Gets deeper every time I watch it."]
    ),
  },
  {
    title: "The Grand Budapest Hotel",
    year: 2014,
    director: "Wes Anderson",
    genre: "Comedy",
    description:
      "In a fictional Central European country between the wars, the legendary concierge of a grand mountain hotel and his devoted young lobby boy are caught up in the theft of a priceless Renaissance painting and a battle over a wealthy dowager's fortune. A colorful, fast-moving caper comedy with a melancholy heart.",
    plot: `In a frame story, an author recalls visiting the faded Grand Budapest Hotel in 1968 and meeting its owner, Zero Moustafa, who tells him how he came to own it. In 1932, in the Republic of Zubrowka, Zero is a lobby boy trained by the hotel's concierge, M. Gustave H., a vain, poetry-loving perfectionist who attends to the hotel's elderly wealthy guests, including Madame D. When she dies, Gustave and Zero travel to her estate, where her will leaves Gustave a valuable painting, Boy with Apple, enraging her son Dmitri. Gustave and Zero steal the painting, and Gustave is arrested for Madame D.'s murder, framed by Dmitri and his brutal henchman Jopling. In prison, Gustave plans an escape with fellow inmates, using tools hidden in pastries baked by Zero's fiancée Agatha. Helped by the Society of the Crossed Keys, a network of concierges, they track down the butler who witnessed the murder, while Jopling kills Deputy Kovacs, the estate's lawyer, and others. Hidden in the back of the painting, Agatha and Zero find Madame D.'s second will, leaving her entire fortune, including the hotel, to Gustave, and proving Dmitri's guilt. Gustave becomes rich, and Zero marries Agatha. Later, on a train, Gustave is shot by soldiers while defending Zero; Agatha dies of illness, and Zero keeps the hotel in their memory.`,
    cast: cast(
      ["Ralph Fiennes", "M. Gustave H."],
      ["F. Murray Abraham", "Mr. Zero Moustafa"],
      ["Tony Revolori", "Zero Moustafa (young)"],
      ["Adrien Brody", "Dmitri"],
      ["Willem Dafoe", "J. G. Jopling"],
      ["Jeff Goldblum", "Deputy Vilmos Kovacs"],
      ["Harvey Keitel", "Ludwig"],
      ["Jude Law", "Young Writer"],
      ["Edward Norton", "Henckels"],
      ["Saoirse Ronan", "Agatha"],
      ["Tilda Swinton", "Madame D."],
      ["Tom Wilkinson", "Author"]
    ),
    source: wiki("The_Grand_Budapest_Hotel"),
    reviews: reviews(
      ["alice", 5, "Every frame is a little cake. Fiennes is hilarious."],
      ["dave", 3, "Charming, but the style is so mannered it kept me at a distance."]
    ),
  },
  {
    title: "Some Like It Hot",
    year: 1959,
    director: "Billy Wilder",
    genre: "Comedy",
    description:
      "Two broke jazz musicians in 1929 Chicago accidentally witness a gangland massacre and escape the mob by disguising themselves as women and joining an all-female band on its way to Florida. There, one falls for the band's singer while the other is pursued by a persistent millionaire. A sparkling, endlessly funny classic comedy.",
    plot: `In Prohibition-era Chicago, saxophonist Joe and bassist Jerry, two unemployed musicians, witness the St. Valentine's Day Massacre carried out by the gangster Spats Colombo and his men, who see them. To escape, they dress as women, "Josephine" and "Daphne," and join Sweet Sue's all-girl band on a train to a resort in Miami. Joe falls for the band's singer, Sugar Kane, who confides that she has had bad luck with saxophone players and dreams of marrying a millionaire. In Florida, Joe disguises himself as a bespectacled oil heir, "Junior," with an accent borrowed from Cary Grant, to woo her, while Jerry is relentlessly courted by the real millionaire Osgood Fielding III. Joe borrows Osgood's yacht to romance Sugar while Jerry, as Daphne, dances the tango all night with Osgood and ends up engaged to him. Then Spats and his gang arrive at the hotel for a "friends of Italian opera" meeting of mobsters, and recognize the musicians. During a gangland execution at the banquet, Joe and Jerry escape. Joe confesses the truth to Sugar, who chooses him anyway, and they flee on Osgood's motorboat. Jerry tries to break off his engagement, offering one excuse after another, finally pulling off his wig and revealing that he is a man. Osgood replies, unbothered, "Nobody's perfect."`,
    cast: cast(
      ["Marilyn Monroe", "Sugar Kane Kowalczyk"],
      ["Tony Curtis", "Joe / \"Josephine\" / \"Junior\""],
      ["Jack Lemmon", "Jerry / \"Daphne\""],
      ["George Raft", "Spats Colombo"],
      ["Pat O'Brien", "Mike Mulligan"],
      ["Joe E. Brown", "Osgood Fielding III"]
    ),
    source: wiki("Some_Like_It_Hot"),
    reviews: reviews(
      ["carol", 5, "Still one of the funniest movies ever made. The last line is perfect."],
      ["bob", 4, "Lemmon steals it with the maracas."]
    ),
  },
  {
    title: "Monty Python and the Holy Grail",
    year: 1975,
    director: "Terry Gilliam and Terry Jones",
    genre: "Comedy",
    description:
      "King Arthur and his Knights of the Round Table set out on a quest for the Holy Grail, encountering rude French soldiers, a limbless knight who won't give up, knights who demand shrubberies and a killer rabbit. A gloriously silly, low-budget parody of Arthurian legend from the Monty Python comedy troupe.",
    plot: `In 932 AD, King Arthur rides across Britain with his servant Patsy, who bangs coconut halves together to imitate the sound of a horse, recruiting knights for the Round Table: Sir Bedevere, Sir Lancelot, Sir Galahad and Sir Robin, whose minstrel sings of his cowardice. On the way he argues with peasants about political systems and defeats the Black Knight, who insists on continuing to fight even after losing all his limbs. God appears in the clouds and assigns them the quest for the Holy Grail. At a castle, French soldiers mock them and catapult a cow at them; a giant wooden rabbit gambit fails because they forget to hide inside. The knights split up. Galahad is "rescued" from a castle full of young women, Lancelot storms a wedding party, and the Knights Who Say "Ni!" demand a shrubbery. The enchanter Tim leads them to a cave guarded by a killer rabbit, which slaughters several knights before they kill it with the Holy Hand Grenade of Antioch. At the Bridge of Death, a bridgekeeper asks each knight three questions and hurls those who answer wrongly into the gorge. Meanwhile, a modern historian explaining the story is killed by a knight, and police investigate. As Arthur's army charges the French castle at last, the police arrive, arrest Arthur and Bedevere, and stop the film.`,
    cast: cast(
      ["Graham Chapman", "King Arthur"],
      ["John Cleese", "Sir Lancelot / Black Knight / Tim the Enchanter"],
      ["Eric Idle", "Sir Robin"],
      ["Terry Gilliam", "Patsy / Green Knight"],
      ["Terry Jones", "Sir Bedevere"],
      ["Michael Palin", "Sir Galahad"]
    ),
    source: wiki("Monty_Python_and_the_Holy_Grail"),
    reviews: reviews(
      ["frank", 5, "I can quote the whole thing. 'Tis but a scratch."],
      ["alice", 3, "Some sketches are genius, others drag, and the ending just stops."],
      ["dave", 5, "The killer rabbit makes me cry laughing every time."]
    ),
  },
  {
    title: "The Big Lebowski",
    year: 1998,
    director: "Joel Coen",
    genre: "Comedy",
    description:
      "A laid-back Los Angeles slacker who goes by \"the Dude\" is mistaken for a millionaire with the same name, and thugs urinate on his rug. His quest for compensation drags him and his volatile bowling buddy into a kidnapping, nihilists, a pornographer and a briefcase of money. A cult comedy built on wonderfully absurd characters.",
    plot: `In 1991 Los Angeles, Jeffrey Lebowski, the Dude, an unemployed bowler, is attacked by thugs who mistake him for the millionaire Jeffrey Lebowski, whose young wife Bunny owes money to the pornographer Jackie Treehorn; one of them urinates on his rug. At the urging of his bowling friend Walter Sobchak, a Vietnam veteran with a temper, the Dude visits the other Lebowski to ask for a new rug and walks out with one of his. When Bunny is apparently kidnapped, the millionaire hires the Dude to deliver the ransom. Walter decides to keep the money and throws a briefcase of his dirty underwear instead, and the handover goes wrong. The Dude's car, with the briefcase in it, is stolen. Lebowski's daughter Maude, an artist, takes back the rug and tells him her father has been embezzling from the family's charity. A trio of German nihilists claims to have Bunny and demands the money, threatening to cut off "her" toe. The Dude realizes that Bunny was never kidnapped but went away without telling anyone, and that the millionaire's briefcase was empty all along, since he planned to keep the charity's money himself. Bunny returns home. The nihilists confront the bowlers in the parking lot; Walter beats them, but their friend Donny dies of a heart attack. Walter scatters Donny's ashes into the wind, covering the Dude, and they go bowling.`,
    cast: cast(
      ["Jeff Bridges", "Jeffrey \"The Dude\" Lebowski"],
      ["John Goodman", "Walter Sobchak"],
      ["Julianne Moore", "Maude Lebowski"],
      ["Steve Buscemi", "Theodore Donald \"Donny\" Kerabatsos"],
      ["David Huddleston", "Jeffrey Lebowski (the Big Lebowski)"],
      ["Philip Seymour Hoffman", "Brandt"],
      ["Tara Reid", "Bunny Lebowski"],
      ["Peter Stormare", "Uli Kunkel"],
      ["John Turturro", "Jesus Quintana"],
      ["Sam Elliott", "The Stranger"]
    ),
    source: wiki("The_Big_Lebowski"),
    reviews: reviews(
      ["bob", 5, "The plot doesn't matter at all, and that's the joke. Walter is a legend."],
      ["erin", 3, "Funny characters but it rambles."]
    ),
  },
  {
    title: "Ferris Bueller's Day Off",
    year: 1986,
    director: "John Hughes",
    genre: "Comedy",
    description:
      "A charming high-school senior in suburban Chicago fakes being sick to skip school for a day of fun in the city with his girlfriend and his anxious best friend, in a borrowed Ferrari. His suspicious principal and jealous sister are determined to catch him. A cheerful teen comedy that talks directly to the audience.",
    plot: `Ferris Bueller fakes illness to fool his parents, though his sister Jeanie sees through it, and tells the audience that life moves pretty fast. He persuades his depressed best friend Cameron Frye, who actually is sick, to take his father's prized 1961 Ferrari 250 GT California, and pulls his girlfriend Sloane out of school by pretending her grandmother has died. In Chicago, they leave the car with parking attendants, who take it on a joyride, then visit the top of the Sears Tower, the Chicago Mercantile Exchange, the Art Institute and a Cubs game at Wrigley Field, and talk their way into a fancy restaurant. Ferris climbs onto a float in a parade and leads the crowd in "Twist and Shout." Meanwhile, the dean of students, Ed Rooney, is obsessed with proving Ferris is skipping school and makes a fool of himself at the Bueller house, attacked by the dog. Jeanie, furious at her brother's popularity, sneaks home and is arrested herself, where a delinquent at the police station tells her to stop worrying about Ferris. Back at Cameron's house, they discover the mileage on the Ferrari is far too high. Cameron, finally deciding to stand up to his father, kicks the car, which rolls out the garage window and crashes into the ravine; he decides to take the blame. Ferris races home on foot, Jeanie helps him escape Rooney, and his parents find him in bed, still "sick."`,
    cast: cast(
      ["Matthew Broderick", "Ferris Bueller"],
      ["Alan Ruck", "Cameron Frye"],
      ["Mia Sara", "Sloane Peterson"],
      ["Jeffrey Jones", "Ed Rooney"],
      ["Jennifer Grey", "Jeanie Bueller"],
      ["Charlie Sheen", "Boy in Police Station"]
    ),
    source: wiki("Ferris_Bueller%27s_Day_Off"),
    reviews: reviews(
      ["dave", 4, "Pure fun. Cameron's arc is surprisingly moving."],
      ["carol", 3, "Ferris is kind of a jerk, but the movie is charming."]
    ),
  },
  {
    title: "Home Alone",
    year: 1990,
    director: "Chris Columbus",
    genre: "Comedy",
    description:
      "An eight-year-old boy is accidentally left behind when his big family flies abroad for Christmas. At first he loves being home alone, but then two bumbling burglars target the house, and he defends it with an arsenal of homemade booby traps. A slapstick family comedy and a holiday favorite.",
    plot: `The large McCallister family gathers at their house near Chicago before flying to France for Christmas. Eight-year-old Kevin, the youngest, is mocked by his siblings and sent to the attic after a fight, wishing his family would disappear. A power outage overnight resets the alarms, and in the rush to the airport the family leaves without him. Kevin wakes up in an empty house and enjoys his freedom, eating junk food and watching gangster movies, while he hides from his scary neighbor Old Man Marley. His mother Kate realizes on the plane that Kevin is missing and desperately tries to get home. Kevin discovers that two burglars, Harry and Marv, the "Wet Bandits," plan to rob his house on Christmas Eve. He goes shopping, handles the pizza delivery with a scene from a gangster movie, and at church meets Marley, who is estranged from his son, and encourages him to reconcile. Kevin turns the house into an obstacle course with traps: a hot doorknob, tar and nails on the stairs, a blowtorch, paint cans swinging into the burglars' faces and tarantulas. The burglars catch him in a neighbor's house, but Marley knocks them out with a snow shovel, and they are arrested. Kate returns home on Christmas morning after catching rides across the country with a polka band, and the rest of the family soon follow. Kevin sees Marley reunited with his son.`,
    cast: cast(
      ["Macaulay Culkin", "Kevin McCallister"],
      ["Joe Pesci", "Harry"],
      ["Daniel Stern", "Marv"],
      ["John Heard", "Peter McCallister"],
      ["Roberts Blossom", "Marley"],
      ["Catherine O'Hara", "Kate McCallister"],
      ["John Candy", "Gus Polinski"]
    ),
    source: wiki("Home_Alone"),
    reviews: reviews(
      ["frank", 4, "A Christmas tradition. The traps are cartoon violence at its finest."],
      ["erin", 4, "The Marley subplot is the real heart."],
      ["alice", 3, "Fun, but I worry about Kevin's family."]
    ),
  },
  {
    title: "Singin' in the Rain",
    year: 1952,
    director: "Gene Kelly and Stanley Donen",
    genre: "Musical",
    description:
      "In 1927 Hollywood, a silent movie star and his screechy-voiced leading lady must make the switch to talking pictures. Their first attempt is a disaster, so the star, his best friend and a young chorus girl he has fallen for find a way to turn it into a musical. A joyful comedy musical full of classic songs and dances.",
    plot: `Don Lockwood, a former vaudeville performer turned silent film star, and his glamorous co-star Lina Lamont are Hollywood's favorite romantic couple, though Don cannot stand her and Lina, whose shrill voice audiences have never heard, believes the publicity. Fleeing fans, Don lands in the car of Kathy Selden, a stage actress who mocks movie acting; she later pops out of a cake at a studio party, and he falls for her. When The Jazz Singer becomes a huge hit, the studio head R. F. Simpson decides to turn Don and Lina's new film, The Dueling Cavalier, into a talkie. Filming is a fiasco because Lina cannot learn to speak into the microphone, and the preview is a laughing stock, with sound out of sync. After an all-night talk, Don, his friend Cosmo Brown and Kathy come up with an idea: turn it into a musical, The Dancing Cavalier, and have Kathy dub Lina's voice. Don, happy in love, dances in the rain on the way home. Lina discovers the plan and demands that Kathy keep dubbing her in secret forever. At the premiere, the audience demands that Lina sing live; Kathy sings behind the curtain, and Don, Cosmo and Simpson raise it, revealing the truth. As Kathy runs away, Don announces her as the real star of the film. Later, Don and Kathy stand in front of a billboard for their new film, Singin' in the Rain.`,
    cast: cast(
      ["Gene Kelly", "Don Lockwood"],
      ["Donald O'Connor", "Cosmo Brown"],
      ["Debbie Reynolds", "Kathy Selden"],
      ["Jean Hagen", "Lina Lamont"],
      ["Millard Mitchell", "R. F. Simpson"],
      ["Cyd Charisse", "Dancer"]
    ),
    source: wiki("Singin%27_in_the_Rain"),
    reviews: reviews(
      ["carol", 5, "Pure joy. Make 'Em Laugh is athletic comedy at its best."],
      ["bob", 4, "Funny satire of early Hollywood with amazing dancing."]
    ),
  },
  {
    title: "The Sound of Music",
    year: 1965,
    director: "Robert Wise",
    genre: "Musical",
    description:
      "A spirited young woman studying to be a nun in 1930s Salzburg is sent as governess to the seven children of a strict widowed naval captain. She fills the house with music and wins the hearts of the family, just as the Nazis annex Austria. A beloved musical based on the true story of the von Trapp family singers.",
    plot: `In 1938, Maria, a free-spirited postulant at Nonnberg Abbey in Salzburg, is always late and singing in the mountains. The Mother Abbess sends her to be governess to the seven children of Captain Georg von Trapp, a widowed naval officer who runs his household with whistles and military discipline. The children have driven away many governesses, but Maria wins them over with music, teaching them to sing and making play clothes out of old curtains. The captain is engaged to the wealthy Baroness Elsa Schraeder and is furious when he finds the children climbing trees and boating, until he hears them sing and rediscovers his love of music. At a party, Maria and the captain dance, and the baroness, sensing their feelings, persuades Maria to return to the abbey. The Mother Abbess sends her back to face her feelings. The captain breaks off his engagement and marries Maria. While they are on their honeymoon, Germany annexes Austria, and the captain, who opposes the Nazis, receives orders to report to the navy. The family pretends to be performing at the Salzburg music festival, and slip away during the final bow. Hidden at the abbey, where the nuns sabotage the Nazis' cars, they escape and cross the mountains into Switzerland on foot.`,
    cast: cast(
      ["Julie Andrews", "Maria"],
      ["Christopher Plummer", "Captain Georg von Trapp"],
      ["Eleanor Parker", "Baroness Elsa Schraeder"],
      ["Richard Haydn", "Max Detweiler"],
      ["Peggy Wood", "Mother Abbess"],
      ["Charmian Carr", "Liesl von Trapp"]
    ),
    source: wiki("The_Sound_of_Music_(film)"),
    reviews: reviews(
      ["alice", 5, "Julie Andrews could sing the phone book. Every song is a classic."],
      ["dave", 2, "Way too long and too sweet for me."],
      ["erin", 4, "The mountain scenery and the escape make it more than a sing-along."]
    ),
  },
  {
    title: "La La Land",
    year: 2016,
    director: "Damien Chazelle",
    genre: "Musical",
    description:
      "In modern Los Angeles, an aspiring actress working as a barista and a stubborn jazz pianist who dreams of opening his own club fall in love while chasing their dreams. Over four seasons, success pulls them in different directions. A colorful, bittersweet musical that pays tribute to Hollywood's classic musicals.",
    plot: `In winter, Mia, an aspiring actress who works in a coffee shop on a studio lot, keeps failing auditions. Sebastian, a jazz pianist who dreams of opening a club to save traditional jazz, is fired from a restaurant job for playing his own music. They run into each other several times and are irritated, until in spring they meet at a party and walk to a hillside where they tap dance at twilight. They fall in love, go to the Griffith Observatory, where they float among the stars, and move in together. Sebastian encourages Mia to write and perform her own one-woman play. To earn a steady income, he joins his old acquaintance Keith's commercial jazz-pop band, The Messengers, which becomes successful and keeps him touring. Mia feels he has abandoned his dream; they argue, and he misses her play, which only a few people attend. Humiliated, she returns home to Nevada. A casting director who saw the play calls, and Sebastian drives to find her and convinces her to go to the audition, where she sings about her aunt who jumped into a freezing river. She gets a role in a film shooting abroad, and they agree to see what happens. Five years later, Mia is a famous actress married to another man. By chance she and her husband walk into Sebastian's jazz club. As he plays their theme, they imagine the life they might have had together; then she leaves with a last, smiling look.`,
    cast: cast(
      ["Ryan Gosling", "Sebastian Wilder"],
      ["Emma Stone", "Mia Dolan"],
      ["John Legend", "Keith"],
      ["Rosemarie DeWitt", "Laura"],
      ["J. K. Simmons", "Bill"]
    ),
    source: wiki("La_La_Land"),
    reviews: reviews(
      ["carol", 5, "The epilogue destroyed me. Gorgeous colors and music."],
      ["frank", 3, "Pretty, but the singing and dancing are only okay."],
      ["bob", 4, "A love letter to musicals with a grown-up ending."]
    ),
  },
  {
    title: "When Harry Met Sally...",
    year: 1989,
    director: "Rob Reiner",
    genre: "Romance",
    description:
      "Harry and Sally meet when they share a car ride from Chicago to New York after college and dislike each other immediately, arguing over whether men and women can ever just be friends. Over the next twelve years they keep running into each other, become friends, and eventually test the theory. A witty romantic comedy set in New York.",
    plot: `In 1977, Sally Albright shares a ride from the University of Chicago to New York with Harry Burns, her friend's boyfriend. They argue the whole way, and Harry insists that men and women can't be friends because sex always gets in the way. Five years later they meet again on a plane; Sally is dating Joe and Harry is engaged, and they still do not get along. Another five years later, they meet in a bookshop in New York: Sally has broken up with Joe, and Harry's wife has left him. This time they become close friends, talking on the phone while watching Casablanca, walking in the park and going to museums. They set each other up with their best friends, Marie and Jess, who fall in love with each other and marry. When Sally learns Joe is getting married, she calls Harry in tears, and they sleep together. Harry panics, and the friendship falls apart after a bitter argument at Marie and Jess's wedding. On New Year's Eve, Sally goes to a party alone, while Harry walks the city and realizes he loves her. He runs to the party and tells her all the small things he loves about her before midnight. They marry three months later, and, like the old couples interviewed throughout the film, they tell the story of how they met.`,
    cast: cast(
      ["Billy Crystal", "Harry Burns"],
      ["Meg Ryan", "Sally Albright"],
      ["Carrie Fisher", "Marie"],
      ["Bruno Kirby", "Jess"]
    ),
    source: wiki("When_Harry_Met_Sally..."),
    reviews: reviews(
      ["erin", 5, "The best romantic comedy. Smart, funny dialogue."],
      ["alice", 4, "Crystal and Ryan have great chemistry. The deli scene is iconic."]
    ),
  },
  {
    title: "Pride & Prejudice",
    year: 2005,
    director: "Joe Wright",
    genre: "Romance",
    description:
      "In Georgian England, the sharp-witted Elizabeth Bennet, one of five daughters in a family that needs good marriages, clashes with the wealthy, aloof Mr. Darcy. Misunderstandings, wounded pride and family scandal keep them apart until each learns the truth about the other. A lush, romantic adaptation of Jane Austen's novel.",
    plot: `The Bennet family's estate will pass to a male cousin, so Mrs. Bennet is desperate to marry off her five daughters. At a local assembly, the eldest, Jane, charms the wealthy newcomer Mr. Bingley, while his proud friend Mr. Darcy offends Elizabeth by calling her merely tolerable. Elizabeth is told by the charming officer Mr. Wickham that Darcy cheated him of an inheritance. She rejects a proposal from the pompous clergyman Mr. Collins, who marries her friend Charlotte instead. Bingley suddenly leaves for London, and Elizabeth learns that Darcy persuaded him to give up Jane. In the rain, Darcy declares his love for Elizabeth and proposes, but she angrily refuses him, accusing him of ruining her sister's happiness and of mistreating Wickham. Darcy gives her a letter explaining that Wickham tried to elope with Darcy's fifteen-year-old sister for her fortune. Visiting Darcy's estate, Pemberley, with her aunt and uncle, Elizabeth meets him again and finds him changed and kind. News comes that her youngest sister Lydia has run off with Wickham, threatening the family's reputation. Elizabeth later learns that Darcy secretly found them and paid Wickham to marry Lydia. Bingley returns and proposes to Jane. Darcy's aunt, Lady Catherine de Bourgh, demands that Elizabeth never marry him, and she refuses to promise. At dawn, Darcy and Elizabeth meet in a misty field, and he proposes again; she accepts.`,
    cast: cast(
      ["Keira Knightley", "Elizabeth Bennet"],
      ["Matthew Macfadyen", "Mr. Darcy"],
      ["Brenda Blethyn", "Mrs. Bennet"],
      ["Donald Sutherland", "Mr. Bennet"],
      ["Rosamund Pike", "Jane Bennet"],
      ["Jena Malone", "Lydia Bennet"],
      ["Simon Woods", "Mr. Bingley"],
      ["Rupert Friend", "Mr. Wickham"],
      ["Tom Hollander", "Mr. Collins"],
      ["Judi Dench", "Lady Catherine de Bourgh"]
    ),
    source: wiki("Pride_%26_Prejudice_(2005_film)"),
    reviews: reviews(
      ["carol", 5, "The hand flex! Beautifully shot and so romantic."],
      ["dave", 3, "Pretty, but I prefer the longer TV version."],
      ["frank", 4, "Donald Sutherland's last scene is lovely."]
    ),
  },
  {
    title: "Eternal Sunshine of the Spotless Mind",
    year: 2004,
    director: "Michel Gondry",
    genre: "Romance",
    description:
      "After a painful breakup, a shy man discovers that his impulsive ex-girlfriend has had all memories of him erased by a special clinic, and he decides to do the same. During the procedure, as he relives their relationship backwards, he realizes he wants to keep her. An inventive, bittersweet romance about love and memory.",
    plot: `On Valentine's Day, the introverted Joel Barish skips work, takes a train to Montauk and meets Clementine Kruczynski, an impulsive woman with brightly dyed hair, and they are drawn to each other. In the story that comes before, Joel learns that Clementine, after a bitter fight, has had all memories of him erased by a small company, Lacuna, run by Dr. Howard Mierzwiak. Hurt, he undergoes the same procedure. That night, technicians Stan and Patrick erase his memories while he sleeps, while the receptionist Mary dances around in her underwear. Inside his mind, Joel relives the relationship backwards, from the bitter end to the happy beginning, and realizes he doesn't want to lose her. With the memory of Clementine, he tries to hide her in parts of his mind where she doesn't belong, such as humiliating childhood memories, but the erasure catches up with them. Meanwhile, Patrick has been seducing Clementine in real life using Joel's memories and gifts. Mary learns that she had an affair with Howard and had her memory of it erased; disillusioned, she sends all the patients the recordings of their interviews. In the last memory, of their first meeting on a Montauk beach, Clementine whispers to Joel to meet her in Montauk. Back in the present, Joel and Clementine hear the tapes describing their faults and the end of their relationship, and decide to try again anyway.`,
    cast: cast(
      ["Jim Carrey", "Joel Barish"],
      ["Kate Winslet", "Clementine Kruczynski"],
      ["Kirsten Dunst", "Mary Svevo"],
      ["Mark Ruffalo", "Stan Fink"],
      ["Elijah Wood", "Patrick"],
      ["Tom Wilkinson", "Dr. Howard Mierzwiak"]
    ),
    source: wiki("Eternal_Sunshine_of_the_Spotless_Mind"),
    reviews: reviews(
      ["bob", 5, "Jim Carrey's best role. The collapsing memories are brilliantly done."],
      ["erin", 5, "The most honest movie about relationships I know."],
      ["alice", 4, "Confusing at first, but so rewarding."]
    ),
  },
  {
    title: "The Wizard of Oz",
    year: 1939,
    director: "Victor Fleming",
    genre: "Fantasy",
    description:
      "A Kansas farm girl and her little dog are swept away by a tornado to the magical Land of Oz, where she must follow the Yellow Brick Road to the Emerald City to ask the wizard to send her home. She is joined by a scarecrow, a tin man and a cowardly lion, and pursued by a wicked witch. A Technicolor musical fantasy classic.",
    plot: `On a sepia-toned Kansas farm, Dorothy Gale runs away from home when the mean Miss Gulch takes her dog Toto to be destroyed. The traveling fortune-teller Professor Marvel persuades her to return, but a tornado lifts the farmhouse with Dorothy and Toto inside. The house lands in the colorful Land of Oz, crushing the Wicked Witch of the East. Glinda, the Good Witch of the North, gives Dorothy the dead witch's ruby slippers, which enrages the Wicked Witch of the West, and tells her to follow the Yellow Brick Road to the Emerald City, where the Wizard of Oz can help her get home. On the way she meets a Scarecrow who wants a brain, a Tin Man who wants a heart, and a Cowardly Lion who wants courage, and they join her journey despite the witch's poppy field. The great and terrifying Wizard agrees to grant their wishes if they bring him the witch's broomstick. Flying monkeys capture Dorothy, and her friends break into the witch's castle to rescue her. When the witch sets the Scarecrow on fire, Dorothy throws a bucket of water, which melts the witch. Back in the Emerald City, Toto reveals that the Wizard is an ordinary man behind a curtain; he gives the friends symbols of the qualities they already had. Glinda tells Dorothy she always had the power to go home: she clicks her heels three times, repeating that there's no place like home, and wakes up in Kansas.`,
    cast: cast(
      ["Judy Garland", "Dorothy Gale"],
      ["Frank Morgan", "Professor Marvel / The Wizard of Oz"],
      ["Ray Bolger", "Hunk / The Scarecrow"],
      ["Bert Lahr", "Zeke / The Cowardly Lion"],
      ["Jack Haley", "Hickory / The Tin Man"],
      ["Billie Burke", "Glinda"],
      ["Margaret Hamilton", "Miss Gulch / The Wicked Witch of the West"],
      ["Charley Grapewin", "Uncle Henry"],
      ["Clara Blandick", "Auntie Em"]
    ),
    source: wiki("The_Wizard_of_Oz_(1939_film)"),
    reviews: reviews(
      ["dave", 4, "The switch from sepia to color is still magical."],
      ["carol", 5, "Over the Rainbow, the witch, the monkeys. A perfect childhood movie."]
    ),
  },
];
