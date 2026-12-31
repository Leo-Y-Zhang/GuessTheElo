# Principles
Checked: 2026-12-31

One page for the next person who changes this code, and for anyone asked to explain it.

## Product principles
- You watch a real rated game with its real clocks and guess the average rating of the two players. The page never
  shows their names; the link to the game on Lichess, where they stand, comes after your guess.
- Every rating band from 600 to 2,700 has the same number of games, so a guess in the middle is not the safe one. Above
  that there are fewer.
- The model that plays against you has a known error, and the page prints it: 286 points on these games. It was 269
  while the model could also learn from other games of the same players.
- Your guesses and your record stay in your browser, and the page asks no other server for anything while you play. The
  link to the game on Lichess is the only way out, and you have to press it.
- Left out on purpose: accounts, a table of the best players, and any protection against somebody who looks the answer up
  in `games.json`.

## Design principles
- One page and one data file, no framework. The page is written in `src/app.html`; `index.html` is made from it and is
  never edited by hand, `tools/build.py`.
- The page moves the pieces with its own small engine, between `ENGINE START` and `ENGINE END` in `src/app.html`. The
  test runs that very text, not a copy.
- The engine does not judge whether a move is legal. It only carries out moves that Lichess has accepted.
- The model learns only from games in which nobody from the set you play takes part, `tools/process.py`.
- The data and the model can be made again from the public Lichess file, with the versions in `tools/requirements.txt`.
- Text from the data file goes through `esc` before it reaches the page, `src/app.html`.
- The fonts are in the repository, `fonts/`. The browser may load only files of this site and run only the scripts that
  `tools/build.py` found in the page.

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
| The page says "Nothing is sent anywhere", but loads a font, a script or a picture from another server, which then learns the internet address of every visitor | The fonts are in the repository, and a content security policy lets the browser load only from this site | `tests/engine.test.mjs::the page names no other server, except in the link to the game on Lichess`, `tests/engine.test.mjs::the content security policy allows only this site and the scripts of the page` |
| The page says less than the model reads, so a visitor misjudges what it plays with | Each field that `features` in `tools/process.py` takes from a game must stand in the sentence about the model | `tests/engine.test.mjs::the page and the README say all that the model reads` |
| The printed error of the model is not the one of these games. It is typed into the data file when the set is made | Both numbers are worked out again from the games | `tests/engine.test.mjs::the printed errors of the model are the ones of these games` |
| The model knows a player from another game, so its error looks smaller than it is. Until 31 December 2026 it had met a player of 1,023 of the 1,302 games. Measured afterwards, that was worth a point or two of the 269 | A game with a player of the set never becomes a training game. A person with two accounts is not seen | `tests/test_split.py::test_no_player_of_the_set_is_in_a_training_game` |
| The games, the model or its error cannot be made again, or somebody changes a guess by hand | A job reads the public file with fixed versions and compares the result with `games.json`, byte for byte | `.github/workflows/model.yml::cmp games.json new.json` |
| The page or the README names a month, although all the games were played on one day | Every game must carry that day, and the texts must name it. `tools/process.py` stops when it is given two days | `tests/engine.test.mjs::the exact day of the games is said, and it is the day of every game` |
| The five games of the day are not the same for everyone, because the draw or the set of games was changed during a day | The draw depends only on the date and the list of games, and the five of one date are fixed. A new set of games changes them, so the test has to be changed by hand | `tests/engine.test.mjs::the five games of 25 December 2026 stay the same five, in this order` |
| A new data set carries the names of the players | `tools/process.py` writes only the listed fields, and a game may have no other | `tests/engine.test.mjs::the data has no field beyond the known ones, so no names` |
