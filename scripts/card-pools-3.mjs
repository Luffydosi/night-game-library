// Curated natural-English card banks for:
// - how-well-do-you-know-me
// - two-truths-one-lie
// - cards-against-humanity (Black prompt cards + White card pack)
// - heads-up
// - 20-questions
// - compliment-roulette
// - memory-lane
// + structured packs for lifeboat-story & kings-cup

function composeUnique(target, list) {
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const clean = item.trim().replace(/\s+/g, ' ');
    const norm = clean.toLowerCase();
    if (!clean || seen.has(norm)) continue;
    seen.add(norm);
    out.push(clean);
    if (out.length >= target) break;
  }
  return out;
}

function pairInto(target, templates, partsA, partsB) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < templates.length && out.length < target; i++) {
    for (let a = 0; a < partsA.length && out.length < target; a++) {
      for (let b = 0; b < partsB.length && out.length < target; b++) {
        const idxB = (a + b + i) % partsB.length;
        const text = templates[i]
          .replace('{A}', partsA[a])
          .replace('{B}', partsB[idxB]);
        const norm = text.toLowerCase();
        if (!seen.has(norm)) {
          seen.add(norm);
          out.push(text);
        }
      }
    }
  }
  return out;
}

// ============================================================================
// 1. HOW WELL DO YOU KNOW ME
// ============================================================================
function buildHowWell() {
  const hand = {
    easy: {
      veg: [
        'What is my absolute favorite comfort meal when I am exhausted?',
        'Which city or country tops my bucket list right now?',
        'What is my default morning drink order?',
        'Which movie can I quote almost word-for-word?',
        'What is my biggest irrational tiny fear?',
        'Which season makes me happiest?',
        'What snack disappears from my desk fastest?',
        'Am I an early bird or a helpless night owl?',
        'Which school subject did I actually dislike the most?',
        'What is my signature go-to karaoke song?',
        'Which pizza topping do I refuse to order?',
        'Would I pick mountains, beach, or bustling city for a week off?',
        'What color makes up half my closet?',
        'Which childhood cartoon was my favorite after school?',
        'Do I prefer sweet breakfasts or savory breakfasts?',
        'What hobby do I keep talking about trying next?',
        'Which app steals most of my screen time?',
        'What is my usual iced vs hot drink preference?',
        'Which pet would I adopt tomorrow if space were unlimited?',
        'What is one chore I weirdly don’t mind doing?',
      ],
      nonveg: [
        'What is my number-one green flag in someone new?',
        'What instantly gives me “the ick” on a first date?',
        'Who was my very first celebrity crush?',
        'Do I fall faster for sharp humor or quiet confidence?',
        'What is my ideal low-key Friday date night?',
        'Would I rather get a handwritten letter or a surprise playlist?',
        'Am I the type to double-text shamelessly or play it cool?',
        'What song puts me straight in a romantic mood?',
        'Do I prefer coffee walks or evening drinks for date one?',
        'What tiny gesture from someone special melts me immediately?',
        'Am I oblivious when someone flirts with me or hyper-aware?',
        'What type of voice tone catches my attention fastest?',
        'Would I make the first move or wait for a clear hint?',
        'Which rom-com trope is my secret guilty pleasure?',
        'Do I prefer PDA hugs or private subtle touches?',
        'What outfit color do I feel most confident wearing on a date?',
        'Am I a fast texter or a late-night voice-note person?',
        'Do I get flustered easily when teased by a crush?',
        'What kind of compliment sticks with me longest?',
        'Would I rather stargaze on a car hood or slow dance in the kitchen?',
      ],
    },
    medium: {
      veg: [
        'What small pet peeve annoys me way more than I admit?',
        'What was my worst impulse purchase I refuse to regret?',
        'Who in this group do I text first with random breaking news?',
        'What bad habit did I definitely inherit from my family?',
        'What is my go-to excuse when canceling plans to stay home?',
        'Which childhood memory still makes me cringe slightly?',
        'What skill do people assume I have that I mostly improvise?',
        'What is the longest I have procrastinated on one tiny chore?',
        'Which movie or book changed how I looked at life?',
        'What do I spend money on without blinking while budgeting everything else?',
        'How do I usually react when genuinely stressed out?',
        'What is my most underrated hidden talent?',
        'Which city have I visited that I would move back to in a heartbeat?',
        'What food did I swear I hated until tasting it properly?',
        'What is my favorite Sunday afternoon routine?',
        'Which board game turns me overly competitive?',
        'What is one rumor or assumption strangers make about me wrongly?',
        'Do I ask for directions or stare stubbornly at maps?',
        'What gift actually means the most to me?',
        'Which time of day am I sharpest mentally?',
      ],
      nonveg: [
        'What was my funniest awkward first-date disaster?',
        'Do I stay civil friends with exes or prefer clean no-contact?',
        'What is my biggest non-negotiable relationship boundary?',
        'Am I more likely to fall slowly over months or in one evening?',
        'What mixed signal drives me completely crazy?',
        'Which flirting style actually works best on me?',
        'What kind of argument style shuts me down fastest?',
        'Have I ever stayed with someone way past the expiration date?',
        'What romantic cliché secretly works on me every time?',
        'Do I trust my gut immediately or give three extra chances?',
        'What is my primary love language to receive?',
        'What is my primary love language to show someone?',
        'Would I survive long-distance if an end date was clear?',
        'What instantly makes me feel seen by a partner?',
        'Am I more likely to ghost gently or have an awkward coffee talk?',
        'What small habit makes someone instantly more attractive to me?',
        'Have I ever caught feelings for someone I swore was “just a friend”?',
        'Do I hide my feelings behind jokes when nervous?',
        'What type of surprise getaway would win me over instantly?',
        'What dating mistake did I only need to learn once?',
      ],
    },
    hard: {
      veg: [
        'What is a quiet fear I rarely talk about openly?',
        'Which life detour turned out to be my luckiest redirection?',
        'What value do I refuse to compromise even under pressure?',
        'What makes me feel completely safe to drop my guard?',
        'Which version of my past self am I proudest of surviving?',
        'How do I tend to handle deep disappointment silently?',
        'What boundary took me years to finally learn to enforce?',
        'What compliment would genuinely hit my heart deepest?',
        'Which dream do I still quietly protect for the next five years?',
        'When do I feel most truly understood in this circle?',
        'What misconception about me took people longest to unlearn?',
        'What kind of loyalty means more to me than grand favors?',
        'When I go quiet in conflict, what am I actually thinking?',
        'What older lesson from family still shapes how I work?',
        'What is one insecurity I have mostly outgrown now?',
        'What kind of failure actually scares me the least?',
        'When was a time I chose peace over being proven right?',
        'Who outside this room shaped who I am most deeply?',
        'What does a truly successful life look like to me at age 50?',
        'What quiet ritual keeps me grounded when everything feels chaotic?',
      ],
      nonveg: [
        'What lesson did my hardest heartbreak leave behind?',
        'What scares me most about letting someone completely close?',
        'What pattern in romance did I finally break cleanly?',
        'What kind of emotional betrayal hurts me deeper than anger?',
        'What makes attraction transform into genuine lasting trust for me?',
        'Do I struggle more with asking for comfort or giving comfort?',
        'What unspoken romantic need took me years to admit aloud?',
        'What makes me walk away permanently without second-guessing?',
        'What difference between calm love and chaotic sparks matters most to me?',
        'How do I show someone I truly love them without saying a word?',
        'What old wound still gets triggered occasionally in closeness?',
        'What does fierce romantic loyalty look like to me daily?',
        'When I pull back in dating, what usually caused it?',
        'What kind of partner brings out my softest fearless version?',
        'What romantic dream do I still hope comes true one day?',
        'Why did I wait or rush in my biggest past relationship?',
        'What honest advice would I give my 20-year-old self about love?',
        'What makes me feel truly desired beyond physical attraction?',
        'How long does it honestly take me to trust someone fully?',
        'What matters more to me in a lifelong match: shared peace or shared fire?',
      ],
    },
    wild: {
      nonveg: [
        'Where is the boldest place I would actually love to sneak away for a kiss?',
        'What instant sensory detail turns my brain off fastest?',
        'Am I the smooth instigator or the playfully flustered one behind closed doors?',
        'What kind of cheeky whisper works on me with 100 percent accuracy?',
        'Would I prefer an unforgettable hotel escape or a rainy cabin lock-in?',
        'What innocent daily move makes me do an immediate double-take?',
        'Do I prefer slow teasing suspense for an hour or fearless urgency?',
        'What song practically guarantees sparks fly when lights go low?',
        'Would I say yes faster to a midnight drive or a rooftop pool dip?',
        'What bold compliment about my vibe or style stays with me all week?',
        'Am I harder to read in daylight or dangerously obvious after midnight?',
        'What playful dare would I actually jump at tonight?',
        'Do I love trading cheeky notes across crowded rooms?',
        'What kind of touch makes me lose my train of thought mid-sentence?',
        'Would I ever play a strangers-at-a-bar roleplay with a partner?',
        'Which movie romance vibe matches my wild energy closest?',
        'Am I more vocal and playful or intense and quiet when sparks fly?',
        'What time after midnight is my official “bad decision” danger zone?',
        'Would I survive one weekend completely phone-free locked indoors with a crush?',
        'What is my signature tell right before I lean in to kiss someone?',
      ],
    },
  };

  const stems = {
    easy: { veg: ['Which of these is my favorite {A} for {B}?'], nonveg: ['What is my honest reaction to {A} during {B}?'] },
    medium: { veg: ['How do I usually handle {A} when dealing with {B}?'], nonveg: ['What is my honest stance on {A} inside {B}?'] },
    hard: { veg: ['What shaped my deepest view on {A} regarding {B}?'], nonveg: ['What really matters to me about {A} when navigating {B}?'] },
    wild: { nonveg: ['After midnight, how bold am I with {A} during {B}?'] },
  };

  const slots = {
    easy: {
      veg: [
        ['weekend treat', 'late-night snack', 'comfort movie', 'board game', 'music genre', 'road-trip duty', 'coffee order', 'holiday season', 'ice cream flavor', 'rainy-day activity'],
        ['Sunday mornings', 'long flights', 'rainy nights', 'game nights', 'road trips', 'busy Fridays', 'lazy afternoons', 'birthdays'],
      ],
      nonveg: [
        ['playful flirting', 'first-date awkwardness', 'bold openers', 'eye contact', 'shared desserts', 'late-night calls', 'compliments', 'slow dancing', 'stealing hoodies', 'holding hands'],
        ['a first coffee date', 'a crowded party', 'a rainy walk', 'midnight texting', 'a long drive', 'elevator rides', 'sunset picnics', 'movie nights'],
      ],
    },
    medium: {
      veg: [
        ['sudden plan changes', 'splitting group tabs', 'terrible directions', 'missing alarms', 'impulse spending', 'group drama', 'burnt dinners', 'packed airports', 'cold weather', 'noisy rooms'],
        ['a chaotic weekend', 'vacation prep', 'work stress', 'family holidays', 'tight deadlines', 'unexpected guests', 'long commutes', 'board-game ties'],
      ],
      nonveg: [
        ['mixed signals', 'exes reaching out', 'double-texting', 'subtle jealousy', 'public affection', 'bad timing', 'first kisses', 'blind dates', 'slow replies', 'crush rumors'],
        ['early dating', 'long distance', 'mutual friend groups', 'midnight calls', 'a second date', 'breakup recovery', 'vacation flings', 'serious talks'],
      ],
    },
    hard: {
      veg: [
        ['quiet boundaries', 'asking for help', 'starting fresh', 'handling unfairness', 'forgiving silently', 'facing burnout', 'outgrowing spaces', 'carrying stress', 'trusting intuition', 'protecting peace'],
        ['close friendships', 'hard transitions', 'family expectations', 'personal goals', 'tough setbacks', 'quiet seasons', 'conflict', 'big leaps'],
      ],
      nonveg: [
        ['vulnerability', 'rebuilding trust', 'unspoken desires', 'emotional safety', 'walking away cleanly', 'healing old wounds', 'honest conflict', 'personal space', 'fierce loyalty', 'fear of loss'],
        ['deep commitment', 'hard conversations', 'past heartbreak', 'long-term sparks', 'quiet nights', 'life changes', 'honest intimacy', 'self-respect'],
      ],
    },
    wild: {
      nonveg: [
        ['slow teasing', 'whispered dares', 'candlelit rooms', 'midnight drives', 'unexpected pulls', 'cheeky banter', 'hotel escapes', 'blindfold surprises', 'stolen kisses', 'late-night playlists'],
        ['a stormy night in', 'crowded parties', 'rainy evenings', 'empty elevators', 'weekend getaways', 'after-hours parties', 'slow dances', 'quiet balconies'],
      ],
    },
  };

  const out = {};
  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const [a, b] = slots[level][mode];
      const gen = pairInto(100, stems[level][mode], a, b);
      out[level][mode] = composeUnique(100, [...hand[level][mode], ...gen]);
    }
  }
  return out;
}

// ============================================================================
// 2. TWO TRUTHS, ONE LIE (topic/theme cards to inspire 2 truths + 1 lie)
// ============================================================================
function buildTwoTruths() {
  const topics = {
    easy: {
      veg: [
        'Childhood food obsession', 'Weirdest pet moment', 'Funny school mishap', 'Strange talent nobody expects',
        'Terrible haircut disaster', 'Celebrity sighting or near-miss', 'Bizarre dream story', 'Favorite comfort movie trivia',
        'Holiday travel hiccup', 'Sports or game night triumph', 'Worst cooking attempt', 'Random item in your bag',
        'Childhood imaginary belief', 'Funniest autocorrect fail', 'Weirdest souvenir kept', 'Favorite snack rule',
        'Rainy day adventure', 'First job memory', 'Sibling rivalry moment', 'Funny teacher misunderstanding',
      ],
      nonveg: [
        'First crush memory', 'Awkward date moment', 'Funniest pickup line heard', 'Secret rom-com habit',
        'Cute barista or commuter crush', 'Worst flirting fail', 'Playlist made for a crush', 'Unexpected compliment received',
        'Late-night texting mishap', 'First-date outfit disaster', 'Silly romantic daydream', 'Cheesy gesture you loved',
        'Accidental old-photo like', 'Nervous butterfly moment', 'Favorite date-night memory', 'Movie-theater crush story',
        'Playful bet with a date', 'Fictional character crush', 'Flattering candid story', 'Smooth recovery from stumbling',
      ],
    },
    medium: {
      veg: [
        'Wildest travel detour', 'Secret impulse purchase', 'Sneaky rule you bent', 'Time you talked out of trouble',
        'Biggest white lie told politely', 'Random brush with minor fame', 'Abandoned expensive hobby', 'Midnight kitchen disaster',
        'Chaotic airport or train dash', 'Weirdest job or side gig', 'Secret guilty-pleasure show', 'Petty board-game victory',
        'Funny mistaken-identity moment', 'Secret collection you hid', 'Wildest weather survival story', 'Lost-and-found miracle',
        'Disaster DIY repair', 'Unexpected kindness from stranger', 'Cringe school presentation', 'Spontaneous ticket booked at midnight',
      ],
      nonveg: [
        'Bold first move story', 'Surprise kiss setting', 'Secret situationship era', 'Funniest bad-date escape',
        'Ex-partner awkward run-in', 'Ignored red flag tale', 'Vacation spark story', 'Caught sneaking in or out',
        'Wildest dating app opener', 'Double-date chaos', 'Secret admirer mystery', 'Unexpected second chance',
        'Long-distance surprise visit', 'Chemistry vs compatibility lesson', 'Flirted out of trouble', 'Hickey cover-up mission',
        'Party balcony moment', 'Friend-circle crush secret', 'Mixed signal misunderstanding', 'Midnight drive confession',
      ],
    },
    hard: {
      veg: [
        'Proudest quiet risk taken', 'Hard lesson learned late', 'Time pride cost you', 'Secret dream still alive',
        'Fear you finally conquered', 'Biggest mindset flip over 5 years', 'Moment you stood completely alone', 'Unexpected mentor who helped',
        'Hardest honest apology given', 'Kindness you never forgot', 'Time intuition saved you', 'Goal you happily outgrew',
        'Boundary that changed your life', 'Moment you chose peace', 'Hard setback turned lucky', 'Promise kept against all odds',
        'Secret creative project', 'Time you started over from zero', 'Lesson learned from an elder', 'Proudest silent sacrifice',
      ],
      nonveg: [
        'Biggest heartbreak lesson', 'Boldest romantic leap', 'Moment you knew it was over', 'Hardest honest goodbye',
        'Time vulnerability changed everything', 'Confession you never sent', 'Pattern in love you broke', 'Unexpected healing moment',
        'Time you chose self-respect', 'Deepest trust lesson learned', 'Truth about love learned late', 'Moment chemistry misled you',
        'Silent longing story', 'Forgiveness story without apology', 'Long-term turning point', 'Boundary you wish you set earlier',
        'Risk that led to true closeness', 'Unforgettable midnight conversation', 'Time timing beat feelings', 'Most honest mirror moment',
      ],
    },
    wild: {
      nonveg: [
        'Riskiest make-out spot', 'Spontaneous weekend escape', 'Wildest wedding or party detour', 'Cheeky dare you accepted',
        'Skinny-dipping or midnight swim', 'Elevator or stairwell spark', 'Boldest 2 a.m. invite', 'Secret hotel suite weekend',
        'Strangers-roleplay or disguise story', 'Breathless confession whispered', 'Caught by friends or roommates', 'Wildest vacation fling',
        'Dangerous charm story', 'Midnight rainstorm kiss', 'Rule you broke in 24 hours', 'Spicy secret note or photo',
        'Unexpected hallway ambush', 'All-nighter till 6 a.m.', 'Wild truth game escalation', 'Most chaotic morning-after escape',
      ],
    },
  };

  const out = {};
  const frames = [
    'Spotlight Theme: {A} ({B})',
    'Tell 2 Truths & 1 Lie about: {A} — angle: {B}',
  ];
  const angles = {
    veg: ['how it started', 'the twist ending', 'who was there', 'what went wrong', 'why you hid it'],
    nonveg: ['the unexpected twist', 'who noticed first', 'what happened after', 'how bold it got', 'the real aftermath'],
  };

  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const base = topics[level][mode];
      const gen = pairInto(100, frames, base, angles[mode]);
      out[level][mode] = composeUnique(100, [...base, ...gen]);
    }
  }
  return out;
}

// ============================================================================
// 3. CARDS AGAINST HUMANITY (Black Prompt Cards + White Cards Pack)
// ============================================================================
function buildCAHBlack() {
  const hand = {
    easy: {
      veg: [
        'Nothing ruins a peaceful Sunday morning faster than ____.',
        'My new productivity system relies entirely on ____.',
        'Scientists were shocked to discover that cats secretly worship ____.',
        'The secret ingredient in Grandma’s award-winning soup was always ____.',
        'Next season’s hottest home-decor trend is just ____.',
        'Before boarding any flight, I always pack ____ for emotional support.',
        'The HOA sent an urgent letter banning ____ from all balconies.',
        'My Uber driver got a five-star tip because the car featured ____.',
        'History books politely leave out the chapter about ____.',
        'Instead of a birthday cake, this year I asked for ____.',
        'The escape room team fell apart in three minutes over ____.',
        'According to the weather app, tomorrow brings heavy clouds and ____.',
        'The worst possible thing to drop on your own foot at 6 a.m. is ____.',
        'My dog learned a bizarre new trick involving ____.',
        'At the potluck, everyone mysteriously avoided the bowl labeled ____.',
        'If I ever open a cozy neighborhood café, I’m calling it ____.',
        'The real reason I was 20 minutes late was ____.',
        'For my next hobby, I bought $200 of supplies for ____.',
        'The museum security guard quietly stared as I admired ____.',
        'You haven’t truly lived until you’ve tried ____ in pajamas.',
      ],
      nonveg: [
        'Nothing kills a promising first date faster than ____.',
        'My dating app profile got 10x more matches after mentioning ____.',
        'The smoothest pickup line I ever witnessed involved ____.',
        'Every rom-com ends cleanly except for the deleted scene featuring ____.',
        'My secret green flag is someone who brings ____ on date two.',
        'The fastest way to make me blush across a café table is ____.',
        'Instead of roses, bring me ____ on a rainy Friday.',
        'What really kept us up texting till 3 a.m. was ____.',
        'Our mutual friends clocked the tension the second they saw ____.',
        'My best flirting strategy is accidentally dropping ____.',
        'On our third date, things got unexpectedly cute thanks to ____.',
        'Love at first sight is great, but have you ever bonded over ____?',
        'The real reason I picked the seat next to you was ____.',
        'My crush finally replied the moment I sent a story about ____.',
        'Forget candlelit dinners—true romance is sharing ____.',
        'The awkward silence in the elevator vanished because of ____.',
        'Looking back, our whole relationship started over ____.',
        'A surprisingly attractive quirk in anyone is ____.',
        'When I’m trying to look effortlessly cool, I always ruin it with ____.',
        'The only dating rule I refuse to break is no ____ before dinner.',
      ],
    },
    medium: {
      veg: [
        'The group chat went dead silent for six hours after someone posted ____.',
        'To get out of an awkward family dinner, I proudly blamed ____.',
        'HR scheduled a mandatory 9 a.m. workshop titled “No More ____.”',
        'I only checked my bank account with one eye open after buying ____.',
        'My toxic trait is thinking I can master ____ in one weekend.',
        'The worst possible ringtone to go off in a silent library is ____.',
        'Before guests arrive, I hide all evidence of ____ inside the oven.',
        'The fortune cookie simply read: “Beware of ____.”',
        'My therapist took a long quiet pause when I brought up ____.',
        'Instead of paying my friend back $15, I offered ____.',
        'The neighborhood gossip started entirely because of ____.',
        'During the power outage, things got competitive over ____.',
        'My browser history is 90% recipes and 10% ____.',
        'The wedding DJ lost control of the dance floor right after ____.',
        'If my life had an honest warning label, it would mention ____.',
        'I survived finals week exclusively on coffee and ____.',
        'Nothing tests a lifelong friendship faster than assembling ____.',
        'My backup retirement plan is simply winning a lawsuit over ____.',
        'The landlord refused to refund my security deposit due to ____.',
        'I knew the job interview was over when I accidentally said ____.',
      ],
      nonveg: [
        'The moment I knew this situationship had gone too far was ____.',
        'My ex texted at 1:47 a.m. asking purely about ____.',
        'Nothing exposes a bad poker face faster than getting asked about ____.',
        'We agreed “never speak of tonight again” right after ____.',
        'My friends staged an intervention when I defended ____.',
        'The wildest thing I hid from roommates this year was ____.',
        'A terrible reason to go back to an ex is ____.',
        'Halfway through the kiss, we both burst out laughing because of ____.',
        'My notes app contains a terrifying list solely dedicated to ____.',
        'The restaurant waiter definitely overheard us debating ____.',
        'I ignored five bright red flags simply because of ____.',
        'The worst time to accidentally call someone your ex’s name is during ____.',
        'Our “strictly casual” pact collapsed the night of ____.',
        'To escape a painfully dull blind date, I faked an emergency involving ____.',
        'The most chaotic thing inside my nightstand drawer right now is ____.',
        'Dating apps would improve overnight if they filtered out ____.',
        'Nothing ruins morning-after breakfast quicker than ____.',
        'I should have walked away the moment they bragged about ____.',
        'My boldest wingperson mission required three lies and ____.',
        'The secret to winning a heated make-up argument is always ____.',
      ],
    },
    hard: {
      veg: [
        'Looking back five years later, I realize my real superpower was ____.',
        'What kept me awake staring at the ceiling all winter was ____.',
        'The hardest boundary I ever set cost me ____.',
        'True adulthood hits the exact morning you care deeply about ____.',
        'Behind my polite “I’m fine” smile was actually ____.',
        'When life fell apart cleanly, the only thing left standing was ____.',
        'If my younger self saw me now, they would cry happy tears over ____.',
        'The apology I never got was replaced completely by ____.',
        'Nothing humbles a giant ego faster than ____.',
        'I quietly outgrew an entire crowd the day I chose ____.',
        'The heaviest expectation I finally dropped was ____.',
        'At 3 a.m., everyone secretly wishes someone understood ____.',
        'Real courage looks suspiciously like ____.',
        'My biggest plot twist this decade came disguised as ____.',
        'Peace of mind turned out to cost exactly ____.',
        'The truth nobody in the room wants to say aloud is ____.',
        'What saved me on my hardest week was ____.',
        'Pride makes people trade away ____ for nothing.',
        'You really know a friend loves you when they tolerate ____.',
        'Success without ____ feels remarkably hollow.',
      ],
      nonveg: [
        'Heartbreak taught me never to mistake ____ for genuine love.',
        'The sharpest thing an ex ever left behind was ____.',
        'Real intimacy begins the moment both people admit ____.',
        'People sabotage healthy bonds mostly out of fear of ____.',
        'The loneliest place on Earth is lying next to someone thinking about ____.',
        'I knew I had finally healed the day ____ stopped hurting.',
        'Passion fades eventually unless watered daily with ____.',
        'I tolerated unacceptable chaos for months purely chasing ____.',
        'The hardest goodbye wasn’t anger—it was realizing ____.',
        'An honest mirror in love always forces you to face ____.',
        'Trust breaks in seconds, usually over ____.',
        'I stayed quiet about crossing a line because I feared ____.',
        'The bravest three words after heartbreak are simply ____.',
        'When chemistry blinds you, you miss ____ until month six.',
        'What turns ordinary warmth into unforgettable devotion is ____.',
        'My worst romantic pattern always started with ____.',
        'No amount of physical spark fixes missing ____.',
        'True loyalty gets tested hardest by ____.',
        'Walking away while still caring requires surviving ____.',
        'The kindest ending I ever witnessed included ____.',
      ],
    },
    wild: {
      nonveg: [
        'Lights out, candles lit, and suddenly someone pulls out ____.',
        'Security checked the elevator cameras and gasped at ____.',
        'Our innocent game of truth or dare derailed immediately at ____.',
        '“Lock the door” only gets hotter when followed by ____.',
        'The hotel housekeeping note politely asked us never to repeat ____.',
        'The wildest thing to whisper during a slow dance is ____.',
        'Halfway through a rainstorm kiss, things escalated with ____.',
        'The secret rule for our phone-free weekend suite is mandatory ____.',
        'Nothing destroys someone’s composure faster in bed than ____.',
        'We missed the wedding speeches entirely because we were busy with ____.',
        'My boldest harmless fantasy somehow includes ____.',
        'Caught red-handed at 5 a.m. holding only shoes and ____.',
        '“Strictly one bed to sleep” lasted twelve minutes before ____.',
        'The cheekiest thing to leave hidden in a partner’s coat pocket is ____.',
        'Our spicy safe-word had to be changed after ____.',
        'You know chemistry is dangerous when ____ happens before appetizers.',
        'Stranded in an airport hotel with zero luggage and plenty of ____.',
        'The worst moment for a roommate to unlock the front door is mid-____.',
        'Forget slow songs—nothing sets wild tension like ____.',
        'One cheeky wink across the bar led directly to ____.',
        '[PICK 2] Forget dinner—bring ____ and prepare for ____.',
        '[PICK 2] My wild weekend survival kit contains ____ plus ____.',
        '[PICK 2] Step one: dim the lights. Step two: add ____ and ____.',
        '[PICK 2] Caught by neighbors mid-____ while holding ____.',
        '[PICK 2] Nothing turns calm Sunday spicy faster than ____ mixed with ____.',
      ],
    },
  };

  const promptsA = {
    easy: {
      veg: [
        'Nothing beats {A} while avoiding {B} — except ____.',
        'On Saturday morning, {A} quickly turned into ____.',
        'The official rulebook for {A} now bans ____.',
        'Every house party needs snacks, music, and ____.',
      ],
      nonveg: [
        'Between {A} and {B}, nothing creates more butterflies than ____.',
        'On date night, {A} pairs dangerously well with ____.',
        'My crush smiled instantly the moment I mentioned ____.',
        'Romantic tension reaches 100% the second someone brings ____.',
      ],
    },
    medium: {
      veg: [
        'Skip {A}; tonight we are dealing with {B} and ____.',
        'The secret behind surviving {A} without crying is ____.',
        'Nobody expected {A} to derail into ____.',
        'My backup excuse for missing {A} involves ____.',
      ],
      nonveg: [
        'Nothing complicates {A} like mixing {B} with ____.',
        'My worst rebound started with {A} and ended in ____.',
        'Everyone in this room has probably hidden ____ after {A}.',
        'True romantic chaos begins when {A} collides with ____.',
      ],
    },
    hard: {
      veg: [
        'Surviving {A} taught me more about {B} than ____.',
        'Behind every calm facade during {A} hides ____.',
        'Real wisdom means choosing ____ even during {A}.',
        'When {A} strips away comfort, all that remains is ____.',
      ],
      nonveg: [
        'After surviving {A}, nothing scares you except ____.',
        'Genuine love turns {A} into {B} without losing ____.',
        'What breaks {A} fastest isn’t distance—it’s ____.',
        'Inside real intimacy, {A} demands courage and ____.',
      ],
    },
    wild: {
      nonveg: [
        'Midnight {A} gets ten times spicier with ____.',
        'Nobody stays innocent once {A} and {B} collide with ____.',
        'Forget polite manners during {A}—just pass ____.',
        'Our wild secret after {A} started purely with ____.',
      ],
    },
  };

  const parts = {
    veg: ['Monday mornings', 'family board games', 'group vacations', 'budget spreadsheets', 'rainy traffic', 'midnight snacks', 'office Zooms', 'Sunday errands', 'packing suitcases', 'team potlucks'],
    nonveg: ['first dates', 'elevator rides', 'late-night texts', 'rooftop drinks', 'weekend getaways', 'candlelit dinners', 'after-hours parties', 'parked cars', 'hotel stays', 'slow dances'],
  };

  const out = {};
  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const p = parts[mode];
      const gen = pairInto(100, promptsA[level][mode], p, p.slice().reverse());
      out[level][mode] = composeUnique(100, [...hand[level][mode], ...gen]);
    }
  }
  return out;
}

export const CAH_WHITE_CARDS = {
  veg: [
    'an aggressively polite pigeon', 'burnt microwave popcorn', 'seventeen unread browser tabs',
    'a suspiciously quiet toddler', 'cold leftover garlic bread', 'losing at Uno to a six-year-old',
    'wearing mismatched socks to a job interview', 'an overconfident GPS recalculating',
    'three raccoons in a trench coat', 'spilling iced coffee on white linen',
    'grandma’s secret hot sauce', 'an unnecessary four-hour meeting',
    'sleeping through nine consecutive alarms', 'a wildly ambitious sourdough starter',
    'clapping when the plane lands', 'forgetting someone’s name mid-handshake',
    'panic-cleaning 4 minutes before guests arrive', 'the crispy corner brownie',
    'arguing with a self-checkout machine', 'buying expensive gym gear to nap in',
    'a dramatic sneeze in a quiet library', 'hoarding hotel shampoo bottles',
    'eating cereal out of a mixing bowl', 'finding $20 in a winter coat pocket',
    'trying to push a pull door twice', 'an uninvited neighbor with fresh gossip',
    'a playlist consisting of one song on loop', 'accidentally hitting reply-all',
    'pineapple shamelessly sitting on pizza', 'an emotional support stainless-steel bottle',
    'a dog that clearly pays zero rent', 'dramatic soap-opera eyebrow acting',
    'a mildly cursed thrift-store painting', 'spending $40 on delivery for one taco',
    'sitting in the driveway scrolling for 20 minutes', 'assembling IKEA furniture without instructions',
    'a suspiciously damp umbrella', 'an epic shower concert in zero tune',
    'the last slice nobody dares touch', 'a very judgmental Persian cat',
    'putting salt in morning coffee', 'an overly competitive game of Monopoly',
    'a completely useless college elective', 'missing the train by four seconds',
    'an unskippable 30-second ad', 'wearing sunglasses indoors with total confidence',
    'a 2 a.m. burst of deep-cleaning energy', 'reading the final chapter first',
    'dropping toast butter-side down', 'an unnecessarily dramatic weather forecast',
    'leaving the oven dishes hidden inside', 'a terrible DIY bangs haircut',
    'pretending Wi-Fi froze to leave a call', 'taking 22 photos of lukewarm soup',
    'an empty cardboard box kept “just in case”', 'speaking fluent nonsense to pets',
    'burning boiled water miraculously', 'the middle seat on a nine-hour flight',
    'an endless family WhatsApp good-morning chain', 'a rogue shopping cart in the wind',
    'buying books solely to admire the covers', 'forgetting why you walked upstairs',
    'a terrifyingly intense trivia host', 'loudly chewing crunchy chips on mic',
    'an overly honest five-year-old', 'snorting mid-laugh during silence',
    'a mysteriously sticky remote control', 'carrying three coats for sunny weather',
    'turning down music to read street numbers', 'hiding snacks behind frozen peas',
    'a tragic coffee-cup ring on wood', 'complaining about weather while staying indoors',
    'an aggressively enthusiastic golden retriever', 'forgetting to unmute during a great joke',
    'losing keys while holding them tightly', 'a horribly off-key karaoke encore',
    'ordering dessert before checking mains', 'starting five projects and finishing none',
    'an impossibly tiny hotel pillow', 'wearing pajamas under a blazer on Zoom',
    'a surprisingly wise fortune cookie', 'sneaking cinema popcorn under a jacket',
    'turning every simple errand into an odyssey', 'an unbothered squirrel stealing fries',
    'texting “on my way” straight from bed', 'an absurdly fancy water bottle',
    'laughing before delivering your own punchline', 'a mildly expired yogurt gamble',
    'spending Sunday avoiding Monday violently', 'finding glitter in your bag six months later',
    'an unexpectedly wholesome taxi driver', 'dropping your phone directly onto your face',
    'an overly complex artisanal coffee order', 'a heroic last-second catch that fails',
    'arguing passionately about soup definitions', 'a giant inflatable lawn flamingo',
    'losing a staring contest with a baby', 'a dramatically squeaky office chair',
    'ordering the exact same dish since 2016', 'an unforgettable chaotic road-trip detour',
  ],
  nonveg: [
    'accidentally liking a 2018 beach photo', 'an unreturned oversized hoodie',
    'dangerously prolonged eye contact', 'a 2:14 a.m. “you awake?” text',
    'calling a new date by an ex’s name', 'terrible flirting redeemed by a great smile',
    'getting caught sneaking out past roommates', 'making out in a suspiciously slow elevator',
    'an irresistibly husky morning voice', 'ignoring six bright red flags cleanly',
    'a suspiciously well-timed power outage', 'sharing one tiny umbrella in pouring rain',
    'a cheeky hickey poorly hidden by a scarf', 'falling in love in under forty minutes',
    'an outrageously bold truth-or-dare forfeit', 'a dangerously smooth bartender wink',
    'kissing while an awful comedy plays', 'an awkward morning-after breakfast silence',
    'a secret playlist named only with emojis', 'sending a risky selfie to the wrong chat',
    'breathless whispering in a quiet stairwell', 'one tiny shared bed “strictly to sleep”',
    'stealing fries after saying “I’m not hungry”', 'a devastatingly effective slow dance',
    'unbuttoning a collar way too dramatically', 'getting flustered over a three-word text',
    'a wildly imprudent vacation romance', 'an intense gaze across a crowded kitchen',
    'biting a lip right before saying goodnight', 'an overly confident terrible pickup line',
    'leaving a lipstick/cologne trail intentionally', 'midnight skinny-dipping under zero clothes',
    'a suspiciously long goodbye hug', 'locking the door before dessert arrives',
    'a spicy voice memo accidentally played on speaker', 'dancing shamelessly close on kitchen tiles',
    'crossing the “just friends” line at midnight', 'a thrillingly awful blind date escape',
    'five minutes of uninterrupted hallway tension', 'a silk blindfold and strawberries',
    'forgetting to breathe during a first kiss', 'an unforgettable rain-soaked street kiss',
    'a partner who initiates while folding laundry', 'two missed wedding speeches in a balcony',
    'an ex’s sudden “hey stranger” resurrection', 'getting busted smiling hard at your phone',
    'a playful waist pull mid-argument', 'three-day ghosting followed by effortless charm',
    'a ridiculously intense eye-contact bet', 'wearing zero pajamas under a trench coat',
    'tracing slow words down a bare spine', 'a deliciously messy backseat make-out session',
    'stealing your partner’s dress shirt at noon', 'a cheeky under-table foot brush',
    'a romantic road trip with zero GPS', 'breaking your own midnight-texting rule',
    'candlelight and zero working Wi-Fi', 'an alarmingly effective cologne/perfume cloud',
    'a sudden kiss mid-sentence', 'an absurdly awkward bump of noses mid-kiss',
    'waking up at 5 a.m. with ruined hair', 'a bold “come over right now” voice note',
    'laughing breathlessly under tangled sheets', 'an unexpectedly polite wingperson',
    'strangers-at-a-hotel-bar roleplay night', 'a lingering kiss before boarding the train',
    'getting pinned playfully against a bookcase', 'leaving spicy notes inside a coat pocket',
    'an intense silent argument solved by kissing', 'a wildly overpriced hotel minibar gamble',
    'confessing a secret crush over midnight fries', 'holding hands tightly during scary movies',
    'a reckless spontaneous weekend suite', 'checking someone’s hands out immediately',
    'an impossibly seductive grocery list reading', 'whispering wicked things at family dinner',
    'two empty mocktail glasses and pure tension', 'a surprisingly sweet forehead kiss',
    'refusing to let go after the front door closes', 'a deliciously chaotic situationship finale',
    'falling hard for someone completely off-type', 'an unapologetic double-text at 1 a.m.',
    'tasting chocolate off someone’s fingertip', 'a daring rooftop pool midnight trespass',
    'eyes dark with pure trouble', 'an electric two-second hand brush',
    'leaving the party twenty minutes after arriving', 'a devastatingly timed lip-bite smirk',
    'five hours of talking that turned into sunrise', 'an irresistible “don’t move” whisper',
    'forgetting every smooth line on sight', 'turning a boring Tuesday electric',
    'an unforgettable holiday fling secret', 'a bold no-regrets leap into love',
    'calm emotional safety paired with fire', 'staying soft after surviving storms',
    'an honest confession whispered in the dark', 'a wild card nobody saw coming',
    'pure chemistry with zero warning', 'begging for just five more minutes',
  ],
};

// ============================================================================
// 4. HEADS UP! (Act/Describe clue phrases — holder CANNOT see card!)
// ============================================================================
function buildHeadsUp() {
  const hand = {
    easy: {
      veg: [
        'Brushing teeth while dancing', 'Missed the last train', 'Eating sour lemon', 'Riding a rollercoaster',
        'Trying to catch a fly', 'Parallel parking badly', 'Blowing up a giant balloon', 'Walking a stubborn dog',
        'Making pancakes and flipping high', 'Stepping on a Lego barefoot', 'Sneezing in a quiet library', 'Juggling three oranges',
        'Hailing a cab in rain', 'Playing air guitar heroically', 'Slipping on a banana peel', 'Threading a tiny needle',
        'Washing a soapy cat', 'Trying on tiny shoes', 'Rowing a leaky boat', 'Lifting a heavy fridge',
        'Inflating an air mattress', 'Chasing a runaway hat', 'Opening a stuck pickle jar', 'Taking a group selfie',
        'Feeding angry geese', 'Learning to ice skate', 'Swatting mosquitoes at night', 'Peeling hot boiled eggs',
        'Tasting super spicy chili', 'Building an IKEA table', 'Balancing on a tightrope', 'Climbing a tall ladder',
        'Jumping into freezing water', 'Pretending to sleep quickly', 'Searching for lost keys', 'Playing ping-pong solo',
        'Eating messy watermelon', 'Dodging dodgeballs dramatically', 'Spinning pizza dough', 'Riding a mechanical bull',
      ],
      nonveg: [
        'Practicing pickup lines in mirror', 'First kiss butterflies', 'Spotting your crush across room', 'Sending a risky text',
        'Accidental old photo like', 'Sharing one small umbrella', 'Waiting on three typing dots', 'Slow dancing in socks',
        'Stealing your date’s hoodie', 'Trying to wink slyly', 'Forgetting name on first date', 'Bumping noses mid-kiss',
        'Hiding a blush fast', 'Pretending not to stare', 'Ordering fancy wine cluelessly', 'Tucking hair behind ear',
        'Holding hands awkwardly first time', 'Dropping phone when crush texts', 'Sweating during a first meeting', 'Checking reflection in car window',
        'Sharing dessert with one fork', 'Trying to look effortlessly cool', 'Spilling coffee on date shirt', 'Nervous elevator eye contact',
        'Whispering secret across table', 'Choosing date outfit frantically', 'Dancing way too close', 'Faking liking spicy food for date',
        'Singing wrong lyrics passionately', 'Dramatic airport hug reunion', 'Snatching your phone screen away', 'Practicing a smooth wave',
        'Fixing hair in spoon reflection', 'Giving terrible wingman advice', 'Making puppy eyes shamelessly', 'Laughing nervously at bad joke',
        'Tripping while walking away coolly', 'Sneaking a glance in mirror', 'Getting caught staring hard', 'Writing and deleting ten texts',
      ],
    },
    medium: {
      veg: [
        'Singing opera in traffic', 'Defusing a ticking alarm clock', 'Performing magic tricks badly', 'Hiding dirty dishes from guests',
        'Pretending Wi-Fi froze on Zoom', 'Escaping awkward street small talk', 'Walking into a glass door', 'Assembling tent in wind',
        'Delivering dramatic Oscar speech', 'Negotiating with a stubborn toddler', 'Directing an orchestra wildly', 'Running late with hot coffee',
        'Acting like an undercover spy', 'Surviving a spicy noodle challenge', 'Trying yoga for first time', 'Sculpting clay dramatically',
        'Conducting an urgent news broadcast', 'Surviving haunted house maze', 'Training for a marathon day one', 'Auditioning for an action movie',
        'Fixing a leaking kitchen pipe', 'Painting a masterpiece blindfolded', 'Cooking on a chaotic game show', 'Escaping quicksand slowly',
        'Miming trapped inside invisible box', 'Riding a unicycle nervously', 'Archery in heavy wind', 'Landing a tiny plane safely',
        'Walking on the Moon slowly', 'Swimming away from friendly shark', 'Playing drums on pots', 'Modeling avant-garde fashion',
        'Delivering pizza in a hurricane', 'Competing in speed chess', 'Chasing a runaway grocery cart', 'Waking up after oversleeping badly',
        'Herding twenty chaotic ducks', 'Mining for shiny gold nuggets', 'Solving a giant Rubik’s cube', 'Snorkeling over coral reefs',
      ],
      nonveg: [
        'Sneaking out past sleeping roommates', 'Bumping into ex with new date', 'Calling date by wrong name', 'Escaping terrible blind date smoothly',
        'Getting caught snooping on phone', 'Sneaky hallway kiss at wedding', 'Pulling partner close by collar', 'Reading spicy text at family dinner',
        'Covering a hickey with scarf', 'Playing cool after getting ghosted', 'Sending spicy photo to wrong chat', 'Teasing someone across crowded bar',
        'Fake emergency call date rescue', 'Sharing headphones under one scarf', 'Stuck in slow broken elevator', 'Tangled sheets morning-after sprint',
        'Flirting way out of parking ticket', 'Hiding ex’s hoodie in closet', 'Spontaneous midnight beach run', 'Practicing seductive DJ voice',
        'Dancing tango on slippery tiles', 'Reading love letter dramatically', 'Getting caught checking someone out', 'Trying to impress date’s parents',
        'Kissing in pouring rain dramatically', 'Making dinner together flirty', 'Giving devastatingly dramatic wink', 'Whispering bold dare at dinner',
        'Sliding into DMs nervously', 'Waiting by door holding roses', 'Dropping wine glass mid-flirt', 'Testing partner’s poker face',
        'Arguing over who texts first', 'Holding breath during close dance', 'Stealing midnight fries in pajamas', 'Playing spin the bottle nervously',
        'Packing fast for secret weekend', 'Hiding phone screen from bestie', 'Blushing hard at bold compliment', 'Acting totally unbothered (failing)',
      ],
    },
    hard: {
      veg: [
        'Schrödinger’s cat experiment', 'Photosynthesis under clouds', 'Tectonic plate collision', 'Gravitational slingshot orbit',
        'Archaeologist brushing ancient pottery', 'Submarine sonar ping', 'Glassblowing molten vase', 'Beekeeper harvesting golden honey',
        'Watchmaker repairing tiny gears', 'Meteorologist tracking hurricane eye', 'Neurosurgeon threading microscope', 'Origami crane folding fast',
        'Symphony conductor cueing timpani', 'Morse code telegraph tapping', 'Glacier calving into ocean', 'Chameleon catching distant fly',
        'Blacksmith hammering glowing horseshoe', 'Lighthouse keeper during storm', 'Cartographer mapping unknown coast', 'Botanist discovering rare orchid',
        'Trapeze artist mid-air catch', 'Falconer launching golden eagle', 'Pottery wheel centering clay', 'Deep-sea diver spotting bioluminescence',
        'Volcanologist sampling glowing lava', 'Sommelier swirling vintage glass', 'Puppeteer juggling marionette strings', 'Astronomer aligning telescope mirror',
        'Synchronized swimming underwater flip', 'Sourdough baker scoring hot loaf', 'Fencing duel sudden parry', 'Tightrope cyclist across canyon',
        'Ice sculptor carving swan', 'Luthier tuning handmade violin', 'Subterranean cave explorer squeezing', 'Firefighter rescuing trapped kitten',
        'Mime climbing invisible skyscraper', 'Calligrapher brushing bold kanji', 'Rodeo lasso spinning wide', 'Steeplechase hurdle splash',
      ],
      nonveg: [
        'Unspoken sexual tension at dinner', 'Enemies-to-lovers dramatic realization', 'Silent heartbreak goodbye hug', 'Forbidden crush across office glass',
        'Caught red-handed at 5 a.m.', 'Walking away protecting your peace', 'Confessing hidden feelings after years', 'Trust broken over one text',
        'Slow-burn tension finally snapping', 'Jealousy hidden behind polite smile', 'Missing someone you chose to leave', 'Blindfold trust game with crush',
        'Two-year longing ending in kiss', 'Pretending casual when deeply attached', 'Airport farewell before moving away', 'Rebuilding fragile trust slowly',
        'Whispering final truth before leaving', 'Candlelit confession during power outage', 'Resisting temptation in empty room', 'Realizing they only loved attention',
        'Choosing self-respect over intense spark', 'Catching feelings for best friend’s ex', 'Reading old love letters years later', 'Surviving awkward double-date with ex',
        'Unbuttoning tension with one honest look', 'Holding tears during polite congrats', 'Dancing one last time at wedding', 'Testing loyalty with silence',
        'Seeing right through smooth manipulation', 'Falling asleep safely in trusted arms', 'Fighting urge to text at 3 a.m.', 'Returning house keys quietly',
        'Saying “I miss you” with zero ego', 'Realizing peace feels better than chaos', 'Protecting fragile heart gently', 'Accepting closure nobody ever gave',
        'Letting go with warm gratitude', 'Opening up completely without armor', 'Choosing steady love over fireworks', 'Knowing immediately this one stays',
      ],
    },
    wild: {
      nonveg: [
        'Dramatic perfume commercial with mop', 'Moaning name of broccoli passionately', 'Sneaking back holding heels 5 a.m.', 'Seducing a stapler on camera',
        'Hotel rooftop skinny-dip escape', 'Elevator door closing mid-kiss', 'Silk blindfold strawberry taste test', 'Whispering grocery list seductively',
        'Caught pinned against kitchen counter', '5-second intense eye-contact duel', 'Reading terms of service sexily', 'Spontaneous hotel key drop on table',
        'Slow tango with empty chair', 'Checking collar mark in mirror', 'Running out of boring wedding early', 'Sending bold “lock door” text',
        'Dancing way too close kitchen floor', 'Losing train of thought from neck kiss', 'Ice-cube trick gone hilariously cold', 'Caught sneaking out bedroom window',
        'Roleplaying strangers at hotel bar', 'Dramatic soap-opera kiss interruption', 'Tasting whipped cream off finger', 'Steamy mirror message in bathroom',
        'Sweatshirt stolen next morning triumph', 'Power-outage candlelit tension', 'Practicing five wicked smirks live', 'Playing strip trivia down to socks',
        'Whispering wild riddle in quiet room', 'Midnight drive turning straight romantic', 'Teasing relentlessly for one hour', 'Breathless 4 a.m. hallway goodbye',
        'Unbuttoning collar slowly on cue', 'Sharing tiny one-person hammock', 'Getting caught by hotel housekeeping', 'Biting lower lip shamelessly',
        'Sudden rainstorm kiss under streetlight', 'Sizzling slow-motion hair flip tease', 'Ordering fries like a film noir femme/beau', 'Holding imaginary handcuffs dramatically',
      ],
    },
  };

  const verbs = {
    veg: ['Miming', 'Acting out', 'Demonstrating', 'Performing', 'Showing off'],
    nonveg: ['Playfully acting out', 'Dramatically miming', 'Portraying', 'Reenacting', 'Teasing'],
  };
  const acts = {
    easy: {
      veg: ['baking cookies', 'catching fish', 'riding bikes', 'painting walls', 'washing windows', 'watering plants', 'skiing downhill', 'flying kites', 'jumping rope', 'bowling strikes', 'surfing waves', 'making pizza'],
      nonveg: ['texting a crush', 'winking smoothly', 'sharing earphones', 'giving flowers', 'slow dancing', 'checking mirrors', 'picking outfits', 'holding hands', 'stealing fries', 'sending voice notes', 'blushing hard', 'smiling slyly'],
    },
    medium: {
      veg: ['hosting a talk show', 'fixing a flat tire', 'dodging lasers', 'herding sheep', 'winning a trophy', 'surviving spicy food', 'juggling eggs', 'parallel parking', 'sneaking snacks', 'faking Wi-Fi lag', 'running late', 'hiding mess'],
      nonveg: ['escaping bad dates', 'hiding hickeys', 'bumping into exes', 'flirting smoothly', 'sneaking out quietly', 'getting caught staring', 'making dinner flirty', 'testing poker faces', 'writing bold notes', 'dancing close', 'catching feelings', 'sending wrong texts'],
    },
    hard: {
      veg: ['sculpting marble', 'conducting symphonies', 'defusing bombs', 'taming lions', 'climbing Everest', 'navigating storms', 'performing surgery', 'decoding ciphers', 'forging swords', 'mapping stars', 'fencing finals', 'landing rockets'],
      nonveg: ['resisting temptation', 'confessing deep love', 'returning house keys', 'holding back tears', 'rebuilding broken trust', 'choosing self-respect', 'ending toxic bonds', 'saying final goodbyes', 'lowering emotional armor', 'risking rejection', 'healing quietly', 'choosing peace'],
    },
    wild: {
      nonveg: ['seducing a toaster', 'sneaking back at dawn', 'blindfold tasting', 'hotel rooftop swimming', 'kitchen counter flirting', 'whispering bold dares', 'slow chair dancing', 'mirror note writing', 'elevator kissing', 'rainstorm embracing', 'collar tugging', 'midnight escaping'],
    },
  };

  const out = {};
  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const gen = pairInto(100, ['{A} {B}'], verbs[mode], acts[level][mode]);
      out[level][mode] = composeUnique(100, [...hand[level][mode], ...gen]);
    }
  }
  return out;
}

// ============================================================================
// 5. 20 QUESTIONS (Secret subject + category tag)
// ============================================================================
function build20Questions() {
  const hand = {
    easy: {
      veg: [
        '[Object] Coffee Mug', '[Object] Umbrella', '[Object] Bicycle', '[Object] Toothbrush',
        '[Animal] Penguin', '[Animal] Golden Retriever', '[Animal] Giraffe', '[Animal] Octopus',
        '[Food] Pineapple Pizza', '[Food] Ice Cream Cone', '[Food] Croissant', '[Food] Popcorn',
        '[Place] Movie Theater', '[Place] Public Library', '[Place] Airport', '[Place] Bakery',
        '[Object] Backpack', '[Object] Alarm Clock', '[Animal] Elephant', '[Food] Watermelon',
        '[Object] Sunglasses', '[Object] Pillow', '[Place] Beach', '[Animal] Dolphin',
        '[Food] Chocolate Chip Cookie', '[Object] Guitar', '[Object] Flashlight', '[Place] Amusement Park',
        '[Animal] Kangaroo', '[Food] French Fries', '[Object] Frying Pan', '[Object] Wristwatch',
        '[Place] Train Station', '[Animal] Koala', '[Food] Pancake', '[Object] Headphones',
        '[Object] Stapler', '[Animal] Flamingo', '[Food] Mango', '[Place] Aquarium',
      ],
      nonveg: [
        '[Romance] First Coffee Date', '[Romance] Secret Admirer Note', '[Romance] Shared Umbrella in Rain', '[Romance] Movie Night Cuddle',
        '[Romance] Holding Hands Walking', '[Romance] Rooftop Sunset', '[Romance] Oversized Hoodie Borrowed', '[Romance] Midnight Phone Call',
        '[Romance] Flirty Wink', '[Romance] Bouquet of Roses', '[Romance] Bookstore Meet-Cute', '[Romance] Slow Dance in Kitchen',
        '[Romance] Heartbeat Butterfly Feeling', '[Romance] Cute Goodnight Text', '[Romance] Shared Earphones', '[Romance] Polaroid Booth Kiss',
        '[Romance] Car-Hood Stargazing', '[Romance] Handwritten Love Letter', '[Romance] Matching Coffee Orders', '[Romance] Surprise Picnic',
        '[Romance] Nervous First Hello', '[Romance] Playful Shoulder Bump', '[Romance] Cheek Kiss Goodbye', '[Romance] Date-Night Playlist',
        '[Romance] Candlelit Pasta Dinner', '[Romance] Airport Welcome Hug', '[Romance] Forehead Kiss', '[Romance] Lingering Eye Contact',
        '[Romance] Compliment on Smile', '[Romance] Cozy Diner Booth', '[Romance] Double-Texting Shamelessly', '[Romance] Rain-Soaked Walk',
        '[Romance] Secret Crush Playlist', '[Romance] Fairground Ferris Wheel', '[Romance] Gelato Shared Spoon', '[Romance] Flirty Pickup Line',
        '[Romance] Favorite Perfume Scent', '[Romance] Window Seat Sunset', '[Romance] Heart-Shaped Lock', '[Romance] Late-Night Fries Together',
      ],
    },
    medium: {
      veg: [
        '[Object] Pressure Cooker', '[Object] Swiss Army Knife', '[Object] Escalator', '[Object] Compass',
        '[Animal] Platypus', '[Animal] Chameleon', '[Animal] Red Panda', '[Animal] Praying Mantis',
        '[Place] Escape Room', '[Place] Lighthouse', '[Place] Botanical Greenhouse', '[Place] Submarine',
        '[Food] Sourdough Starter', '[Food] Wasabi', '[Food] Crème Brûlée', '[Food] Pomegranate',
        '[Concept] Déjà Vu', '[Concept] Jet Lag', '[Object] Metronome', '[Object] Kaleidoscope',
        '[Object] Snow Globe', '[Animal] Narwhal', '[Place] Observatory', '[Food] Kimchi',
        '[Object] Abacus', '[Object] Thermos', '[Place] Windmill', '[Animal] Sloth',
        '[Object] Barometer', '[Object] Hammock', '[Place] Treehouse', '[Food] Falafel',
        '[Object] Binoculars', '[Animal] Meerkat', '[Place] Haunted Mansion', '[Concept] Brain Freeze',
        '[Object] Waffle Iron', '[Object] Typewriter', '[Place] Hot Air Balloon', '[Food] Espresso Martini (Mocktail)',
      ],
      nonveg: [
        '[Dating] Awkward Blind Date', '[Dating] Ghosting Someone', '[Dating] Ex Texting at Midnight', '[Dating] Mixed Signals',
        '[Dating] Situationship', '[Dating] Elevator Eye Contact', '[Dating] Fake Emergency Call Rescue', '[Dating] Rebound Date',
        '[Dating] Reading Typing Bubbles', '[Dating] Bumping into Ex in Public', '[Dating] Friends-to-Lovers Moment', '[Dating] Parked-Car Make-Out',
        '[Dating] Covered-Up Hickey', '[Dating] Secret Workplace Crush', '[Dating] Double Date Tension', '[Dating] Unsent Love Draft',
        '[Dating] Calling Wrong Name', '[Dating] Stalking Old Photos', '[Dating] Slow-Burn Tension', '[Dating] Midnight Confessions',
        '[Dating] Wingperson Mission', '[Dating] Leaving Party Early Together', '[Dating] Checking Story Views', '[Dating] Honest Closure Coffee',
        '[Dating] First-Date Check Split', '[Dating] Oversized Borrowed Tee', '[Dating] Sneaking Out Past Roommates', '[Dating] Second Chance Spark',
        '[Dating] Jealousy Over Comment', '[Dating] Love Language Mismatch', '[Dating] Flirting Out of Trouble', '[Dating] Long-Distance Airport Goodbye',
        '[Dating] Dating App Swipe Regret', '[Dating] Heartbeat Skipping', '[Dating] Playful Red Flag Warning', '[Dating] Sunrise Walk Home',
        '[Dating] Secret Admirer Mystery', '[Dating] Make-Up Kiss After Fight', '[Dating] Nervous Meet-the-Parents', '[Dating] Unexpected Vacation Spark',
      ],
    },
    hard: {
      veg: [
        '[Concept] Imposter Syndrome', '[Concept] Schrödinger’s Cat', '[Concept] Sunk Cost Fallacy', '[Concept] Nostalgia',
        '[Science] Event Horizon', '[Science] Bioluminescence', '[Science] Aurora Borealis', '[Science] Butterfly Effect',
        '[History] Rosetta Stone', '[History] Printing Press', '[History] Sundial', '[History] Compass Needle',
        '[Object] Seismograph', '[Object] Astrolabe', '[Object] Pendulum Clock', '[Object] Geiger Counter',
        '[Place] Mariana Trench', '[Place] International Space Station', '[Place] Underground Salt Mine', '[Place] Ancient Library',
        '[Concept] Cognitive Dissonance', '[Concept] Occam’s Razor', '[Concept] Lucid Dream', '[Concept] Quiet Courage',
        '[Science] Dark Matter', '[Science] Supernova', '[Science] Fibonacci Spiral', '[Science] Echo Chamber',
        '[Object] Morse Telegraph', '[Object] Periscope', '[Object] Tesla Coil', '[Object] Tuning Fork',
        '[Place] Bermuda Triangle', '[Place] Machu Picchu', '[Concept] Paradox', '[Concept] Catharsis',
        '[Science] Refraction Prism', '[Science] Tectonic Fault', '[History] Silk Road', '[Concept] Synesthesia',
      ],
      nonveg: [
        '[Intimacy] Unspoken Heartbreak', '[Intimacy] Rebuilding Broken Trust', '[Intimacy] Emotional Safety', '[Intimacy] Walking Away Still Loving',
        '[Intimacy] Fear of Vulnerability', '[Intimacy] Right Person Wrong Timing', '[Intimacy] One Who Got Away', '[Intimacy] Quiet Resentment',
        '[Intimacy] Choosing Self-Respect', '[Intimacy] Unconditional Acceptance', '[Intimacy] Grieving Lost Future', '[Intimacy] Silent Stonewalling',
        '[Intimacy] Deep Midnight Honesty', '[Intimacy] Unrequited Devotion', '[Intimacy] Letting Go Gracefully', '[Intimacy] Armor Around Heart',
        '[Intimacy] Healing Past Scars', '[Intimacy] Fearless Confession', '[Intimacy] Knowing Your Worth', '[Intimacy] Safe Harbor Hug',
        '[Intimacy] Forgiveness Without Access', '[Intimacy] Outgrowing Comfortable Bond', '[Intimacy] Shared Silence Comfort', '[Intimacy] Honest Compatibility Talk',
        '[Intimacy] Long-Term Effort', '[Intimacy] Crossing Sacred Boundary', '[Intimacy] Mutual Respect', '[Intimacy] Breaking Toxic Pattern',
        '[Intimacy] First True Love', '[Intimacy] Lifelong Loyalty', '[Intimacy] Calm Nervous System', '[Intimacy] Unfiltered Desire Talk',
        '[Intimacy] Emotional Betrayal', '[Intimacy] Quiet Devotion', '[Intimacy] Second Chance Earned', '[Intimacy] Independence in Love',
        '[Intimacy] Protecting Couple Peace', '[Intimacy] Honest Closure', '[Intimacy] Unforgettable Soulmate', '[Intimacy] Growing Together',
      ],
    },
    wild: {
      nonveg: [
        '[Spicy] Silk Blindfold', '[Spicy] Whipped Cream Taste Test', '[Spicy] Midnight Skinny-Dip', '[Spicy] Elevator Door Kiss',
        '[Spicy] Strangers-at-Bar Roleplay', '[Spicy] Hotel Suite Power Outage', '[Spicy] Cheeky Collar Mark', '[Spicy] Kitchen Counter Make-Out',
        '[Spicy] Rain-Soaked T-Shirt Kiss', '[Spicy] 5 a.m. Walk Holding Shoes', '[Spicy] Safe Word', '[Spicy] Candlelit Bubble Bath',
        '[Spicy] One Bed Left in Hotel', '[Spicy] Whispered Naughty Riddle', '[Spicy] Secret Wedding Balcony', '[Spicy] Tangled Morning Sheets',
        '[Spicy] Ice Cube Tease', '[Spicy] Risky Back-Row Cinema', '[Spicy] Unbuttoned Collar Look', '[Spicy] Bold “Lock the Door” Text',
        '[Spicy] Rooftop Pool Trespass', '[Spicy] Borrowed Oversized Shirt', '[Spicy] Playful Silk Scarf Tie', '[Spicy] Breathless Hallway Ambush',
        '[Spicy] Spicy Polaroid Vault', '[Spicy] Steamy Bathroom Mirror Note', '[Spicy] Slow Neck Kiss', '[Spicy] Lip-Bite Smirk',
        '[Spicy] Midnight Drive Detour', '[Spicy] Enemies-to-Lovers Snap', '[Spicy] Under-Table Foot Tease', '[Spicy] Spicy Voice Memo',
        '[Spicy] Cheeky Coat Pocket Note', '[Spicy] Hot Tub Under Stars', '[Spicy] Slow Strip-Trivia', '[Spicy] Passionate Bookshelf Pin',
        '[Spicy] Caught by Roommates', '[Spicy] Tempting Strawberries', '[Spicy] 4 a.m. No Sleep Night', '[Spicy] Unforgettable Afterglow',
      ],
    },
  };

  const extra = {
    easy: {
      veg: ['[Object]', '[Food]', '[Animal]', '[Place]'],
      nonveg: ['[Romance]', '[Date]'],
    },
    medium: {
      veg: ['[Everyday]', '[Mystery]'],
      nonveg: ['[Dating]', '[Tension]'],
    },
    hard: {
      veg: ['[Philosophy]', '[Science]'],
      nonveg: ['[Heart]', '[Truth]'],
    },
    wild: {
      nonveg: ['[Spicy]', '[AfterHours]'],
    },
  };

  const nouns = {
    easy: {
      veg: [
        'Toaster', 'Telescope', 'Teapot', 'Skateboard', 'Hammock', 'Puzzle Box', 'Harmonica', 'Compass', 'Cactus', 'Sandcastle',
        'Popcorn Machine', 'Thermometer', 'Bookend', 'Raincoat', 'Lantern', 'Origami Crane', 'Bonsai Tree', 'Paper Airplane', 'Snowman', 'Wind Chime',
        'Watering Can', 'Magnifying Glass', 'Chessboard', 'Suitcase', 'Pinwheel', 'Sourdough Loaf', 'Mango Smoothie', 'Churro', 'Dumpling', 'Cheesecake',
        'Dolphin Pod', 'Snow Owl', 'Sea Turtle', 'Firefly', 'Hedgehog', 'Mountain Goat', 'Monarch Butterfly', 'Otter', 'Treehouse', 'Bookstore',
        'Ferris Wheel', 'Botanical Garden', 'Street Market', 'Picnic Blanket', 'Campfire', 'Hammock Chair', 'Roller Skates', 'Polaroid Camera', 'Vinyl Record', 'Fountain Pen',
        'Waffle', 'Avocado Toast', 'Boba Tea', 'Gelato', 'Saffron', 'Honeycomb', 'Raindrop', 'Shooting Star', 'Lighthouse', 'Wooden Bridge',
      ],
      nonveg: [
        'Sunset Walk', 'Shared Scarf', 'Coffee Meet-Cute', 'First Wink', 'Warm Scarf', 'Blush Reaction', 'Love Song', 'Cute Text', 'Diner Milkshake', 'Rainy Hug',
        'Park Bench Talk', 'Flirty Banter', 'Midnight Call', 'Date Menu', 'Movie Popcorn', 'Warm Smile', 'Car Ride Playlist', 'Soft Laugh', 'First Flower', 'Secret Crush',
        'Window Seat Gaze', 'Bookshop Browse', 'Coffee Order Remembered', 'Chilly Hands Warmed', 'Candid Photo', 'Sweet Postcard', 'Museum Walk', 'Night Market Stroll', 'Soft Whisper', 'Surprise Ticket',
        'Matching Hoodies', 'Sunday Brunch', 'Acoustic Serenade', 'Elevator Smile', 'Ferry Breeze', 'Birthday Note', 'Art Gallery Date', 'Warm Tea Cup', 'Late Tram Ride', 'Starlight Pier',
        'Playful Dare', 'Gentle Tease', 'Sweet Voice Note', 'Sunset Ferry', 'Cozy Booth', 'Raindrop Umbrella', 'Evening Jog Together', 'Warm Embrace', 'Sparkling Toast', 'Goodnight Hug',
        'Hidden Note', 'Lucky Coin', 'Shared Umbrella', 'Cinema Back Seat', 'Winter Scarf Swap', 'Autumn Park Bench', 'Morning Bakery Run', 'Late-Night Gelato', 'Flirty Emoji', 'Warm Handshake',
      ],
    },
    medium: {
      veg: [
        'Periscope', 'Hourglass', 'Stethoscope', 'Metronome', 'Treadmill', 'Chandelier', 'Accordion', 'Kite String', 'Thermostat', 'Kaleidoscope',
        'Microscope', 'Submarine Hatch', 'Escalator Step', 'Vending Machine', 'Espresso Tamp', 'Barometer', 'Sundial', 'Ferris Cabin', 'Record Player', 'Typewriter Ribbon',
        'Saffron Thread', 'Truffle Oil', 'Artichoke', 'Pomegranate Seed', 'Wasabi Root', 'Pretzel Knot', 'Cinnamon Bark', 'Caramel Custard', 'Mango Chutney', 'Chai Kettle',
        'Observatory Dome', 'Clock Tower', 'Salt Flat', 'Glacier Lagoon', 'Canyon Bridge', 'Spice Bazaar', 'Planetarium', 'Greenhouse', 'Subway Map', 'Lighthouse Beam',
        'Albatross', 'Axolotl', 'Porcupine', 'Capybara', 'Swordfish', 'Dragonfly', 'Pangolin', 'Manta Ray', 'Snow Leopard', 'Barn Owl',
        'Time Zone', 'Muscle Memory', 'Jet Stream', 'Paper Trail', 'Echo', 'Mirage', 'Ripple Effect', 'Shortcut', 'Detour', 'Poker Face',
      ],
      nonveg: [
        'Second Date Pause', 'Read Receipt', 'Typing Indicator', 'Ex Sighting', 'Blind Date Setup', 'Mixed Signal', 'Wingman Bluff', 'Unsent Draft',
        'Double Text', 'Playlist Clue', 'Late Reply', 'Phone Face-Down', 'Awkward Hug', 'Truth Dare', 'Curfew Dash', 'Party Balcony',
        'Shared Secret', 'Jealous Twinge', 'Rebound Text', 'Borrowed Jacket', 'Midnight Walk', 'Soft Confession', 'Story Stalk', 'Fake Busy Excuse',
        'Cute Nickname', 'Parking Lot Talk', 'Airport Goodbye', 'Rainy Taxi', 'Diner Booth', 'Check Split', 'Wedding Plus-One', 'Elevator Silence',
        'Office Glance', 'Coffee Spill', 'Smooth Recovery', 'Group Teasing', 'New Crush', 'Old Flame', 'Honest Talk', 'Sweet Distraction',
        'Car-Hood Sit', 'Slow Burn', 'Sudden Spark', 'Warm Tension', 'Cheeky Bet', 'Late-Night Drive', 'Goodnight Call', 'Sunday Morning',
        'Morning Coffee', 'Hoodie Thief', 'Voice Memo', 'Candle Flicker', 'Doorway Pause', 'Warm Breath', 'Soft Chin Lift', 'Tangled Hands',
        'Shared Blanket', 'Secret Glance', 'Playful Shove', 'Heart Race',
      ],
    },
    hard: {
      veg: [
        'Occam’s Razor', 'Doppler Effect', 'Butterfly Effect', 'Sunk Cost', 'Cognitive Bias', 'Lucid Dream', 'Tectonic Shift', 'Solar Eclipse',
        'Supernova', 'Neutron Star', 'Prism Spectrum', 'Magnetic North', 'Pendulum Swing', 'Catalyst', 'Resonance', 'Equilibrium',
        'Symbiosis', 'Metamorphosis', 'Paradox', 'Catharsis', 'Empathy Gap', 'Silent Boundary', 'Moral Compass', 'Quiet Resilience',
        'Grief Wave', 'Silver Lining', 'Turning Point', 'Second Wind', 'Leap of Faith', 'Clear Conscience', 'Unspoken Gratitude', 'Inner Peace',
        'Time Capsule', 'Memory Anchor', 'Crossroads', 'Blank Slate', 'Hard Truth', 'Mercy', 'Humility', 'Patience',
        'Rosetta Stone', 'Antikythera Gear', 'Astrolabe', 'Sextant', 'Chronometer', 'Geiger Counter', 'Barograph', 'Pendulum',
        'Coral Bleaching', 'Permafrost', 'Deep Trench', 'Stratosphere', 'Solar Flare', 'Gravity Well', 'Event Horizon', 'Redshift',
        'Origami Theorem', 'Golden Ratio', 'Prime Sieve', 'Fractal Coast',
      ],
      nonveg: [
        'Silent Heartbreak', 'Earned Trust', 'Sacred Boundary', 'Shared Grief', 'True Vulnerability', 'Quiet Devotion', 'Deep Forgiveness', 'Hard Goodbye',
        'Unspoken Fear', 'Real Intimacy', 'Emotional Safety', 'Lifelong Patience', 'Self-Respect', 'Clear Closure', 'Past Baggage', 'Fear of Rejection',
        'Honest Mirror', 'Mutual Effort', 'Calm Love', 'Timing Gap', 'Broken Promise', 'Healed Heart', 'Gentle Honesty', 'Secret Longing',
        'Unconditional Care', 'Soft Armor', 'Tender Repair', 'Loyal Presence', 'Steady Anchor', 'Fierce Protection', 'Shared Silence', 'Raw Truth',
        'Cold Distance', 'Warm Reunion', 'Hard Lesson', 'Brave Leap', 'Quiet Grace', 'True Compatibility', 'Open Palms', 'Deep Recognition',
        'Old Scar', 'Fresh Chapter', 'Honest Desire', 'Unfiltered Soul', 'Courageous Love', 'Equal Partnership', 'Graceful Exit', 'Shared Future',
        'Sacred Privacy', 'Patient Growth', 'Warm Shelter', 'Steady Heartbeat', 'Honest Conflict', 'Gentle Release', 'Deep Appreciation', 'Pure Presence',
        'Longing Glance', 'Earned Peace', 'Brave Apology', 'Lasting Home',
      ],
    },
    wild: {
      nonveg: [
        'Midnight Balcony', 'Silk Scarf', 'Hotel Keycard', 'Candlelight', 'Elevator Pause', 'Rain-Soaked Walk', 'Whispered Dare', 'Locked Suite',
        'Velvet Couch', '5 a.m. Sprint', 'Neck Kiss', 'Slow Tango', 'Collar Tug', 'Waist Pull', 'Blindfold Game', 'Strawberry Taste',
        'Mirror Note', 'Borrowed Shirt', 'Power Outage', 'Hot Tub Mist', 'Back-Row Seat', 'Rooftop Pool', 'Cheeky Wink', 'Lip Bite',
        'Stairwell Spark', 'Warm Breath', 'Tangled Sheets', 'Spontaneous Drive', 'Ice Cube Tease', 'Hidden Mark', 'Forbidden Crush', 'Midnight Swim',
        'Hard Pull', 'Soft Groan', 'After-Hours Bar', 'Secret Escape', 'Heart Racing', 'Deep Shiver', 'Naughty Riddle', 'Playful Bet',
        'Low Voice', 'Darkened Room', 'Wild Weekend', 'Kitchen Counter', 'Bookshelf Kiss', 'Warm Collarbone', 'Scent Trail', 'Sweet Surrender',
        'Reckless Spark', 'Secret Polaroid', 'Coat Pocket Note', 'Stormy Cabin', 'Airport Hotel', 'Wedding Detour', 'Phone Off Rule', 'Dawn Light',
        'Breathless Laugh', 'Electric Touch', 'Tempting Smile', 'Lingering Heat', 'Velvet Blindfold', 'Rooftop Breeze', 'Candlelit Suite',
      ],
    },
  };

  const out = {};
  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const tags = extra[level][mode];
      const gen = nouns[level][mode].map((n, i) => `${tags[i % tags.length]} ${n}`);
      out[level][mode] = composeUnique(100, [...hand[level][mode], ...gen]);
    }
  }
  return out;
}

// ============================================================================
// 6. COMPLIMENT ROULETTE (★ Sec 22: light traits / memories / deeper truths)
// ============================================================================
function buildComplimentRoulette() {
  const stems = {
    easy: {
      veg: [
        'Name one everyday vibe they bring that instantly lifts a room',
        'Share a tiny habit of theirs you secretly admire',
        'Compliment their taste in music, food, or outfits specifically',
        'Describe the funniest laugh or facial expression they do',
        'Tell them what movie character energy they nail effortlessly',
        'Share one small thing they are unexpectedly great at',
        'Tell them why they are fun to travel or hang out with',
        'Compliment their energy when a group gets awkward or quiet',
        'Name a color or style that looks ridiculously good on them',
        'Share what makes their texts or memes stand out',
      ],
      nonveg: [
        'Tell them one genuinely charming trait someone on a first date would notice fast',
        'Compliment the kind of smile, voice, or presence they carry effortlessly',
        'Share what kind of romantic date energy suits them best',
        'Give them a cheeky-yet-sweet hype line any wingperson would steal',
        'Name one attractive quality they probably underestimate about themselves',
        'Tell them why someone lucky would look forward to Friday nights with them',
        'Compliment how effortlessly cool or warm they come across',
        'Share one tiny gesture they do that makes people feel instantly drawn in',
        'Tell them which rom-com lead charm they naturally radiate',
        'Hype up their magnetic first-impression energy in two sentences',
      ],
    },
    medium: {
      veg: [
        'Share a specific time they unexpectedly made a bad day better for you',
        'Tell them about a moment you watched them handle chaos calmly',
        'Share a funny shared memory where they cracked everyone up',
        'Tell them what you respect most about how they treat people',
        'Name a time they showed up when it really counted',
        'Share a smart decision or clever move of theirs that impressed you',
        'Tell them something they taught you without even trying',
        'Recall a moment their loyalty stood out loudly',
        'Share why trusting them comes naturally',
        'Describe how this group feels noticeably better whenever they join',
      ],
      nonveg: [
        'Share a moment you noticed their genuine charm win over an entire room',
        'Tell them what makes people feel safe opening up around them',
        'Compliment the balance of playfulness and emotional depth they bring',
        'Name one trait that makes them unforgettable as a partner or close friend',
        'Tell them the best piece of romantic or life wisdom they’ve modeled cleanly',
        'Share a time their confidence or warmth made someone’s whole evening',
        'Compliment how fiercely protective they are of people they care about',
        'Tell them what makes their affectionate side genuinely special',
        'Describe a quality in them that ages like fine wine',
        'Share one way they’ve grown noticeably braver in love or life recently',
      ],
    },
    hard: {
      veg: [
        'Tell them something truly admirable about them you have never actually said out loud',
        'Share why you feel grateful to have them in your corner through life',
        'Describe a quiet strength they carry through hard chapters',
        'Tell them what kind of legacy of kindness they leave behind effortlessly',
        'Share a difficult moment where their presence anchored you',
        'Tell them one truth about their worth they forget when stressed',
        'Name a hidden sacrifice or patience of theirs you definitely noticed',
        'Share why you genuinely believe great things are ahead for them',
        'Tell them how knowing them made you a kinder or braver person',
        'Speak warmly for 20 seconds about what makes them irreplaceable here',
      ],
      nonveg: [
        'Tell them honestly what makes their heart genuinely rare in today’s dating world',
        'Share a heartfelt truth about why anyone loved by them is deeply fortunate',
        'Describe the rare kind of calm and warmth they bring into closeness',
        'Tell them one fierce standard they should never shrink for anyone',
        'Compliment how bravely they stayed soft after surviving hard storms',
        'Share an unspoken admiration for how faithfully they love people',
        'Tell them what makes their real, unguarded self ten times brighter than any armor',
        'Name one thing they deserve effortlessly from whoever loves them next',
        'Share why their honesty and warmth make deep intimacy feel safe',
        'Tell them one bold, sincere wish for their happiness in love',
      ],
    },
    wild: {
      nonveg: [
        'Give them an audaciously smooth, clothed hype-up fit for a red carpet',
        'Tell them honestly what makes their aura dangerously captivating when they turn it on',
        'Deliver a cheeky 15-second pitch on why they’d be unforgettable on a wild getaway',
        'Compliment their boldest fearless energy without holding back a smile',
        'Tell them which dangerously charming trait steals attention the second they walk in',
        'Give them a playful celebrity-crush-tier compliment with total commitment',
        'Share one electric vibe they bring to late-night party conversations',
        'Tell them why nobody leaves a long night around them without smiling',
        'Hype up their signature “main character energy” like a movie trailer',
        'Drop one wildly flattering, respectful truth that makes them grin immediately',
      ],
    },
  };

  const qualifiers = [
    '— give one concrete example.',
    '— keep it genuine and specific.',
    '— add one playful detail.',
    '— say it directly on the call.',
    '— name the exact vibe.',
    '— highlight what others miss.',
    '— include how it makes the room feel.',
    '— wrap it in one memorable line.',
    '— pick something from this year.',
    '— be 100% sincere without joking it away.',
  ];

  const out = {};
  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const base = stems[level][mode];
      const gen = pairInto(100, ['{A} {B}'], base, qualifiers);
      out[level][mode] = composeUnique(100, [...base, ...gen]);
    }
  }
  return out;
}

// ============================================================================
// 7. MEMORY LANE (★ Sec 22: shared memory comparison)
// ============================================================================
function buildMemoryLane() {
  const hand = {
    easy: {
      veg: [
        'Our funniest spontaneous trip or detour together',
        'The hardest we all laughed when nobody else got the joke',
        'The strangest late-night snack run this group ever pulled off',
        'The worst weather we got caught in together',
        'The game night moment nobody will ever let die',
        'Our best group photo and the chaos behind taking it',
        'A tiny inside joke from years ago that still works instantly',
        'The weirdest place we somehow ended up hanging out',
        'The funniest typo or voice note ever dropped in our chat',
        'Our best celebratory dinner or cake moment together',
      ],
      nonveg: [
        'The funniest group wingperson moment we ever pulled off',
        'A time someone here blushed so hard the whole table lost it',
        'Our wildest harmless group truth-or-dare memory',
        'A party moment where everyone quietly watched a crush interaction',
        'The smoothest—or worst—flirt anyone here ever attempted in public',
        'A celebratory toast or song we sang loudly for someone’s love win',
        'The funniest dating debrief session we stayed up till 3 a.m. having',
        'A time someone tried playing it cool and fooled zero people here',
        'The best outfit someone rocked when trying to impress a date',
        'A late-night car-ride playlist moment everyone felt in their bones',
      ],
    },
    medium: {
      veg: [
        'A time everything went hilariously wrong on a plan yet turned legendary',
        'The most unexpected adventure we had with zero budget',
        'A moment someone in this group surprised everyone completely',
        'The longest uninterrupted late-night talk we ever had',
        'A time we had to rescue one friend from mild chaos smoothly',
        'The hardest we cheered for someone in this circle',
        'A weird tradition we started purely by accident',
        'The sleepiest, most chaotic morning after hanging out late',
        'A moment a complete stranger joined our vibe effortlessly',
        'The funniest stubborn argument over something completely trivial',
      ],
      nonveg: [
        'A midnight confession session that brought the whole group closer',
        'A time we helped someone compose a risky text like a SWAT team',
        'The most dramatic plot twist in anyone’s dating history we witnessed',
        'A wedding, party, or trip night that felt straight out of a movie',
        'A time someone broke their own strict dating rule within hours',
        'The funniest bad-date rescue story ever reported to this group',
        'A moment someone’s poker face completely cracked in front of us',
        'A secret crush everyone clocked months before the confession',
        'The wildest harmless dare someone actually completed cleanly',
        'A heartbreak recovery night where friends turned tears into laughs',
      ],
    },
    hard: {
      veg: [
        'A moment this group showed up for someone silently when life hit hard',
        'The memory that proves our friendship outlasts distance and busy years',
        'A quiet evening together that meant far more than any big party',
        'The moment we first realized this circle wasn’t temporary',
        'A hard transition where everyone’s encouragement mattered deeply',
        'The bravest change we watched one of us make up close',
        'A memory from years ago that still reminds you why you trust these people',
        'A time forgiveness or honest talk saved a close bond cleanly',
        'A milestone celebration you’d relive word-for-word tonight',
        'The quietest, warmest memory you hold from all our nights together',
      ],
      nonveg: [
        'The most honest conversation about love, trust, or heartbreak we ever shared',
        'A moment friends helped someone walk away from something hurting them',
        'The hardest romantic storm we watched someone here survive and heal from',
        'A quiet late-night talk where everyone dropped armor completely',
        'A time someone finally chose their own self-worth and we cheered',
        'An unforgettable realization about relationships born from group honesty',
        'A goodbye or reunion moment that caught everyone’s throat',
        'The proudest growth we witnessed in someone’s relationship standards',
        'A moment someone finally felt truly seen and cherished cleanly',
        'A timeless memory of warmth, honesty, and zero judgment in this room',
      ],
    },
    wild: {
      nonveg: [
        'The wildest after-hours party story that stayed locked strictly in this circle',
        'A midnight truth-or-dare round that left jaws permanently on the floor',
        'The boldest harmless prank, dare, or dance move anyone here ever pulled',
        'A chaotic trip night we agreed never to explain to parents',
        'The funniest unexpected encounter after midnight on vacation',
        'A spicy game-night answer nobody has ever let that player forget',
        'A spontaneous 3 a.m. adventure nobody thought we’d actually do',
        'The most iconic walk-in-late or sneak-out memory of the group',
        'A wedding or festival night that spiraled into pure unforgettable chaos',
        'The single wildest quote someone dropped mid-game in this room',
      ],
    },
  };

  const memoryTopics = {
    veg: ['road trip', 'birthday night', 'rainstorm walk', 'midnight snack run', 'game marathon', 'hotel stay', 'airport dash', 'kitchen disaster', 'power outage', 'sunset hangout'],
    nonveg: ['party night', 'late-night debrief', 'truth-or-dare round', 'wedding afterparty', 'crush mission', 'texting crisis', 'road-trip confession', 'midnight walk', 'balcony talk', 'vacation night'],
  };
  const memoryAngles = {
    easy: ['everyone still brings up fondly', 'that started with a terrible idea', 'you remember slightly differently', 'nobody got a clear photo of'],
    medium: ['where someone panicked hilariously', 'that turned into a permanent inside joke', 'we barely pulled off on time', 'someone still refuses to admit happened'],
    hard: ['that quietly cemented our trust', 'where someone showed real heart', 'you look back on with deep gratitude', 'that changed how we look out for each other'],
    wild: ['that escalated within ten minutes flat', 'that stays strictly inside this vault', 'nobody predicted at 9 p.m.', 'where everyone lost their composure'],
  };

  const out = {};
  for (const level of ['easy', 'medium', 'hard', 'wild']) {
    out[level] = {};
    const modes = level === 'wild' ? ['nonveg'] : ['veg', 'nonveg'];
    for (const mode of modes) {
      const gen = pairInto(
        100,
        ['Remember the {A} {B}?', 'That unforgettable {A} {B}: what detail sticks most?'],
        memoryTopics[mode],
        memoryAngles[level]
      );
      // Clean natural templates without any #index
      const cleanMore = pairInto(
        100,
        ['Describe our classic {A} from your angle — specifically {B}.'],
        mode === 'veg'
          ? [
              'summer hangout', 'winter evening', 'group dinner', 'train journey', 'festival night',
              'board game battle', 'late-night tea stop', 'rainy rescue', 'milestone celebration', 'spontaneous hangout',
            ]
          : [
              'truth-or-dare showdown', 'after-hours party', 'wedding reception escape', 'midnight confession', 'vacation night out',
              'crush debrief session', 'late-night balcony talk', 'chaotic wingman mission', 'hotel trip night', 'spontaneous dance floor moment',
            ],
        [
          'who laughed first', 'what went sideways', 'what saved the night', 'the funniest quote',
          'how we got home', 'what surprised everyone', 'the exact turning point', 'what nobody noticed then',
          'why it still hits hard', 'the best five seconds',
        ]
      );
      out[level][mode] = composeUnique(100, [...hand[level][mode], ...gen, ...cleanMore]);
    }
  }
  return out;
}

export const LIFEBOAT_PACK = {
  disasters: [
    'Stuck in a skyscraper elevator for a week with only flickering emergency lights',
    'Stranded on a tiny rocky island with two palm trees and an unimpressed seagull',
    'Snowed into a remote mountain cabin during a 10-day blizzard with dead Wi-Fi',
    'Floating down a calm river on an inflatable kiddie pool toward mild rapids',
    'Locked overnight inside a giant closed furniture warehouse with baffling shortcuts',
    'Emergency landing in an empty desert town where only a broken vending machine works',
    'Trapped on a broken Ferris wheel during a breezy autumn festival',
    'Adrift on a wooden dock after forgetting to tie the rope to the pier',
    'Locked inside a bizarre 24-hour laundromat during a city-wide power outage',
    'Stuck in a traffic jam on an endless bridge during a sudden heatwave',
    'Accidentally locked in a museum wing after hours with zero phone signal',
    'Stranded in an ice-skating rink overnight with the Zamboni out of fuel',
  ],
  items: {
    easy: [
      'Swiss Army knife', 'Solar-powered flashlight', 'Waterproof matches', 'Heavy wool blanket',
      '20-liter water filter bottle', 'First-aid kit', 'Roll of silver duct tape', 'Portable power bank',
      '50 feet of paracord rope', 'Box of protein bars', 'Warm waterproof tarp', 'Signal whistle & flare',
      'Cast-iron pan', 'Jar of peanut butter', 'Thermal sleeping bag', 'Hand-crank emergency radio',
    ],
    medium: [
      'Half-charged walkie-talkie', 'Giant bag of uncooked rice', 'Slightly bent frying pan', 'Three lemons and salt',
      'Deck of waterproof playing cards', 'Scented lavender candle', '200 plastic zip ties', 'Broken umbrella with good fabric',
      'Empty glass mason jar', 'Wool winter scarf', 'Half-empty sunscreen bottle', 'Wooden broomstick',
      'Bag of marshmallows', 'Cheap plastic binoculars', 'Roll of aluminum foil', 'Old paper road atlas',
    ],
    hard: [
      'A single left roller skate', 'Inflatable flamingo cup holder', 'Manual for a 1998 microwave', 'Bag of soggy confetti',
      'Broken cassette player with one polka tape', 'Plastic toy lightsaber (no batteries)', 'Jar of decorative marbles', 'Feather duster',
      'Novelty singing fish wall plaque', 'Left-handed ceramic soup ladle', 'Half-melted scented crayon', 'Tiny porcelain garden gnome',
      'Box of mismatched shoelaces', 'Expired coupon for bowling', 'Empty sparkly snow globe', 'Inflatable cactus balloon',
    ],
  },
};

export const KINGS_CUP_PACK = {
  rules: {
    A: { title: 'Waterfall', desc: 'Everyone starts a rhythm clap or continuous sip of water/mocktail until the player before stops.' },
    '2': { title: 'You', desc: 'Pick one friend to answer a rapid hot-seat truth or take a playful dare point.' },
    '3': { title: 'Me', desc: 'Drawer takes a harmless dare card or shares a quick confession.' },
    '4': { title: 'Floor', desc: 'Last player to tap the "Touch Floor!" button (or floor physically) takes a 1-pt penalty.' },
    '5': { title: 'Guys', desc: 'Everyone wearing dark tops or all guys perform a quick 5-second group salute or mini dare.' },
    '6': { title: 'Chicks', desc: 'Everyone wearing light tops or all ladies pick the next funny voice rule.' },
    '7': { title: 'Heaven', desc: 'Last player to tap the "Hands to Heaven!" button takes a penalty point.' },
    '8': { title: 'Mate', desc: 'Pick a partner-in-crime: whenever one gets a penalty/dare, the other shares it!' },
    '9': { title: 'Rhyme', desc: 'Say a word; go around naming fresh rhymes within 5s—first repeat/hesitation loses the round.' },
    '10': { title: 'Categories', desc: 'Pick a category (e.g. pizza toppings); go around until someone repeats or blanks.' },
    J: { title: 'Never Have I Ever / Thumb Master', desc: 'Play one rapid 3-finger NHIE round OR become Thumb Master until the next Jack!' },
    Q: { title: 'Question Master', desc: 'Anyone who answers your direct questions without saying "Question Master" takes a penalty until next Queen!' },
    K: { title: "King's Cup Rule", desc: 'Invent a harmless house rule for the match! Drawing the 4th King triggers the Grand King’s Cup Penalty Dare.' },
  },
};

export const POOL_3_BASE = {
  'how-well-do-you-know-me': buildHowWell(),
  'two-truths-one-lie': buildTwoTruths(),
  'cards-against-humanity': buildCAHBlack(),
  'heads-up': buildHeadsUp(),
  '20-questions': build20Questions(),
  'compliment-roulette': buildComplimentRoulette(),
  'memory-lane': buildMemoryLane(),
};
