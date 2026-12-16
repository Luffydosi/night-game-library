import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../packages/engines/src/index';
import {
  pictionaryGame,
  skribblGame,
  garticPhoneGame,
  fakeArtistGame,
  blindArchitectGame,
  alibiGame,
} from '../../packages/games/src/index';
import { assertNoHiddenInfoLeaks, createCanaryToken } from '../harness/leaks.harness';

describe('Batch M5-A hidden-information leak checks', () => {
  it('never leaks Pictionary secretWord or promptDecks to guessers or spectators', () => {
    const rng = createSeededRng('pic-leak');
    const players = ['p1', 'p2', 'p3'];
    const s = pictionaryGame.setup(players, {}, rng);

    assertNoHiddenInfoLeaks({
      game: pictionaryGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const secretCanary = createCanaryToken(clone.drawerId, 'pic_word', 0);
        const deckCanary = createCanaryToken('shared', 'pic_deck', 0);
        clone.secretWord = secretCanary;
        clone.promptDecks[clone.category] = [deckCanary];
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: clone.drawerId === 'p1' ? [secretCanary] : [],
            p2: clone.drawerId === 'p2' ? [secretCanary] : [],
            p3: clone.drawerId === 'p3' ? [secretCanary] : [],
          },
          sharedCanaries: [deckCanary],
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Skribbl wordChoices or secretWord to non-drawers before guessing', () => {
    const rng = createSeededRng('skribbl-leak');
    const players = ['p1', 'p2', 'p3'];
    const s0 = skribblGame.setup(players, {}, rng);
    const s1 = skribblGame.apply(s0, s0.drawer, { type: 'pick_word', index: 0 }, rng);

    assertNoHiddenInfoLeaks({
      game: skribblGame,
      players,
      spectators: ['spec1'],
      states: [s0, s1],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const drawer = clone.drawer;
        const canaries: string[] = [];
        if (clone.phase === 'choose_word') {
          const c = createCanaryToken(drawer, 'choice', 0);
          clone.wordChoices = [c, ...clone.wordChoices.slice(1)];
          canaries.push(c);
        } else if (clone.secretWord !== null) {
          const c = createCanaryToken(drawer, 'secret_word', 0);
          clone.secretWord = c;
          canaries.push(c);
        }
        return {
          stateWithCanaries: clone,
          canariesByPlayer: {
            p1: drawer === 'p1' ? canaries : [],
            p2: drawer === 'p2' ? canaries : [],
            p3: drawer === 'p3' ? canaries : [],
          },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Gartic Phone other album chains while playing', () => {
    const rng = createSeededRng('gartic-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = garticPhoneGame.setup(players, {}, rng);
    for (const p of players) {
      s = garticPhoneGame.apply(s, p, { type: 'submit_prompt', text: `Secret prompt ${p}` }, rng);
    }

    assertNoHiddenInfoLeaks({
      game: garticPhoneGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        // Round 1: each actor sees ONLY round 0 entry of their assigned chain owner (not other chains)
        const c1 = createCanaryToken('p1', 'chain0', 0);
        const c2 = createCanaryToken('p2', 'chain0', 0);
        const c3 = createCanaryToken('p3', 'chain0', 0);
        // Determine which player is assigned each chain in round 1
        const map: Record<string, string> = { p1: c1, p2: c2, p3: c3 };
        const viewerForOwner: Record<string, string[]> = { p1: [], p2: [], p3: [] };
        for (const p of players) {
          const ownerIdx = (players.indexOf(p) - (clone.book.round % 3) + 3) % 3;
          const owner = players[ownerIdx]!;
          const c = map[owner]!;
          clone.book.chains[owner] = {
            ownerId: owner,
            entries: [{ round: 0, authorId: owner, kind: 'prompt', text: c }],
          };
          viewerForOwner[p] = [c];
        }
        return {
          stateWithCanaries: clone,
          canariesByPlayer: viewerForOwner,
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Fake Artist secretWord to fake artist or fakeId/votes before reveal', () => {
    const rng = createSeededRng('fa-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = fakeArtistGame.setup(players, {}, rng);
    // Advance through all drawing turns so we reach voting phase too
    while (s.phase === 'draw') {
      s = fakeArtistGame.apply(
        s,
        s.currentArtist!,
        { type: 'draw_stroke', color: '#fff', points: [{ x: 0.2, y: 0.2 }, { x: 0.5, y: 0.5 }] },
        rng,
      );
    }

    // Secret word hidden from fake artist & spectators; visible to real artists
    const fakeView = JSON.stringify(fakeArtistGame.view(s, s.fakeId));
    expect(fakeView).not.toContain(s.secretWord);
    const specView = JSON.stringify(fakeArtistGame.view(s, 'spec1'));
    expect(specView).not.toContain(s.secretWord);
    expect(specView).not.toContain(`"fakeId":"${s.fakeId}"`);

    // Secret votes must not leak to other voters before reveal
    const firstVoter = players[0]!;
    const target = players.find((p) => p !== firstVoter)!;
    const sVoted = fakeArtistGame.apply(s, firstVoter, { type: 'vote_suspect', suspectId: target }, rng);
    assertNoHiddenInfoLeaks({
      game: fakeArtistGame,
      players,
      spectators: ['spec1'],
      states: [sVoted],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const voteCanary = createCanaryToken(firstVoter, 'fa_vote', 0);
        clone.votes = { ...clone.votes, [firstVoter]: voteCanary };
        return {
          stateWithCanaries: clone,
          canariesByPlayer: { p1: [voteCanary], p2: [], p3: [] },
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Blind Architect targetGrid to Builders or builtGrid to Describer', () => {
    const rng = createSeededRng('ba-leak');
    const players = ['p1', 'p2', 'p3'];
    let s = blindArchitectGame.setup(players, {}, rng);
    const desc = s.players[s.describerIndex]!;
    const builder = s.players.find((p) => p !== desc)!;
    s = blindArchitectGame.apply(
      s,
      builder,
      { type: 'set_cell', row: 0, col: 0, shape: 'star', color: 'gold' },
      rng,
    );

    // Describer must NOT see builtGrid; Builders must NOT see targetGrid; Spectators see neither
    const targetCanary = createCanaryToken(desc, 'target_shape', 0);
    const builtCanary = createCanaryToken('builders', 'built_shape', 0);
    const clone = structuredClone(s);
    clone.targetGrid[0]![0] = { shape: targetCanary as never, color: 'red' };
    clone.builtGrid[0]![0] = { shape: builtCanary as never, color: 'gold' };

    expect(JSON.stringify(blindArchitectGame.view(clone, desc))).not.toContain(builtCanary);
    expect(JSON.stringify(blindArchitectGame.view(clone, 'spec1'))).not.toContain(builtCanary);
    for (const p of players) {
      if (p !== desc) {
        expect(JSON.stringify(blindArchitectGame.view(clone, p))).toContain(builtCanary);
        expect(JSON.stringify(blindArchitectGame.view(clone, p))).not.toContain(targetCanary);
      }
    }

    assertNoHiddenInfoLeaks({
      game: blindArchitectGame,
      players,
      spectators: ['spec1'],
      states: [s],
      injectCanaries: (state) => {
        const c = structuredClone(state);
        const tCanary = createCanaryToken(desc, 'target_shape_isolated', 0);
        c.targetGrid[0]![0] = { shape: tCanary as never, color: 'red' };
        const canariesByPlayer: Record<string, string[]> = { p1: [], p2: [], p3: [] };
        canariesByPlayer[desc] = [tCanary];
        return {
          stateWithCanaries: c,
          canariesByPlayer,
          expectOwnCanariesVisible: true,
        };
      },
    });
  });

  it('never leaks Alibi secretDetail or other guesses while telling or voting', () => {
    const rng = createSeededRng('alibi-leak');
    const players = ['p1', 'p2', 'p3'];
    const s0 = alibiGame.setup(players, {}, rng);
    const s1 = alibiGame.apply(s0, s0.tellerId, { type: 'finish_story' }, rng);

    assertNoHiddenInfoLeaks({
      game: alibiGame,
      players,
      spectators: ['spec1'],
      states: [s0, s1],
      injectCanaries: (state) => {
        const clone = structuredClone(state);
        const detailCanary = createCanaryToken(clone.tellerId, 'alibi_secret', 0);
        clone.secretDetail = detailCanary;
        clone.choices[clone.secretDetailIndex] = detailCanary;
        const canariesByPlayer: Record<string, string[]> = {};
        for (const p of players) {
          if (clone.phase === 'telling') {
            canariesByPlayer[p] = p === clone.tellerId ? [detailCanary] : [];
          } else {
            // In voting, choices are shown without revealing which one is secretDetailIndex,
            // so instead test a separate non-choice canary in secretDetail!
            clone.secretDetail = detailCanary;
            clone.choices[clone.secretDetailIndex] = 'Neutral decoy choice';
            canariesByPlayer[p] = p === clone.tellerId ? [detailCanary] : [];
          }
        }
        return {
          stateWithCanaries: clone,
          canariesByPlayer,
          expectOwnCanariesVisible: true,
        };
      },
    });
  });
});
