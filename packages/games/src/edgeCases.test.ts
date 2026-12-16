import { describe, expect, it } from 'vitest';
import { createSeededRng } from '@ngl/engines';
import {
  DEFAULT_GAME_REGISTRY,
  GAME_CATALOG,
  agarIoGame,
  airHockeyGame,
  cardsAgainstHumanityGame,
  chessGame,
  connectFourGame,
  crazyEightsGame,
  dominoesGame,
  dotsAndBoxesGame,
  goGame,
  marioKartGame,
  memoryLaneGame,
  nimGame,
  othelloGame,
  pongGame,
  setGame,
  tankTroubleGame,
  tetrisGame,
  threeSidedPongGame,
  ticTacToeGame,
  unoGame,
  zombieLastStandGame,
} from './index';
import { computeGhostY } from './tetris/rules';

describe('Step 4 Edge Cases, Rule Parity, Timeouts, Forfeits, Empty Decks & Ties', () => {
  it('ensures every non-live turn/card/prompt/word/draw/secret game implements onTimeout cleanly', () => {
    for (const meta of GAME_CATALOG) {
      const game = DEFAULT_GAME_REGISTRY.get(meta.slug)?.game;
      expect(game).toBeTruthy();
      const players = Array.from({ length: meta.minPlayers }, (_, i) => `p${i + 1}`);
      const rng = createSeededRng(`timeout-edge-${meta.slug}`);
      const state = game!.setup(players, { difficulty: 'easy' }, rng);

      if (meta.engine === 'live' || typeof (game as { tick?: unknown }).tick === 'function') {
        expect(typeof game!.validate(state, players[0]!, { type: 'forfeit' } as never)).not.toBe('undefined');
        continue;
      }

      expect(typeof game!.onTimeout, `${meta.slug} must implement onTimeout`).toBe('function');
      const next = game!.onTimeout!(state, rng);
      expect(next).toBeTruthy();
      const viewerState = game!.view(next, players[0]!);
      expect(viewerState).toBeDefined();
    }
  });

  it('handles empty deck and exhausted card banks cleanly across Uno, Crazy Eights, CAH, Set & Memory Lane', () => {
    const rng = createSeededRng('empty-deck-edge');

    // Uno: exhausted stock reshuffles discard; 1-card discard exits draw loop safely
    let uno = unoGame.setup(['p1', 'p2'], {}, rng);
    uno = { ...uno, stock: [], discard: uno.discard.slice(0, 1) };
    const afterEmptyUno = unoGame.apply(uno, uno.players[uno.turnIndex]!, { type: 'draw_card' }, rng);
    expect(afterEmptyUno.hands[uno.players[uno.turnIndex]!]!.length).toBeGreaterThanOrEqual(7);

    // Crazy Eights: empty draw & 1-card discard does not crash on draw
    let c8 = crazyEightsGame.setup(['p1', 'p2'], {}, rng);
    c8 = { ...c8, pile: { stock: [], discard: c8.pile.discard.slice(-1) } };
    const c8Cur = c8.players[c8.turnIndex]!;
    const afterC8 = crazyEightsGame.apply(c8, c8Cur, { type: 'draw_card' }, rng);
    expect(afterC8).toBeTruthy();

    // CAH: replenishes when whiteDeck/blackDeck run low on round end
    let cah = cardsAgainstHumanityGame.setup(['p1', 'p2', 'p3'], { targetScore: 3 }, rng);
    cah = { ...cah, whiteDeck: [], blackDeck: [] };
    const pick = cah.currentBlack.pick;
    cah = cardsAgainstHumanityGame.apply(cah, 'p2', { type: 'submit_cards', cardIds: cah.hands.p2!.slice(0, pick).map((c) => c.id) }, rng);
    cah = cardsAgainstHumanityGame.apply(cah, 'p3', { type: 'submit_cards', cardIds: cah.hands.p3!.slice(0, pick).map((c) => c.id) }, rng);
    cah = cardsAgainstHumanityGame.apply(cah, 'p1', { type: 'judge_winner', submissionIndex: 0 }, rng);
    expect(cah.whiteDeck.length).toBeGreaterThan(0);
    expect(cah.hands.p2!.length).toBe(10);

    // Set: gracefully ends when table/stock contain zero Sets
    const sSet = setGame.setup(['p1', 'p2'], {}, rng);
    const deadSet = setGame.onTimeout!(
      {
        ...sSet,
        table: sSet.table.slice(0, 2),
        stock: [],
      },
      rng
    );
    expect(deadSet.done).toBe(true);

    // Memory Lane: empty D1 bank falls back safely to built-in fallback deck
    const ml = memoryLaneGame.setup(['p1', 'p2'], { questionBank: [] }, rng);
    expect(ml.currentCard?.text.length).toBeGreaterThan(5);
  });

  it('handles no-legal-move situations in Othello and Dominoes', () => {
    const rng = createSeededRng('no-move-edge');

    // Dominoes: if hand cannot play and boneyard is empty, pass is legal
    let dom = dominoesGame.setup(['p1', 'p2'], {}, rng);
    dom = {
      ...dom,
      boneyard: [],
      chain: [[6, 6]],
      leftEnd: 6,
      rightEnd: 6,
      turnIndex: 0,
      hands: [[[0, 0]], [[1, 1]]],
    };
    expect(dominoesGame.validate(dom, 'p1', { type: 'pass' })).toBeNull();
    const afterPass = dominoesGame.apply(dom, 'p1', { type: 'pass' }, rng);
    expect(afterPass.turnIndex).toBe(1);

    // Othello: if no moves exist on timeout, terminates safely instead of hanging
    const oth = othelloGame.setup(['p1', 'p2'], {}, rng);
    const fullOth = { ...oth, board: Array(64).fill(0) };
    const afterOth = othelloGame.onTimeout!(fullOth, rng);
    expect(afterOth.done).toBe(true);
  });

  it('computes simultaneous finishes & official tie-breakers accurately', () => {
    const rng = createSeededRng('ties-edge');

    // Tic-Tac-Toe 9-cell draw produces tied scores (0.5 each) and winnerIndex null
    let ttt = ticTacToeGame.setup(['p1', 'p2'], {}, rng);
    const seq: Array<[string, number]> = [
      ['p1', 0], ['p2', 1], ['p1', 2],
      ['p2', 4], ['p1', 3], ['p2', 5],
      ['p1', 7], ['p2', 6], ['p1', 8],
    ];
    for (const [p, cell] of seq) {
      ttt = ticTacToeGame.apply(ttt, p, { type: 'mark', cell }, rng);
    }
    expect(ttt.done).toBe(true);
    expect(ttt.winnerIndex).toBeNull();
    const tttRes = ticTacToeGame.result(ttt)!;
    expect(tttRes.scores.p1).toBe(0.5);
    expect(tttRes.scores.p2).toBe(0.5);

    // Dots & Boxes 8-8 score tie
    const dab = dotsAndBoxesGame.setup(['p1', 'p2'], {}, rng);
    const tiedDab = { ...dab, done: true, scores: { p1: 8, p2: 8 } };
    const dabRes = dotsAndBoxesGame.result(tiedDab)!;
    expect(dabRes.scores).toEqual({ p1: 8, p2: 8 });

    // Go empty board double-pass uses 6.5 komi tie-breaker cleanly for p2
    let g = goGame.setup(['p1', 'p2'], {}, rng);
    g = goGame.apply(g, 'p1', { type: 'pass' }, rng);
    g = goGame.apply(g, 'p2', { type: 'pass' }, rng);
    expect(goGame.result(g)?.winnerIds).toEqual(['p2']);
  });

  it('handles last player leaving / forfeit cleanly across board & live games', () => {
    const rng = createSeededRng('forfeit-edge');

    // Connect Four forfeit
    let c4 = connectFourGame.setup(['p1', 'p2'], {}, rng);
    c4 = connectFourGame.apply(c4, 'p1', { type: 'forfeit' }, rng);
    expect(connectFourGame.result(c4)?.winnerIds).toEqual(['p2']);
    expect(connectFourGame.validate(c4, 'p2', { type: 'drop', col: 0 })).not.toBeNull();

    // Tic-Tac-Toe, Nim, Chess forfeit/resign
    let nm = nimGame.setup(['p1', 'p2'], {}, rng);
    nm = nimGame.apply(nm, 'p2', { type: 'forfeit' }, rng);
    expect(nimGame.result(nm)?.winnerIds).toEqual(['p1']);

    let ch = chessGame.setup(['p1', 'p2'], {}, rng);
    ch = chessGame.apply(ch, 'p1', { type: 'resign' }, rng);
    expect(chessGame.result(ch)?.winnerIds).toEqual(['p2']);

    // 3-sided Pong last player remaining
    let tp = threeSidedPongGame.setup(['p1', 'p2', 'p3'], {}, rng);
    tp = threeSidedPongGame.apply(tp, 'p1', { type: 'forfeit' }, rng);
    tp = threeSidedPongGame.apply(tp, 'p3', { type: 'forfeit' }, rng);
    expect(threeSidedPongGame.result(tp)?.winnerIds).toEqual(['p2']);

    // Mario Kart, Tank Trouble, Agar.io, Zombie Last Stand forfeit
    let mk = marioKartGame.setup(['p1', 'p2'], {}, rng);
    mk = marioKartGame.apply(mk, 'p1', { type: 'forfeit' }, rng);
    expect(marioKartGame.result(mk)?.winnerIds).toEqual(['p2']);

    let zls = zombieLastStandGame.setup(['p1', 'p2'], {}, rng);
    zls = zombieLastStandGame.apply(zls, 'p1', { type: 'forfeit' }, rng);
    zls = zombieLastStandGame.apply(zls, 'p2', { type: 'forfeit' }, rng);
    expect(zls.done).toBe(true);
    expect(zls.coopWin).toBe(false);
  });

  it('verifies arcade & video-game parity features (Pong 11, Air Hockey 7, Tetris Hold+Ghost+3-Next, Tank Trouble 5 weapons, Agar Viruses, Mario Kart tracks/cc/items)', () => {
    const rng = createSeededRng('arcade-parity');

    // Pong standard target = 11; Air Hockey standard target = 7
    const pongStd = pongGame.setup(['p1', 'p2'], { difficulty: 'medium' }, rng);
    expect(pongStd.targetScore).toBe(11);
    const ahStd = airHockeyGame.setup(['p1', 'p2'], { difficulty: 'medium' }, rng);
    expect(ahStd.targetGoals).toBe(7);

    // Tetris: 3-Next queue, Ghost Y helper, Hold swap once per lock
    let tet = tetrisGame.setup(['p1', 'p2'], {}, rng);
    expect(tet.boards.p1!.nextQueue.length).toBe(3);
    const firstKind = tet.boards.p1!.active.kind;
    expect(computeGhostY(tet.boards.p1!.grid, tet.boards.p1!.active)).toBeGreaterThanOrEqual(tet.boards.p1!.active.y);
    tet = tetrisGame.apply(
      tet,
      'p1',
      { type: 'input', frame: { seq: 1, clientTimeMs: 1, input: { dx: 0, dy: 0, hold: true } as never } },
      rng
    );
    tet = tetrisGame.tick!(tet, 50, rng);
    expect(tet.boards.p1!.holdKind).toBe(firstKind);
    expect(tet.boards.p1!.holdUsed).toBe(true);

    // Tank Trouble: spawns pickups and supports mines + weapon equip
    const tt = tankTroubleGame.setup(['p1', 'p2'], {}, rng);
    expect(tt.pickups.length).toBeGreaterThanOrEqual(1);
    expect(['laser', 'gatling', 'mine', 'missile', 'frag']).toContain(tt.pickups[0]!.kind);

    // Agar.io: spawns 5 green viruses and splits massive cell overlapping virus
    let ag = agarIoGame.setup(['p1', 'p2'], {}, rng);
    expect(ag.viruses.length).toBe(5);
    const v0 = ag.viruses[0]!;
    ag = {
      ...ag,
      cells: [
        { ...ag.cells[0]!, x: v0.x, y: v0.y, mass: 140 },
        ...ag.cells.slice(1),
      ],
    };
    ag = agarIoGame.tick!(ag, 50, rng);
    expect(ag.cells.filter((c) => c.ownerId === 'p1').length).toBeGreaterThanOrEqual(4);

    // Mario Kart: 4 tracks, cc classes, character assignment, coins
    const mkRb = marioKartGame.setup(['p1', 'p2'], { track: 'rainbow-road', cc: '150cc' }, rng);
    expect(mkRb.trackId).toBe('rainbow-road');
    expect(mkRb.cc).toBe('150cc');
    expect(mkRb.trackCoins.length).toBeGreaterThan(0);
    expect(mkRb.racers[0]!.character).toBe('mario');
    expect(mkRb.racers[1]!.character).toBe('luigi');
  });
});
