import type { Level } from "./types.ts";

// The animals and things below are a selection from the category list of Google's
// Quick, Draw! dataset, https://github.com/googlecreativelab/quickdraw-dataset, made
// available by Google, Inc. under the Creative Commons Attribution 4.0 International
// license, https://creativecommons.org/licenses/by/4.0/. The twists and the hard prompts
// were written for this game.

const ANIMALS = words(`
  ant, bat, bear, bee, bird, butterfly, camel, cat, cow, crab, crocodile, dog, dolphin, duck,
  elephant, fish, flamingo, frog, giraffe, hedgehog, horse, kangaroo, lion, lobster, monkey,
  mouse, octopus, owl, panda, parrot, penguin, pig, rabbit, raccoon, rhinoceros, shark, sheep,
  snail, snake, spider, squirrel, swan, tiger, whale, zebra
`);

/** Things that look funny with a face, legs, or wings. */
const THINGS = words(`
  apple, banana, book, bus, cactus, cake, candle, carrot, castle, chair, clock,
  cloud, cookie, cup, donut, flower, guitar, hamburger, house, hot dog, ice cream, key,
  ladder, light bulb, lollipop, mailbox, mushroom, onion, peanut, pear, pencil, piano,
  pineapple, pizza, potato, sandwich, shoe, snowman, sock, spoon, star, strawberry, sun,
  teapot, toaster, tooth, tree, umbrella, watermelon
`);

const MORE_THINGS = words(`
  airplane, alarm clock, ambulance, angel, backpack, barn, bathtub, bed, bicycle, birthday
  cake, bowtie, bridge, broom, campfire, cannon, canoe, crown, diamond, dragon, envelope,
  feather, fire hydrant, flying saucer, hammer, helicopter, hot air balloon, hourglass,
  lighthouse, mermaid, microphone, moon, mountain, palm tree, parachute, police car, rainbow, roller
  coaster, sailboat, scorpion, sea turtle, skateboard, skull, skyscraper, snowflake,
  submarine, suitcase, sword, teddy bear, telephone, television, tent, toilet, toothbrush,
  tornado, tractor, traffic light, train, trumpet, washing machine, wheel, windmill, wine
  glass
`);

/** "_" stands for the word. Each twist should take a few seconds to add to a drawing. */
const ANIMAL_TWISTS = lines(`
_ wearing a top hat
_ on a skateboard
_ in the rain
_ eating pizza
_ holding a balloon
_ in a bathtub
_ wearing sunglasses
_ in love
_ on the moon
_ playing the guitar
_ with a moustache
_ in bed
_ up a tree
_ wearing a crown
_ on a birthday cake
_ lifting weights
_ in a hot air balloon
_ driving a car
_ wearing a scarf
_ in a teacup
`);

const THING_TWISTS = lines(`
sad _
angry _
_ with legs
_ with wings
_ wearing sunglasses
_ in love
_ asleep in bed
_ on a skateboard
_ with a moustache
_ wearing a top hat
_ on the moon
_ with muscles
_ on a beach
_ wearing boots
`);

/** Keep these lowercase, drawable, and a little wrong. */
const HARD = lines(`
a ghost afraid of furniture
the world's least helpful ladder
a snail with road rage
soup that fights back
grandma's secret submarine
a very formal picnic
a horse on a trampoline
the moon asking for a refund
a cactus that needs a hug
an octopus tying its shoes
a penguin at the tanning salon
one sock's lonely journey
a haunted sandwich
a vampire at the dentist
a wizard stuck in traffic
spaghetti for hair
a bear in a job interview
the last slice of pizza
a dragon with a cold
a pigeon running for mayor
an owl who sleeps at night
a very small king
a shark on dry land
a robot's first love letter
a chicken crossing the galaxy
a snowman's summer holiday
the couch that ate dad
a mermaid at the car wash
too many elbows
a pirate with two eyepatches
a bee with stage fright
the world's worst parachute
a cat doing taxes
an egg having second thoughts
a giraffe in a small car
a monster under a bunk bed
the loudest library
a banana slipping on a person
a yoga class for spiders
a knight allergic to horses
an escalator to nowhere
a dog walking a human
a volcano with hiccups
a skeleton at the gym
a cloud in a bad mood
the tooth fairy's day off
a goldfish with big plans
an angry birthday cake
a mosquito's family portrait
a cow jumping to conclusions
a suspicious vegetable
a barbecue in space
a ninja who is terrible at hiding
the inside of a snore
a turtle winning a race
a lighthouse afraid of the dark
an alien ordering coffee
a crab giving a massage
a cowboy riding a vacuum cleaner
the world's longest cat
a toaster with a grudge
a bird that hates heights
a dinosaur trying to use a phone
two trees holding hands
a burglar who only steals left shoes
a fish teaching swimming lessons
a unicorn's day job
an umbrella in love
a zombie on a diet
a mime trapped in a real box
a clown at a funeral
a frog with a trombone
the world's heaviest feather
a sheep counting people
an extremely tall sandwich
a baby running a bank
a tiny elephant in a big hat
the monster's lost teddy bear
a spider's housewarming party
a hot dog's worst nightmare
an astronaut who forgot his trousers
a squirrel guarding a bank vault
a pineapple in disguise
a witch's broken broom
a snake wearing a turtleneck
a caterpillar buying shoes
a flying pig's first flight
a mountain with a runny nose
a superhero stuck in a door
a beaver building a skyscraper
a duck with a dark secret
an orchestra of frogs
a chef afraid of onions
a hedgehog in a balloon shop
a camel at the beach
a mummy running out of toilet paper
an uncomfortable throne
a scarecrow making friends
a waiter carrying too much
a kangaroo with a full pocket
a sleepwalking statue
a haircut gone wrong
a whale in a bathtub
an ant lifting a car
a magician's disappointed rabbit
a lion with a perm
a square wheel
a piano falling up
a raccoon's fancy dinner
the wrong end of a unicorn
a very slow rocket
an avocado in a midlife crisis
a flamingo with one long leg
a potato's glamorous life
a mouse with a pet cat
an iceberg on fire
a walrus at a wedding
a bank robbery by geese
a troll selling lemonade
a hamster power station
a sword made of cheese
a nervous firework
a panda painting its house
a worm at a crossroads
someone else's birthday
a door that opens onto the sea
a sloth winning an argument
a crocodile brushing its teeth
a traffic jam of shopping trolleys
a moose on a motorbike
the queen of the bins
a parrot that knows too much
a melting clown
a goat eating the evidence
a tornado full of cows
a fortune teller who is always wrong
a genie in a juice box
a sumo wrestler on a swing
a seagull's master plan
a cyclops trying on glasses
`);

export const PROMPTS: Record<Level, readonly string[]> = {
  /** One plain thing, as in most drawing games. */
  easy: [...ANIMALS, ...THINGS, ...MORE_THINGS].map(withArticle),
  /** One plain thing with a twist, which leaves more room for a believable fake title. */
  medium: [...twist(ANIMALS, ANIMAL_TWISTS), ...twist(THINGS, THING_TWISTS)],
  hard: HARD,
};

function twist(nouns: string[], twists: string[]) {
  return nouns.flatMap((noun) => twists.map((t) => withArticle(t.replace("_", noun))));
}

function withArticle(text: string) {
  return `${/^[aeiou]/.test(text) ? "an" : "a"} ${text}`;
}

function words(list: string) {
  return list.split(",").map((word) => word.trim().replace(/\s+/g, " "));
}

function lines(list: string) {
  return list.trim().split("\n");
}
