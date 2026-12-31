// Replays every game in games.json with the page's own move engine and checks the final
// position against a reference produced independently with python-chess.
// Run from the repository root:  node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const src = readFileSync('src/app.html', 'utf8');
const start = src.indexOf('// ENGINE START');
const end = src.indexOf('// ENGINE END');
assert.ok(start >= 0 && end > start, 'engine markers not found in src/app.html');
const ENGINE = new Function(src.slice(start, end) + '; return ENGINE;')();
const data = JSON.parse(readFileSync('games.json', 'utf8'));
const reference = JSON.parse(readFileSync('tests/final_fens.json', 'utf8'));

test('every game replays to its reference final position', () => {
  const wrong = [];
  for (const g of data.games) {
    const { boards } = ENGINE.replay(g.uci.split(' '));
    const fen = ENGINE.toFen(boards[boards.length - 1]).split(' ')[0];
    if (fen !== reference[g.id]) wrong.push(g.id);
  }
  assert.equal(data.games.length, Object.keys(reference).length);
  assert.deepEqual(wrong, []);
});

test('scoring: bullseye inside 25 points, zero beyond 525', () => {
  assert.equal(ENGINE.score(0), 1000);
  assert.equal(ENGINE.score(25), 1000);
  assert.equal(ENGINE.score(125), 800);
  assert.equal(ENGINE.score(525), 0);
  assert.equal(ENGINE.score(2000), 0);
});

test('the page never reads arguments.callee, which throws in strict mode', () => {
  // The replay pace control did, so a click changed the pace but not the control.
  assert.ok(src.includes("'use strict'"));
  assert.ok(!src.includes('arguments.callee'));
});

test('every game carries the fields the page reads', () => {
  for (const g of data.games) {
    const plies = g.uci.split(' ').length;
    assert.equal(g.san.split(' ').length, plies, g.id);
    assert.equal(g.clk.length, plies, g.id);
    assert.equal(g.ev.length, plies, g.id);
    assert.equal(g.mk.length, plies, g.id);
    assert.ok(Number.isFinite(g.model) && Number.isFinite(g.w) && Number.isFinite(g.b), g.id);
  }
});

test('the printed errors of the model are the ones of these games', () => {
  const mean = miss => data.games.reduce((t, g) => t + miss(g), 0) / data.games.length;
  assert.equal(Math.round(mean(g => Math.abs(g.model - (g.w + g.b) / 2))), data.meta.modelMAE);
  assert.equal(Math.round(mean(g => Math.abs(1800 - (g.w + g.b) / 2))), data.meta.baselineMAE);
  const [readme, principles] = ['README.md', 'PRINCIPLES.md'].map(f => readFileSync(f, 'utf8').replace(/\s+/g, ' '));
  assert.ok(readme.includes(`misses by ${data.meta.modelMAE} rating points on average, against ${data.meta.baselineMAE} for`));
  assert.ok(principles.includes(`the page prints it: ${data.meta.modelMAE} points on these games.`));
  assert.ok(readme.includes(`trained on ${data.meta.trainCount.toLocaleString('en-GB')} other games`));
});

test('the exact day of the games is said, and it is the day of every game', () => {
  assert.deepEqual([...new Set(data.games.map(g => g.date))], ['2026.10.01']);
  assert.ok(data.meta.source.includes('1 October 2026'));
  for (const f of ['README.md', 'NOTICE', 'src/app.html', 'games.json']) {
    // "October 2026" alone would be a whole month of games
    assert.deepEqual(readFileSync(f, 'utf8').replace(/\s+/g, ' ').match(/(?<!\b1 )October 2026/g) || [], [], f);
  }
  const dayName = new Function(src.match(/^function dayName.*$/m)[0] + '; return dayName;')();
  assert.equal(dayName(data.games[0].date), '1 October 2026');
});

test('the page and the README say that the model never saw the players of these games', () => {
  const said = src.match(/<p>The model is a machine-learning estimate.*?<\/p>/)[0];
  assert.ok(said.includes('It never saw the games in this set, nor any other game of their players.'));
  assert.ok(readFileSync('README.md', 'utf8').replace(/\s+/g, ' ').includes('none of them by a player of the set'));
});

test('the page and the README say all that the model reads', () => {
  const features = readFileSync('tools/process.py', 'utf8').match(/^def features\(.*?^    return f$/ms)[0];
  const words = { ev: 'the length of the game', base: 'the time control', clk: 'time use', cls: 'the time control', inc: 'the time control', term: 'how it ended', eco: 'the opening' };
  const read = new Set([...features.matchAll(/g\['(\w+)'\]/g)].map(m => m[1]));
  assert.deepEqual([...read].filter(k => !words[k]), []);
  const said = src.match(/<p>The model is a machine-learning estimate.*?<\/p>/)[0];
  for (const k of read) assert.ok(said.includes(words[k]), 'the page does not say ' + words[k]);
  const readme = readFileSync('README.md', 'utf8').replace(/\s+/g, ' ');
  assert.ok(readme.includes('reads the engine and clock figures, the opening, the length of the game and how it ended.'));
});

test('the five games of 25 December 2026 stay the same five, in this order', () => {
  assert.deepEqual(ENGINE.dailyIds(data.games.map(g => g.id), '2026-12-25'), ['wvxRqxVa', '7vaEPL1R', 'AD3nTprV', 'lKGmwi7B', 'N7eR3pZV']);
});

test('the data has no field beyond the known ones, so no names', () => {
  const only = (object, known) => assert.deepEqual(Object.keys(object).filter(k => !known.split(' ').includes(k)), []);
  only(data, 'meta games');
  only(data.meta, 'source month count modelMAE baselineMAE trainCount scanned filters bandStep perBand');
  for (const g of data.games) {
    only(g, 'id w b tc cls eco opening result term date san uci clk ev mk acc cnt model');
    only(g.cnt, 'w b');
  }
});

const page = readFileSync('index.html', 'utf8').replaceAll('\r\n', '\n');

test('the page names no other server, except in the link to the game on Lichess', () => {
  const known = ['<a class="btn" href="https://lichess.org/', "xmlns='http://www.w3.org/2000/svg'"];
  const files = { 'index.html': known.reduce((t, k) => t.replaceAll(k, ''), page), 'fonts/fonts.css': '' };
  assert.ok(page.includes('<link rel="stylesheet" href="fonts/fonts.css">'));
  files['fonts/fonts.css'] = readFileSync('fonts/fonts.css', 'utf8');
  for (const [name, text] of Object.entries(files)) {
    assert.deepEqual(text.match(/(\b(https?|wss?):|["'`(=]\s*)\/\/[\w$][^\s"'`)]*/g) || [], [], name);
  }
  for (const [, file] of files['fonts/fonts.css'].matchAll(/url\((.*?)\)/g)) assert.ok(existsSync('fonts/' + file), file);
});

test('the content security policy allows only this site and the scripts of the page', () => {
  const policies = [...page.matchAll(/<meta http-equiv="Content-Security-Policy" content="(.*?)">/g)];
  assert.equal(policies.length, 1);
  assert.ok(policies[0].index < page.search(/<(link|script|style)/), 'the policy must stand before anything it rules');
  const hashes = [...page.matchAll(/<script>(.*?)<\/script>/gs)]
    .map(([, s]) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`);
  assert.deepEqual(policies[0][1].split('; '), [
    "default-src 'none'", 'script-src ' + hashes.join(' '), "style-src 'self' 'unsafe-inline'", "font-src 'self'",
    "img-src 'self' data:", "connect-src 'self'", "base-uri 'none'", "form-action 'none'",
  ]);
});
