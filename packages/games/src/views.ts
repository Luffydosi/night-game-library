import { lazy, type ComponentType } from 'react';
import type { GameViewProps } from './viewTypes';

export type { GameViewProps };
export * from './shared/CardSvg';
export * from './shared/sfx';

type LazyLoader = () => Promise<ComponentType<GameViewProps>>;

const VIEW_LOADERS = new Map<string, LazyLoader>();
const RESOLVED_VIEWS = new Map<string, ComponentType<GameViewProps>>();
export const GAME_VIEW_REGISTRY: Map<string, ComponentType<GameViewProps>> = new Map();

function registerLazy<M extends Record<string, unknown>>(
  slugs: string | readonly string[],
  importer: () => Promise<M>,
  exportName: keyof M
): void {
  const list = Array.isArray(slugs) ? slugs : [slugs];
  let inflight: Promise<ComponentType<GameViewProps>> | null = null;
  const loader: LazyLoader = () => {
    const cached = RESOLVED_VIEWS.get(list[0]!);
    if (cached) return Promise.resolve(cached);
    if (!inflight) {
      inflight = importer().then((m) => {
        const comp = m[exportName] as ComponentType<GameViewProps>;
        for (const s of list) RESOLVED_VIEWS.set(s, comp);
        return comp;
      });
    }
    return inflight;
  };
  const lazyComp = lazy(() => loader().then((defaultComp) => ({ default: defaultComp })));
  for (const s of list) {
    VIEW_LOADERS.set(s, loader);
    GAME_VIEW_REGISTRY.set(s, lazyComp);
  }
}

export async function preloadGameView(slug: string): Promise<void> {
  if (RESOLVED_VIEWS.has(slug)) return;
  const loader = VIEW_LOADERS.get(slug);
  if (loader) {
    await loader();
  }
}

export function getResolvedGameView(slug: string): ComponentType<GameViewProps> | undefined {
  return RESOLVED_VIEWS.get(slug) ?? GAME_VIEW_REGISTRY.get(slug);
}

registerLazy('truth-or-dare', () => import('./truth-or-dare/view'), 'TruthOrDareView');
registerLazy('spin-the-bottle', () => import('./spin-the-bottle/view'), 'SpinTheBottleView');
registerLazy('never-have-i-ever', () => import('./never-have-i-ever/view'), 'NeverHaveIEverView');
registerLazy('most-likely-to', () => import('./most-likely-to/view'), 'MostLikelyToView');
registerLazy('would-you-rather', () => import('./would-you-rather/view'), 'WouldYouRatherView');
registerLazy('yes-or-no', () => import('./yes-or-no/view'), 'YesOrNoView');
registerLazy('this-or-that', () => import('./this-or-that/view'), 'ThisOrThatView');
registerLazy('hot-takes', () => import('./hot-takes/view'), 'HotTakesView');
registerLazy('hot-seat', () => import('./hot-seat/view'), 'HotSeatView');
registerLazy('paranoia', () => import('./paranoia/view'), 'ParanoiaView');
registerLazy('how-well-do-you-know-me', () => import('./how-well-do-you-know-me/view'), 'HowWellView');
registerLazy('two-truths-one-lie', () => import('./two-truths-one-lie/view'), 'TwoTruthsView');
registerLazy('fibbage', () => import('./fibbage/view'), 'FibbageView');
registerLazy('heads-up', () => import('./heads-up/view'), 'HeadsUpView');
registerLazy('lifeboat-story', () => import('./lifeboat-story/view'), 'LifeboatStoryView');
registerLazy('compliment-roulette', () => import('./compliment-roulette/view'), 'ComplimentRouletteView');
registerLazy('memory-lane', () => import('./memory-lane/view'), 'MemoryLaneView');
registerLazy('time-capsule', () => import('./time-capsule/view'), 'TimeCapsuleView');
registerLazy('raja-chor-sipahi', () => import('./raja-chor-sipahi/view'), 'RajaChorSipahiView');
registerLazy('split-or-steal', () => import('./split-or-steal/view'), 'SplitOrStealView');
registerLazy('hand-cricket', () => import('./hand-cricket/view'), 'HandCricketView');
registerLazy('mafia', () => import('./mafia/view'), 'MafiaView');
registerLazy('war', () => import('./war/view'), 'WarView');
registerLazy('memory-match', () => import('./memory-match/view'), 'MemoryMatchView');
registerLazy('crazy-eights', () => import('./crazy-eights/view'), 'CrazyEightsView');
registerLazy('cheat', () => import('./cheat/view'), 'CheatView');
registerLazy('kings-cup', () => import('./kings-cup/view'), 'KingsCupView');
registerLazy('hearts', () => import('./hearts/view'), 'HeartsView');
registerLazy('rummy', () => import('./rummy/view'), 'RummyView');
registerLazy('teen-patti', () => import('./teen-patti/view'), 'TeenPattiView');
registerLazy('satte-pe-satta', () => import('./satte-pe-satta/view'), 'SattePeSattaView');
registerLazy('mendicot', () => import('./mendicot/view'), 'MendicotView');
registerLazy('set', () => import('./set/view'), 'SetView');
registerLazy('uno', () => import('./uno/view'), 'UnoView');
registerLazy('exploding-kittens', () => import('./exploding-kittens/view'), 'ExplodingKittensView');
registerLazy('cards-against-humanity', () => import('./cards-against-humanity/view'), 'CardsAgainstHumanityView');
registerLazy(['connect-four', 'connect-four-way'], () => import('./connect-four/view'), 'ConnectFourView');
registerLazy(['tic-tac-toe', 'triple-tac'], () => import('./tic-tac-toe/view'), 'TicTacToeView');
registerLazy('dots-and-boxes', () => import('./dots-and-boxes/view'), 'DotsAndBoxesView');
registerLazy('nim', () => import('./nim/view'), 'NimView');
registerLazy('snakes-and-ladders', () => import('./snakes-and-ladders/view'), 'SnakesAndLaddersView');
registerLazy('ludo', () => import('./ludo/view'), 'LudoView');
registerLazy('pig-dice', () => import('./pig-dice/view'), 'PigDiceView');
registerLazy('liars-dice', () => import('./liars-dice/view'), 'LiarsDiceView');
registerLazy('tambola', () => import('./tambola/view'), 'TambolaView');
registerLazy('book-cricket', () => import('./book-cricket/view'), 'BookCricketView');
registerLazy('chinese-checkers', () => import('./chinese-checkers/View'), 'ChineseCheckersView');
registerLazy('battleship', () => import('./battleship/View'), 'BattleshipView');
registerLazy('chess', () => import('./chess/View'), 'ChessView');
registerLazy('draughts', () => import('./draughts/View'), 'DraughtsView');
registerLazy('othello', () => import('./othello/View'), 'OthelloView');
registerLazy('backgammon', () => import('./backgammon/View'), 'BackgammonView');
registerLazy('mancala', () => import('./mancala/View'), 'MancalaView');
registerLazy('go', () => import('./go/View'), 'GoView');
registerLazy('gomoku', () => import('./gomoku/View'), 'GomokuView');
registerLazy('nine-mens-morris', () => import('./nine-mens-morris/View'), 'NineMensMorrisView');
registerLazy('hex', () => import('./hex/View'), 'HexView');
registerLazy('quoridor', () => import('./quoridor/View'), 'QuoridorView');
registerLazy('blokus', () => import('./blokus/View'), 'BlokusView');
registerLazy('dominoes', () => import('./dominoes/View'), 'DominoesView');
registerLazy('sequence', () => import('./sequence/View'), 'SequenceView');
registerLazy('splendor', () => import('./splendor/view'), 'SplendorView');
registerLazy('azul', () => import('./azul/view'), 'AzulView');
registerLazy('cluedo', () => import('./cluedo/view'), 'CluedoView');
registerLazy('ticket-to-ride', () => import('./ticket-to-ride/view'), 'TicketToRideView');
registerLazy('catan', () => import('./catan/view'), 'CatanView');
registerLazy('monopoly', () => import('./monopoly/view'), 'MonopolyView');
registerLazy('carcassonne', () => import('./carcassonne/view'), 'CarcassonneView');
registerLazy('risk', () => import('./risk/view'), 'RiskView');
registerLazy('pictionary', () => import('./pictionary/view'), 'PictionaryView');
registerLazy('skribbl', () => import('./skribbl/view'), 'SkribblView');
registerLazy('gartic-phone', () => import('./gartic-phone/view'), 'GarticPhoneView');
registerLazy('fake-artist', () => import('./fake-artist/view'), 'FakeArtistView');
registerLazy('blind-architect', () => import('./blind-architect/view'), 'BlindArchitectView');
registerLazy('alibi', () => import('./alibi/view'), 'AlibiView');
registerLazy('name-place-animal-thing', () => import('./name-place-animal-thing/view'), 'NpatView');
registerLazy('word-chain', () => import('./word-chain/view'), 'WordChainView');
registerLazy('antakshari', () => import('./antakshari/view'), 'AntakshariView');
registerLazy('emoji-riddle', () => import('./emoji-riddle/view'), 'EmojiRiddleView');
registerLazy('mind-meld', () => import('./mind-meld/view'), 'MindMeldView');
registerLazy('dumb-charades', () => import('./dumb-charades/view'), 'DumbCharadesView');
registerLazy('20-questions', () => import('./20-questions/view'), 'TwentyQuestionsView');
registerLazy('atlas', () => import('./atlas/view'), 'AtlasView');
registerLazy('ktane', () => import('./ktane/view'), 'KtaneView');
registerLazy('codenames', () => import('./codenames/view'), 'CodenamesView');
registerLazy('wavelength', () => import('./wavelength/view'), 'WavelengthView');
registerLazy('scrabble', () => import('./scrabble/view'), 'ScrabbleView');
registerLazy('taboo', () => import('./taboo/view'), 'TabooView');
registerLazy('hangman', () => import('./hangman/view'), 'HangmanView');
registerLazy('hangman-duel', () => import('./hangman-duel/view'), 'HangmanDuelView');
registerLazy('wordle', () => import('./wordle/view'), 'WordleView');
registerLazy('minesweeper-race', () => import('./minesweeper-race/view'), 'MinesweeperRaceView');
registerLazy('sudoku-race', () => import('./sudoku-race/view'), 'SudokuRaceView');
registerLazy('pong', () => import('./pong/view'), 'PongView');
registerLazy('three-sided-pong', () => import('./three-sided-pong/view'), 'ThreeSidedPongView');
registerLazy('air-hockey', () => import('./air-hockey/view'), 'AirHockeyView');
registerLazy('darts', () => import('./darts/view'), 'DartsView');
registerLazy('bowling', () => import('./bowling/view'), 'BowlingView');
registerLazy('tank-trouble', () => import('./tank-trouble/view'), 'TankTroubleView');
registerLazy('carrom', () => import('./carrom/view'), 'CarromView');
registerLazy('8-ball-pool', () => import('./8-ball-pool/view'), 'EightBallPoolView');
registerLazy('mini-golf', () => import('./mini-golf/view'), 'MiniGolfView');
registerLazy('jenga', () => import('./jenga/view'), 'JengaView');
registerLazy('worms', () => import('./worms/view'), 'WormsView');
registerLazy('puzzle-bobble', () => import('./puzzle-bobble/view'), 'PuzzleBobbleView');
registerLazy('tetris', () => import('./tetris/view'), 'TetrisView');
registerLazy('chrome-dino', () => import('./chrome-dino/view'), 'ChromeDinoView');
registerLazy('asteroids', () => import('./asteroids/view'), 'AsteroidsView');
registerLazy('bomberman', () => import('./bomberman/view'), 'BombermanView');
registerLazy('slither-io', () => import('./slither-io/view'), 'SlitherIoView');
registerLazy('agar-io', () => import('./agar-io/view'), 'AgarIoView');
registerLazy('mario-kart', () => import('./mario-kart/view'), 'MarioKartView');
registerLazy('splatoon', () => import('./splatoon/view'), 'SplatoonView');
registerLazy('zombie-last-stand', () => import('./zombie-last-stand/view'), 'ZombieLastStandView');
registerLazy('among-us', () => import('./among-us/view'), 'AmongUsView');
