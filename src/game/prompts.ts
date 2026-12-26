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

/** Keep these lowercase, drawable, a little wrong, and without a leading "a" or "an". */
const HARD = lines(`
ghost afraid of furniture
the world's least helpful ladder
snail with road rage
soup that fights back
grandma's secret submarine
very formal picnic
horse on a trampoline
the moon asking for a refund
cactus that needs a hug
octopus tying its shoes
penguin at the tanning salon
one sock's lonely journey
haunted sandwich
vampire at the dentist
wizard stuck in traffic
spaghetti for hair
bear in a job interview
the last slice of pizza
dragon with a cold
pigeon running for mayor
owl who sleeps at night
very small king
shark on dry land
robot's first love letter
chicken crossing the galaxy
snowman's summer holiday
the couch that ate dad
mermaid at the car wash
too many elbows
pirate with two eyepatches
bee with stage fright
the world's worst parachute
cat doing taxes
egg having second thoughts
giraffe in a small car
monster under a bunk bed
the loudest library
banana slipping on a person
yoga class for spiders
knight allergic to horses
escalator to nowhere
dog walking a human
volcano with hiccups
skeleton at the gym
cloud in a bad mood
the tooth fairy's day off
goldfish with big plans
angry birthday cake
mosquito's family portrait
cow jumping to conclusions
suspicious vegetable
barbecue in space
ninja who is terrible at hiding
the inside of a snore
turtle winning a race
lighthouse afraid of the dark
alien ordering coffee
crab giving a massage
cowboy riding a vacuum cleaner
the world's longest cat
toaster with a grudge
bird that hates heights
dinosaur trying to use a phone
two trees holding hands
burglar who only steals left shoes
fish teaching swimming lessons
unicorn's day job
umbrella in love
zombie on a diet
mime trapped in a real box
clown at a funeral
frog with a trombone
the world's heaviest feather
sheep counting people
extremely tall sandwich
baby running a bank
tiny elephant in a big hat
the monster's lost teddy bear
spider's housewarming party
hot dog's worst nightmare
astronaut who forgot his trousers
squirrel guarding a bank vault
pineapple in disguise
witch's broken broom
snake wearing a turtleneck
caterpillar buying shoes
flying pig's first flight
mountain with a runny nose
superhero stuck in a door
beaver building a skyscraper
duck with a dark secret
orchestra of frogs
chef afraid of onions
hedgehog in a balloon shop
camel at the beach
mummy running out of toilet paper
uncomfortable throne
scarecrow making friends
waiter carrying too much
kangaroo with a full pocket
sleepwalking statue
haircut gone wrong
whale in a bathtub
ant lifting a car
magician's disappointed rabbit
lion with a perm
square wheel
piano falling up
raccoon's fancy dinner
the wrong end of a unicorn
very slow rocket
avocado in a midlife crisis
flamingo with one long leg
potato's glamorous life
mouse with a pet cat
iceberg on fire
walrus at a wedding
bank robbery by geese
troll selling lemonade
hamster power station
sword made of cheese
nervous firework
panda painting its house
worm at a crossroads
someone else's birthday
door that opens onto the sea
sloth winning an argument
crocodile brushing its teeth
traffic jam of shopping trolleys
moose on a motorbike
the queen of the bins
parrot that knows too much
melting clown
goat eating the evidence
tornado full of cows
fortune teller who is always wrong
genie in a juice box
sumo wrestler on a swing
seagull's master plan
cyclops trying on glasses
`);

export const PROMPTS: Record<Level, readonly string[]> = {
  /** One plain thing, as in most drawing games. */
  easy: [...ANIMALS, ...THINGS, ...MORE_THINGS],
  /** One plain thing with a twist, which leaves more room for a believable fake title. */
  medium: [...twist(ANIMALS, ANIMAL_TWISTS), ...twist(THINGS, THING_TWISTS)],
  hard: HARD,
};

function twist(nouns: string[], twists: string[]) {
  return nouns.flatMap((noun) => twists.map((t) => t.replace("_", noun)));
}

function words(list: string) {
  return list.split(",").map((word) => word.trim().replace(/\s+/g, " "));
}

function lines(list: string) {
  return list.trim().split("\n");
}
