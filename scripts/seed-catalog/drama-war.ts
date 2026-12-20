/** Extended seed catalog: dramas, war films and historical epics. Plots contain spoilers. */
import { cast, reviews, wiki, type SeedMovie } from "./helpers";

export const DRAMA_WAR_MOVIES: SeedMovie[] = [
  {
    title: "Casablanca",
    year: 1942,
    director: "Michael Curtiz",
    genre: "Romance",
    description:
      "In wartime Casablanca, where refugees wait desperately for papers to escape to America, a cynical American nightclub owner comes into possession of two priceless letters of transit. Then the woman who broke his heart walks into his club with her husband, a hunted resistance leader. A wartime romance about sacrifice, loyalty and choosing a cause over personal happiness.",
    plot: `In 1941, French Morocco is a waiting room for refugees fleeing the war. Rick Blaine runs the most popular café in Casablanca and insists he sticks his neck out for nobody. The petty crook Ugarte leaves two stolen letters of transit with Rick shortly before he is arrested by the corrupt but charming police captain Louis Renault. Then Ilsa Lund arrives with her husband Victor Laszlo, a resistance hero the Germans, led by Major Strasser, are determined to keep in Casablanca. Ilsa and Rick had a love affair before the fall of France, and she abandoned him without explanation on the day they were to leave together. She later explains that she had believed Laszlo dead and learned he was alive that very day. Ilsa begs Rick for the letters and admits she still loves him. Rick appears to agree to run away with her, but at the airport he forces Renault to let Ilsa and Laszlo board the plane together, telling her she would regret staying. He shoots Strasser when the major tries to stop the flight, and Renault, instead of arresting Rick, orders his men to round up the usual suspects. The two men walk off into the fog to join the Free French.`,
    cast: cast(
      ["Humphrey Bogart", "Rick Blaine"],
      ["Ingrid Bergman", "Ilsa Lund"],
      ["Paul Henreid", "Victor Laszlo"],
      ["Claude Rains", "Captain Louis Renault"],
      ["Conrad Veidt", "Major Heinrich Strasser"],
      ["Sydney Greenstreet", "Signor Ferrari"],
      ["Peter Lorre", "Ugarte"],
      ["Dooley Wilson", "Sam"]
    ),
    source: wiki("Casablanca_(film)"),
    reviews: reviews(
      ["carol", 5, "Every line is quotable and the airport ending still gets me. Bogart and Bergman are perfect."],
      ["bob", 4, "Old-fashioned in places, but the story is tight and the supporting cast is a joy."],
      ["frank", 5, "A wartime romance that knows exactly when to be funny and when to break your heart."]
    ),
  },
  {
    title: "Citizen Kane",
    year: 1941,
    director: "Orson Welles",
    genre: "Drama",
    description:
      "A newspaper tycoon dies alone in his vast palace, whispering a single word: Rosebud. A reporter sets out to discover what it meant by interviewing the people who knew him, and their memories piece together the rise and fall of a brilliant, lonely man who could buy everything except love. A landmark of film storytelling and visual innovation.",
    plot: `Charles Foster Kane, one of the richest men in America, dies in his unfinished estate Xanadu, saying "Rosebud" as a snow globe falls from his hand. A newsreel sums up his public life, and reporter Jerry Thompson is assigned to find out what the last word meant. Through the memoirs of the banker Walter Thatcher and interviews with Kane's business manager Mr. Bernstein, his estranged friend Jedediah Leland, his second wife Susan Alexander and his butler, the story emerges in flashbacks. As a boy Kane was taken from his mother's Colorado boarding house to be raised by Thatcher after the family struck it rich. As a young man he took over a struggling newspaper and turned it into a sensational empire. His marriage to Emily Norton cooled, and his run for governor collapsed when his rival Jim Gettys exposed his affair with Susan. Kane married Susan and forced her into an opera career she had no talent for, building an opera house for her, until she attempted suicide and finally left him in Xanadu. Thompson concludes that no single word can explain a life. As workers burn Kane's belongings, the camera finds a childhood sled with the name Rosebud painted on it.`,
    cast: cast(
      ["Orson Welles", "Charles Foster Kane"],
      ["Joseph Cotten", "Jedediah Leland"],
      ["Dorothy Comingore", "Susan Alexander Kane"],
      ["Agnes Moorehead", "Mary Kane"],
      ["Ruth Warrick", "Emily Monroe Norton Kane"],
      ["Ray Collins", "Jim W. Gettys"],
      ["Everett Sloane", "Mr. Bernstein"],
      ["William Alland", "Jerry Thompson"],
      ["George Coulouris", "Walter Parks Thatcher"]
    ),
    source: wiki("Citizen_Kane"),
    reviews: reviews(
      ["alice", 4, "I finally see why film classes worship it. The camera work is decades ahead of its time."],
      ["dave", 3, "Technically brilliant, emotionally a bit cold. Kane is hard to care about."]
    ),
  },
  {
    title: "12 Angry Men",
    year: 1957,
    director: "Sidney Lumet",
    genre: "Drama",
    description:
      "Twelve jurors retire to a hot New York jury room to decide the fate of a teenager accused of killing his father. Eleven vote guilty at once; one man is not sure. Over a single afternoon, in a single room, his doubts force the others to look again at the evidence and at their own prejudices. A gripping courtroom drama with almost no courtroom.",
    plot: `After a murder trial, twelve jurors must reach a unanimous verdict on an eighteen-year-old from the slums accused of stabbing his father; a guilty verdict means the death penalty. The first vote is eleven to one for guilty, and Juror 8 explains that he simply wants to talk about it before sending a boy to die. He produces a switchblade identical to the supposedly unique murder weapon, which he bought in the boy's neighborhood. One by one the jurors reexamine the testimony: an old man downstairs could not have reached his door in time to see the boy flee, and the woman who claimed to see the killing across the train tracks wore glasses and would not have had them on in bed. Juror 10's bigotry and Juror 3's fury are exposed as the real reasons behind their votes, and the room turns against them. Juror 3, the last holdout, breaks down when he realizes he is punishing the defendant for his own estranged son, and finally votes not guilty. The jurors leave the courthouse and two of them exchange names before going their separate ways.`,
    cast: cast(
      ["Henry Fonda", "Juror 8"],
      ["Lee J. Cobb", "Juror 3"],
      ["Ed Begley", "Juror 10"],
      ["E. G. Marshall", "Juror 4"],
      ["Jack Warden", "Juror 7"],
      ["Martin Balsam", "Juror 1"],
      ["John Fiedler", "Juror 2"],
      ["Jack Klugman", "Juror 5"],
      ["Edward Binns", "Juror 6"],
      ["Joseph Sweeney", "Juror 9"],
      ["George Voskovec", "Juror 11"],
      ["Robert Webber", "Juror 12"]
    ),
    source: wiki("12_Angry_Men_(1957_film)"),
    reviews: reviews(
      ["erin", 5, "One room, twelve men, and it is more suspenseful than most action movies."],
      ["bob", 5, "A masterclass in writing. Every juror feels like a real person."],
      ["carol", 4, "The arguments hold up surprisingly well. A little stagey, but that's the point."]
    ),
  },
  {
    title: "Schindler's List",
    year: 1993,
    director: "Steven Spielberg",
    genre: "Drama",
    description:
      "In German-occupied Poland, an opportunistic businessman and Nazi party member opens a factory staffed with Jewish workers because they are cheap. As he witnesses the horror of the ghetto clearances and the labor camp run by a sadistic commandant, his factory gradually becomes a refuge, and he spends his fortune to save more than a thousand lives. A harrowing black-and-white account of the Holocaust.",
    plot: `In 1939 Oskar Schindler arrives in Kraków hoping to profit from the war. He charms Nazi officials with bribes and black-market luxuries and takes over an enamelware factory, leaving the work of running it to the Jewish accountant Itzhak Stern, who quietly hires Jews whose jobs as essential workers protect them from deportation. In 1943 Schindler watches the liquidation of the Kraków ghetto from a hillside and notices a little girl in a red coat among the victims. The survivors are sent to the Płaszów labor camp under SS commandant Amon Göth, who shoots prisoners at random from his balcony. Schindler cultivates Göth while protecting his workers, and his motives slowly shift from profit to rescue. When Płaszów is to be emptied and its prisoners sent to Auschwitz, Schindler and Stern draw up a list of more than a thousand workers whom Schindler buys from Göth to move to a new factory in his Czech hometown. When the women's train is diverted to Auschwitz by mistake, he bribes officials to get them out. The new factory deliberately produces no working shells. At the war's end Schindler, now a fugitive as a party member, breaks down over how many more he could have saved. The workers give him a ring inscribed with a Talmudic saying about saving one life.`,
    cast: cast(
      ["Liam Neeson", "Oskar Schindler"],
      ["Ben Kingsley", "Itzhak Stern"],
      ["Ralph Fiennes", "Amon Göth"],
      ["Caroline Goodall", "Emilie Schindler"],
      ["Jonathan Sagall", "Poldek Pfefferberg"],
      ["Embeth Davidtz", "Helen Hirsch"]
    ),
    source: wiki("Schindler%27s_List"),
    reviews: reviews(
      ["alice", 5, "Devastating and essential. I couldn't speak for a while after it ended."],
      ["frank", 5, "Fiennes is terrifying and Neeson's breakdown at the end is unforgettable."],
      ["dave", 4, "Very hard to watch, as it should be. Three hours that never feel padded."]
    ),
  },
  {
    title: "Forrest Gump",
    year: 1994,
    director: "Robert Zemeckis",
    genre: "Drama",
    description:
      "Sitting on a bench in Savannah, a kind-hearted man with a low IQ tells strangers the story of his remarkable life: from leg braces to college football, the Vietnam War, ping-pong diplomacy, a shrimping fortune and a run across America, he stumbles into the great moments of postwar American history. Through it all he never stops loving his troubled childhood friend Jenny.",
    plot: `Forrest Gump grows up in Greenbow, Alabama, with a devoted mother who fights for his education, and his only friend is a girl named Jenny. Fleeing bullies, he discovers he can run, which earns him a football scholarship to the University of Alabama. In Vietnam he befriends Bubba, who dreams of the shrimping business, and during an ambush he carries wounded men to safety, including his commander Lieutenant Dan Taylor, though Bubba dies in his arms. Forrest receives the Medal of Honor, becomes a ping-pong star on a tour of China, and keeps crossing paths with Jenny, whose life drifts through abuse, protest movements and drugs. Keeping a promise to Bubba, he buys a shrimping boat, and Lieutenant Dan, bitter after losing his legs, joins him; a hurricane leaves them with the only working boat and a fortune. After his mother dies, Jenny stays with him briefly and leaves, and Forrest starts running across the country for more than three years, attracting followers. Jenny eventually writes to him: she has a son, Forrest Jr. She is ill with an unknown virus, and they marry before she dies. Forrest raises their son and sees him off on the school bus.`,
    cast: cast(
      ["Tom Hanks", "Forrest Gump"],
      ["Robin Wright", "Jenny Curran"],
      ["Gary Sinise", "Lieutenant Dan Taylor"],
      ["Mykelti Williamson", "Benjamin Buford \"Bubba\" Blue"],
      ["Sally Field", "Mrs. Gump"],
      ["Haley Joel Osment", "Forrest Gump Jr."]
    ),
    source: wiki("Forrest_Gump"),
    reviews: reviews(
      ["carol", 5, "Funny, sad and sweet. Hanks makes Forrest completely believable."],
      ["erin", 3, "Charming, but it treats Jenny's life as a cautionary tale. Haven't loved it on rewatch."],
      ["bob", 4, "The visual effects inserting him into history still look great."]
    ),
  },
  {
    title: "One Flew Over the Cuckoo's Nest",
    year: 1975,
    director: "Miloš Forman",
    genre: "Drama",
    description:
      "A rowdy convict fakes insanity to serve his sentence in a psychiatric hospital instead of a prison work farm. On the ward he rallies the patients against the cold, controlling head nurse, bringing them gambling, basketball and a stolen fishing trip, but his rebellion has a terrible price. A darkly funny, heartbreaking story about freedom and institutional power.",
    plot: `Randle McMurphy, serving a short sentence, gets himself transferred to an Oregon state mental hospital expecting an easy ride. The ward is ruled by Nurse Ratched, whose calm routines and group therapy sessions keep the patients timid and dependent. McMurphy bets he can rattle her and turns the ward upside down: he gambles with the men, pushes for the World Series on TV, plays basketball with the towering Chief Bromden, who pretends to be deaf and mute, and hijacks a bus to take the patients deep-sea fishing. He learns that, unlike a prison sentence, his commitment has no end date, and that most of the other men are there voluntarily. After a fight he is given electroconvulsive therapy. He plans an escape with the Chief and throws a late-night party on the ward with smuggled women and liquor, but falls asleep. In the morning Ratched finds the stuttering Billy Bibbit with one of the women and threatens to tell his mother; Billy kills himself. McMurphy attacks Ratched and nearly strangles her. He is lobotomized. The Chief, unwilling to leave his friend that way, smothers him with a pillow, then lifts a heavy hydrotherapy console, throws it through a window and escapes.`,
    cast: cast(
      ["Jack Nicholson", "Randle McMurphy"],
      ["Louise Fletcher", "Nurse Mildred Ratched"],
      ["Will Sampson", "Chief Bromden"],
      ["William Redfield", "Dale Harding"],
      ["Brad Dourif", "Billy Bibbit"],
      ["Sydney Lassick", "Charlie Cheswick"],
      ["Christopher Lloyd", "Max Taber"],
      ["Danny DeVito", "Martini"]
    ),
    source: wiki("One_Flew_Over_the_Cuckoo%27s_Nest_(film)"),
    reviews: reviews(
      ["dave", 5, "Nicholson at his best, and Nurse Ratched is one of the great quiet villains."],
      ["alice", 4, "Very funny until it isn't. The ending is brutal."]
    ),
  },
  {
    title: "Good Will Hunting",
    year: 1997,
    director: "Gus Van Sant",
    genre: "Drama",
    description:
      "A brilliant but troubled young janitor at MIT secretly solves a math problem that stumps the graduate students. To avoid jail after a fight, he must study with a famous professor and see a therapist. It is a grieving, plain-spoken counselor who finally gets through to him. A warm drama about friendship, talent and facing the past.",
    plot: `Will Hunting is a self-taught genius from South Boston who works as a janitor at MIT and spends his nights drinking and fighting with his best friend Chuck and their crew. When he anonymously solves a difficult problem left on a hallway blackboard, Professor Gerald Lambeau tracks him down, only to find him in court for assaulting a police officer. Lambeau arranges his release on two conditions: weekly math sessions and therapy. Will humiliates several therapists until Lambeau turns to his old college roommate Sean Maguire, a community college psychology teacher still mourning his wife. Sean refuses to be intimidated, and slowly the two build trust. Meanwhile Will falls for Skylar, a Harvard student, but pushes her away when she asks him to move to California with her. He turns down the jobs Lambeau lines up. Chuck tells Will that the best day of his life would be arriving at Will's house and finding him gone. In a key session, Sean repeats that the abuse Will suffered as a child was not his fault until Will breaks down. Sean decides to travel, and Will leaves Boston in a car his friends rebuilt for him, heading west to find Skylar.`,
    cast: cast(
      ["Matt Damon", "Will Hunting"],
      ["Robin Williams", "Sean Maguire"],
      ["Ben Affleck", "Chuck Sullivan"],
      ["Stellan Skarsgård", "Gerald Lambeau"],
      ["Minnie Driver", "Skylar"],
      ["Casey Affleck", "Morgan O'Mally"]
    ),
    source: wiki("Good_Will_Hunting"),
    reviews: reviews(
      ["frank", 5, "Robin Williams' bench speech is one of the best scenes ever written."],
      ["carol", 4, "Big heart, great Boston atmosphere. Skylar deserved more scenes."],
      ["bob", 3, "Good performances but the genius-with-a-past story is predictable."]
    ),
  },
  {
    title: "Fight Club",
    year: 1999,
    director: "David Fincher",
    genre: "Drama",
    description:
      "An insomniac office worker who fills his life with furniture catalogs meets a charismatic soap salesman, and together they start an underground club where men fight bare-knuckled to feel alive. The club grows into something much larger and more dangerous. A dark, satirical thriller about consumerism, masculinity and identity, with a famous twist.",
    plot: `The unnamed narrator, a car-company recall specialist, suffers from chronic insomnia and finds relief by pretending to be ill at support groups, until another impostor, Marla Singer, ruins the ritual for him. On a business flight he meets Tyler Durden, a soap salesman. When the narrator's condo explodes, he moves into Tyler's crumbling house, and after Tyler asks him to hit him in a bar parking lot, the two start Fight Club in a basement. Clubs spread to other cities. Tyler begins a sexual relationship with Marla and turns the club into Project Mayhem, an army of followers who carry out acts of vandalism against corporate America. After a member, Bob, is shot dead during a mission, the narrator tries to stop the project and discovers that people everywhere recognize him as Tyler: Tyler is his own split personality, active while he thinks he is asleep. Tyler's plan is to blow up the headquarters of the credit card companies and erase the debt record. The narrator fails to stop the bombs, then puts a gun in his mouth and shoots through his cheek, killing Tyler. Holding Marla's hand, he watches the buildings collapse.`,
    cast: cast(
      ["Edward Norton", "The Narrator"],
      ["Brad Pitt", "Tyler Durden"],
      ["Helena Bonham Carter", "Marla Singer"],
      ["Meat Loaf", "Robert \"Bob\" Paulson"],
      ["Jared Leto", "Angel Face"],
      ["Zach Grenier", "Richard Chesler"]
    ),
    source: wiki("Fight_Club"),
    reviews: reviews(
      ["dave", 5, "Rewatching it knowing the twist is a whole new movie. So many clues."],
      ["erin", 2, "Stylish, but a lot of fans miss that it's satire. Not my thing."],
      ["frank", 4, "Fincher's direction is razor sharp and Pitt is magnetic."]
    ),
  },
  {
    title: "The Green Mile",
    year: 1999,
    director: "Frank Darabont",
    genre: "Drama",
    description:
      "In 1935, the head guard of a Louisiana death row meets a gentle giant convicted of murdering two little girls. The prisoner has a mysterious gift of healing, and as the guards witness one miracle after another, they must face the fact that they may be about to execute an innocent man. A moving supernatural prison drama told in flashback.",
    plot: `In a nursing home, the elderly Paul Edgecomb recalls 1935, when he supervised the death row block of Cold Mountain Penitentiary, nicknamed the Green Mile for its floor. The new prisoner, John Coffey, is a huge, childlike Black man convicted of raping and murdering two white girls. The block also holds the gentle Eduard Delacroix, who tames a mouse called Mr. Jingles, and the violent "Wild Bill" Wharton, while the sadistic guard Percy Wetmore, protected by family connections, torments everyone. Coffey cures Paul's urinary infection by touch and revives the mouse after Percy crushes it. Percy deliberately sabotages Delacroix's execution so that he dies horribly. Paul and his men secretly take Coffey to the warden's house, where he draws a brain tumor out of the warden's wife, then releases the sickness into Percy, who shoots Wharton dead and falls into a catatonic state. Coffey shows Paul through a vision that Wharton was the real killer of the girls. Paul offers to help him escape, but Coffey, tired of the cruelty he feels in the world, asks to go through with the execution. Paul reveals that he is now 108 years old, his life extended by Coffey's gift, and Mr. Jingles is still alive.`,
    cast: cast(
      ["Tom Hanks", "Paul Edgecomb"],
      ["David Morse", "Brutus \"Brutal\" Howell"],
      ["Michael Clarke Duncan", "John Coffey"],
      ["Bonnie Hunt", "Jan Edgecomb"],
      ["James Cromwell", "Warden Hal Moores"],
      ["Michael Jeter", "Eduard Delacroix"],
      ["Sam Rockwell", "William \"Wild Bill\" Wharton"],
      ["Doug Hutchison", "Percy Wetmore"],
      ["Barry Pepper", "Dean Stanton"]
    ),
    source: wiki("The_Green_Mile_(film)"),
    reviews: reviews(
      ["alice", 5, "Michael Clarke Duncan breaks my heart every time."],
      ["bob", 3, "Moving, but over three hours long and very sentimental."]
    ),
  },
  {
    title: "Whiplash",
    year: 2014,
    director: "Damien Chazelle",
    genre: "Drama",
    description:
      "A young jazz drummer at an elite New York music conservatory is picked for the studio band of a legendary instructor who pushes his students with humiliation, fear and thrown chairs. Desperate to become one of the greats, the drummer practices until his hands bleed. A tense, electrifying drama about ambition and abuse that plays like a thriller.",
    plot: `Andrew Neiman, a first-year drummer at the prestigious Shaffer Conservatory, is invited into the studio band of the feared conductor Terence Fletcher. Fletcher's rehearsals are psychological warfare: he insults, slaps and pits players against each other, and Andrew is pushed to practice obsessively. He breaks up with his girlfriend Nicole so nothing can distract him. On the day of an important competition, his bus breaks down; he rents a car, forgets his sticks, races back, is hit by a truck, and crawls onto the stage bloodied, unable to play. When Fletcher dismisses him, Andrew attacks him in front of the audience and is expelled. A lawyer representing the parents of a former student who killed himself persuades Andrew to testify anonymously, and Fletcher is fired. Months later Andrew runs into Fletcher at a jazz club, and Fletcher invites him to drum at a festival concert. On stage Fletcher reveals he knows about the testimony and starts a piece Andrew was never given the music for. Humiliated, Andrew walks off, then returns, cues the band himself into "Caravan" and plays a ferocious extended solo that finally earns Fletcher's approving nod.`,
    cast: cast(
      ["Miles Teller", "Andrew Neiman"],
      ["J. K. Simmons", "Terence Fletcher"],
      ["Paul Reiser", "Jim Neiman"],
      ["Melissa Benoist", "Nicole"],
      ["Austin Stowell", "Ryan Connolly"],
      ["Nate Lang", "Carl Tanner"]
    ),
    source: wiki("Whiplash_(2014_film)"),
    reviews: reviews(
      ["erin", 5, "The last ten minutes are the most intense drum solo ever filmed. I forgot to breathe."],
      ["carol", 4, "J. K. Simmons is terrifying. Not sure the movie fully condemns him, which is interesting."],
      ["dave", 5, "A thriller disguised as a music movie."]
    ),
  },
  {
    title: "The Social Network",
    year: 2010,
    director: "David Fincher",
    genre: "Drama",
    description:
      "A brilliant, socially awkward Harvard student builds a campus networking website that grows into a global company worth billions, and loses his only real friend along the way. Told through two lawsuits brought against him, it is a fast, sharply written drama about ambition, betrayal and the founding of Facebook.",
    plot: `In 2003, Harvard sophomore Mark Zuckerberg is dumped by his girlfriend Erica Albright, writes insulting blog posts about her, and builds Facemash, a site rating female students, which crashes the campus network. The Winklevoss twins and their partner Divya Narendra recruit him to build a Harvard dating site, but Mark instead creates TheFacebook with money from his friend Eduardo Saverin, who becomes CFO. The site spreads to other universities. Napster co-founder Sean Parker charms Mark and convinces him to move the company to Palo Alto, while Eduardo stays in New York chasing advertisers and feels sidelined. With Parker's help, new investment is arranged so that Eduardo's share is diluted from about a third to a fraction of a percent, and he is forced out. The story is told in flashbacks from two depositions: the Winklevoss twins and Narendra sue for stealing their idea, and Eduardo sues for being cheated. Parker is pushed aside after a party ends in a drug arrest. A junior lawyer tells Mark that both cases will be settled. Alone, Mark sends a friend request to Erica and keeps refreshing the page.`,
    cast: cast(
      ["Jesse Eisenberg", "Mark Zuckerberg"],
      ["Andrew Garfield", "Eduardo Saverin"],
      ["Justin Timberlake", "Sean Parker"],
      ["Armie Hammer", "Cameron and Tyler Winklevoss"],
      ["Max Minghella", "Divya Narendra"],
      ["Rooney Mara", "Erica Albright"]
    ),
    source: wiki("The_Social_Network"),
    reviews: reviews(
      ["bob", 5, "The dialogue is so fast and sharp. Coding never looked this exciting."],
      ["alice", 4, "Great score and a great Garfield. Probably not very fair to the real people."]
    ),
  },
  {
    title: "Rocky",
    year: 1976,
    director: "John G. Avildsen",
    genre: "Sports",
    description:
      "A small-time Philadelphia boxer who collects debts for a loan shark gets a once-in-a-lifetime shot at the world heavyweight title when the champion picks an unknown as a publicity stunt. While training for the fight he falls for a painfully shy pet-shop clerk. An underdog story about self-respect that became an icon of sports movies.",
    plot: `Rocky Balboa, a 30-year-old club fighter, earns his living as an enforcer for a loan shark and is told by his gym's trainer, Mickey, that he has wasted his talent. He awkwardly courts Adrian, the timid sister of his friend Paulie, and their relationship slowly blossoms. Heavyweight champion Apollo Creed's opponent for a Bicentennial title fight is injured, and Apollo decides to give a local unknown a chance as a patriotic gimmick, choosing Rocky because of his nickname, the Italian Stallion. Mickey offers to train him, and after an angry confrontation about the years of neglect, Rocky accepts. He trains in his own way, punching frozen carcasses in Paulie's meat-packing plant and running through Philadelphia until he can sprint up the steps of the art museum. The night before the fight he admits to Adrian that he cannot win; he only wants to go the distance, to prove he is not just another bum. In the fight, Rocky knocks Apollo down in the first round and the bout becomes a brutal battle lasting all fifteen rounds. Apollo wins by split decision, but Rocky ignores the announcement, calling out for Adrian, and they embrace in the ring.`,
    cast: cast(
      ["Sylvester Stallone", "Rocky Balboa"],
      ["Talia Shire", "Adrian Pennino"],
      ["Burt Young", "Paulie Pennino"],
      ["Carl Weathers", "Apollo Creed"],
      ["Burgess Meredith", "Mickey Goldmill"]
    ),
    source: wiki("Rocky"),
    reviews: reviews(
      ["frank", 5, "Still the best underdog story. The training montage gives me chills."],
      ["erin", 4, "More of a love story than a boxing movie, and better for it."],
      ["carol", 3, "Slow first half, but the fight is great."]
    ),
  },
  {
    title: "Dead Poets Society",
    year: 1989,
    director: "Peter Weir",
    genre: "Drama",
    description:
      "At a strict New England prep school in 1959, an unconventional English teacher urges his students to seize the day, think for themselves and fall in love with poetry. Inspired, a group of boys revive a secret poetry society, but their newfound freedom collides with the expectations of their parents and the school. A moving drama about youth, conformity and inspiration.",
    plot: `At Welton Academy, a conservative Vermont boarding school, the new English teacher John Keating, a former student, has the boys tear the introduction out of their poetry textbook, stand on their desks to see the world differently and remember that they will one day die, so they should seize the day. Neil Perry discovers that Keating belonged to the Dead Poets Society and revives it with his friends, including the shy new student Todd Anderson, meeting in a cave to read poetry. Knox Overstreet pursues a girl he has fallen for, Charlie Dalton publishes a prank article demanding girls be admitted, and Todd learns to speak up. Neil, whose controlling father has mapped out his career as a doctor, secretly wins the role of Puck in a production of A Midsummer Night's Dream. His father discovers this, and after the triumphant performance announces that he is withdrawing Neil from Welton and sending him to military school. That night Neil shoots himself. The school needs someone to blame, the boys are pressured into signing statements against Keating, and he is fired. As Keating collects his belongings, Todd stands on his desk and says "O Captain! My Captain!", and one by one most of the class does the same.`,
    cast: cast(
      ["Robin Williams", "John Keating"],
      ["Robert Sean Leonard", "Neil Perry"],
      ["Ethan Hawke", "Todd Anderson"],
      ["Josh Charles", "Knox Overstreet"],
      ["Gale Hansen", "Charlie Dalton"],
      ["Kurtwood Smith", "Mr. Perry"],
      ["Norman Lloyd", "Mr. Nolan"]
    ),
    source: wiki("Dead_Poets_Society"),
    reviews: reviews(
      ["alice", 5, "Made me want to become a teacher. The final scene always makes me cry."],
      ["dave", 4, "Sentimental, but Robin Williams sells every line."]
    ),
  },
  {
    title: "The Pianist",
    year: 2002,
    director: "Roman Polanski",
    genre: "War",
    description:
      "A celebrated Polish-Jewish pianist survives the Nazi occupation of Warsaw by hiding in the ruins of the city after his family is deported. Based on the memoir of Władysław Szpilman, it is an unsentimental account of survival through luck, the kindness of strangers and, in the end, an unexpected act of mercy from a German officer.",
    plot: `In 1939, Władysław Szpilman is playing Chopin on Polish radio when German bombs hit the station. Under the occupation, his family is forced into the Warsaw Ghetto, where they endure starvation and random killings. In 1942, as the family is being loaded onto a train to the Treblinka extermination camp, a Jewish policeman pulls Szpilman out of the line, and he never sees his family again. He works as a laborer, helps smuggle weapons for the coming ghetto uprising, and then escapes to the Aryan side, where non-Jewish friends and members of the resistance hide him in a series of apartments. He watches the ghetto uprising and later the Warsaw Uprising from his windows, survives illness and near starvation, and is left alone as the city is destroyed. While searching for food in a ruined house, he is discovered by German officer Wilm Hosenfeld, who asks him to play. Szpilman, emaciated, performs a Chopin ballade on an abandoned piano. Hosenfeld lets him hide in the attic, brings him food and gives him his coat before the Germans retreat. After the war Hosenfeld dies in a Soviet prisoner-of-war camp, and Szpilman returns to playing on Polish radio.`,
    cast: cast(
      ["Adrien Brody", "Władysław Szpilman"],
      ["Thomas Kretschmann", "Captain Wilm Hosenfeld"],
      ["Frank Finlay", "Father"],
      ["Maureen Lipman", "Mother"],
      ["Emilia Fox", "Dorota"],
      ["Ed Stoppard", "Henryk"]
    ),
    source: wiki("The_Pianist_(2002_film)"),
    reviews: reviews(
      ["carol", 5, "The scene where he plays for the German officer is unforgettable."],
      ["bob", 4, "Quiet, bleak and very powerful. Brody disappears into the role."]
    ),
  },
  {
    title: "Life Is Beautiful",
    year: 1997,
    director: "Roberto Benigni",
    genre: "Drama",
    description:
      "A cheerful Jewish-Italian waiter wins the heart of a schoolteacher with clownish charm. Years later, when he and their young son are deported to a Nazi concentration camp, he uses his imagination to protect the boy, convincing him that the camp is an elaborate game whose winner gets a real tank. A bittersweet comedy-drama about love and hope.",
    plot: `In 1939, Guido Orefice arrives in Arezzo, Tuscany, to work as a waiter in his uncle's hotel and dreams of opening a bookshop. He keeps running into the schoolteacher Dora, whom he calls his princess, and through a series of comic coincidences wins her away from her pompous fascist fiancé, riding into her engagement party on a horse painted by anti-Semitic vandals. Years later they are married with a young son, Giosuè, while racial laws tighten around them. On Giosuè's birthday in 1944, Guido, his uncle and the boy are deported to a concentration camp, and Dora, who is not Jewish, insists on boarding the train. To protect his son, Guido tells him they are playing a game: by hiding, staying quiet and not asking for food, he can earn points, and the first to reach a thousand wins a real tank. Guido sustains the illusion with humor and invention, even broadcasting a message to Dora over the camp loudspeakers. As the Germans abandon the camp, Guido hides Giosuè in a metal box and goes searching for Dora, but he is caught and shot. In the morning the boy emerges into the empty camp as an American tank rolls in, and he is reunited with his mother.`,
    cast: cast(
      ["Roberto Benigni", "Guido Orefice"],
      ["Nicoletta Braschi", "Dora"],
      ["Giorgio Cantarini", "Giosuè Orefice"],
      ["Giustino Durano", "Uncle Eliseo"],
      ["Horst Buchholz", "Dr. Lessing"]
    ),
    source: wiki("Life_Is_Beautiful"),
    reviews: reviews(
      ["erin", 5, "I laughed for an hour and cried for the next. Benigni's energy is unbelievable."],
      ["frank", 3, "The tone shift is risky. It mostly works, but the comedy is very broad."],
      ["alice", 4, "A father's love story more than a Holocaust film. The ending is perfect."]
    ),
  },
  {
    title: "Amadeus",
    year: 1984,
    director: "Miloš Forman",
    genre: "Drama",
    description:
      "An aged court composer, now confined to an asylum, confesses that he destroyed Wolfgang Amadeus Mozart. Told in flashback, it is the story of a devout, hardworking musician consumed by envy for a crude, childish young man to whom God seems to have given all the genius. A lavish, fictionalized period drama full of glorious music.",
    plot: `In 1823, the elderly Antonio Salieri cries out that he killed Mozart and cuts his own throat. Recovering in an asylum, he tells his story to a young priest. As a boy he promised God his chastity and devotion in exchange for musical fame, and he became court composer to Emperor Joseph II in Vienna. Then the young Mozart arrives: vulgar, giggling and immature, yet writing music of effortless perfection. Salieri recognizes it as the voice of God and feels mocked. He renounces his faith and resolves to destroy Mozart, blocking his appointments while pretending to be his friend. He plants a maid in Mozart's household to spy on him. Mozart marries Constanze, drinks, overspends and struggles for money, and after the death of his stern father Leopold he writes the dark opera Don Giovanni. Salieri, disguised in a mask like the one Leopold wore at a party, commissions a requiem from him, intending to pass it off as his own at Mozart's funeral. Exhausted and ill, Mozart collapses during a performance of The Magic Flute, and Salieri helps him write the Requiem through the night. Mozart dies the next day and is buried in a pauper's grave. Salieri, wheeled through the asylum, absolves the mediocrities of the world.`,
    cast: cast(
      ["F. Murray Abraham", "Antonio Salieri"],
      ["Tom Hulce", "Wolfgang Amadeus Mozart"],
      ["Elizabeth Berridge", "Constanze Mozart"],
      ["Simon Callow", "Emanuel Schikaneder"],
      ["Roy Dotrice", "Leopold Mozart"],
      ["Jeffrey Jones", "Emperor Joseph II"]
    ),
    source: wiki("Amadeus_(film)"),
    reviews: reviews(
      ["bob", 5, "Not history, but a fantastic story about envy. The music is glorious."],
      ["carol", 4, "Hulce's laugh is unforgettable. A bit long in the director's cut."]
    ),
  },
  {
    title: "Gladiator",
    year: 2000,
    director: "Ridley Scott",
    genre: "Action",
    description:
      "A loyal Roman general is betrayed when the emperor's ambitious son murders his father and seizes the throne. Condemned to death, his family slaughtered, the general is sold into slavery and becomes a gladiator, fighting his way to the Colosseum in Rome to take revenge on the new emperor. A sweeping historical epic with spectacular arena battles.",
    plot: `In 180 AD, General Maximus Decimus Meridius leads the Roman army to victory in Germania. The dying Emperor Marcus Aurelius tells Maximus he wants him to succeed him and return power to the Senate. When Marcus tells his son Commodus, Commodus smothers his father and claims the throne. Maximus refuses to swear loyalty, escapes his execution and rides home to Spain, only to find his wife and son crucified and burned. He collapses and is taken by slave traders, then bought by Proximo, a former gladiator who runs a school in the provinces. Maximus becomes a crowd favorite and is brought to Rome for the games Commodus holds in the Colosseum. There he leads his fellow gladiators to an unexpected victory in a re-enactment of Carthage, reveals his identity to Commodus, and survives a rigged fight against a champion and tigers. With Commodus's sister Lucilla and the senator Gracchus, he plans to rejoin his army, but the plot is betrayed and Proximo is killed. Commodus challenges Maximus to a duel in the arena after stabbing him secretly to weaken him. Maximus kills Commodus, asks that the republic be restored, and dies, joining his family in the afterlife.`,
    cast: cast(
      ["Russell Crowe", "Maximus Decimus Meridius"],
      ["Joaquin Phoenix", "Commodus"],
      ["Connie Nielsen", "Lucilla"],
      ["Oliver Reed", "Proximo"],
      ["Derek Jacobi", "Senator Gracchus"],
      ["Djimon Hounsou", "Juba"],
      ["Richard Harris", "Marcus Aurelius"]
    ),
    source: wiki("Gladiator_(2000_film)"),
    reviews: reviews(
      ["dave", 5, "Epic in every sense. Crowe and Phoenix make a perfect hero and villain."],
      ["frank", 4, "The arena fights are fantastic. History buffs will cringe though."],
      ["erin", 4, "The score is gorgeous, especially at the end."]
    ),
  },
  {
    title: "Braveheart",
    year: 1995,
    director: "Mel Gibson",
    genre: "War",
    description:
      "In 13th-century Scotland, a commoner whose wife is murdered by English soldiers leads a rebellion against the brutal King Edward I. His army wins astonishing battles, but he is betrayed by the Scottish nobles he fights for. A loosely historical epic about William Wallace, freedom and betrayal, with huge battle scenes.",
    plot: `After King Edward I, called Longshanks, takes control of Scotland, the young William Wallace loses his father and brother in the fighting and is raised abroad by his uncle. Returning home as a grown man, he secretly marries his childhood sweetheart Murron to avoid the lord's right claimed by English nobles. When an English soldier attacks her and she fights back, she is publicly executed, and Wallace slaughters the garrison in revenge. His rebellion grows into an army that defeats a larger English force at Stirling and sacks York. Longshanks sends his son's wife, Princess Isabella, to negotiate; she is drawn to Wallace and later warns him of traps. At the Battle of Falkirk, Scottish nobles bribed by Longshanks desert him, and Wallace discovers that Robert the Bruce, the noble he hoped would lead Scotland, fought on the English side. Wallace keeps fighting as a guerrilla, kills the treacherous nobles, and is eventually betrayed and captured. In London he is tortured and offered a merciful death if he begs for mercy, but he shouts "Freedom!" before he is beheaded. Years later, Robert the Bruce leads the Scots to victory at Bannockburn in Wallace's name.`,
    cast: cast(
      ["Mel Gibson", "William Wallace"],
      ["Sophie Marceau", "Princess Isabella"],
      ["Patrick McGoohan", "King Edward I \"Longshanks\""],
      ["Catherine McCormack", "Murron MacClannough"],
      ["Brendan Gleeson", "Hamish Campbell"],
      ["Angus Macfadyen", "Robert the Bruce"],
      ["David O'Hara", "Stephen"]
    ),
    source: wiki("Braveheart"),
    reviews: reviews(
      ["frank", 4, "The battle scenes are huge and the speech before Stirling is iconic."],
      ["bob", 2, "Wildly inaccurate history and far too long."],
      ["alice", 4, "Emotional and rousing, even if you know it's a legend."]
    ),
  },
  {
    title: "Saving Private Ryan",
    year: 1998,
    director: "Steven Spielberg",
    genre: "War",
    description:
      "After the D-Day landings, a weary U.S. Army captain leads a small squad deep into Normandy to find a single paratrooper whose three brothers have all been killed in action, so he can be sent home to his mother. The men question why their lives should be risked for one. A World War II drama famous for its brutally realistic opening battle.",
    plot: `On June 6, 1944, Captain John Miller's company survives the carnage of the landing on Omaha Beach. In Washington, officials learn that three of the four Ryan brothers have been killed, and General Marshall orders that the fourth, Private James Ryan of the 101st Airborne, somewhere in Normandy, be found and sent home. Miller, a schoolteacher in civilian life whose hand trembles, takes a squad including Sergeant Horvath, the sniper Jackson, the medic Wade and the inexperienced translator Upham. Private Caparzo is shot by a sniper while trying to help a French girl, and Wade dies after an assault on a German machine-gun nest. Against the squad's wishes, Miller releases a captured German soldier. They finally find Ryan in the village of Ramelle, where a few paratroopers are holding a vital bridge. Ryan refuses to abandon the men who are now his only brothers, so Miller's squad stays to defend the bridge. German tanks attack, and most of the squad are killed, including Horvath and Jackson; Upham, frozen with fear, fails to save Mellish and later shoots the German they released. Miller is mortally wounded and with his last breath tells Ryan to earn this. Decades later, an elderly Ryan visits Miller's grave and asks his wife whether he has lived a good life.`,
    cast: cast(
      ["Tom Hanks", "Captain John H. Miller"],
      ["Tom Sizemore", "Technical Sergeant Mike Horvath"],
      ["Edward Burns", "Private Richard Reiben"],
      ["Barry Pepper", "Private Daniel Jackson"],
      ["Adam Goldberg", "Private Stanley Mellish"],
      ["Vin Diesel", "Private Adrian Caparzo"],
      ["Giovanni Ribisi", "T/4 Medic Irwin Wade"],
      ["Jeremy Davies", "Corporal Timothy Upham"],
      ["Matt Damon", "Private James Francis Ryan"]
    ),
    source: wiki("Saving_Private_Ryan"),
    reviews: reviews(
      ["dave", 5, "The first twenty-five minutes are the most intense war footage I've seen."],
      ["carol", 4, "Hanks is wonderful. The framing scenes are a little sentimental."],
      ["erin", 5, "Raw and humane. Upham's story is the one that stays with me."]
    ),
  },
  {
    title: "Apocalypse Now",
    year: 1979,
    director: "Francis Ford Coppola",
    genre: "War",
    description:
      "During the Vietnam War, a burned-out Army captain is sent on a secret mission up a jungle river into Cambodia to assassinate a decorated colonel who has gone insane and rules a native tribe as a god. The journey becomes a hallucinatory descent into the madness of war. Loosely based on Joseph Conrad's Heart of Darkness.",
    plot: `In Saigon, Captain Benjamin Willard, a special operations officer drinking himself apart in a hotel room, is summoned by intelligence officers and given a mission that officially does not exist: travel up the Nung River and terminate Colonel Walter Kurtz, a brilliant Green Beret officer who has gone rogue and commands his own army of Montagnard tribesmen in Cambodia. Willard boards a navy patrol boat crewed by Chief Phillips, the surfer Lance, the cook Chef and the teenage gunner Clean. To get the boat into the river mouth they need the help of Lieutenant Colonel Kilgore, an air cavalry commander who attacks a Vietnamese village with helicopters blaring Wagner so his men can surf the beach. As they go upriver, they witness a chaotic USO show with Playboy Playmates, massacre the family on a sampan during a panicked search, and pass a lawless bridge outpost with no commander. Clean and Chief are killed. Reading Kurtz's dossier, Willard grows fascinated by him. At Kurtz's compound, filled with corpses and worshippers, a manic American photojournalist greets them. Kurtz holds Willard captive and talks of horror and moral terror. During a ritual sacrifice of a water buffalo, Willard kills Kurtz with a machete. Kurtz whispers "The horror," and Willard leaves with Lance as the tribe lays down its weapons.`,
    cast: cast(
      ["Marlon Brando", "Colonel Walter E. Kurtz"],
      ["Robert Duvall", "Lieutenant Colonel Bill Kilgore"],
      ["Martin Sheen", "Captain Benjamin L. Willard"],
      ["Frederic Forrest", "Jay \"Chef\" Hicks"],
      ["Albert Hall", "Chief Phillips"],
      ["Sam Bottoms", "Lance B. Johnson"],
      ["Laurence Fishburne", "Tyrone \"Clean\" Miller"],
      ["Dennis Hopper", "Photojournalist"]
    ),
    source: wiki("Apocalypse_Now"),
    reviews: reviews(
      ["bob", 5, "A fever dream of a war movie. The helicopter attack is jaw-dropping."],
      ["alice", 3, "Incredible images, but Brando's part drags."]
    ),
  },
  {
    title: "Full Metal Jacket",
    year: 1987,
    director: "Stanley Kubrick",
    genre: "War",
    description:
      "A group of Marine recruits is broken down and rebuilt as killers by a merciless drill instructor at Parris Island, with tragic results for one of them. The story then follows a wisecracking recruit, now a military journalist, into the street fighting of the Tet Offensive in Vietnam. A cold, darkly comic film in two contrasting halves.",
    plot: `At the Marine Corps training depot on Parris Island, Gunnery Sergeant Hartman subjects a platoon of recruits to relentless verbal abuse. He nicknames the joking J. T. Davis "Joker" and the overweight, clumsy Leonard Lawrence "Gomer Pyle." Pyle's failures lead Hartman to punish the whole platoon, and the recruits beat Pyle in his bunk at night. Pyle withdraws into himself, becomes a superb marksman, and begins talking to his rifle. On the last night of training, Joker finds him in the latrine with a loaded rifle; Pyle shoots Hartman dead and then kills himself. In Vietnam in 1968, Joker is a correspondent for the military newspaper Stars and Stripes, wearing a peace badge on his uniform and "Born to Kill" on his helmet. During the Tet Offensive he is sent to the battle of Huế and joins a squad including his training friend Cowboy and the aggressive machine gunner Animal Mother. A hidden sniper picks off members of the squad, including Cowboy. Joker finds the sniper, a teenage girl, but his rifle jams; a comrade shoots her, and as she lies dying and begs to be killed, Joker shoots her. The Marines march through the burning city at night, singing the Mickey Mouse Club song.`,
    cast: cast(
      ["Matthew Modine", "Private J. T. \"Joker\" Davis"],
      ["Adam Baldwin", "Animal Mother"],
      ["Vincent D'Onofrio", "Private Leonard \"Gomer Pyle\" Lawrence"],
      ["R. Lee Ermey", "Gunnery Sergeant Hartman"],
      ["Dorian Harewood", "Eightball"],
      ["Arliss Howard", "Cowboy"]
    ),
    source: wiki("Full_Metal_Jacket"),
    reviews: reviews(
      ["frank", 5, "The boot camp half is a masterpiece. Ermey owns every second."],
      ["carol", 3, "The second half never matches the first."],
      ["dave", 4, "Cold and unsettling in the best Kubrick way."]
    ),
  },
  {
    title: "Lawrence of Arabia",
    year: 1962,
    director: "David Lean",
    genre: "Adventure",
    description:
      "During World War I, an eccentric young British officer is sent to the Arabian desert to assess the Arab revolt against the Ottoman Empire. He unites the rival tribes, leads daring raids across impossible terrain and becomes a legend, but the war and his own ambitions change him. A vast desert epic about T. E. Lawrence.",
    plot: `The film opens in 1935 with T. E. Lawrence's death in a motorcycle accident in England, and mourners at his memorial disagree about what kind of man he was. In 1916, Lawrence is a junior officer in Cairo, clever and insubordinate, sent to find Prince Faisal and judge the prospects of his revolt against the Turks. In the desert he meets Sherif Ali, who shoots Lawrence's guide for drinking from his well. Lawrence persuades Faisal to let him lead fifty men across the deadly Nefud Desert to capture the port of Aqaba from the land side, where its guns cannot defend it. He goes back alone to rescue a straggler, Gasim, winning the Arabs' devotion, and recruits Auda abu Tayi of the Howeitat. After they take Aqaba, General Allenby supplies him with weapons and money, and Lawrence leads raids on Turkish trains, becoming famous through an American journalist. He is captured and abused by a Turkish bey in Deraa and returns shaken. At Tafas he leads a massacre of retreating Turkish soldiers. His forces reach Damascus before the British, but the Arab council quarrels and cannot run the city, and the British and French take control. Lawrence, now a colonel with no further use, is sent home.`,
    cast: cast(
      ["Peter O'Toole", "T. E. Lawrence"],
      ["Alec Guinness", "Prince Faisal"],
      ["Anthony Quinn", "Auda abu Tayi"],
      ["Jack Hawkins", "General Allenby"],
      ["Omar Sharif", "Sherif Ali"],
      ["José Ferrer", "Turkish Bey"],
      ["Anthony Quayle", "Colonel Brighton"],
      ["Claude Rains", "Mr. Dryden"]
    ),
    source: wiki("Lawrence_of_Arabia_(film)"),
    reviews: reviews(
      ["erin", 5, "Watch it on the biggest screen you can find. The desert shots are breathtaking."],
      ["bob", 3, "Beautiful, but nearly four hours is a commitment."]
    ),
  },
];
