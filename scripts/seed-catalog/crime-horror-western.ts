/** Extended seed catalog: crime, thrillers, horror and westerns. Plots contain spoilers. */
import { cast, reviews, wiki, type SeedMovie } from "./helpers";

export const CRIME_HORROR_WESTERN_MOVIES: SeedMovie[] = [
  {
    title: "The Silence of the Lambs",
    year: 1991,
    director: "Jonathan Demme",
    genre: "Thriller",
    description:
      "A young FBI trainee is sent to interview Hannibal Lecter, a brilliant psychiatrist and imprisoned cannibal, hoping he can help catch a serial killer who skins his victims. Lecter agrees to help, but only in exchange for pieces of her own painful past. A chilling psychological thriller built on two unforgettable performances.",
    plot: `Clarice Starling, a top FBI Academy trainee, is sent by Behavioral Science chief Jack Crawford to interview Dr. Hannibal Lecter in a Baltimore asylum for the criminally insane, hoping for insight into "Buffalo Bill," a killer who murders young women and removes their skin. Lecter toys with her but gives her clues, in exchange for personal stories, most painfully her memory of trying to rescue lambs being slaughtered on her uncle's ranch after her father's death. When Senator Ruth Martin's daughter Catherine is abducted by Buffalo Bill, Lecter offers a profile in exchange for a transfer. The ambitious asylum director Dr. Chilton interferes, and Lecter is moved to Memphis, where he kills his guards and escapes by wearing one guard's face. Clarice follows the last of Lecter's clues: Bill coveted what he saw every day, so his first victim knew him. In her hometown in Ohio, Clarice realizes Bill is a tailor making a suit of women's skin, and she arrives alone at the house of Jame Gumb while Crawford's team raids the wrong address. Gumb turns out the lights and stalks her with night-vision goggles, but she shoots him and rescues Catherine. At her graduation, Lecter calls Clarice to say he won't come after her, then follows Chilton through a Caribbean street.`,
    cast: cast(
      ["Jodie Foster", "Clarice Starling"],
      ["Anthony Hopkins", "Dr. Hannibal Lecter"],
      ["Scott Glenn", "Jack Crawford"],
      ["Ted Levine", "Jame \"Buffalo Bill\" Gumb"],
      ["Anthony Heald", "Dr. Frederick Chilton"],
      ["Brooke Smith", "Catherine Martin"],
      ["Diane Baker", "Senator Ruth Martin"]
    ),
    source: wiki("The_Silence_of_the_Lambs_(film)"),
    reviews: reviews(
      ["carol", 5, "Hopkins is barely on screen and dominates the whole film. Foster is just as good."],
      ["dave", 5, "The night-vision finale is pure terror."],
      ["bob", 4, "Disturbing but brilliantly made."]
    ),
  },
  {
    title: "Se7en",
    year: 1995,
    director: "David Fincher",
    genre: "Thriller",
    description:
      "In a rain-drenched, nameless city, a weary detective days from retirement and his hot-headed new partner investigate a series of gruesome murders, each staged to punish one of the seven deadly sins. The killer is always a step ahead, and his plan is not complete. A grim, stylish crime thriller with a shattering ending.",
    plot: `Detective William Somerset, a methodical veteran with a week until retirement, is partnered with David Mills, who has just moved to the city with his wife Tracy. An obese man is found dead, forced to eat until his stomach burst, and a defense lawyer is found killed, with "gluttony" and "greed" written at the scenes. Somerset realizes the killer is working through the seven deadly sins and researches Dante and Chaucer in the library. Further victims represent sloth, a man kept bedridden for a year, lust and pride. Tracy privately tells Somerset she is pregnant and unhappy in the city. Using FBI library records, the detectives find the apartment of a man calling himself John Doe, who escapes after a chase in which he spares Mills's life. Then Doe walks into the police station covered in blood and surrenders, offering to lead the two detectives alone to the last two victims. He takes them to the desert, where a delivery van brings a box: inside is Tracy's head. Doe explains that he envied Mills's normal life, making himself the sin of envy, and that Mills will become wrath. Despite Somerset's pleas, Mills shoots Doe, completing the plan, and is taken away. Somerset decides to stay on the force.`,
    cast: cast(
      ["Brad Pitt", "Detective David Mills"],
      ["Morgan Freeman", "Detective Lt. William Somerset"],
      ["Gwyneth Paltrow", "Tracy Mills"],
      ["R. Lee Ermey", "Police Captain"],
      ["John C. McGinley", "California"],
      ["Kevin Spacey", "John Doe"]
    ),
    source: wiki("Seven_(1995_film)"),
    reviews: reviews(
      ["frank", 5, "The bleakest ending in mainstream cinema. Unforgettable."],
      ["erin", 3, "Brilliantly made, but too grim for me to ever watch again."]
    ),
  },
  {
    title: "Goodfellas",
    year: 1990,
    director: "Martin Scorsese",
    genre: "Crime",
    description:
      "Based on a true story, a Brooklyn kid who always wanted to be a gangster rises through the mob alongside a smooth hijacker and a volatile hothead, enjoying money, respect and glamour, until violence, paranoia and cocaine bring it all down. A fast, darkly funny portrait of three decades of mob life.",
    plot: `Henry Hill grows up in 1950s Brooklyn admiring the gangsters across the street and begins running errands for the local boss, Paul Cicero. He becomes a protégé of Jimmy Conway, a hijacker, and befriends the explosive Tommy DeVito. In the 1960s Henry takes part in the Air France robbery, marries Karen, who is seduced by the lifestyle, and keeps mistresses. Tommy kills the made man Billy Batts over an insult, and the three bury the body. Henry is sent to prison after a beating in Florida and deals drugs inside. On his release he builds a cocaine business despite Paulie's ban. Jimmy organizes the Lufthansa heist at JFK airport, then murders the crew members who spend money conspicuously or might talk. Tommy is told he is to be made, a member of the family, but is shot in the head in revenge for Batts. By 1980 Henry is a paranoid addict, followed by helicopters, and is arrested by narcotics agents. Abandoned by Paulie and fearing Jimmy will kill him, Henry becomes an FBI informant and testifies against both men. He ends up in the witness protection program in a dull suburb, complaining that he has to live like an ordinary nobody.`,
    cast: cast(
      ["Robert De Niro", "James \"Jimmy\" Conway"],
      ["Ray Liotta", "Henry Hill"],
      ["Joe Pesci", "Tommy DeVito"],
      ["Lorraine Bracco", "Karen Hill"],
      ["Paul Sorvino", "Paul \"Paulie\" Cicero"],
      ["Frank Sivero", "Frankie Carbone"]
    ),
    source: wiki("Goodfellas"),
    reviews: reviews(
      ["dave", 5, "The Copacabana tracking shot alone is worth it. Pesci is terrifying."],
      ["bob", 5, "Funny, fast and violent. The best mob movie after The Godfather."],
      ["alice", 3, "Brilliant filmmaking, but I didn't like spending time with any of them."]
    ),
  },
  {
    title: "Taxi Driver",
    year: 1976,
    director: "Martin Scorsese",
    genre: "Crime",
    description:
      "A lonely, insomniac Vietnam veteran takes a job driving a taxi through New York's sleaziest streets at night. Disgusted by what he sees and rejected by a campaign worker he idolizes, he arms himself and fixates on rescuing a 12-year-old girl from her pimp. A disturbing character study of isolation and violence.",
    plot: `Travis Bickle, a 26-year-old former Marine who cannot sleep, takes the night shift as a taxi driver and roams New York, disgusted by the crime and prostitution he sees. He becomes infatuated with Betsy, a volunteer for presidential candidate Charles Palantine, and asks her out, but on their second date takes her to a pornographic film and she leaves him. Humiliated, Travis buys a collection of guns, trains his body and rehearses confrontations in the mirror. A young runaway prostitute, Iris, gets into his cab trying to escape her pimp, Sport, who pulls her back. Travis meets Iris and urges her to go home to her parents. He attempts to assassinate Palantine at a rally, but is spotted by Secret Service agents and flees. That night he goes to the brothel, shoots Sport, the hotel's bouncer and a customer, and is badly wounded; when police arrive, he mimes shooting himself in the head. Newspapers hail Travis as a hero for rescuing Iris, and her parents write to thank him. Back at work, Betsy gets into his cab; he drops her off without charging her and drives away, glancing anxiously into his mirror.`,
    cast: cast(
      ["Robert De Niro", "Travis Bickle"],
      ["Jodie Foster", "Iris"],
      ["Cybill Shepherd", "Betsy"],
      ["Harvey Keitel", "Matthew \"Sport\" Higgins"],
      ["Peter Boyle", "Wizard"],
      ["Albert Brooks", "Tom"],
      ["Leonard Harris", "Charles Palantine"]
    ),
    source: wiki("Taxi_Driver"),
    reviews: reviews(
      ["frank", 5, "De Niro's best performance. New York at night has never looked so sick."],
      ["carol", 3, "Powerful but deeply uncomfortable to watch."]
    ),
  },
  {
    title: "No Country for Old Men",
    year: 2007,
    director: "Joel Coen and Ethan Coen",
    genre: "Crime",
    description:
      "A Texas welder stumbles on the aftermath of a drug deal gone wrong and takes a case holding two million dollars, setting a relentless hitman with a cattle gun and a coin on his trail. An aging sheriff follows the bloodshed, feeling the world has moved beyond him. A tense, spare neo-western thriller with an unforgettable villain.",
    plot: `In West Texas in 1980, Llewelyn Moss, hunting antelope, finds dead men and trucks surrounding a failed drug deal and takes a satchel containing two million dollars. Returning at night with water for a dying man, he is spotted and barely escapes. He sends his wife Carla Jean to her mother and goes on the run. The cartel's money is pursued by Anton Chigurh, a calm, implacable killer who uses a captive bolt pistol and decides some victims' fates with a coin toss. A tracking device hidden in the satchel lets Chigurh follow Moss to a motel room and then to a border town, where the two shoot each other in a running gunfight before Moss crosses into Mexico. A former colleague, Carson Wells, is hired to retrieve the money and offers Moss protection, but Chigurh kills him. Sheriff Ed Tom Bell trails the violence, always arriving too late. Moss arranges to meet Carla Jean at a motel in El Paso, but Mexican gangsters find and kill him first. Chigurh later visits Carla Jean, who refuses to call the coin toss; he leaves her house alone and is injured in a car accident, walking away with a broken arm. Bell retires and tells his wife about two dreams of his late father.`,
    cast: cast(
      ["Tommy Lee Jones", "Sheriff Ed Tom Bell"],
      ["Javier Bardem", "Anton Chigurh"],
      ["Josh Brolin", "Llewelyn Moss"],
      ["Woody Harrelson", "Carson Wells"],
      ["Kelly Macdonald", "Carla Jean Moss"],
      ["Garret Dillahunt", "Deputy Wendell"]
    ),
    source: wiki("No_Country_for_Old_Men_(film)"),
    reviews: reviews(
      ["dave", 5, "Chigurh is the scariest villain I've ever seen. The gas station scene is unbearable."],
      ["erin", 3, "The ending left me cold. I wanted more of Moss."],
      ["bob", 4, "Almost no music and somehow more tense because of it."]
    ),
  },
  {
    title: "Fargo",
    year: 1996,
    director: "Joel Coen",
    genre: "Crime",
    description:
      "A desperate, debt-ridden Minneapolis car salesman hires two criminals to kidnap his own wife so his rich father-in-law will pay the ransom. Everything goes wrong, and the bodies pile up in the snow. A very pregnant, endlessly polite small-town police chief starts asking questions. A darkly comic crime story in the frozen Midwest.",
    plot: `In 1987, Jerry Lundegaard, a car salesman in debt from a fraudulent loan, hires two criminals, the talkative Carl Showalter and the silent Gaear Grimsrud, to kidnap his wife Jean so that her wealthy father, Wade Gustafson, will pay a ransom they will split. Jerry then learns that Wade might fund a business deal and tries to call off the kidnapping, but it is too late. Driving Jean to a remote cabin, the kidnappers are pulled over near Brainerd, and Gaear shoots the state trooper and two witnesses. Brainerd police chief Marge Gunderson, seven months pregnant, investigates with calm, folksy thoroughness and traces calls to Jerry's dealership. Wade insists on delivering the ransom himself; Carl shoots him, is shot in the jaw, and discovers the bag contains a million dollars rather than the eighty thousand Jerry promised them. He buries most of it in the snow by the road. Back at the cabin, Gaear has killed Jean, and when Carl argues over the car, Gaear kills him with an axe. Marge finds Gaear feeding Carl's body into a wood chipper and arrests him, wondering aloud how anyone could do all this for a little money. Jerry is arrested at a motel in North Dakota, and Marge and her husband Norm look forward to the baby.`,
    cast: cast(
      ["Frances McDormand", "Marge Gunderson"],
      ["William H. Macy", "Jerry Lundegaard"],
      ["Steve Buscemi", "Carl Showalter"],
      ["Peter Stormare", "Gaear Grimsrud"],
      ["Harve Presnell", "Wade Gustafson"],
      ["Kristin Rudrüd", "Jean Lundegaard"],
      ["John Carroll Lynch", "Norm Gunderson"]
    ),
    source: wiki("Fargo_(1996_film)"),
    reviews: reviews(
      ["alice", 5, "Marge is one of the great movie heroes. Hilarious and horrifying at once."],
      ["frank", 4, "The accents, the snow, the wood chipper. Unique."]
    ),
  },
  {
    title: "The Usual Suspects",
    year: 1995,
    director: "Bryan Singer",
    genre: "Crime",
    description:
      "After a massacre on a ship in a Los Angeles harbor, a small-time con man with a limp tells a customs agent how five criminals met in a police lineup and were drawn into a job for a mythical crime lord named Keyser Söze. A tightly plotted crime mystery remembered for one of cinema's most famous twist endings.",
    plot: `A ship explodes in San Pedro harbor, leaving dozens dead and a drug deal destroyed. Only two survivors remain: a badly burned Hungarian gangster and Roger "Verbal" Kint, a con man with cerebral palsy who has been granted immunity. U.S. Customs agent Dave Kujan interrogates Verbal before he is released. In flashback, Verbal tells how, six weeks earlier, he and four hardened criminals, the corrupt ex-cop Dean Keaton, Michael McManus, Fred Fenster and Todd Hockney, were brought together for a police lineup in New York. They team up for a robbery of a corrupt police escort, then a job in Los Angeles that goes wrong. A lawyer named Kobayashi tells them they have each unknowingly crossed Keyser Söze, a legendary, ruthless crime lord, and must attack a ship carrying a drug shipment to repay him. When Fenster flees, he is found dead. The attack on the ship becomes a massacre; Keaton is shot by a shadowy figure. Kujan convinces himself that Keaton was Söze. Verbal leaves the police station. Kujan glances at the bulletin board in the office and realizes that details of Verbal's story, including the name Kobayashi, came from objects in the room. Outside, Verbal's limp straightens, he flexes his hand, and he drives off with "Kobayashi."`,
    cast: cast(
      ["Stephen Baldwin", "Michael McManus"],
      ["Gabriel Byrne", "Dean Keaton"],
      ["Benicio del Toro", "Fred Fenster"],
      ["Kevin Pollak", "Todd Hockney"],
      ["Kevin Spacey", "Roger \"Verbal\" Kint"],
      ["Chazz Palminteri", "Dave Kujan"],
      ["Pete Postlethwaite", "Kobayashi"]
    ),
    source: wiki("The_Usual_Suspects"),
    reviews: reviews(
      ["bob", 5, "The last five minutes made me rewind immediately."],
      ["carol", 3, "Great twist, but the plot before it is confusing."],
      ["dave", 4, "A clever, tight crime story."]
    ),
  },
  {
    title: "Reservoir Dogs",
    year: 1992,
    director: "Quentin Tarantino",
    genre: "Crime",
    description:
      "A diamond heist by a group of professional criminals who know each other only by color-coded aliases goes violently wrong. The survivors regroup in a warehouse, convinced that one of them is a police informant. Quentin Tarantino's first feature: talky, violent and told out of order.",
    plot: `Six criminals, assembled by the gangster Joe Cabot and his son Nice Guy Eddie and given aliases such as Mr. White, Mr. Orange, Mr. Blonde and Mr. Pink, argue over breakfast before a jewelry store robbery. After the robbery, which turns into a shootout with police, Mr. White drives the badly wounded Mr. Orange to an abandoned warehouse. Mr. Pink arrives, convinced that the police knew about the heist in advance and that one of them is a rat, and hides the diamonds. Mr. Blonde, who went on a shooting spree in the store, arrives with a kidnapped police officer, Marvin Nash. Left alone with the officer, Blonde tortures him for fun, cutting off his ear, and is about to set him on fire when Mr. Orange shoots him. In flashback, Orange is revealed to be an undercover police officer, Freddy Newandyke, who learned his cover story to infiltrate the gang. Orange tells Nash that police are waiting for Joe to arrive. Joe and Eddie arrive and Joe accuses Orange of being the informant. White defends him, leading to a standoff in which Joe, Eddie and White shoot each other. Pink flees with the diamonds. The dying White cradles Orange, who confesses that he is a cop; White shoots him as the police burst in, and is shot himself.`,
    cast: cast(
      ["Harvey Keitel", "Mr. White"],
      ["Tim Roth", "Mr. Orange"],
      ["Michael Madsen", "Mr. Blonde"],
      ["Chris Penn", "Nice Guy Eddie Cabot"],
      ["Steve Buscemi", "Mr. Pink"],
      ["Lawrence Tierney", "Joe Cabot"],
      ["Edward Bunker", "Mr. Blue"],
      ["Quentin Tarantino", "Mr. Brown"]
    ),
    source: wiki("Reservoir_Dogs"),
    reviews: reviews(
      ["frank", 4, "The dialogue crackles. The ear scene is hard to watch."],
      ["erin", 2, "Too much violence for its own sake."]
    ),
  },
  {
    title: "Psycho",
    year: 1960,
    director: "Alfred Hitchcock",
    genre: "Horror",
    description:
      "A secretary steals a large sum of money from her employer and, fleeing, stops for the night at an isolated motel run by a shy young man who seems dominated by his invalid mother. What happens next changed horror films forever. Alfred Hitchcock's shocking thriller about guilt, voyeurism and a disturbed mind.",
    plot: `In Phoenix, Marion Crane, frustrated that her divorced lover Sam Loomis cannot afford to marry, steals $40,000 entrusted to her by her employer and drives toward Sam's town in California. Exhausted in a storm, she stops at the Bates Motel, run by Norman Bates, a nervous young man who loves taxidermy and lives in the house above with his mother, whose voice can be heard scolding him. After a conversation with Norman, Marion decides to return the money, but in the shower a figure stabs her to death. Norman cleans up and sinks her car, with the money, in a swamp. Marion's sister Lila, Sam and the private detective Milton Arbogast search for her. Arbogast traces her to the motel, enters the house to talk to Mrs. Bates and is stabbed to death on the stairs. The local sheriff tells Lila and Sam that Norman's mother died ten years earlier in a murder-suicide. Posing as a couple, they visit the motel; Lila searches the house and discovers Mrs. Bates's mummified corpse in the fruit cellar, and Norman rushes in wearing his mother's dress and a wig, before Sam overpowers him. A psychiatrist explains that Norman killed his mother and her lover out of jealousy and now shares his mind with her personality, which has now taken over completely.`,
    cast: cast(
      ["Anthony Perkins", "Norman Bates"],
      ["Vera Miles", "Lila Crane"],
      ["John Gavin", "Sam Loomis"],
      ["Martin Balsam", "Milton Arbogast"],
      ["John McIntire", "Sheriff Al Chambers"],
      ["Simon Oakland", "Dr. Fred Richmond"],
      ["Janet Leigh", "Marion Crane"]
    ),
    source: wiki("Psycho_(1960_film)"),
    reviews: reviews(
      ["carol", 5, "Killing off the star halfway through is still a shock. Perkins is chilling."],
      ["bob", 4, "The score alone is terrifying. The psychiatrist scene feels dated."],
      ["alice", 5, "Hitchcock at his most playful and cruel."]
    ),
  },
  {
    title: "Rear Window",
    year: 1954,
    director: "Alfred Hitchcock",
    genre: "Thriller",
    description:
      "Confined to his Greenwich Village apartment by a broken leg during a heat wave, a photographer passes the time watching his neighbors through the window. He becomes convinced that the salesman across the courtyard has murdered his wife, and his glamorous girlfriend and his nurse join the investigation. A suspenseful classic about watching.",
    plot: `L. B. "Jeff" Jefferies, an adventurous news photographer, is stuck in a wheelchair with a broken leg in his small apartment. Through his rear window he watches the lives of his neighbors across the courtyard: a dancer, a lonely woman he calls Miss Lonelyhearts, a struggling composer, newlyweds, and the salesman Lars Thorwald, who argues with his bedridden wife. His wealthy, elegant girlfriend Lisa Fremont wants to marry him, but he thinks she is too refined for his rough life. One rainy night, Jeff sees Thorwald make several trips out with his sample case, and the next day the wife is gone; Thorwald is seen cleaning a saw and a knife and wrapping a large trunk. Jeff's friend, police detective Tom Doyle, finds innocent explanations, but Lisa and Jeff's nurse Stella come to share his suspicions, especially after a neighbor's dog that dug in the garden is found dead. Lisa climbs into Thorwald's apartment and finds the wife's wedding ring, but Thorwald returns and the police arrest her for breaking in. Thorwald notices her signaling to Jeff and realizes who has been watching him. He comes to Jeff's apartment; Jeff blinds him with camera flashbulbs, but Thorwald pushes him out the window just as police arrive. Jeff ends up with both legs in casts, while Lisa reads an adventure book and then switches to a fashion magazine.`,
    cast: cast(
      ["James Stewart", "L. B. \"Jeff\" Jefferies"],
      ["Grace Kelly", "Lisa Carol Fremont"],
      ["Wendell Corey", "Detective Lt. Thomas J. Doyle"],
      ["Thelma Ritter", "Stella"],
      ["Raymond Burr", "Lars Thorwald"]
    ),
    source: wiki("Rear_Window"),
    reviews: reviews(
      ["erin", 5, "One set, total suspense. Grace Kelly is radiant."],
      ["dave", 4, "A clever movie about the audience as much as about Jeff."]
    ),
  },
  {
    title: "Vertigo",
    year: 1958,
    director: "Alfred Hitchcock",
    genre: "Thriller",
    description:
      "A retired San Francisco detective with a crippling fear of heights is hired to follow an old friend's wife, who seems possessed by the spirit of a dead woman. He falls obsessively in love with her, and after a tragedy he tries to remake another woman in her image. A haunting psychological thriller about obsession and deception.",
    plot: `After a rooftop chase in which a fellow police officer falls to his death, detective John "Scottie" Ferguson develops acrophobia and vertigo and retires. His old college acquaintance Gavin Elster asks him to follow his wife, Madeleine, who he says is behaving strangely as if possessed by Carlotta Valdes, a tragic woman from the past who killed herself. Scottie follows Madeleine through San Francisco, to Carlotta's grave, to a museum portrait and to a hotel. When she jumps into San Francisco Bay, he rescues her, and they fall in love. Madeleine describes a dream of an old Spanish mission, and Scottie takes her there to break the spell, but she runs up the bell tower, and Scottie, frozen by vertigo, sees her body fall. The inquest rules it a suicide, and Scottie suffers a breakdown. Later he sees Judy Barton, a shop girl who looks like Madeleine. Judy, in a letter she writes and then destroys, reveals that she was hired by Elster to impersonate Madeleine; Elster threw his real wife from the tower. Scottie obsessively remakes Judy in Madeleine's image, with the same clothes and hair. When she puts on Carlotta's necklace, he realizes the truth, drags her up the bell tower and overcomes his vertigo. A nun appears from the shadows, Judy, startled, steps back and falls to her death.`,
    cast: cast(
      ["James Stewart", "John \"Scottie\" Ferguson"],
      ["Kim Novak", "Madeleine Elster / Judy Barton"],
      ["Barbara Bel Geddes", "Midge Wood"],
      ["Tom Helmore", "Gavin Elster"]
    ),
    source: wiki("Vertigo_(film)"),
    reviews: reviews(
      ["alice", 4, "Dreamlike and disturbing. Scottie is a lot creepier than I expected."],
      ["frank", 5, "The ultimate film about obsession. That green light!"],
      ["bob", 3, "Slow, and I saw the twist coming from the letter scene."]
    ),
  },
  {
    title: "The Shining",
    year: 1980,
    director: "Stanley Kubrick",
    genre: "Horror",
    description:
      "A struggling writer takes a job as winter caretaker of an isolated mountain hotel and brings his wife and young son, who has psychic powers. As snow cuts them off from the world, the hotel's dark past and its ghosts drive the father toward violence. Stanley Kubrick's chilling adaptation of Stephen King's novel.",
    plot: `Jack Torrance, a former teacher and recovering alcoholic who once injured his son, takes a job looking after the Overlook Hotel in the Colorado Rockies during the winter closing season, though he is told a previous caretaker, Delbert Grady, murdered his family there. He brings his wife Wendy and their son Danny, who has telepathic and precognitive abilities that the hotel's chef, Dick Hallorann, also has and calls "the shining." Hallorann warns Danny to stay away from Room 237. As snowstorms isolate the family, Jack fails to write and grows irritable, and Danny sees visions of two murdered girls and rivers of blood. Danny is hurt in Room 237, and Jack, investigating, meets a beautiful woman who turns into a rotting corpse. In the empty ballroom, Jack drinks with a ghostly bartender, Lloyd, and Grady tells him he must correct his wife and child. Wendy discovers that Jack's manuscript is just one sentence typed over and over. She knocks him out and locks him in the pantry, but Grady releases him. Jack attacks with an axe, breaking down the bathroom door. Hallorann, who sensed the danger telepathically, arrives and is killed. Danny leads Jack into the hedge maze and escapes by retracing his footsteps, Wendy and Danny flee in Hallorann's snowcat, and Jack freezes to death. A photograph from 1921 in the hotel shows Jack at a party.`,
    cast: cast(
      ["Jack Nicholson", "Jack Torrance"],
      ["Shelley Duvall", "Wendy Torrance"],
      ["Danny Lloyd", "Danny Torrance"],
      ["Scatman Crothers", "Dick Hallorann"],
      ["Barry Nelson", "Stuart Ullman"],
      ["Philip Stone", "Delbert Grady"],
      ["Joe Turkel", "Lloyd"]
    ),
    source: wiki("The_Shining_(film)"),
    reviews: reviews(
      ["dave", 5, "The hotel itself is the scariest character. Those twins!"],
      ["erin", 4, "Terrifying, but Wendy deserved better from the movie."],
      ["carol", 4, "The music and those long corridor shots are pure dread."]
    ),
  },
  {
    title: "Get Out",
    year: 2017,
    director: "Jordan Peele",
    genre: "Horror",
    description:
      "A young Black photographer reluctantly goes with his white girlfriend to meet her liberal parents at their country estate. Their overly welcoming behavior and the strange, robotic manner of the family's Black staff hint at something sinister. A sharp, darkly funny horror film about race in America.",
    plot: `Chris Washington travels with his girlfriend Rose Armitage to meet her parents, the neurosurgeon Dean and the psychiatrist Missy, at their isolated estate. The family's Black groundskeeper Walter and housekeeper Georgina behave oddly. One night Missy hypnotizes Chris with a teacup to cure his smoking, sending him into a dark void she calls the Sunken Place. The next day, at an annual gathering of wealthy white friends, the guests examine Chris with uncomfortable interest, and he meets a young Black man, Logan, whose manner seems unnatural; when Chris's camera flash goes off, Logan suddenly warns him to get out. Chris sends the photo to his friend Rod, a TSA officer, who recognizes Logan as Andre, a missing acquaintance. Chris decides to leave, but discovers photos showing that Rose has had many Black partners before him, including Walter and Georgina. The family subdues him through hypnosis. Chris wakes strapped to a chair and learns the truth: the Armitages transplant the brains of old white people into Black bodies, leaving the original person trapped in the Sunken Place; Chris has been bought at auction by a blind art dealer who wants his eyes. Chris blocks the hypnosis by stuffing cotton from the chair in his ears, kills Dean, Jeremy and Missy, and escapes. Rose chases him, Walter shoots her, and Rod arrives in an airport police car to rescue Chris.`,
    cast: cast(
      ["Daniel Kaluuya", "Chris Washington"],
      ["Allison Williams", "Rose Armitage"],
      ["Catherine Keener", "Missy Armitage"],
      ["Bradley Whitford", "Dean Armitage"],
      ["Caleb Landry Jones", "Jeremy Armitage"],
      ["Marcus Henderson", "Walter"],
      ["Betty Gabriel", "Georgina"],
      ["Lakeith Stanfield", "Andre Logan King"],
      ["Stephen Root", "Jim Hudson"],
      ["Lil Rel Howery", "Rod Williams"]
    ),
    source: wiki("Get_Out"),
    reviews: reviews(
      ["frank", 5, "Scary, funny and smart. The Sunken Place is a brilliant image."],
      ["alice", 5, "Every detail pays off on a second watch."],
      ["bob", 4, "Rod is the comic relief we all needed."]
    ),
  },
  {
    title: "The Exorcist",
    year: 1973,
    director: "William Friedkin",
    genre: "Horror",
    description:
      "When a twelve-year-old girl in Georgetown starts behaving violently and speaking in strange voices, her desperate actress mother turns from doctors to a young priest who is losing his faith. With an elderly exorcist, he confronts the demon possessing the child. A landmark horror film that famously terrified audiences.",
    plot: `In northern Iraq, the elderly priest and archaeologist Lankester Merrin finds an amulet of the demon Pazuzu and senses a coming confrontation. In Washington, D.C., actress Chris MacNeil is filming in Georgetown with her twelve-year-old daughter Regan, who begins playing with a Ouija board and talking to an imaginary friend. Regan's behavior becomes violent and obscene, her bed shakes, and she speaks in a deep voice. Doctors find nothing and recommend an exorcism as a form of psychological shock. Chris's director Burke Dennings is found dead at the bottom of the steps outside Regan's window, and police detective Kinderman investigates. Chris turns to Father Damien Karras, a Jesuit psychiatrist tormented by guilt over the death of his poor mother, whose faith is fading. Signs such as the words "help me" rising on Regan's skin convince him, and the Church sends Merrin, with Karras assisting. The demon taunts them with the voice of Karras's mother. Merrin dies of a heart attack during the rite. Enraged, Karras begs the demon to take him instead; it enters him, and he throws himself out of the window and falls down the long staircase to his death, after receiving last rites from a friend. Regan, who remembers nothing, leaves Washington with her mother.`,
    cast: cast(
      ["Ellen Burstyn", "Chris MacNeil"],
      ["Max von Sydow", "Father Lankester Merrin"],
      ["Lee J. Cobb", "Lt. William Kinderman"],
      ["Kitty Winn", "Sharon Spencer"],
      ["Jack MacGowran", "Burke Dennings"],
      ["Jason Miller", "Father Damien Karras"],
      ["Linda Blair", "Regan MacNeil"]
    ),
    source: wiki("The_Exorcist"),
    reviews: reviews(
      ["carol", 4, "Still disturbing. It works because it takes the family drama seriously."],
      ["dave", 3, "Iconic, but less scary now than its reputation."]
    ),
  },
  {
    title: "A Quiet Place",
    year: 2018,
    director: "John Krasinski",
    genre: "Horror",
    description:
      "In a world overrun by blind creatures that hunt anything that makes a sound, a family survives on a remote farm by living in near total silence and communicating in sign language. With a baby on the way, staying quiet becomes impossible. A tense, inventive horror film about parenthood and protection.",
    plot: `In 2020, after creatures with hypersensitive hearing have wiped out most of humanity, the Abbott family scavenges silently in an abandoned town. Their youngest son Beau switches on a noisy toy rocket and is killed by a creature on the walk home, and his deaf older sister Regan blames herself for giving it to him. More than a year later, the family lives on a farm with sand paths and signals, and Evelyn is about to give birth. Lee, their father, keeps trying to build a working cochlear implant for Regan and teaches their son Marcus to survive. While Lee and Marcus are at the river, Evelyn steps on an exposed nail and goes into labor alone, hiding in the bath while a creature stalks the house; Lee sets off fireworks as a distraction. Lee finds Evelyn and the newborn and hides them in a soundproofed basement. Regan, feeling that her father does not love her, goes to Beau's grave; she and Marcus are trapped in a grain silo and then in a truck. As a creature attacks the children, Lee signs to Regan that he has always loved her and screams to draw it away, sacrificing himself. In the basement, Regan discovers that the high-pitched feedback from her implant through a microphone stuns the creatures. She amplifies it, Evelyn shoots the creature dead with a shotgun, and the family prepares to fight the others coming.`,
    cast: cast(
      ["Emily Blunt", "Evelyn Abbott"],
      ["John Krasinski", "Lee Abbott"],
      ["Millicent Simmonds", "Regan Abbott"],
      ["Noah Jupe", "Marcus Abbott"]
    ),
    source: wiki("A_Quiet_Place"),
    reviews: reviews(
      ["erin", 5, "The cinema was so silent you could hear people breathing. Brilliant idea."],
      ["bob", 3, "Tense, but I kept poking holes in the logic."],
      ["frank", 4, "The bathtub scene is pure stress. Emily Blunt is amazing."]
    ),
  },
  {
    title: "The Good, the Bad and the Ugly",
    year: 1966,
    director: "Sergio Leone",
    genre: "Western",
    description:
      "During the American Civil War, three gunslingers, a laconic bounty hunter, a ruthless mercenary and a scheming bandit, compete to find a fortune in Confederate gold buried in a remote cemetery. Each knows only part of the secret. Sergio Leone's sprawling spaghetti western, famous for its music and its three-way standoff.",
    plot: `Angel Eyes, a hired killer, learns about a stash of Confederate gold hidden by a soldier named Bill Carson. Meanwhile, the bandit Tuco and the bounty hunter Blondie run a scam: Blondie turns in Tuco for the reward, then shoots the rope at his hanging and they split the money. When Blondie abandons him in the desert, Tuco takes revenge by marching him across the desert until he collapses. They stumble on a runaway carriage with the dying Carson, who tells Tuco the gold is buried in Sad Hill Cemetery, and tells Blondie the name on the grave. Now they need each other. Disguised as Confederate soldiers, they are captured by Union troops and taken to a prison camp, where Angel Eyes, posing as a Union sergeant, has Tuco tortured. Blondie rides off with Angel Eyes and his gang, while Tuco escapes. Blondie and Tuco reunite and help a weary Union captain blow up a bridge that both armies are dying for. Tuco reaches the cemetery first, Blondie joins him, and Angel Eyes arrives. Blondie writes the name on a stone in the center of a circle, and the three face off in a long, silent standoff; Blondie shoots Angel Eyes, having emptied Tuco's gun the night before. The real grave is "Unknown," next to Arch Stanton's. Blondie leaves Tuco standing on a grave with a noose around his neck, rides away, and shoots the rope from a distance, leaving Tuco his share.`,
    cast: cast(
      ["Clint Eastwood", "Blondie (\"the Good\")"],
      ["Lee Van Cleef", "Angel Eyes (\"the Bad\")"],
      ["Eli Wallach", "Tuco (\"the Ugly\")"],
      ["Aldo Giuffrè", "Union captain"]
    ),
    source: wiki("The_Good,_the_Bad_and_the_Ugly"),
    reviews: reviews(
      ["dave", 5, "The final standoff with that music is perfection."],
      ["alice", 3, "Three hours of dust. The ending makes up for a lot."]
    ),
  },
  {
    title: "Unforgiven",
    year: 1992,
    director: "Clint Eastwood",
    genre: "Western",
    description:
      "A retired gunfighter, now a widowed pig farmer struggling to raise two children, takes one last job: collecting a bounty offered by prostitutes on two cowboys who disfigured one of them. In the town, a brutal sheriff rules with his own idea of the law. A somber, revisionist western about violence and its legend.",
    plot: `In 1880 in Big Whiskey, Wyoming, a cowboy slashes the face of the prostitute Delilah. Sheriff "Little Bill" Daggett lets the cowboy and his partner off with a fine in horses, so the angry prostitutes, led by Strawberry Alice, pool their money for a $1,000 bounty on the two men. In Kansas, William Munny, once a notorious killer who gave up drinking and violence for his late wife, is struggling with his hog farm and is approached by a nearsighted young boaster calling himself the Schofield Kid. Munny brings in his old partner Ned Logan. Meanwhile, the gunfighter English Bob arrives in town with his biographer W. W. Beauchamp; Little Bill brutally beats him to discourage bounty hunters and humiliates him. When Munny's group arrives, Little Bill, not knowing who he is, beats Munny, who is feverish. The prostitutes nurse him. The three men kill one cowboy, but Ned cannot bring himself to shoot and leaves; the Kid kills the second on an outhouse and then, shaken, admits it was his first killing. They learn that Ned was captured and whipped to death by Little Bill, his body displayed outside the saloon. Munny takes up whiskey again, enters the saloon, shoots the saloon owner and Little Bill and several deputies, and rides away threatening the town. He later reportedly moved to San Francisco.`,
    cast: cast(
      ["Clint Eastwood", "William Munny"],
      ["Gene Hackman", "Little Bill Daggett"],
      ["Morgan Freeman", "Ned Logan"],
      ["Richard Harris", "English Bob"],
      ["Jaimz Woolvett", "The Schofield Kid"],
      ["Saul Rubinek", "W. W. Beauchamp"],
      ["Frances Fisher", "Strawberry Alice"],
      ["Anna Levine", "Delilah Fitzgerald"]
    ),
    source: wiki("Unforgiven"),
    reviews: reviews(
      ["frank", 5, "The western that ends all westerns. Hackman is chilling."],
      ["carol", 4, "Slow and sad, with an explosive ending."]
    ),
  },
  {
    title: "High Noon",
    year: 1952,
    director: "Fred Zinnemann",
    genre: "Western",
    description:
      "On the day he marries and plans to retire, a town marshal learns that an outlaw he sent to prison has been released and will arrive on the noon train to kill him. He seeks help from the townspeople, but one by one they abandon him. A tense western told almost in real time, about courage and community.",
    plot: `In the small town of Hadleyville, Marshal Will Kane marries Amy Fowler, a Quaker pacifist, and hands in his badge, planning to open a store elsewhere. News arrives that Frank Miller, a killer Kane sent to prison, has been pardoned and will arrive on the noon train, and three members of his gang are waiting at the station. Kane is persuaded to leave town but turns back, feeling he cannot run. Amy, who opposes violence, says she will leave on the noon train without him. As the clocks tick toward noon, Kane tries to raise a posse, but his deputy Harvey Pell resigns out of resentment over not being named successor, the judge flees, the churchgoers debate and decide he should leave to avoid trouble, and his old mentor is too frail. Helen Ramírez, a businesswoman and former lover of both Kane and Miller, is preparing to leave as well. Kane writes his will and walks out alone. When the train arrives, Kane fights the four men through the town streets and kills two. Amy, hearing the shots from the train, returns and shoots one of the gang from behind. Miller takes her hostage, but she claws at his face, and Kane kills him. As the townspeople gather, Kane throws his marshal's star into the dirt and rides away with Amy.`,
    cast: cast(
      ["Gary Cooper", "Marshal Will Kane"],
      ["Thomas Mitchell", "Mayor Jonas Henderson"],
      ["Lloyd Bridges", "Deputy Marshal Harvey Pell"],
      ["Katy Jurado", "Helen Ramírez"],
      ["Grace Kelly", "Amy Fowler Kane"],
      ["Otto Kruger", "Judge Percy Mettrick"],
      ["Lon Chaney Jr.", "Martin Howe"],
      ["Ian MacDonald", "Frank Miller"]
    ),
    source: wiki("High_Noon"),
    reviews: reviews(
      ["bob", 5, "Real-time suspense with clocks everywhere. Short and perfect."],
      ["erin", 4, "Cooper's tired face says everything."]
    ),
  },
  {
    title: "True Grit",
    year: 2010,
    director: "Joel Coen and Ethan Coen",
    genre: "Western",
    description:
      "A stubborn fourteen-year-old girl hires a one-eyed, hard-drinking U.S. marshal to hunt down the man who killed her father, and insists on riding into Indian Territory with him. A vain Texas Ranger on the same trail joins them. A funny, moving western adaptation of Charles Portis's novel.",
    plot: `In 1878, Mattie Ross arrives in Fort Smith, Arkansas, to settle the affairs of her father, who was murdered by his hired hand Tom Chaney. She bargains fiercely with a horse trader and hires Rooster Cogburn, a trigger-happy deputy U.S. marshal, because she believes he has true grit. Texas Ranger LaBoeuf is also after Chaney for killing a senator in Texas and wants to take him back there for a bigger reward. The men try to leave Mattie behind, but she crosses a river on her horse and follows them. Cogburn and LaBoeuf quarrel and split up, and an ambush at a dugout cabin leads them to Lucky Ned Pepper's gang, with whom Chaney is riding. While fetching water, Mattie stumbles on Chaney and shoots him, but is captured by the gang. Ned leaves her with Chaney. Cogburn charges the remaining gang members alone, reins in his teeth, and is saved by LaBoeuf's long-range rifle shot. LaBoeuf saves Mattie from Chaney, and Mattie shoots Chaney again, but the recoil knocks her into a pit where she is bitten by a rattlesnake. Cogburn rides through the night to get her to a doctor, running her horse until it dies and then carrying her. Mattie loses her arm. Twenty-five years later, she learns Cogburn has died while touring with a Wild West show and moves his body to her family's cemetery.`,
    cast: cast(
      ["Jeff Bridges", "Rooster Cogburn"],
      ["Matt Damon", "LaBoeuf"],
      ["Josh Brolin", "Tom Chaney"],
      ["Barry Pepper", "Lucky Ned Pepper"],
      ["Hailee Steinfeld", "Mattie Ross"]
    ),
    source: wiki("True_Grit_(2010_film)"),
    reviews: reviews(
      ["alice", 5, "Hailee Steinfeld is incredible. The dialogue is a joy."],
      ["dave", 4, "The night ride at the end is beautiful."],
      ["frank", 4, "A western with humor and heart."]
    ),
  },
  {
    title: "Oldboy",
    year: 2003,
    director: "Park Chan-wook",
    genre: "Thriller",
    description:
      "An ordinary businessman is abducted and locked in a private cell for fifteen years without being told why. Suddenly released, he has five days to find his captor and the reason for his imprisonment, helped by a young sushi chef. A stylish, violent and shocking South Korean revenge thriller.",
    plot: `In 1988, Oh Dae-su, a drunken businessman, is kidnapped and imprisoned in a room resembling a cheap hotel, with only a television. He learns from the news that his wife has been murdered and that he is the prime suspect. Over fifteen years he trains his body, writes a diary of everyone he might have wronged and digs at the wall. Just before he breaks out, he is gassed and released on a rooftop. He collapses in a sushi restaurant, where the young chef Mi-do takes him in, and they become lovers. Tracking dumplings from his prison meals, he finds the facility and fights his way through a corridor full of guards with a hammer. His captor, the wealthy Lee Woo-jin, challenges him to discover why he was imprisoned within five days, after which Woo-jin will kill himself. Dae-su realizes they went to the same high school, where he saw Woo-jin in an intimate moment with his sister Lee Soo-ah and spread the rumor; the gossip led to Soo-ah's suicide. In Woo-jin's penthouse, Dae-su learns the full revenge: through hypnosis, Woo-jin arranged for him to fall in love with Mi-do, who is his own daughter. Dae-su begs Woo-jin to keep the secret from her and cuts out his own tongue; Woo-jin shoots himself. Dae-su asks a hypnotist to erase his memory of the secret, and later embraces Mi-do in a snowy landscape, his expression ambiguous.`,
    cast: cast(
      ["Choi Min-sik", "Oh Dae-su"],
      ["Yoo Ji-tae", "Lee Woo-jin"],
      ["Kang Hye-jung", "Mi-do"],
      ["Ji Dae-han", "No Joo-hwan"],
      ["Kim Byeong-ok", "Mr. Han"]
    ),
    source: wiki("Oldboy_(2003_film)"),
    reviews: reviews(
      ["dave", 5, "The hallway fight is legendary. The twist is devastating."],
      ["carol", 2, "Brilliantly shot, but the ending was too much for me."]
    ),
  },
  {
    title: "Gone Girl",
    year: 2014,
    director: "David Fincher",
    genre: "Thriller",
    description:
      "On their fifth wedding anniversary, a Missouri man's wife disappears, leaving signs of a struggle. As the media circus grows and the evidence piles up against him, the husband's lies make him look guilty, but the truth about his marriage is far stranger. A twisted, darkly satirical thriller about marriage and media.",
    plot: `Nick Dunne, who moved from New York back to his Missouri hometown with his wife Amy after both lost their jobs, comes home on their fifth anniversary to find her missing and the living room overturned. Detective Rhonda Boney finds poorly cleaned blood in the kitchen, and Amy's diary, read in voiceover, describes a marriage turning violent. The media portray Nick as a cold, guilty husband, especially after his affair with a young student is revealed. Halfway through, the film reveals that Amy is alive: furious at Nick's infidelity, she staged her own murder, wrote a fake diary and planted clues, including an anniversary "treasure hunt," to frame him, planning to kill herself eventually. Hiding in a cheap resort, she is robbed by two drifters and turns to her obsessive former boyfriend Desi Collings, who hides her in his lake house. Nick hires the celebrity lawyer Tanner Bolt and gives a TV interview pleading for Amy to come home, which she watches. Feeling trapped by Desi, Amy stages evidence that he kidnapped and raped her, kills him during sex and returns home covered in blood, claiming he abducted her. The FBI accepts her story despite Boney's doubts. Nick knows the truth, but Amy has secretly used his stored sperm to become pregnant, and he stays in the marriage, as the couple announce the pregnancy on television.`,
    cast: cast(
      ["Ben Affleck", "Nick Dunne"],
      ["Rosamund Pike", "Amy Elliott-Dunne"],
      ["Neil Patrick Harris", "Desi Collings"],
      ["Tyler Perry", "Tanner Bolt"],
      ["Carrie Coon", "Margo Dunne"],
      ["Kim Dickens", "Detective Rhonda Boney"]
    ),
    source: wiki("Gone_Girl_(film)"),
    reviews: reviews(
      ["erin", 5, "Rosamund Pike's monologue is one of the great villain reveals."],
      ["bob", 4, "Twisty and darkly funny about marriage and TV news."],
      ["alice", 3, "Gripping, but it left a bad taste."]
    ),
  },
  {
    title: "The Sixth Sense",
    year: 1999,
    director: "M. Night Shyamalan",
    genre: "Thriller",
    description:
      "A child psychologist, haunted by a former patient he failed, takes on the case of a frightened eight-year-old boy who confides that he sees dead people who do not know they are dead. As the doctor helps the boy face the ghosts, he learns something about his own life. A quiet supernatural thriller with a famous ending.",
    plot: `In Philadelphia, child psychologist Malcolm Crowe and his wife Anna are celebrating an award when a former patient, Vincent Grey, breaks into their home, accuses Malcolm of failing him, shoots him and kills himself. The next fall, Malcolm takes on the case of Cole Sear, an anxious, isolated boy whose symptoms resemble Vincent's. Malcolm's marriage seems to have fallen apart: Anna does not speak to him at a dinner and seems to be drifting toward another man. Cole finally confides his secret: he sees dead people who walk around like regular people, not knowing they are dead. Malcolm first thinks it is a delusion, but listening to recordings of his sessions with Vincent, he hears a ghostly voice in the background and realizes Vincent had the same gift. He suggests that the ghosts may want help. Cole helps the ghost of a girl, Kyra, who reveals through a videotape played at her funeral that her mother poisoned her. Cole tells his mother Lynn about his gift, proving it with a message from her dead mother. Malcolm returns home, finds Anna asleep in front of their wedding video, and his wedding ring falls from her hand. He realizes that he died from the gunshot that night, and that Cole was the only person who could see him. He tells his sleeping wife that she was never second to anyone, and goes.`,
    cast: cast(
      ["Bruce Willis", "Dr. Malcolm Crowe"],
      ["Haley Joel Osment", "Cole Sear"],
      ["Toni Collette", "Lynn Sear"],
      ["Olivia Williams", "Anna Crowe"],
      ["Donnie Wahlberg", "Vincent Grey"],
      ["Mischa Barton", "Kyra Collins"]
    ),
    source: wiki("The_Sixth_Sense"),
    reviews: reviews(
      ["carol", 5, "Haley Joel Osment is incredible. The ending gave me chills."],
      ["frank", 4, "Rewatching it once you know is fascinating."]
    ),
  },
  {
    title: "Knives Out",
    year: 2019,
    director: "Rian Johnson",
    genre: "Mystery",
    description:
      "When a wealthy crime novelist is found dead the morning after his 85th birthday party, a flamboyant private detective is anonymously hired to investigate his greedy, squabbling family and his kind-hearted nurse. A witty, twisty whodunit that updates the classic country-house mystery.",
    plot: `Harlan Thrombey, a rich mystery author, is found with his throat cut after a family party, apparently a suicide. Detective Benoit Blanc, hired anonymously, interviews the family: his daughter Linda and her husband Richard, who is cheating; his son Walt, who runs Harlan's publishing house; the widowed daughter-in-law Joni, who has been stealing college money; and grandson Ransom, the black sheep. All had argued with Harlan that night. Blanc takes Harlan's young nurse Marta Cabrera, who vomits whenever she lies, as his assistant. In flashback, Marta believes she accidentally injected Harlan with a fatal dose of morphine; Harlan, to protect her and her undocumented mother, cut his own throat after coaching her on an alibi. The will leaves everything to Marta, and the family turns on her. Ransom offers to help her. The housekeeper Fran sends Marta a blackmail note with a toxicology report, and Marta finds her drugged; Fran dies. The report shows Harlan never had an overdose. Blanc reveals that Ransom swapped the medicine vials, expecting Marta to kill Harlan accidentally and lose the inheritance, and later killed Fran. Marta tricks Ransom into confessing by pretending Fran survived. Ransom stabs her with a knife that turns out to be a stage prop, and is arrested. Marta stands on the balcony of the house, now hers, watching the family below.`,
    cast: cast(
      ["Daniel Craig", "Benoit Blanc"],
      ["Chris Evans", "Hugh Ransom Drysdale"],
      ["Ana de Armas", "Marta Cabrera"],
      ["Jamie Lee Curtis", "Linda Drysdale"],
      ["Michael Shannon", "Walt Thrombey"],
      ["Don Johnson", "Richard Drysdale"],
      ["Toni Collette", "Joni Thrombey"],
      ["LaKeith Stanfield", "Detective Lieutenant Elliott"],
      ["Christopher Plummer", "Harlan Thrombey"]
    ),
    source: wiki("Knives_Out"),
    reviews: reviews(
      ["bob", 5, "So much fun. Craig's accent is ridiculous and perfect."],
      ["erin", 4, "A clever mystery with something to say about family and money."],
      ["dave", 4, "I loved the sweater."]
    ),
  },
  {
    title: "Chinatown",
    year: 1974,
    director: "Roman Polanski",
    genre: "Crime",
    description:
      "In 1937 Los Angeles, a private detective who specializes in adultery cases is hired to follow the chief engineer of the city's water department. The routine job leads him into murder, a conspiracy over water during a drought, and a powerful family's terrible secret. A classic neo-noir mystery with a famously bleak ending.",
    plot: `Private investigator J. J. "Jake" Gittes is hired by a woman claiming to be Evelyn Mulwray to prove that her husband Hollis, chief engineer of the Los Angeles water department, is having an affair. Jake photographs Hollis with a young woman, and the pictures are published. Then the real Evelyn Mulwray appears and threatens to sue. Hollis is found drowned in a reservoir during a drought. Jake discovers that water is secretly being dumped at night to drive farmers in the valley off their land, which is being bought cheaply in the names of dead residents of a retirement home, in preparation for a new aqueduct that will make it valuable. The scheme leads to Evelyn's father, the rich and powerful Noah Cross, Hollis's former business partner. Jake and Evelyn become lovers. He finds the young woman with Evelyn and suspects she is being held prisoner. Evelyn eventually confesses that the girl, Katherine, is both her sister and her daughter, born after her father raped her as a teenager. Jake finds evidence that Cross killed Hollis and plans to help Evelyn and Katherine flee, but Cross and the police intercept them in Chinatown. Evelyn shoots her father in the arm and drives away, and a policeman fires, killing her. Cross takes Katherine, and Jake's partner leads him away, telling him to forget it, because it's Chinatown.`,
    cast: cast(
      ["Jack Nicholson", "J. J. \"Jake\" Gittes"],
      ["Faye Dunaway", "Evelyn Cross Mulwray"],
      ["John Huston", "Noah Cross"],
      ["Perry Lopez", "Lieutenant Lou Escobar"],
      ["John Hillerman", "Russ Yelburton"],
      ["Diane Ladd", "Ida Sessions"]
    ),
    source: wiki("Chinatown_(1974_film)"),
    reviews: reviews(
      ["frank", 5, "A perfect screenplay. That ending is one of the bleakest ever."],
      ["alice", 4, "Great noir atmosphere. Nicholson is cool and vulnerable at once."]
    ),
  },
];
