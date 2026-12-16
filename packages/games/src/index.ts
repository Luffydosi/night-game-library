import { createGameRegistry, type GameRegistry } from './registry';

export * from './registry';

/**
 * Default server-side game rules registry (pure TS, zero React dependency).
 * Populated as game modules are registered.
 */
import { registerGame } from './registry';
import { truthOrDareGame } from './truth-or-dare/rules';
import { spinTheBottleGame } from './spin-the-bottle/rules';
import { neverHaveIEverGame } from './never-have-i-ever/rules';
import { mostLikelyToGame } from './most-likely-to/rules';
import { wouldYouRatherGame } from './would-you-rather/rules';
import { yesOrNoGame } from './yes-or-no/rules';
import { thisOrThatGame } from './this-or-that/rules';
import { hotTakesGame } from './hot-takes/rules';
import { hotSeatGame } from './hot-seat/rules';
import { paranoiaGame } from './paranoia/rules';
import { howWellDoYouKnowMeGame } from './how-well-do-you-know-me/rules';
import { twoTruthsOneLieGame } from './two-truths-one-lie/rules';
import { fibbageGame } from './fibbage/rules';
import { headsUpGame } from './heads-up/rules';
import { lifeboatStoryGame } from './lifeboat-story/rules';
import { complimentRouletteGame } from './compliment-roulette/rules';
import { memoryLaneGame } from './memory-lane/rules';
import { timeCapsuleGame } from './time-capsule/rules';
import { rajaChorSipahiGame } from './raja-chor-sipahi/rules';
import { splitOrStealGame } from './split-or-steal/rules';
import { handCricketGame } from './hand-cricket/rules';
import { mafiaGame } from './mafia/rules';
import { warGame } from './war/rules';
import { memoryMatchGame } from './memory-match/rules';
import { crazyEightsGame, isPlayableCrazyEight } from './crazy-eights/rules';
import { cheatGame } from './cheat/rules';
import { kingsCupGame } from './kings-cup/rules';
import { heartsGame, isLegalHeartsCard } from './hearts/rules';
import {
  rummyGame,
  findWinningRummyGroups,
  validateRummyGroups,
  scoreRummyDeadwood,
} from './rummy/rules';
import {
  teenPattiGame,
  evaluateTeenPattiHand,
  compareTeenPattiHands,
} from './teen-patti/rules';
import { sattePeSattaGame, isLegalSatteCard } from './satte-pe-satta/rules';
import { mendicotGame, isLegalMendicotCard } from './mendicot/rules';
import { setGame, isValidSet, findValidSetOnTable } from './set/rules';
import { unoGame, isPlayableUnoCard } from './uno/rules';
import { explodingKittensGame } from './exploding-kittens/rules';
import { cardsAgainstHumanityGame } from './cards-against-humanity/rules';
import { connectFourGame } from './connect-four/rules';
import { connectFourWayGame } from './connect-four-way/rules';
import { ticTacToeGame } from './tic-tac-toe/rules';
import { tripleTacGame } from './triple-tac/rules';
import { dotsAndBoxesGame } from './dots-and-boxes/rules';
import { nimGame } from './nim/rules';
import { snakesAndLaddersGame } from './snakes-and-ladders/rules';
import { ludoGame } from './ludo/rules';
import { pigDiceGame } from './pig-dice/rules';
import { liarsDiceGame } from './liars-dice/rules';
import { tambolaGame } from './tambola/rules';
import { bookCricketGame } from './book-cricket/rules';
import { chineseCheckersGame, getReachableHoles } from './chinese-checkers/rules';
import { battleshipGame } from './battleship/rules';
import { chessGame } from './chess/rules';
import { draughtsGame, getLegalDraughtsMoves } from './draughts/rules';
import { othelloGame, getOthelloFlips, hasOthelloMove } from './othello/rules';
import { backgammonGame, getLegalBackgammonMoves } from './backgammon/rules';
import { mancalaGame } from './mancala/rules';
import { goGame } from './go/rules';
import { gomokuGame } from './gomoku/rules';
import { nineMensMorrisGame } from './nine-mens-morris/rules';
import { hexGame } from './hex/rules';
import { quoridorGame } from './quoridor/rules';
import { blokusGame } from './blokus/rules';
import { dominoesGame } from './dominoes/rules';
import { sequenceGame } from './sequence/rules';
import { splendorGame } from './splendor/rules';
import { azulGame } from './azul/rules';
import { cluedoGame } from './cluedo/rules';
import { ticketToRideGame } from './ticket-to-ride/rules';
import { catanGame } from './catan/rules';
import { monopolyGame } from './monopoly/rules';
import { carcassonneGame } from './carcassonne/rules';
import { riskGame } from './risk/rules';
import { pictionaryGame } from './pictionary/rules';
import { skribblGame } from './skribbl/rules';
import { garticPhoneGame } from './gartic-phone/rules';
import { fakeArtistGame } from './fake-artist/rules';
import { blindArchitectGame } from './blind-architect/rules';
import { alibiGame } from './alibi/rules';
import { namePlaceAnimalThingGame } from './name-place-animal-thing/rules';
import { wordChainGame } from './word-chain/rules';
import { antakshariGame } from './antakshari/rules';
import { emojiRiddleGame } from './emoji-riddle/rules';
import { mindMeldGame } from './mind-meld/rules';
import { dumbCharadesGame } from './dumb-charades/rules';
import { twentyQuestionsGame } from './20-questions/rules';
import { atlasGame } from './atlas/rules';
import { ktaneGame } from './ktane/rules';
import { codenamesGame } from './codenames/rules';
import { wavelengthGame } from './wavelength/rules';
import { scrabbleGame } from './scrabble/rules';
import { tabooGame } from './taboo/rules';
import { hangmanGame } from './hangman/rules';
import { hangmanDuelGame } from './hangman-duel/rules';
import { wordleGame } from './wordle/rules';
import { minesweeperRaceGame } from './minesweeper-race/rules';
import { sudokuRaceGame } from './sudoku-race/rules';
import { pongGame } from './pong/rules';
import { threeSidedPongGame } from './three-sided-pong/rules';
import { airHockeyGame } from './air-hockey/rules';
import { dartsGame } from './darts/rules';
import { bowlingGame } from './bowling/rules';
import { tankTroubleGame } from './tank-trouble/rules';
import { carromGame } from './carrom/rules';
import { eightBallPoolGame } from './8-ball-pool/rules';
import { miniGolfGame } from './mini-golf/rules';
import { jengaGame } from './jenga/rules';
import { wormsGame } from './worms/rules';
import { puzzleBobbleGame } from './puzzle-bobble/rules';
import { tetrisGame } from './tetris/rules';
import { chromeDinoGame } from './chrome-dino/rules';
import { asteroidsGame } from './asteroids/rules';
import { bombermanGame } from './bomberman/rules';
import { slitherIoGame } from './slither-io/rules';
import { agarIoGame } from './agar-io/rules';
import { marioKartGame } from './mario-kart/rules';
import { splatoonGame } from './splatoon/rules';
import { zombieLastStandGame } from './zombie-last-stand/rules';
import { amongUsGame } from './among-us/rules';

export const DEFAULT_GAME_REGISTRY: GameRegistry = createGameRegistry();

registerGame(DEFAULT_GAME_REGISTRY, 'truth-or-dare', truthOrDareGame);
registerGame(DEFAULT_GAME_REGISTRY, 'spin-the-bottle', spinTheBottleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'never-have-i-ever', neverHaveIEverGame);
registerGame(DEFAULT_GAME_REGISTRY, 'most-likely-to', mostLikelyToGame);
registerGame(DEFAULT_GAME_REGISTRY, 'would-you-rather', wouldYouRatherGame);
registerGame(DEFAULT_GAME_REGISTRY, 'yes-or-no', yesOrNoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'this-or-that', thisOrThatGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hot-takes', hotTakesGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hot-seat', hotSeatGame);
registerGame(DEFAULT_GAME_REGISTRY, 'paranoia', paranoiaGame);
registerGame(DEFAULT_GAME_REGISTRY, 'how-well-do-you-know-me', howWellDoYouKnowMeGame);
registerGame(DEFAULT_GAME_REGISTRY, 'two-truths-one-lie', twoTruthsOneLieGame);
registerGame(DEFAULT_GAME_REGISTRY, 'fibbage', fibbageGame);
registerGame(DEFAULT_GAME_REGISTRY, 'heads-up', headsUpGame);
registerGame(DEFAULT_GAME_REGISTRY, 'lifeboat-story', lifeboatStoryGame);
registerGame(DEFAULT_GAME_REGISTRY, 'compliment-roulette', complimentRouletteGame);
registerGame(DEFAULT_GAME_REGISTRY, 'memory-lane', memoryLaneGame);
registerGame(DEFAULT_GAME_REGISTRY, 'time-capsule', timeCapsuleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'raja-chor-sipahi', rajaChorSipahiGame);
registerGame(DEFAULT_GAME_REGISTRY, 'split-or-steal', splitOrStealGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hand-cricket', handCricketGame);
registerGame(DEFAULT_GAME_REGISTRY, 'mafia', mafiaGame);
registerGame(DEFAULT_GAME_REGISTRY, 'war', warGame);
registerGame(DEFAULT_GAME_REGISTRY, 'memory-match', memoryMatchGame);
registerGame(DEFAULT_GAME_REGISTRY, 'crazy-eights', crazyEightsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'cheat', cheatGame);
registerGame(DEFAULT_GAME_REGISTRY, 'kings-cup', kingsCupGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hearts', heartsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'rummy', rummyGame);
registerGame(DEFAULT_GAME_REGISTRY, 'teen-patti', teenPattiGame);
registerGame(DEFAULT_GAME_REGISTRY, 'satte-pe-satta', sattePeSattaGame);
registerGame(DEFAULT_GAME_REGISTRY, 'mendicot', mendicotGame);
registerGame(DEFAULT_GAME_REGISTRY, 'set', setGame);
registerGame(DEFAULT_GAME_REGISTRY, 'uno', unoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'exploding-kittens', explodingKittensGame);
registerGame(DEFAULT_GAME_REGISTRY, 'cards-against-humanity', cardsAgainstHumanityGame);
registerGame(DEFAULT_GAME_REGISTRY, 'connect-four', connectFourGame);
registerGame(DEFAULT_GAME_REGISTRY, 'connect-four-way', connectFourWayGame);
registerGame(DEFAULT_GAME_REGISTRY, 'tic-tac-toe', ticTacToeGame);
registerGame(DEFAULT_GAME_REGISTRY, 'triple-tac', tripleTacGame);
registerGame(DEFAULT_GAME_REGISTRY, 'dots-and-boxes', dotsAndBoxesGame);
registerGame(DEFAULT_GAME_REGISTRY, 'nim', nimGame);
registerGame(DEFAULT_GAME_REGISTRY, 'snakes-and-ladders', snakesAndLaddersGame);
registerGame(DEFAULT_GAME_REGISTRY, 'ludo', ludoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'pig-dice', pigDiceGame);
registerGame(DEFAULT_GAME_REGISTRY, 'liars-dice', liarsDiceGame);
registerGame(DEFAULT_GAME_REGISTRY, 'tambola', tambolaGame);
registerGame(DEFAULT_GAME_REGISTRY, 'book-cricket', bookCricketGame);
registerGame(DEFAULT_GAME_REGISTRY, 'chinese-checkers', chineseCheckersGame);
registerGame(DEFAULT_GAME_REGISTRY, 'battleship', battleshipGame);
registerGame(DEFAULT_GAME_REGISTRY, 'chess', chessGame);
registerGame(DEFAULT_GAME_REGISTRY, 'draughts', draughtsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'othello', othelloGame);
registerGame(DEFAULT_GAME_REGISTRY, 'backgammon', backgammonGame);
registerGame(DEFAULT_GAME_REGISTRY, 'mancala', mancalaGame);
registerGame(DEFAULT_GAME_REGISTRY, 'go', goGame);
registerGame(DEFAULT_GAME_REGISTRY, 'gomoku', gomokuGame);
registerGame(DEFAULT_GAME_REGISTRY, 'nine-mens-morris', nineMensMorrisGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hex', hexGame);
registerGame(DEFAULT_GAME_REGISTRY, 'quoridor', quoridorGame);
registerGame(DEFAULT_GAME_REGISTRY, 'blokus', blokusGame);
registerGame(DEFAULT_GAME_REGISTRY, 'dominoes', dominoesGame);
registerGame(DEFAULT_GAME_REGISTRY, 'sequence', sequenceGame);
registerGame(DEFAULT_GAME_REGISTRY, 'splendor', splendorGame);
registerGame(DEFAULT_GAME_REGISTRY, 'azul', azulGame);
registerGame(DEFAULT_GAME_REGISTRY, 'cluedo', cluedoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'ticket-to-ride', ticketToRideGame);
registerGame(DEFAULT_GAME_REGISTRY, 'catan', catanGame);
registerGame(DEFAULT_GAME_REGISTRY, 'monopoly', monopolyGame);
registerGame(DEFAULT_GAME_REGISTRY, 'carcassonne', carcassonneGame);
registerGame(DEFAULT_GAME_REGISTRY, 'risk', riskGame);
registerGame(DEFAULT_GAME_REGISTRY, 'pictionary', pictionaryGame);
registerGame(DEFAULT_GAME_REGISTRY, 'skribbl', skribblGame);
registerGame(DEFAULT_GAME_REGISTRY, 'gartic-phone', garticPhoneGame);
registerGame(DEFAULT_GAME_REGISTRY, 'fake-artist', fakeArtistGame);
registerGame(DEFAULT_GAME_REGISTRY, 'blind-architect', blindArchitectGame);
registerGame(DEFAULT_GAME_REGISTRY, 'alibi', alibiGame);
registerGame(DEFAULT_GAME_REGISTRY, 'name-place-animal-thing', namePlaceAnimalThingGame);
registerGame(DEFAULT_GAME_REGISTRY, 'word-chain', wordChainGame);
registerGame(DEFAULT_GAME_REGISTRY, 'antakshari', antakshariGame);
registerGame(DEFAULT_GAME_REGISTRY, 'emoji-riddle', emojiRiddleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'mind-meld', mindMeldGame);
registerGame(DEFAULT_GAME_REGISTRY, 'dumb-charades', dumbCharadesGame);
registerGame(DEFAULT_GAME_REGISTRY, '20-questions', twentyQuestionsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'atlas', atlasGame);
registerGame(DEFAULT_GAME_REGISTRY, 'ktane', ktaneGame);
registerGame(DEFAULT_GAME_REGISTRY, 'codenames', codenamesGame);
registerGame(DEFAULT_GAME_REGISTRY, 'wavelength', wavelengthGame);
registerGame(DEFAULT_GAME_REGISTRY, 'scrabble', scrabbleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'taboo', tabooGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hangman', hangmanGame);
registerGame(DEFAULT_GAME_REGISTRY, 'hangman-duel', hangmanDuelGame);
registerGame(DEFAULT_GAME_REGISTRY, 'wordle', wordleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'minesweeper-race', minesweeperRaceGame);
registerGame(DEFAULT_GAME_REGISTRY, 'sudoku-race', sudokuRaceGame);
registerGame(DEFAULT_GAME_REGISTRY, 'pong', pongGame);
registerGame(DEFAULT_GAME_REGISTRY, 'three-sided-pong', threeSidedPongGame);
registerGame(DEFAULT_GAME_REGISTRY, 'air-hockey', airHockeyGame);
registerGame(DEFAULT_GAME_REGISTRY, 'darts', dartsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'bowling', bowlingGame);
registerGame(DEFAULT_GAME_REGISTRY, 'tank-trouble', tankTroubleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'carrom', carromGame);
registerGame(DEFAULT_GAME_REGISTRY, '8-ball-pool', eightBallPoolGame);
registerGame(DEFAULT_GAME_REGISTRY, 'mini-golf', miniGolfGame);
registerGame(DEFAULT_GAME_REGISTRY, 'jenga', jengaGame);
registerGame(DEFAULT_GAME_REGISTRY, 'worms', wormsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'puzzle-bobble', puzzleBobbleGame);
registerGame(DEFAULT_GAME_REGISTRY, 'tetris', tetrisGame);
registerGame(DEFAULT_GAME_REGISTRY, 'chrome-dino', chromeDinoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'asteroids', asteroidsGame);
registerGame(DEFAULT_GAME_REGISTRY, 'bomberman', bombermanGame);
registerGame(DEFAULT_GAME_REGISTRY, 'slither-io', slitherIoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'agar-io', agarIoGame);
registerGame(DEFAULT_GAME_REGISTRY, 'mario-kart', marioKartGame);
registerGame(DEFAULT_GAME_REGISTRY, 'splatoon', splatoonGame);
registerGame(DEFAULT_GAME_REGISTRY, 'zombie-last-stand', zombieLastStandGame);
registerGame(DEFAULT_GAME_REGISTRY, 'among-us', amongUsGame);

export {
  truthOrDareGame,
  spinTheBottleGame,
  neverHaveIEverGame,
  mostLikelyToGame,
  wouldYouRatherGame,
  yesOrNoGame,
  thisOrThatGame,
  hotTakesGame,
  hotSeatGame,
  paranoiaGame,
  howWellDoYouKnowMeGame,
  twoTruthsOneLieGame,
  fibbageGame,
  headsUpGame,
  lifeboatStoryGame,
  complimentRouletteGame,
  memoryLaneGame,
  timeCapsuleGame,
  rajaChorSipahiGame,
  splitOrStealGame,
  handCricketGame,
  mafiaGame,
  warGame,
  memoryMatchGame,
  crazyEightsGame,
  isPlayableCrazyEight,
  cheatGame,
  kingsCupGame,
  heartsGame,
  isLegalHeartsCard,
  rummyGame,
  findWinningRummyGroups,
  validateRummyGroups,
  scoreRummyDeadwood,
  teenPattiGame,
  evaluateTeenPattiHand,
  compareTeenPattiHands,
  sattePeSattaGame,
  isLegalSatteCard,
  mendicotGame,
  isLegalMendicotCard,
  setGame,
  isValidSet,
  findValidSetOnTable,
  unoGame,
  isPlayableUnoCard,
  explodingKittensGame,
  cardsAgainstHumanityGame,
  connectFourGame,
  connectFourWayGame,
  ticTacToeGame,
  tripleTacGame,
  dotsAndBoxesGame,
  nimGame,
  snakesAndLaddersGame,
  ludoGame,
  pigDiceGame,
  liarsDiceGame,
  tambolaGame,
  bookCricketGame,
  chineseCheckersGame,
  getReachableHoles,
  battleshipGame,
  chessGame,
  draughtsGame,
  getLegalDraughtsMoves,
  othelloGame,
  getOthelloFlips,
  hasOthelloMove,
  backgammonGame,
  getLegalBackgammonMoves,
  mancalaGame,
  goGame,
  gomokuGame,
  nineMensMorrisGame,
  hexGame,
  quoridorGame,
  blokusGame,
  dominoesGame,
  sequenceGame,
  splendorGame,
  azulGame,
  cluedoGame,
  ticketToRideGame,
  catanGame,
  monopolyGame,
  carcassonneGame,
  riskGame,
  pictionaryGame,
  skribblGame,
  garticPhoneGame,
  fakeArtistGame,
  blindArchitectGame,
  alibiGame,
  namePlaceAnimalThingGame,
  wordChainGame,
  antakshariGame,
  emojiRiddleGame,
  mindMeldGame,
  dumbCharadesGame,
  twentyQuestionsGame,
  atlasGame,
  ktaneGame,
  codenamesGame,
  wavelengthGame,
  scrabbleGame,
  tabooGame,
  hangmanGame,
  hangmanDuelGame,
  wordleGame,
  minesweeperRaceGame,
  sudokuRaceGame,
  pongGame,
  threeSidedPongGame,
  airHockeyGame,
  dartsGame,
  bowlingGame,
  tankTroubleGame,
  carromGame,
  eightBallPoolGame,
  miniGolfGame,
  jengaGame,
  wormsGame,
  puzzleBobbleGame,
  tetrisGame,
  chromeDinoGame,
  asteroidsGame,
  bombermanGame,
  slitherIoGame,
  agarIoGame,
  marioKartGame,
  splatoonGame,
  zombieLastStandGame,
  amongUsGame,
};
