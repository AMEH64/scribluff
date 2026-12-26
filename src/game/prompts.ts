import type { Level } from "./types.ts";

/**
 * One plain thing, as in most drawing games. A selection from the category list of Google's
 * Quick, Draw! dataset, https://github.com/googlecreativelab/quickdraw-dataset, made
 * available by Google, Inc. under the Creative Commons Attribution 4.0 International
 * license, https://creativecommons.org/licenses/by/4.0/.
 */
const EASY = `
  airplane, alarm clock, ambulance, angel, ant, apple, backpack, banana, barn, bat, bathtub,
  bear, bed, bee, bicycle, bird, birthday cake, book, bowtie, bridge, broom, bus, butterfly,
  cactus, cake, camel, campfire, candle, cannon, canoe, carrot, castle, cat, chair, clock,
  cloud, cookie, cow, crab, crocodile, crown, cup, diamond, dog, dolphin, donut, dragon, duck,
  elephant, envelope, feather, fire hydrant, fish, flamingo, flower, flying saucer, frog,
  giraffe, guitar, hamburger, hammer, hedgehog, helicopter, horse, hot air balloon, hot dog,
  hourglass, house, ice cream, kangaroo, key, ladder, light bulb, lighthouse, lion, lobster,
  lollipop, mailbox, mermaid, microphone, monkey, moon, mountain, mouse, mushroom, octopus,
  onion, owl, palm tree, panda, parachute, parrot, peanut, pear, pencil, penguin, piano, pig,
  pineapple, pizza, police car, potato, rabbit, raccoon, rainbow, rhinoceros, roller coaster,
  sailboat, sandwich, scorpion, sea turtle, shark, sheep, shoe, skateboard, skull, skyscraper,
  snail, snake, snowflake, snowman, sock, spider, spoon, squirrel, star, strawberry,
  submarine, suitcase, sun, swan, sword, teapot, teddy bear, telephone, television, tent,
  tiger, toaster, toilet, tooth, toothbrush, tornado, tractor, traffic light, train, tree,
  trumpet, umbrella, washing machine, watermelon, whale, wheel, windmill, wine glass, zebra
`
  .split(",")
  .map((word) => word.trim().replace(/\s+/g, " "));

// The medium and hard prompts were written for this game. Write each one as its own idea:
// combining word lists makes prompts that all feel the same. Keep them lowercase, drawable,
// and without a leading "a" or "an".

/** One clear, silly picture. */
const MEDIUM = lines(`
cat wrapped in toilet paper
dog driving a school bus
shark in a swimming pool
snowman melting at the beach
giraffe in an elevator
cow being abducted by aliens
penguin selling ice cream
octopus playing the drums
bear stealing a picnic
monkey getting a haircut
elephant hiding behind a tree
snail pulling a camper
pigeon wearing a wedding dress
frog prince on a bad date
sheep knitting its own sweater
spider using a jump rope
crab with giant scissors
owl reading under a lamp
rabbit pulling a magician out of a hat
mouse robbing a cheese shop
crocodile at the dentist
goldfish walking a cat
flamingo standing on a flamingo
hedgehog popping a balloon
kangaroo delivering mail
whale taking a bubble bath
bee with a huge stinger
parrot on a pirate's wooden leg
chicken laying a bowling ball
turtle with a house on its back
pig in a mud spa
squirrel buried under acorns
snake swallowing a ladder
lion after a blow dry
butterfly lifting a car
duck with a shower cap
bat sleeping upright
panda painting a zebra
horse riding a jockey
ants carrying a sofa
dinosaur stepping on a tent
dragon toasting marshmallows
unicorn with an ice cream cone horn
mermaid on roller skates
bigfoot getting a pedicure
ghost under a patchwork quilt
vampire drinking tomato soup
mummy unraveling
witch crashing into a tree
zombie losing an arm wrestling match
robot watering flowers
alien at a drive-through
wizard with his beard on fire
pirate looking for a contact lens
knight hanging from a magnet
superhero with laundry on his cape
cowboy riding a goat
ninja stepping on a toy brick
astronaut planting a tree
clown climbing out of a tiny car
king on the toilet
queen at a burger stand
cupid missing his shot
santa stuck in a chimney
tooth fairy carrying a huge tooth
genie in a ketchup bottle
devil shoveling snow
angel with a broken halo
caveman inventing the square wheel
viking in a paddle boat
mime walking an invisible dog
baby with a beard
grandma doing a wheelie
strongman lifting a feather
ballerina in rain boots
chef chasing a lobster
barber cutting a hedge
sumo wrestlers on a seesaw
surfer riding a bathtub
skydiver holding an umbrella
bodybuilder with tiny legs
lifeguard in a kiddie pool
fisherman catching a boot
burglar halfway through a window
detective following footprints in circles
scientist with exploding hair
dentist inside a whale
magician sawing a table in half
juggler dropping eggs
tightrope walker carrying groceries
lumberjack hugging a tree
mail carrier chased by a poodle
bride driving a tractor
two people in one sweater
man with a bird's nest for hair
someone sneezing their glasses off
nose picking its own nose
eyeball watching television
hand holding smaller hands
foot sticking out of a cake
brain on a treadmill
heart doing push-ups
skeleton drinking milk
fishbowl worn as a helmet
mustache flying away
tongue as a red carpet
belly button volcano
hot dog walking a wiener dog
banana doing the splits
pizza with a slice trying to escape
egg afraid of a frying pan
potato on a couch
carrot running from a rabbit
toast jumping into a pool of jelly
onion making a chef cry
cupcake with too many candles
spaghetti tying shoelaces
burger taller than its eater
gingerbread man missing a leg
popcorn escaping the pot
sandwich used as a bed
ice cream melting on the sun
watermelon at the barber
peanut opening its jacket
taco in a hammock
comb lost in a beard
cookie being dunked against its will
broccoli mistaken for a tree
pancake covering someone's face
sushi rowing a boat with chopsticks
cheese full of mice holes
grapes crushed under a boot
teapot pouring an ocean
coffee cup that needs coffee
milk carton looking for a missing cow
donut as an engagement ring
birthday cake falling down stairs
sun wearing sunscreen
moon used as a swing
cloud raining cats
rainbow with only one color
tornado in a teacup
volcano erupting confetti
lightning striking a kite
star falling into a bucket
planet with a belt
snowball rolling over a skier
iceberg in a drink
island with one shoe on it
mountain with a zipper
cactus getting a hug
cherry tree growing socks
flower eating a bee
mushroom village
pumpkin that's scared of you
rock concert with actual rocks
waterfall coming out of a faucet
beach inside a snow globe
desert vending machine
campfire inside a tent
house on chicken feet
castle made of pillows
igloo with a chimney
bridge that stops halfway
lighthouse shining on a burglar
treehouse for an elephant
pyramid upside down
haunted portable toilet
leaning tower of pancakes
statue feeding pigeons
fountain of soup
doghouse with a second floor
mailbox biting a hand
bathtub sailing the ocean
toilet on wheels
washing machine eating a sock
vacuum cleaner chasing a cat
toaster launching a rocket
fridge full of penguins
lamp with a sunburn
clock running late
alarm clock being hit with a hammer
umbrella turned inside out
umbrella raining on someone
ladder leaning on nothing
mirror showing someone else
scissors chasing paper
pencil erasing itself
book reading a person
glasses for a cyclops
sock looking for its twin
shoe with toes
hat with another hat inside
backpack bigger than its owner
suitcase full of sand
bed of nails with a teddy bear
sofa swallowing a remote
candle blowing out a person
light bulb having an idea
magnet pulling in silverware
key too big for the door
phone talking on the phone
television with a fish inside
camera taking a selfie
piano with missing teeth
trumpet blowing bubbles
guitar strung with spaghetti
violin played with a saw
drum full of soup
balloon tied to an anvil
kite flying a child
swing set on a cliff
trampoline under a window
snow globe with a storm inside
jack-in-the-box with nothing inside
teddy bear at the doctor
rubber duck captain
yo-yo stuck in a tree
chess piece running away
car with square wheels
car made of cheese
bus wearing roller skates
bicycle for ten people
bicycle with a flat tire and a flat rider
plane flapping its wings
helicopter tangled in clothesline
train going through a sandwich
rocket held together with tape
submarine in a fish tank
boat full of holes
canoe going over a waterfall
hot air balloon chased by a needle
ambulance for ants
fire truck on fire
police chasing a donut
tractor in a car race
taxi pulled by a donkey
shopping cart downhill race
skateboard for a caterpillar
parachute made of underwear
sword fight with baguettes
snowball fight in the kitchen
pillow fight with real birds
tug of war with a snake
bowling with penguins
golf ball in a bird's nest
basketball hoop above a volcano
fishing in a toilet
boxing match with a mirror
tennis with a frying pan
goal kept by an octopus
hide and seek behind a lamp post
hopscotch over a shark
limbo under a dachshund
karaoke in the shower
dinner on the ceiling
wedding under water
picnic during a storm
traffic jam of snails
job interview with a baby
bank robbery with a banana
sunbathing in the snow
sleeping standing up like a flamingo
sneeze blowing out a candle
hiccups in a library
haircut with a lawnmower
scarf that's far too long
very short giraffe
extremely long dog
upside-down turtle
invisible man in a towel
monster scared of a child
monster under the bed brushing its teeth
two-headed dog arguing over a bone
message in a giant bottle
treasure chest full of socks
map leading to a fridge
`);

/** Ideas that take some thought to turn into a picture. */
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
astronaut who forgot his pants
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
traffic jam of shopping carts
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
  easy: EASY,
  medium: MEDIUM,
  hard: HARD,
};

function lines(list: string) {
  return list.trim().split("\n");
}
