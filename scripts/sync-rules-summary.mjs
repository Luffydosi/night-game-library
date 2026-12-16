#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RULES_DIR = path.join(ROOT, 'docs', 'rules');
const OUT_FILE = path.join(ROOT, 'packages', 'games', 'src', 'rulesSummary.ts');

const FALLBACK_STAR_RULES = {
  alibi: {
    goal: 'Cooperate (suspects) to craft an airtight alibi, then bluff past the Detective.',
    controls: 'Submit shared timeline answers, challenge inconsistencies, and vote on suspicions.',
    scoring: 'Suspects score if Detective misses holes; Detective scores for catching contradictions.',
  },
  'blind-architect': {
    goal: 'Guide the Blind Architect by voice or chat without seeing their cursor to recreate the blueprint.',
    controls: 'Director describes grid coordinates; Architect taps grid cells to match within the timer.',
    scoring: 'Points awarded for matching cells minus mismatches across rounds.',
  },
  'lifeboat-story': {
    goal: 'Defend your random passenger persona + survival items when disaster strikes to win seats on the lifeboat.',
    controls: 'Draw your secret persona/items, make your pitch, and cast group survival votes.',
    scoring: 'Survivors gain round points; winner has the highest cumulative score.',
  },
  'compliment-roulette': {
    goal: 'Spin the wheel to land on a teammate and share a genuine round compliment or prompt answer.',
    controls: 'Tap Spin when active and pick or write a wholesome compliment for the chosen friend.',
    scoring: 'Non-competitive social heart-points plus Night Points for participation.',
  },
  'memory-lane': {
    goal: 'Share nostalgic stories from your group’s past and anonymously guess who wrote which memory.',
    controls: 'Submit answers privately, match authors after reveal, or save favorites to the Memory Album.',
    scoring: 'Points for accurate author guesses and unanimous album saves.',
  },
  'time-capsule': {
    goal: 'Write locked future letters or group predictions to be unlocked after the target date.',
    controls: 'Compose letters/predictions, seal the capsule, and judge unlocked predictions together.',
    scoring: '2 points awarded when all players judge an unlocked prediction came true.',
  },
  'zombie-last-stand': {
    goal: 'Survive 10 co-op zombie waves together in a top-down arena and revive downed friends.',
    controls: 'Move with virtual D-pad / WASD / Arrows; tap Fire / Revive near downed teammates.',
    scoring: 'Co-op victory if all waves cleared; tracked by waves survived and rescues.',
  },
};

const summaries = {};

// Parse registry slugs
const regTxt = fs.readFileSync(path.join(ROOT, 'packages', 'games', 'src', 'registry.ts'), 'utf8');
const slugs = [...regTxt.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);

for (const slug of slugs) {
  const star = FALLBACK_STAR_RULES[slug];
  const ruleFile = path.join(RULES_DIR, `${slug}.md`);
  if (fs.existsSync(ruleFile)) {
    const md = fs.readFileSync(ruleFile, 'utf8');
    const lines = md
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && !l.startsWith('>') && !l.startsWith('---'));
    const clean = (s) =>
      s
        .replace(/^[-*]\s+/, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim();

    const extractSection = (re) => {
      const idx = md.search(re);
      if (idx < 0) return null;
      const chunk = md.slice(idx).split(/\n##+\s+/)[0] || '';
      const content = chunk
        .split('\n')
        .slice(1)
        .map(clean)
        .filter(Boolean)
        .slice(0, 3)
        .join(' ');
      return content ? content.slice(0, 260) : null;
    };

    const goal =
      extractSection(/\n##+\s*(Overview|Setup|Goal|Summary)/i) ||
      clean(lines[0] || `Play ${slug} with friends.`);
    const controls =
      extractSection(/\n##+\s*(Turn|Gameplay|Controls|Legal Moves|Rules)/i) ||
      clean(lines[1] || 'Take turns making legal server-validated moves.');
    const scoring =
      extractSection(/\n##+\s*(Scoring|Win|End Condition|Resolution)/i) ||
      clean(lines[2] || 'Highest score or last player standing wins Night Points.');

    summaries[slug] = { goal, controls, scoring };
  } else if (star) {
    summaries[slug] = star;
  } else {
    summaries[slug] = {
      goal: `Play ${slug} following the official rules.`,
      controls: 'Use the on-screen controls or keyboard when active.',
      scoring: 'Server computes scores and awards Night Points on completion.',
    };
  }
}

const ts = `export interface GameRuleSummary {
  readonly goal: string;
  readonly controls: string;
  readonly scoring: string;
}

export const GAME_RULES_SUMMARY: Record<string, GameRuleSummary> = ${JSON.stringify(summaries, null, 2)};
`;

fs.writeFileSync(OUT_FILE, ts, 'utf8');
console.log(`Generated ${OUT_FILE} for ${Object.keys(summaries).length} games.`);
