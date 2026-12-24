/**
 * Seed data set (dev DB): the e2e test data extended with more movies, descriptions and plots.
 *
 * Facts (year, director, genre, cast, plot events) come from each film's English Wikipedia article
 * (source URL on each movie). The descriptions and plot summaries were written for this
 * project in our own words. They are not copied from Wikipedia. Plots contain spoilers.
 * Reviews are fictional sample reviews by the seed users, written for this project.
 */

import type { CastMember } from "../src/models/movie.model";
import { CATALOG_MOVIES } from "./seed-catalog";

export const SEED_PASSWORD = "secret123"; // same as the e2e tests; dev data only

export const SEED_USERS = [
  { email: "alice@example.com", displayName: "Alice" },
  { email: "bob@example.com", displayName: "Bob" },
  { email: "carol@example.com", displayName: "Carol" },
  // Extra reviewers so each movie can have several reviews (one review per user per movie).
  { email: "dave@example.com", displayName: "Dave" },
  { email: "erin@example.com", displayName: "Erin" },
  { email: "frank@example.com", displayName: "Frank" },
  // Has a viewing diary instead of reviews (SEED_DIARIES): the demo user of the "Tonight" agent.
  { email: "dana@example.com", displayName: "Dana" },
];

export interface SeedReview {
  by: string; // user email
  rating: number;
  text: string;
}

export interface SeedMovie {
  title: string;
  year: number;
  director: string;
  genre: string;
  description: string;
  plot: string;
  cast: CastMember[];
  source: string; // where the facts come from (not stored)
  reviews: SeedReview[];
}

/** The original 12 seed movies, with full cast lists and more reviews. */
const CORE_MOVIES: SeedMovie[] = [
  {
    title: "Inception",
    year: 2010,
    director: "Christopher Nolan",
    genre: "Sci-Fi",
    description:
      "A skilled thief who steals corporate secrets from inside people's dreams is offered a way back to his children: instead of stealing an idea, he must plant one deep in the mind of a business heir. To pull it off he assembles a crew of specialists and leads them through dreams nested inside dreams, where time stretches at every level and a single mistake can strand them forever. His own guilt, in the shape of his late wife, keeps breaking into the job. A puzzle-box heist film about memory, grief and how we decide what is real.",
    plot: `Dom Cobb and his partner Arthur specialize in "extraction": entering a person's dreams with experimental dream-sharing technology to steal corporate secrets. Saito, a powerful businessman, hires Cobb for a far harder job, "inception": planting the idea in Robert Fischer, heir to a rival energy empire, that he should break up his dying father's company. In exchange Saito promises to clear the murder charge that keeps Cobb away from his children in the United States.

Cobb assembles a team: the architect Ariadne, who designs the dream worlds; Eames, a forger who can impersonate people inside dreams; and Yusuf, a chemist whose powerful sedative makes a three-level dream possible. Time runs slower at each deeper level, and each level's dreamer must trigger a synchronized "kick" to wake the others. The sedative has a catch: anyone killed in the dream will not wake up but fall into Limbo, an endless raw subconscious.

During a long flight the team pulls Fischer through a rainy city, a hotel and a snowbound fortress, fighting the armed projections his mind has been trained to produce. Cobb's guilt keeps sabotaging the mission in the form of his late wife Mal. Years earlier the two lived for decades in Limbo, and to bring her back Cobb planted the idea that her world was not real, an idea that later drove her to suicide. In Limbo Cobb finally lets her go, Fischer reaches his father and accepts the planted idea, and Cobb rescues an aged Saito. Everyone wakes on the plane, Cobb is allowed into the country, and he goes home to his children, leaving his spinning top on the table without waiting to see whether it falls.`,
    cast: [
      { actor: "Leonardo DiCaprio", role: "Dom Cobb" },
      { actor: "Ken Watanabe", role: "Saito" },
      { actor: "Joseph Gordon-Levitt", role: "Arthur" },
      { actor: "Marion Cotillard", role: "Mal" },
      { actor: "Elliot Page", role: "Ariadne" },
      { actor: "Tom Hardy", role: "Eames" },
      { actor: "Cillian Murphy", role: "Robert Fischer" },
      { actor: "Tom Berenger", role: "Peter Browning" },
      { actor: "Michael Caine", role: "Stephen Miles" },
      { actor: "Dileep Rao", role: "Yusuf" },
      { actor: "Lukas Haas", role: "Nash" },
      { actor: "Talulah Riley", role: "Blonde" },
      { actor: "Pete Postlethwaite", role: "Maurice Fischer" },
    ],
    source: "https://en.wikipedia.org/wiki/Inception",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Mind-bending." },
      { by: "bob@example.com", rating: 3, text: "Drags a bit." },
      { by: "carol@example.com", rating: 4, text: "Great film." },
      { by: "dave@example.com", rating: 5, text: "The hallway fight still blows my mind. Every layer of the dream heist is set up so clearly that the last twenty minutes are pure payoff." },
      { by: "erin@example.com", rating: 3, text: "Gorgeous and clever, but the characters explain the rules constantly. I admired it more than I felt it." },
      { by: "frank@example.com", rating: 4, text: "The score does half the work. The spinning top at the end started an hour-long argument with my friends." },
    ],
  },
  {
    title: "Toy Story 3",
    year: 2010,
    director: "Lee Unkrich",
    genre: "Animation",
    description:
      "Andy is about to leave for college, and his toys, Woody, Buzz, Jessie and the rest of the gang, are unsure whether they are headed for the attic or the trash. A mix-up lands them at Sunnyside Daycare, which looks like paradise until they discover it is ruled by a smiling, strawberry-scented bear with a bitter past. Woody leads a daring escape to get his friends home before Andy leaves. A funny, tense and deeply moving story about loyalty, growing up and letting go.",
    plot: `Andy is seventeen and about to leave for college. He packs Woody to take with him and puts the rest of his toys in a bag for the attic, but his mother mistakes the bag for trash. The toys escape and, convinced Andy no longer wants them, climb into a donation box headed for Sunnyside Daycare. Woody, who knows the truth, follows them but cannot change their minds.

At first Sunnyside looks perfect. The welcoming strawberry-scented bear Lotso promises an endless supply of children. Woody slips away and ends up with a little girl named Bonnie, while the others are placed in the room of rough toddlers. When Buzz asks to move, Lotso reveals that he rules the daycare like a prison, keeps newcomers in the toddler room, and has Buzz reset into a brainwashed guard. At Bonnie's house Woody learns from a toy clown that Lotso was once lost by his owner, found himself replaced, and has been bitter ever since.

Woody sneaks back and leads a nighttime escape, during which Buzz is accidentally switched into a passionate Spanish-speaking mode. Lotso stops them at the dumpster, Big Baby turns on him, and the whole group, Lotso included, is carried off to a landfill. Woody and Buzz save Lotso from a shredder, but he abandons them, and the toys join hands as they slide toward an incinerator until the Aliens rescue them with a giant claw. Back home, Woody leaves a note that leads Andy to give the toys to Bonnie. After a moment of hesitation Andy hands over Woody too, plays with them one last time, and drives off to college.`,
    cast: [
      { actor: "Tom Hanks", role: "Woody" },
      { actor: "Tim Allen", role: "Buzz Lightyear" },
      { actor: "Javier Fernández Peña", role: "Spanish Buzz" },
      { actor: "Joan Cusack", role: "Jessie" },
      { actor: "Don Rickles", role: "Mr. Potato Head" },
      { actor: "Wallace Shawn", role: "Rex" },
      { actor: "John Ratzenberger", role: "Hamm" },
      { actor: "Estelle Harris", role: "Mrs. Potato Head" },
      { actor: "Ned Beatty", role: "Lots-o'-Huggin' Bear (Lotso)" },
      { actor: "Michael Keaton", role: "Ken" },
      { actor: "Jodi Benson", role: "Barbie" },
      { actor: "John Morris", role: "Andy Davis" },
      { actor: "Charlie Bright", role: "Young Andy / Peas-in-a-Pod" },
      { actor: "Jeff Pidgeon", role: "Aliens" },
      { actor: "Blake Clark", role: "Slinky Dog" },
      { actor: "R. Lee Ermey", role: "Sarge" },
      { actor: "Laurie Metcalf", role: "Mrs. Davis" },
      { actor: "Bea Miller", role: "Molly Davis" },
      { actor: "Emily Hahn", role: "Bonnie" },
      { actor: "Lori Alan", role: "Bonnie's mother" },
      { actor: "Erik von Detten", role: "Sid Phillips" },
      { actor: "Timothy Dalton", role: "Mr. Pricklepants" },
      { actor: "Kristen Schaal", role: "Trixie" },
      { actor: "Bonnie Hunt", role: "Dolly" },
      { actor: "Jeff Garlin", role: "Buttercup" },
      { actor: "Amber Kroner", role: "Peas-in-a-Pod" },
      { actor: "Brianna Maiwand", role: "Peas-in-a-Pod" },
      { actor: "Bud Luckey", role: "Chuckles" },
      { actor: "Lee Unkrich", role: "Jack-in-the-Box" },
      { actor: "Teddy Newton", role: "Chatter Telephone" },
      { actor: "Woody Smith", role: "Big Baby" },
      { actor: "Whoopi Goldberg", role: "Stretch" },
      { actor: "John Cygan", role: "Twitch" },
      { actor: "Jack Angel", role: "Chunk" },
      { actor: "Jan Rabson", role: "Sparks" },
      { actor: "Richard Kind", role: "Bookworm" },
    ],
    source: "https://en.wikipedia.org/wiki/Toy_Story_3",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "I did not expect to cry at a movie about toys. The ending with Andy and Bonnie is perfect." },
      { by: "bob@example.com", rating: 4, text: "Lotso is a surprisingly dark villain, and the daycare escape plays like a real prison-break movie." },
      { by: "carol@example.com", rating: 5, text: "The incinerator scene, with all the toys holding hands, is one of the most intense moments in any animated film." },
      { by: "dave@example.com", rating: 3, text: "Funny and sweet, but the middle section at the daycare goes on a bit too long." },
      { by: "erin@example.com", rating: 4, text: "Spanish Buzz had the whole theater laughing. A fitting end to the trilogy." },
    ],
  },
  {
    title: "Heat",
    year: 1995,
    director: "Michael Mann",
    genre: "Crime",
    description:
      "Neil McCauley runs a disciplined crew of professional thieves in Los Angeles and lives by one rule: never get attached to anything you cannot walk away from in thirty seconds. Lieutenant Vincent Hanna is the obsessive detective whose marriage is falling apart because he cares about nothing but the hunt. After an armored-car robbery goes wrong, the two men circle each other through the city, each respecting the other as the only person who truly understands him. A sprawling crime drama about professionals, the people they hurt, and a final bank job that turns downtown into a war zone.",
    plot: `Neil McCauley runs a disciplined crew of professional thieves in Los Angeles. Their armored-car robbery of bearer bonds goes wrong when a new recruit, the unstable Waingro, murders a guard, forcing the crew to kill the others. McCauley tries to get rid of Waingro, but he escapes and becomes a lasting threat.

LAPD Lieutenant Vincent Hanna, a brilliant detective whose devotion to his work is wrecking his third marriage, takes the case. McCauley, who lives by the rule of never getting attached to anything he cannot walk away from in thirty seconds, falls for Eady, a graphic designer who knows nothing about his life. The bonds' owner, the money launderer Van Zant, tries to have the crew ambushed and fails. Hanna's team identifies the crew and stakes out their next job, but McCauley senses the police and walks away.

The two men meet face to face over coffee and speak with frank mutual respect, each admitting he will not hesitate to kill the other. McCauley pushes ahead with a final bank robbery. Waingro and Van Zant tip off the police, and the crew walks out into a huge street shootout that leaves several of them dead. McCauley takes revenge on Van Zant and prepares to flee the country with Eady, while Hanna nearly loses his stepdaughter, Lauren, after a suicide attempt. On the way to the airport McCauley cannot resist settling his score with Waingro, and the detour lets Hanna find him. After a tense chase among the runway lights, Hanna shoots McCauley and holds his hand as he dies.`,
    cast: [
      { actor: "Al Pacino", role: "Lt. Vincent Hanna" },
      { actor: "Robert De Niro", role: "Neil McCauley" },
      { actor: "Val Kilmer", role: "Chris Shiherlis" },
      { actor: "Jon Voight", role: "Nate" },
      { actor: "Tom Sizemore", role: "Michael Cheritto" },
      { actor: "Diane Venora", role: "Justine Hanna" },
      { actor: "Amy Brenneman", role: "Eady" },
      { actor: "Ashley Judd", role: "Charlene Shiherlis" },
      { actor: "Mykelti Williamson", role: "Sgt. Bobby Drucker" },
      { actor: "Wes Studi", role: "Det. Sammy Casals" },
      { actor: "Ted Levine", role: "Det. Mike Bosko" },
      { actor: "Dennis Haysbert", role: "Don Breedan" },
      { actor: "William Fichtner", role: "Roger Van Zant" },
      { actor: "Natalie Portman", role: "Lauren Gustafson" },
      { actor: "Tom Noonan", role: "Kelso" },
      { actor: "Niki Haris", role: "Marcia Drucker" },
      { actor: "Kevin Gage", role: "Waingro" },
      { actor: "Hank Azaria", role: "Alan Marciano" },
      { actor: "Danny Trejo", role: "Gilbert Trejo" },
      { actor: "Susan Traylor", role: "Elaine Cheritto" },
      { actor: "Kim Staunton", role: "Lillian" },
      { actor: "Henry Rollins", role: "Hugh Benny" },
      { actor: "Jerry Trimble", role: "Det. Danny Schwartz" },
      { actor: "Tone Loc", role: "Richard Torena" },
      { actor: "Ricky Harris", role: "Albert Torena" },
      { actor: "Ray Buktenica", role: "Timmons" },
      { actor: "Jeremy Piven", role: "Dr. Bob" },
      { actor: "Xander Berkeley", role: "Ralph" },
      { actor: "Martin Ferrero", role: "Hardware salesman" },
      { actor: "Farrah Forke", role: "Claudia" },
      { actor: "Steven Ford", role: "Officer Bruce" },
      { actor: "Paul Herman", role: "Sgt. Heinz" },
      { actor: "Brian Libby", role: "Captain Jackson" },
      { actor: "Dan Martin", role: "Det. Harry Dieter" },
      { actor: "Bud Cort", role: "Solenko (uncredited)" },
    ],
    source: "https://en.wikipedia.org/wiki/Heat_(1995_film)",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Incredible heist sequences." },
      { by: "bob@example.com", rating: 4, text: "Great cast, a bit long." },
      { by: "carol@example.com", rating: 1, text: "Boring." },
      { by: "dave@example.com", rating: 5, text: "The downtown shootout is the best gunfight ever filmed. The sound alone is terrifying." },
      { by: "erin@example.com", rating: 4, text: "Pacino and De Niro finally sharing a table is worth the ticket. Almost three hours, though, and you feel it." },
      { by: "frank@example.com", rating: 3, text: "Superb action, but the subplots about the detectives' families slow everything down." },
    ],
  },
  {
    title: "Interstellar",
    year: 2014,
    director: "Christopher Nolan",
    genre: "Sci-Fi",
    description:
      "In a near future where blight is killing the world's crops and dust storms bury the farms, former NASA pilot Cooper is living as a farmer with his two children. A strange pattern in the dust leads him to a secret NASA base and a desperate mission: fly through a wormhole near Saturn to find a new home for humanity among distant worlds. Every hour spent near a black hole costs years back on Earth, so each choice the crew makes is measured against the life Cooper is missing at home. An epic space adventure built around a father's promise to his daughter.",
    plot: `Late in the twenty-first century, crop blights and dust storms are starving humanity. Cooper, a widowed former NASA pilot turned farmer, lives with his father-in-law and his children, Tom and Murph. A strange pattern of dust in Murph's bedroom turns out to be coordinates, and they lead to a hidden NASA base run by Professor Brand. A wormhole has appeared near Saturn, opening a route to a distant system where earlier volunteers found three possibly habitable planets. Cooper agrees to pilot the ship Endurance, breaking Murph's heart, and leaves her his watch with a promise to return.

With Brand's daughter Amelia, two other scientists and the robots TARS and CASE, Cooper crosses the wormhole. Their first stop, a water world close to the black hole Gargantua, costs them a crew member and twenty-three years of Earth time in what feels like an hour. Back aboard, Cooper watches years of video messages as his children grow up, and learns that Professor Brand has died after admitting he never expected to bring the people of Earth to safety.

The next planet belongs to Dr. Mann, who faked his promising data to be rescued. He tries to kill Cooper and wrecks part of the Endurance in a failed docking. Short on fuel, Cooper slingshots the ship around Gargantua and detaches his own craft so Amelia can reach the last planet. Inside the black hole he finds himself in a tesseract built by future humans, looking into Murph's bedroom across time. Realizing he was her "ghost", he encodes quantum data into the hands of her watch. The adult Murph uses it to solve gravity and save humanity. Cooper wakes on a space station decades later, says goodbye to his elderly daughter, and sets off to find Amelia.`,
    cast: [
      { actor: "Matthew McConaughey", role: "Joseph \"Coop\" Cooper" },
      { actor: "Anne Hathaway", role: "Dr. Amelia Brand" },
      { actor: "Jessica Chastain", role: "Murphy \"Murph\" Cooper" },
      { actor: "Ellen Burstyn", role: "Elderly Murph" },
      { actor: "Mackenzie Foy", role: "Young Murph" },
      { actor: "John Lithgow", role: "Donald" },
      { actor: "Michael Caine", role: "Professor John Brand" },
      { actor: "Casey Affleck", role: "Tom Cooper" },
      { actor: "Timothée Chalamet", role: "Young Tom" },
      { actor: "Wes Bentley", role: "Doyle" },
      { actor: "Bill Irwin", role: "TARS (voice) / CASE (puppetry)" },
      { actor: "Topher Grace", role: "Getty" },
      { actor: "David Gyasi", role: "Professor Romilly" },
      { actor: "Matt Damon", role: "Dr. Mann" },
      { actor: "Josh Stewart", role: "CASE (voice)" },
      { actor: "Leah Cairns", role: "Lois" },
      { actor: "Liam Dickinson", role: "Coop" },
      { actor: "David Oyelowo", role: "School principal" },
      { actor: "Collette Wolfe", role: "Ms. Hanley" },
      { actor: "Francis X. McCarthy", role: "Boots" },
      { actor: "William Devane", role: "Williams" },
      { actor: "Elyes Gabel", role: "Cooper Station administrator" },
      { actor: "Jeff Hephner", role: "Cooper Station doctor" },
    ],
    source: "https://en.wikipedia.org/wiki/Interstellar_(film)",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "The docking scene and the organ score gave me chills. A huge, emotional space story about a father and his daughter." },
      { by: "bob@example.com", rating: 4, text: "Ambitious and beautiful. The science gets heavy and some dialogue is clunky, but the time-dilation planet is unforgettable." },
      { by: "carol@example.com", rating: 3, text: "Stunning visuals, but the ending inside the black hole lost me completely." },
      { by: "frank@example.com", rating: 5, text: "I have rewatched the scene where Cooper catches up on 23 years of messages three times. Devastating." },
    ],
  },
  {
    title: "The Matrix",
    year: 1999,
    director: "The Wachowskis",
    genre: "Sci-Fi",
    description:
      "By day Thomas Anderson writes software; by night he is the hacker Neo, haunted by the feeling that something about the world is wrong. The mysterious Morpheus offers him the truth, and Neo learns that the everyday world is a computer simulation built by machines to keep humanity asleep while their bodies are harvested for energy. Freed and trained by a small band of rebels, he begins to bend the rules of the simulation, while relentless programs called Agents hunt him down. A landmark action film that mixes martial arts, cyberpunk and philosophy.",
    plot: `Thomas Anderson is an office programmer by day and the hacker "Neo" by night, haunted by the question of what the Matrix is. The hacker Trinity puts him in touch with the legendary Morpheus, just as mysterious Agents led by Agent Smith start hunting him. Morpheus offers Neo a choice between a blue pill that will return him to his ordinary life and a red pill that will show him the truth. Neo takes the red pill and wakes up in a pod of liquid, one of countless humans wired to machines.

Rescued aboard the hovercraft Nebuchadnezzar, Neo learns that it is roughly two centuries later than he believed. After a war with artificial intelligence, machines farm humans for energy and keep their minds pacified inside the Matrix, a simulation of the late twentieth century. The last free humans live in the underground city of Zion. Morpheus believes Neo is "the One", the prophesied liberator, and trains him to bend the simulation's rules. The Oracle, however, hints that Neo is not the One and that he will soon have to choose between his own life and Morpheus's.

Cypher, a crew member tired of the hard real world, betrays them to the Agents in exchange for being reinserted into the Matrix. Several of the crew die and Morpheus is captured so that Smith can extract the codes to Zion. Neo and Trinity storm the building and free him. Cornered by Smith, Neo is shot dead, but Trinity confesses her love, and Neo returns to life able to see the Matrix as code. He destroys Smith easily, escapes just before the machines' Sentinels break into the ship, and promises the machines that he will show humanity a world without limits.`,
    cast: [
      { actor: "Keanu Reeves", role: "Neo" },
      { actor: "Laurence Fishburne", role: "Morpheus" },
      { actor: "Carrie-Anne Moss", role: "Trinity" },
      { actor: "Hugo Weaving", role: "Agent Smith" },
      { actor: "Gloria Foster", role: "The Oracle" },
      { actor: "Joe Pantoliano", role: "Cypher" },
      { actor: "Marcus Chong", role: "Tank" },
      { actor: "Paul Goddard", role: "Agent Brown" },
      { actor: "Robert Taylor", role: "Agent Jones" },
      { actor: "Julian Arahanga", role: "Apoc" },
      { actor: "Matt Doran", role: "Mouse" },
      { actor: "Belinda McClory", role: "Switch" },
      { actor: "Anthony Ray Parker", role: "Dozer" },
      { actor: "Rowan Witt", role: "Spoon Boy" },
      { actor: "Ada Nicodemou", role: "DuJour" },
    ],
    source: "https://en.wikipedia.org/wiki/The_Matrix",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Still the coolest action movie ever made. Bullet time looks fresh even today." },
      { by: "bob@example.com", rating: 5, text: "The red pill scene is iconic, and the ideas about simulated reality hold up incredibly well." },
      { by: "carol@example.com", rating: 4, text: "Great fights and a clever premise, although the middle has a lot of explaining." },
      { by: "dave@example.com", rating: 3, text: "Fun, but some of the late-90s computer stuff feels dated now." },
      { by: "erin@example.com", rating: 4, text: "The opening rooftop chase hooks you instantly. The lobby shootout is pure style." },
    ],
  },
  {
    title: "The Godfather",
    year: 1972,
    director: "Francis Ford Coppola",
    genre: "Crime",
    description:
      "In postwar New York, the aging Don Vito Corleone rules one of the most powerful Mafia families, granting favors and demanding loyalty in return. When he refuses to back a rival's narcotics business, an assassination attempt plunges the family into a gang war. His youngest son Michael, a decorated war hero who wanted nothing to do with the family business, is slowly drawn in and transformed into a ruthless leader. A sweeping family saga about power, loyalty and the price of inheriting an empire.",
    plot: `In the mid-1940s, Vito Corleone heads one of New York's five mafia families together with his hot-headed eldest son Sonny and his adopted son and lawyer, Tom Hagen. His youngest son, Michael, a decorated war veteran, attends his sister Connie's wedding with his girlfriend Kay and insists he wants nothing to do with the family's business. On the wedding day Vito grants favors. One of them is persuading a stubborn Hollywood producer to give a part to the singer Johnny Fontane, which the producer agrees to only after waking up next to the severed head of his prized racehorse.

Vito refuses to back the drug dealer Sollozzo, who is supported by the rival Tattaglia family, and is gunned down in the street. He survives, and Sonny takes control and goes to war. Visiting the hospital, Michael realizes the guards have been removed for a second attempt on his father's life. He saves Vito and has his jaw broken by a corrupt police captain, McCluskey. Michael then volunteers to kill Sollozzo and McCluskey himself at a restaurant meeting. He does, and hides in Sicily, where he marries a local woman named Apollonia.

The war between the families claims Sonny, ambushed at a highway toll booth after a trap set through Connie's abusive husband, Carlo, and Apollonia is killed by a car bomb meant for Michael. Vito makes peace and brings Michael home. Michael marries Kay and slowly takes over, promising to make the family legitimate. After Vito dies, Michael has his rivals and the traitor Tessio killed in a single coordinated purge while he stands at his nephew's christening, then has Carlo executed. Michael lies to Kay about Carlo's murder, and she watches the door close as his captains pay their respects to the new Don Corleone.`,
    cast: [
      { actor: "Marlon Brando", role: "Vito Corleone" },
      { actor: "Al Pacino", role: "Michael Corleone" },
      { actor: "James Caan", role: "Sonny Corleone" },
      { actor: "Richard Castellano", role: "Peter Clemenza" },
      { actor: "Robert Duvall", role: "Tom Hagen" },
      { actor: "Sterling Hayden", role: "Captain McCluskey" },
      { actor: "John Marley", role: "Jack Woltz" },
      { actor: "Richard Conte", role: "Emilio Barzini" },
      { actor: "Al Lettieri", role: "Virgil Sollozzo" },
      { actor: "Diane Keaton", role: "Kay Adams" },
      { actor: "Abe Vigoda", role: "Salvatore Tessio" },
      { actor: "Talia Shire", role: "Connie Corleone" },
      { actor: "Gianni Russo", role: "Carlo Rizzi" },
      { actor: "John Cazale", role: "Fredo Corleone" },
      { actor: "Rudy Bond", role: "Carmine Cuneo" },
      { actor: "Don Costello", role: "Victor Stracci" },
      { actor: "Al Martino", role: "Johnny Fontane" },
      { actor: "Morgana King", role: "Carmela Corleone" },
      { actor: "Lenny Montana", role: "Luca Brasi" },
      { actor: "Johnny Martino", role: "Paulie Gatto" },
      { actor: "Salvatore Corsitto", role: "Amerigo Bonasera" },
      { actor: "Richard Bright", role: "Al Neri" },
      { actor: "Alex Rocco", role: "Moe Greene" },
      { actor: "Tony Giorgio", role: "Bruno Tattaglia" },
      { actor: "Vito Scotti", role: "Nazorine" },
      { actor: "Tere Livrano", role: "Theresa Hagen" },
      { actor: "Victor Rendina", role: "Philip Tattaglia" },
      { actor: "Jeannie Linero", role: "Lucy Mancini" },
      { actor: "Julie Gregg", role: "Sandra Corleone" },
      { actor: "Ardell Sheridan", role: "Mrs. Clemenza" },
      { actor: "Simonetta Stefanelli", role: "Apollonia Vitelli-Corleone" },
      { actor: "Angelo Infanti", role: "Fabrizio" },
      { actor: "Franco Citti", role: "Calò" },
      { actor: "Corrado Gaipa", role: "Don Tommasino" },
      { actor: "Saro Urzì", role: "Signor Vitelli" },
      { actor: "Tom Rosqui", role: "Rocco Lampone (uncredited)" },
      { actor: "Joe Spinell", role: "Willi Cicci (uncredited)" },
      { actor: "Sofia Coppola", role: "Baby Michael Rizzi (uncredited)" },
    ],
    source: "https://en.wikipedia.org/wiki/The_Godfather",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "A masterpiece. Watching Michael change from war hero to cold-blooded don is chilling." },
      { by: "bob@example.com", rating: 4, text: "Brando and Pacino are incredible, but the pacing is slow and the Sicily section drags." },
      { by: "dave@example.com", rating: 5, text: "The christening intercut with the killings is the best piece of editing I have ever seen." },
      { by: "erin@example.com", rating: 4, text: "Beautifully shot and acted. Not my favorite genre, but I understand why everyone calls it a classic." },
      { by: "frank@example.com", rating: 2, text: "Too long and too slow for me. I admired the acting but was bored for much of it." },
    ],
  },
  {
    title: "Pulp Fiction",
    year: 1994,
    director: "Quentin Tarantino",
    genre: "Crime",
    description:
      "Two philosophical hitmen, a boxer who refuses to throw a fight, a gangster's restless wife and a pair of small-time robbers cross paths across a few chaotic days in Los Angeles. The stories are told out of order, so a scene that looks like an ending can turn out to be a beginning, and minor characters in one story become the heroes of the next. Sharp, funny, profane dialogue sits side by side with sudden bursts of violence. The film that made its director a household name and changed independent cinema in the 1990s.",
    plot: `The film tells several connected stories out of chronological order. Hitmen Jules Winnfield and Vincent Vega collect a mysterious glowing briefcase for their boss, Marsellus Wallace, from men who tried to cheat him. Jules recites a fiery Bible passage before they open fire, and a hidden gunman then shoots at them from close range and misses every time. Jules takes this as a miracle. Moments later Vincent accidentally shoots an informant in their car, and the cleaner Winston Wolf has to help them hide the mess at the home of Jules's friend Jimmie.

In another story Vincent is told to take Marsellus's wife, Mia, out for an evening. They win a twist contest at a 1950s-themed restaurant, but back at her house Mia mistakes Vincent's heroin for cocaine and overdoses. Vincent races her to his dealer, Lance, and saves her with a shot of adrenaline to the heart. They agree never to tell Marsellus.

The boxer Butch Coolidge was paid by Marsellus to throw a fight but wins it instead and plans to skip town with his girlfriend, Fabienne. He risks everything to recover his father's gold watch, a family heirloom with a strange history, from his apartment, where he kills Vincent. He then runs into Marsellus in the street, and a chase ends with both men captured by two sadists in a pawnshop basement. Butch escapes but goes back to save Marsellus, who calls off the debt on condition that Butch leaves Los Angeles for good. The film returns to a diner where two small-time robbers, Pumpkin and Honey Bunny, hold up the customers. Jules, now determined to quit the life, calmly talks them down and lets them leave with his own money.`,
    cast: [
      { actor: "John Travolta", role: "Vincent Vega" },
      { actor: "Samuel L. Jackson", role: "Jules Winnfield" },
      { actor: "Uma Thurman", role: "Mia Wallace" },
      { actor: "Bruce Willis", role: "Butch Coolidge" },
      { actor: "Harvey Keitel", role: "Winston Wolf" },
      { actor: "Tim Roth", role: "Ringo (\"Pumpkin\")" },
      { actor: "Amanda Plummer", role: "Yolanda (\"Honey Bunny\")" },
      { actor: "Maria de Medeiros", role: "Fabienne" },
      { actor: "Ving Rhames", role: "Marsellus Wallace" },
      { actor: "Eric Stoltz", role: "Lance" },
      { actor: "Rosanna Arquette", role: "Jody" },
      { actor: "Christopher Walken", role: "Captain Koons" },
      { actor: "Paul Calderón", role: "Paul" },
      { actor: "Bronagh Gallagher", role: "Trudi" },
      { actor: "Phil LaMarr", role: "Marvin" },
      { actor: "Quentin Tarantino", role: "Jimmie" },
      { actor: "Frank Whaley", role: "Brett" },
      { actor: "Burr Steers", role: "Roger" },
      { actor: "Angela Jones", role: "Esmarelda Villa Lobos" },
      { actor: "Duane Whitaker", role: "Maynard" },
      { actor: "Peter Greene", role: "Zed" },
      { actor: "Stephen Hibbert", role: "The Gimp" },
      { actor: "Steve Buscemi", role: "Buddy Holly waiter" },
      { actor: "Kathy Griffin", role: "Herself" },
      { actor: "Michael Gilden", role: "Phillip Morris Page" },
      { actor: "Joseph Pilato", role: "Dean Martin impersonator" },
      { actor: "Karen Maruyama", role: "Gawker #1" },
      { actor: "Julia Sweeney", role: "Raquel" },
      { actor: "Lawrence Bender", role: "Long Hair Yuppie-Scum" },
      { actor: "Alexis Arquette", role: "Man No. 4" },
      { actor: "Chandler Lindauer", role: "Young Butch" },
    ],
    source: "https://en.wikipedia.org/wiki/Pulp_Fiction",
    reviews: [
      { by: "alice@example.com", rating: 4, text: "The dialogue is so sharp. Opening and closing in the same diner is brilliant." },
      { by: "bob@example.com", rating: 5, text: "The out-of-order structure makes you want to watch it twice, and it gets better each time." },
      { by: "carol@example.com", rating: 2, text: "Some great scenes, but the violence felt gratuitous and I didn't care about anyone." },
      { by: "dave@example.com", rating: 5, text: "The twist contest and the adrenaline shot are legendary scenes. Pure cinema." },
      { by: "frank@example.com", rating: 3, text: "Cool and quotable, but the pawnshop section is hard to watch." },
    ],
  },
  {
    title: "The Dark Knight",
    year: 2008,
    director: "Christopher Nolan",
    genre: "Action",
    description:
      "Batman, Lieutenant Gordon and the new district attorney Harvey Dent are finally winning their war on Gotham's organized crime. Then a scarred, laughing criminal who calls himself the Joker offers the desperate mob a way out: kill the Batman. The Joker wants neither money nor power, only to prove that anyone can be pushed into chaos, and he sets out to corrupt the city's brightest hero. A dark, tense crime epic about heroism, sacrifice and the line a hero must not cross.",
    plot: `A bank robbery in which the robbers kill one another off introduces the Joker, a criminal with no apparent motive beyond chaos. Batman, Lieutenant James Gordon and the idealistic new district attorney Harvey Dent are close to crushing Gotham's mafia, and Bruce Wayne hopes Dent can become the city's public hero so that he can give up being Batman and be with Rachel Dawes, now Dent's girlfriend. The desperate mob bosses accept the Joker's offer to kill Batman in exchange for half of their money.

Batman captures the mob's accountant in Hong Kong, and his testimony puts the bosses on trial. The Joker answers with a campaign of murders against officials and promises it will go on until Batman reveals who he is. Dent falsely claims to be Batman in order to draw the Joker out, and the Joker is captured. In custody, however, he reveals that Dent and Rachel are being held in two buildings rigged with bombs. Batman races to Rachel's address, only to find Dent there instead. Rachel dies, and half of Dent's face is horribly burned.

The Joker escapes, burns the mob's fortune, and visits the grieving Dent in hospital, pushing him to become "Two-Face", a killer who decides his victims' fates with a coin toss. The Joker then rigs two ferries, one carrying civilians and one carrying prisoners, so that each holds the trigger for the other's bomb. Neither group presses it. Batman stops the Joker but refuses to kill him. Dent takes Gordon's family hostage, and Batman saves Gordon's son as Dent falls to his death. To protect the hope Dent stood for, Batman takes the blame for Dent's crimes and becomes a fugitive hunted by the police.`,
    cast: [
      { actor: "Christian Bale", role: "Bruce Wayne / Batman" },
      { actor: "Michael Caine", role: "Alfred Pennyworth" },
      { actor: "Heath Ledger", role: "The Joker" },
      { actor: "Gary Oldman", role: "James Gordon" },
      { actor: "Aaron Eckhart", role: "Harvey Dent / Two-Face" },
      { actor: "Maggie Gyllenhaal", role: "Rachel Dawes" },
      { actor: "Morgan Freeman", role: "Lucius Fox" },
      { actor: "Eric Roberts", role: "Sal Maroni" },
      { actor: "Michael Jai White", role: "Gambol" },
      { actor: "Ritchie Coster", role: "The Chechen" },
      { actor: "Chin Han", role: "Lau" },
      { actor: "Colin McFarlane", role: "Commissioner Gillian B. Loeb" },
      { actor: "Keith Szarabajka", role: "Det. Gerard Stephens" },
      { actor: "Ron Dean", role: "Det. Wuertz" },
      { actor: "Monique Gabriela Curnen", role: "Det. Anna Ramirez" },
      { actor: "Philip Bulcock", role: "Murphy" },
      { actor: "Joshua Harto", role: "Coleman Reese" },
      { actor: "Anthony Michael Hall", role: "Mike Engel" },
      { actor: "Néstor Carbonell", role: "Mayor Anthony Garcia" },
      { actor: "William Fichtner", role: "Bank manager" },
      { actor: "Nydia Rodriguez Terracina", role: "Judge Surrillo" },
      { actor: "Tom \"Tiny\" Lister Jr.", role: "Prisoner on ferry" },
      { actor: "Beatrice Rosen", role: "Natascha" },
      { actor: "David Dastmalchian", role: "Thomas Schiff" },
      { actor: "Melinda McGraw", role: "Barbara Gordon" },
      { actor: "Nathan Gamble", role: "James Gordon Jr." },
      { actor: "Hannah Gunn", role: "Gordon's daughter" },
      { actor: "Cillian Murphy", role: "Jonathan Crane / Scarecrow" },
      { actor: "Matt Skiba", role: "Hostage" },
      { actor: "Patrick Leahy", role: "Party guest" },
    ],
    source: "https://en.wikipedia.org/wiki/The_Dark_Knight",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Heath Ledger's Joker is terrifying and mesmerizing. The best superhero movie by far." },
      { by: "bob@example.com", rating: 5, text: "It plays like a crime epic that happens to have Batman in it. The ferry standoff is brilliant." },
      { by: "carol@example.com", rating: 4, text: "Great villain and tense set pieces, but Batman's growly voice gets silly." },
      { by: "erin@example.com", rating: 4, text: "The truck flip is amazing. The last act with Two-Face feels a bit rushed." },
    ],
  },
  {
    title: "Spirited Away",
    year: 2001,
    director: "Hayao Miyazaki",
    genre: "Animation",
    description:
      "Ten-year-old Chihiro is sulking about moving to a new town when her family wanders into an abandoned theme park that turns out to be a resort for spirits and gods. Her parents are turned into pigs, and to save them Chihiro must take a job in a huge bathhouse run by the greedy witch Yubaba, who steals her name. With help from the mysterious boy Haku and a few unlikely friends, she slowly finds courage and kindness in a world full of strange and wonderful creatures. A hand-drawn animated fairy tale and one of the most celebrated animated films ever made.",
    plot: `Ten-year-old Chihiro is moving to a new town with her parents when they take a wrong turn and walk through a tunnel into what seems to be an abandoned theme park. Her parents gorge themselves on food at an empty stall. As night falls, spirits appear, her parents turn into pigs, and the way back is flooded. A mysterious boy named Haku helps her and tells her she must get a job at the great bathhouse for spirits or she will vanish.

The bathhouse's owner, the witch Yubaba, grudgingly hires her but takes her name, calling her Sen, because whoever forgets their real name can never leave. With help from the many-armed boiler man Kamaji and the older worker Lin, Chihiro starts at the bottom. She impresses everyone by cleaning a guest everyone took for a stinking spirit, who is in fact a polluted river god and rewards her with a magic dumpling. She also lets in a lonely masked spirit, No-Face, who wins the staff over with gold and then starts swallowing them.

Chihiro finds Haku, in the form of a white dragon, badly wounded for stealing a magic seal from Yubaba's twin sister, Zeniba. She uses part of the dumpling to save him and the rest to calm No-Face. Then she travels by train across a flooded landscape to return the seal and apologize to Zeniba, bringing No-Face and Yubaba's spoiled baby, who has been turned into a mouse. Flying back on Haku's back, Chihiro remembers falling into a river as a small child and realizes he is the spirit of that river. Saying his true name frees him. Yubaba sets a final test: pick out her parents from a pen of pigs. Chihiro correctly says that none of them are her parents, and she returns through the tunnel with her parents, who remember nothing.`,
    cast: [
      { actor: "Rumi Hiiragi", role: "Chihiro Ogino / Sen" },
      { actor: "Miyu Irino", role: "Haku" },
      { actor: "Mari Natsuki", role: "Yubaba / Zeniba" },
      { actor: "Yoomi Tamai", role: "Lin" },
      { actor: "Bunta Sugawara", role: "Kamaji" },
      { actor: "Ryunosuke Kamiki", role: "Boh" },
      { actor: "Takehiko Ono", role: "Aniyaku" },
      { actor: "Takashi Naitō", role: "Akio Ogino" },
      { actor: "Yasuko Sawaguchi", role: "Yūko Ogino" },
      { actor: "Akio Nakamura", role: "No-Face" },
      { actor: "Tatsuya Gashūin", role: "Aogaeru" },
      { actor: "Tsunehiko Kamijō", role: "Chichiyaku" },
      { actor: "Yō Ōizumi", role: "Bandai-gaeru" },
      { actor: "Koba Hayashi", role: "River Spirit" },
      { actor: "Ken Yasuda", role: "Radish Spirit" },
      { actor: "Daveigh Chase", role: "Chihiro (English dub)" },
      { actor: "Jason Marsden", role: "Haku (English dub)" },
      { actor: "Suzanne Pleshette", role: "Yubaba / Zeniba (English dub)" },
      { actor: "Susan Egan", role: "Lin (English dub)" },
      { actor: "David Ogden Stiers", role: "Kamaji (English dub)" },
      { actor: "Tara Strong", role: "Boh (English dub)" },
      { actor: "John Ratzenberger", role: "Aniyaku (English dub)" },
      { actor: "Michael Chiklis", role: "Akio Ogino (English dub)" },
      { actor: "Lauren Holly", role: "Yūko Ogino (English dub)" },
      { actor: "Bob Bergen", role: "No-Face / Aogaeru (English dub)" },
      { actor: "Paul Eiding", role: "Chichiyaku (English dub)" },
      { actor: "Rodger Bumpass", role: "Bandai-gaeru (English dub)" },
      { actor: "Jim Ward", role: "River Spirit (English dub)" },
      { actor: "Jack Angel", role: "Radish Spirit (English dub)" },
    ],
    source: "https://en.wikipedia.org/wiki/Spirited_Away",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Pure magic. Every frame of the bathhouse is full of detail and strange, lovable spirits." },
      { by: "bob@example.com", rating: 4, text: "Beautiful and imaginative, though the story wanders and some parts are confusing." },
      { by: "carol@example.com", rating: 5, text: "The quiet train ride across the flooded plain is one of the most peaceful scenes in any film." },
      { by: "dave@example.com", rating: 4, text: "No-Face is creepy and sad at the same time. My kids loved it and so did I." },
      { by: "frank@example.com", rating: 5, text: "Chihiro grows so much without the film ever making a speech about it. A masterpiece." },
    ],
  },
  {
    title: "Parasite",
    year: 2019,
    director: "Bong Joon Ho",
    genre: "Thriller",
    description:
      "The Kim family lives in a cramped semi-basement apartment, folding pizza boxes for cash. When the son lands a job tutoring the daughter of the wealthy Park family, the Kims see an opportunity, and one by one they con their way into the Parks' elegant modern house as an art therapist, a driver and a housekeeper, each pretending not to know the others. Their scheme works perfectly until a rainy night reveals that the house holds a secret of its own. A darkly funny thriller that turns into a sharp story about class and inequality.",
    plot: `The Kim family (father Ki-taek, mother Chung-sook, son Ki-woo and daughter Ki-jung) scrapes by in a cramped semi-basement apartment in Seoul. A friend gives Ki-woo a decorative "scholar's rock" said to bring wealth, and passes on his job tutoring Da-hye, the teenage daughter of the rich Park family. With a forged university certificate, Ki-woo is hired at once by the trusting Mrs. Park.

One by one, the Kims maneuver the rest of the family into the house under false identities. Ki-jung becomes "Jessica", an art therapist for the young son, Da-song. A staged scandal gets the chauffeur fired so that Ki-taek can replace him, and by exploiting a peach allergy the family convinces Mrs. Park that the longtime housekeeper, Moon-gwang, has tuberculosis, and Chung-sook takes her place.

While the Parks are away camping, the Kims enjoy the house until Moon-gwang turns up in the rain. She reveals a secret bunker under the house where her husband, Geun-sae, has hidden from loan sharks for years. In the struggle that follows, both families' secrets come out. When the Parks return early, the Kims barely escape, and their own flat floods with sewage in the storm. The next day, at Da-song's birthday party, a crazed Geun-sae comes out of the bunker, badly injures Ki-woo, and fatally stabs Ki-jung. In the chaos Ki-taek, humiliated by Mr. Park's disgust at his smell, kills him and disappears. Ki-woo later discovers that his father is hiding in the bunker and signaling in Morse code. He writes a letter promising to earn enough money one day to buy the house and set him free.`,
    cast: [
      { actor: "Song Kang-ho", role: "Kim Ki-taek" },
      { actor: "Lee Sun-kyun", role: "Park Dong-ik" },
      { actor: "Cho Yeo-jeong", role: "Choi Yeon-gyo" },
      { actor: "Choi Woo-shik", role: "Kim Ki-woo (\"Kevin\")" },
      { actor: "Park So-dam", role: "Kim Ki-jung (\"Jessica\")" },
      { actor: "Jang Hye-jin", role: "Chung-sook" },
      { actor: "Lee Jung-eun", role: "Gook Moon-gwang" },
      { actor: "Park Myung-hoon", role: "Oh Geun-sae" },
      { actor: "Jung Ji-so", role: "Park Da-hye" },
      { actor: "Jung Hyeon-jun", role: "Park Da-song" },
      { actor: "Park Keun-rok", role: "Yoon" },
      { actor: "Park Seo-joon", role: "Min-hyuk" },
      { actor: "Jung Yi-seo", role: "Pizza parlour owner" },
    ],
    source: "https://en.wikipedia.org/wiki/Parasite_(2019_film)",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "It starts as a funny con-artist comedy and turns into something devastating. I couldn't look away." },
      { by: "bob@example.com", rating: 5, text: "The flood sequence says more about class than a whole lecture. Perfectly constructed." },
      { by: "carol@example.com", rating: 4, text: "Brilliant, but the violent turn at the birthday party was shocking." },
      { by: "dave@example.com", rating: 4, text: "Every detail in that house matters. The reveal in the basement made the whole theater gasp." },
      { by: "erin@example.com", rating: 3, text: "Clever and well acted, though I found the ending bleak and a little overlong." },
    ],
  },
  {
    title: "The Shawshank Redemption",
    year: 1994,
    director: "Frank Darabont",
    genre: "Drama",
    description:
      "In 1947 the quiet banker Andy Dufresne is sentenced to two life terms for murdering his wife and her lover, a crime he insists he did not commit. Inside Shawshank State Penitentiary he befriends Red, the prisoner who can get you anything, and slowly earns a place among the inmates and even the guards by putting his financial skills to work. As the years pass, the corrupt warden exploits him, but Andy never lets go of hope. A patient, warm drama about friendship and endurance with one of cinema's most satisfying endings.",
    plot: `In 1947 the quiet banker Andy Dufresne is given two life sentences at Shawshank State Prison for murdering his wife and her lover, a crime he insists he did not commit. He befriends Red, a long-serving inmate who can smuggle in almost anything, and asks him for a small rock hammer and, later, a large poster of Rita Hayworth. His first years are brutal, marked by repeated attacks from a gang of inmates.

Andy's skill with money changes his place in the prison. After he helps a guard captain with a tax problem, the guards protect him, and the corrupt warden, Samuel Norton, puts him to work in the library while using him to do the staff's taxes and, eventually, to launder the warden's kickbacks through a fictitious identity. Andy writes letters for years until the state funds a real library, and once locks himself in an office to play an opera over the prison speakers, an act that costs him time in solitary. His friend Brooks, released after fifty years, cannot cope with the outside world and takes his own life.

In 1965 a young inmate named Tommy reveals that a man he served time with confessed to the murders Andy was convicted of. Norton, unwilling to lose his accountant, throws Andy into solitary and has Tommy killed. Andy tells Red about his dream of a hotel in Zihuatanejo, Mexico. The next morning his cell is empty. For nineteen years he had been digging a tunnel behind his posters, and he crawled out through a sewer pipe carrying the warden's ledger. He withdraws the laundered money and exposes the corruption, and Norton shoots himself. Paroled at last, Red follows Andy's instructions to a field near Buxton, finds a letter and money, breaks his parole, and joins his friend on a Mexican beach.`,
    cast: [
      { actor: "Tim Robbins", role: "Andy Dufresne" },
      { actor: "Morgan Freeman", role: "Ellis Boyd \"Red\" Redding" },
      { actor: "Bob Gunton", role: "Warden Samuel Norton" },
      { actor: "William Sadler", role: "Heywood" },
      { actor: "Clancy Brown", role: "Captain Byron Hadley" },
      { actor: "Gil Bellows", role: "Tommy Williams" },
      { actor: "James Whitmore", role: "Brooks Hatlen" },
      { actor: "Mark Rolston", role: "Bogs Diamond" },
      { actor: "Jeffrey DeMunn", role: "1946 District Attorney" },
      { actor: "Larry Brandenburg", role: "Skeet" },
      { actor: "Neil Giuntoli", role: "Jigger" },
      { actor: "Brian Libby", role: "Floyd" },
      { actor: "David Proval", role: "Snooze" },
      { actor: "Joseph Ragno", role: "Ernie" },
      { actor: "Jude Ciccolella", role: "Guard Mert" },
      { actor: "Paul McCrane", role: "Guard Trout" },
      { actor: "Renee Blaine", role: "Andy's wife" },
      { actor: "Scott Mann", role: "Glenn Quentin" },
      { actor: "Alfonso Freeman", role: "Fresh Fish Con" },
      { actor: "Frank Medrano", role: "Fat Ass" },
      { actor: "Bill Bolender", role: "Elmo Blatch" },
      { actor: "Ned Bellamy", role: "Guard Youngblood" },
      { actor: "Don McManus", role: "Guard Wiley" },
      { actor: "Dion Anderson", role: "Head Bull Haig" },
      { actor: "James Kisicki", role: "Bank manager" },
      { actor: "Claire Slemmer", role: "Bank teller" },
    ],
    source: "https://en.wikipedia.org/wiki/The_Shawshank_Redemption",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "The most hopeful film I know. The ending on the beach gets me every time." },
      { by: "bob@example.com", rating: 5, text: "The narration is perfect. It is a story about friendship as much as about prison." },
      { by: "carol@example.com", rating: 4, text: "Moving and beautifully told, though the warden is a bit of a cartoon villain." },
      { by: "dave@example.com", rating: 5, text: "The opera playing over the prison yard gives me goosebumps." },
      { by: "frank@example.com", rating: 4, text: "Slow start, but the escape reveal is one of the most satisfying twists ever." },
    ],
  },
  {
    title: "Back to the Future",
    year: 1985,
    director: "Robert Zemeckis",
    genre: "Sci-Fi",
    description:
      "Teenager Marty McFly is accidentally sent from 1985 to 1955 in a time machine built from a DeLorean by his eccentric friend, the scientist Doc Brown. He has no fuel to get home, and worse, he interrupts the moment his teenage parents were supposed to fall in love, so his own existence starts to fade. With the help of the younger Doc, Marty has one week to bring his parents together and catch a lightning strike that can power the trip back. A fast, funny adventure that is a classic of time-travel storytelling.",
    plot: `In 1985, Marty McFly is a teenager with musical ambitions and a discouraging family: his father, George, is a pushover bullied by his boss, Biff Tannen, and his mother, Lorraine, is unhappy. His friend, the eccentric scientist Doc Brown, shows him a time machine he has built from a DeLorean, powered by plutonium stolen from terrorists. When the terrorists arrive and shoot Doc, Marty escapes in the car, hits 88 miles per hour, and lands in 1955.

Stranded without plutonium, Marty meets his teenage father, already Biff's favorite victim, and accidentally takes George's place in the moment his parents were supposed to meet. Now the young Lorraine has a crush on Marty, and in a family photo his brother and sister begin to fade. Marty finds the younger Doc, who works out that the only way to generate the enormous power needed is a bolt of lightning, and Marty happens to know exactly when lightning will strike the town clock tower.

Marty's plan is for George to rescue Lorraine from Marty's staged advances at the school dance. It goes wrong when Biff turns up instead, but George finds his courage, knocks Biff out, and wins Lorraine's heart. Marty fills in for an injured guitarist so the couple can have their first kiss on the dance floor. Doc tears up the letter Marty wrote warning him about his death, then risks his life to connect the cable as the lightning strikes and sends Marty back to 1985. Doc turns out to have read the letter after all and survives the shooting thanks to a bulletproof vest. Marty wakes up in a changed present: his parents are confident and successful, and Biff now works for them. Then Doc reappears from the future, urgently asking Marty to come with him because of trouble with his children.`,
    cast: [
      { actor: "Michael J. Fox", role: "Marty McFly" },
      { actor: "Christopher Lloyd", role: "Dr. Emmett \"Doc\" Brown" },
      { actor: "Lea Thompson", role: "Lorraine Baines McFly" },
      { actor: "Crispin Glover", role: "George McFly" },
      { actor: "Thomas F. Wilson", role: "Biff Tannen" },
      { actor: "Claudia Wells", role: "Jennifer Parker" },
      { actor: "Marc McClure", role: "Dave McFly" },
      { actor: "Wendie Jo Sperber", role: "Linda McFly" },
      { actor: "James Tolkan", role: "Mr. Strickland" },
      { actor: "Elsa Raven", role: "Clocktower Lady" },
      { actor: "Huey Lewis", role: "Battle of the Bands judge" },
      { actor: "Richard L. Duran", role: "Libyan terrorist" },
      { actor: "Jeff O'Haco", role: "Libyan terrorist" },
      { actor: "George DiCenzo", role: "Sam Baines" },
      { actor: "Frances Lee McCain", role: "Stella Baines" },
      { actor: "Jason Hervey", role: "Milton Baines" },
      { actor: "Jeffrey Jay Cohen", role: "Skinhead" },
      { actor: "Casey Siemaszko", role: "3-D" },
      { actor: "Billy Zane", role: "Match" },
      { actor: "Norman Alden", role: "Lou Caruthers" },
      { actor: "Donald Fullilove", role: "Goldie Wilson" },
      { actor: "Harry Waters Jr.", role: "Marvin Berry" },
      { actor: "Will Hare", role: "Pa Peabody" },
      { actor: "Courtney Gains", role: "Dixon" },
    ],
    source: "https://en.wikipedia.org/wiki/Back_to_the_Future",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Endlessly fun. Every setup in the first act pays off later, and the clock tower finale is perfect." },
      { by: "bob@example.com", rating: 4, text: "Marty and Doc are a great duo. A few 80s jokes haven't aged well." },
      { by: "carol@example.com", rating: 5, text: "The guitar solo at the dance is pure joy." },
      { by: "erin@example.com", rating: 4, text: "A clever time-travel plot that's easy to follow and genuinely exciting." },
      { by: "frank@example.com", rating: 3, text: "Entertaining, but the subplot with Marty's mom having a crush on him is just weird." },
    ],
  },
];

/** All seed movies: the core 12 plus the extended catalog (scripts/seed-catalog/). */
export const SEED_MOVIES: SeedMovie[] = [...CORE_MOVIES, ...CATALOG_MOVIES];

export interface SeedDiaryEntry {
  title: string;
  year: number;
  rating?: number;
  note?: string;
  daysAgo: number;
}

// Viewing diaries (watch history), by user. Dana likes clever, light sci-fi and comedies, and not
// horror or war movies.
export const SEED_DIARIES: Record<string, SeedDiaryEntry[]> = {
  "dana@example.com": [
    { title: "Knives Out", year: 2019, rating: 5, note: "Clever and funny, I kept guessing.", daysAgo: 4 },
    { title: "Inception", year: 2010, rating: 5, note: "Loved the idea, but it is a bit heavy for a weeknight.", daysAgo: 11 },
    { title: "The Exorcist", year: 1973, rating: 1, note: "Horror is really not for me.", daysAgo: 19 },
    { title: "The Grand Budapest Hotel", year: 2014, rating: 4, note: "Charming and quick.", daysAgo: 27 },
    { title: "Spider-Man: Into the Spider-Verse", year: 2018, rating: 5, note: "Funny, warm and beautiful to look at.", daysAgo: 40 },
    { title: "The Martian", year: 2015, rating: 4, note: "Smart, and it still jokes.", daysAgo: 55 },
    { title: "Groundhog Day", year: 1993, rating: 5, note: "I can watch time loops forever.", daysAgo: 70 },
    { title: "Saving Private Ryan", year: 1998, rating: 2, note: "Well made, but far too brutal for me.", daysAgo: 88 },
    { title: "Back to the Future", year: 1985, rating: 5, note: "Perfect fun.", daysAgo: 101 },
    { title: "The Shining", year: 1980, rating: 2, daysAgo: 120 },
    { title: "Interstellar", year: 2014, rating: 4, note: "Great, a little long.", daysAgo: 150 },
    { title: "The Matrix", year: 1999, daysAgo: 200 },
  ],
};
