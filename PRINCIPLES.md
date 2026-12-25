# Principles
Checked: 2026-12-25

One page for the next person who changes this code, and for anyone asked to explain it.

## Product principles
- You watch a real rated game with its real clocks and guess the average rating of the two players. The page never
  shows their names; the link to the game on Lichess, where they stand, comes after your guess.
- Every rating band from 600 to 2,700 has the same number of games, so a guess in the middle is not the safe one. Above
  that there are fewer.
- The model that plays against you has a known error, and the page prints it: 269 points on these games.
- Your guesses and your record stay in your browser.
- Left out on purpose: accounts, a table of the best players, and any protection against somebody who looks the answer up
  in `games.json`.

## Design principles
- One page and one data file, no framework. The page is written in `src/app.html`; `index.html` is made from it and is
  never edited by hand, `tools/build.py`.
- The page moves the pieces with its own small engine, between `ENGINE START` and `ENGINE END` in `src/app.html`. The
  test runs that very text, not a copy.
- The engine does not judge whether a move is legal. It only carries out moves that Lichess has accepted.
- The model learns only from games that are not in the set you play, `tools/process.py`.
- Text from the data file goes through `esc` before it reaches the page, `src/app.html`.

## Threat model
Worth protecting: that the game you see is the game that was played, and that the numbers about you and the model are
right. Then the visitor, who was told that nothing is sent anywhere. Left out on purpose: cheating, because the only
person cheated is the player.

| What could go wrong | What stops it | Proof |
| :-- | :-- | :-- |
| A castling rook or a pawn taken in passing ends on the wrong square, and you judge a game nobody played | All 1,302 games are replayed, and the last position must be the one that another program, python-chess, found | `tests/engine.test.mjs::every game replays to its reference final position` |
| Points are given by another rule than the one the page explains | The points at 0, 25, 125, 525 and 2,000 off are fixed | `tests/engine.test.mjs::scoring: bullseye inside 25 points, zero beyond 525` |
| A new set of games has moves without a clock or an evaluation, and marks and thinking times slide to the wrong move | Every game must have as many clock times, evaluations and marks as moves, and a guess of the model | `tests/engine.test.mjs::every game carries the fields the page reads` |
| A repair is made in `src/app.html`, but the visitor still gets the old page | Every push builds the page again and compares it with the one that is stored | `.github/workflows/ci.yml::git diff --exit-code index.html` |
| The page says "Nothing is sent anywhere", but it loads its letters from Google, so Google learns the internet address of every visitor | Nothing. No guess and no record is sent | OPEN: keep the fonts in the repository, or say on the page that they come from Google |
| The page says the model reads only engine and clock figures. It also reads the opening, the length of the game and how it ended (`features` in `tools/process.py`), so a visitor misjudges what it plays with | Nothing | OPEN: correct the sentence on the page and in the README, or train the model without them |
| The printed error of the model is not the one of these games. It is typed into the data file when the set is made | Worked out again by hand on 25 Dec 2026: 269, and 546 for always saying 1,800. A false 169 left all tests green | OPEN: a test that works out both numbers from the games |
| The five games of the day are not the same for everyone, because the draw or the set of games was changed during a day | The draw depends only on the date and the list of games. A changed draw left all tests green | OPEN: a test with the five games of one fixed date |
| A new data set carries the names of the players | `tools/process.py` writes only the listed fields. A name put into the data left all tests green | OPEN: a test that a game has no field beyond the known ones |
