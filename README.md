# Guess the Elo

Watch a real rated chess game from Lichess, move by move, with the players' real clocks and
thinking times. Then guess the average rating of the two players. A model makes its own guess on
every game, so you can see whether you read a game better than it does.

**Play it: <https://leo-y-zhang.github.io/GuessTheElo/>**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/media/guesstheelo-dark.webp">
  <img alt="The Guess the Elo start screen with the daily game set and endless practice" src="docs/media/guesstheelo-light.webp" width="100%">
</picture>

## What it does

- **Real games, real clocks.** 1,302 rated blitz, rapid and classical games, all played on
  1 October 2026, replayed with each player's clock and the time spent on every move. Names are never shown.
- **Even spread.** 60 games for every 100-point band of average rating from 600 to 2,700, so the
  middle is no safer a guess than the edges, then 34 and 8 in the two bands up to 2,900, where
  fewer games exist.
- **Three assist levels.** Blind (board and moves only), Standard (adds clocks, time control and
  think times) and Assisted (adds an evaluation bar and inaccuracy, mistake and blunder marks).
- **A daily five.** The same five games for everyone each day, up to 5,000 points, plus endless
  practice with a streak for guesses within 150 points.
- **An opponent with a known error.** A gradient-boosted model trained on 48,345 other games from
  the same day, none of them by a player of the set, reads the engine and clock figures, the
  opening, the length of the game and how it ended. On this set it misses by 286 rating points on
  average, against 546 for always guessing 1,800. The reveal shows who was closer. (Until
  31 December 2026 the figure was 269. That model had also learned from other games of the same
  players. Nearly all of the rise is at 2,200 and above, where leaving those players out leaves 38 %
  fewer games to learn from; knowing the players was worth only a point or two.)
- **A result that you can make again.** The set, every guess of the model and its error come out of
  the public Lichess file byte for byte; a job on GitHub does it whenever the data or its programs
  change.
- **Stats that teach.** A calibration plot (do you rate players too high or too low?), your error
  by rating band, and your record against the model. They stay in your browser.

Scoring: `points = 1000 - 2 * max(0, error - 25)`, never below zero.

## How it is built

| Path | What it is |
|---|---|
| `index.html` | The whole game: one page, inline CSS and plain JavaScript, no framework, no tracking. Generated from `src/app.html`. |
| `src/app.html` | The source of the page, including its own move engine (`ENGINE START` to `ENGINE END`). |
| `fonts/` | The page's fonts, kept here so that the page loads nothing from another server. Its content security policy does not allow it to. |
| `games.json` | The game set: moves, clocks, engine evaluations, move marks, accuracy and the model's guess. |
| `tools/build.py` | Builds `index.html`: inlines the piece SVGs, writes the content security policy and wraps the page in a full HTML document. |
| `tools/extract.py`, `tools/process.py` | The data pipeline (python-chess, NumPy, scikit-learn): stream a Lichess monthly database file, keep engine-analysed games that record both clocks, compute marks and accuracy with the Lichess win-chance thresholds, pick the set band by band, and train the model on games in which no player of the set takes part. |
| `tools/requirements.txt`, `.github/workflows/model.yml` | The exact versions, and the job that makes `games.json` again and is red when one byte differs. |
| `tests/test_split.py` | Checks that no training game has a player of the set. |
| `tests/engine.test.mjs` | Replays all 1,302 games with the page's engine and checks every final position against one computed independently with python-chess. Also checks the printed error of the model, the daily draw, the fields of the data and that the page names no other server. |
| `tools/review.py` | Screenshots every screen at phone and desktop widths in light and dark themes, and reports console errors and sideways scrolling. |

## Run it locally

```sh
python -m http.server          # then open http://localhost:8000
node --test tests/engine.test.mjs
python -m unittest discover -s tests
python tools/build.py          # after editing src/app.html
```

The page fetches `games.json`, so it needs a local server rather than opening the file directly.

## Make the data and the model again

With Python 3.14, in about four minutes. The first program reads the start of the file as a stream; it
does not download the whole month.

```sh
pip install -r tools/requirements.txt
python tools/extract.py https://database.lichess.org/standard/lichess_db_standard_rated_2026-10.pgn.zst candidates.jsonl 773004
python tools/process.py candidates.jsonl games.json 773004
git diff --stat games.json     # nothing: it is the same file
```

## Data and credits

- Games: the [Lichess open database](https://database.lichess.org/), released under CC0.
- Pieces: the cburnett set by Colin M.L. Burnett, under its BSD licence.
- Fonts: Barlow, Barlow Condensed and IBM Plex Mono, under the SIL Open Font License 1.1.

See `NOTICE` for details.

## Licence

Proprietary, source-available: you may read and run it, but not reuse it. See `LICENSE`. The
piece set, the fonts and the game data keep their own licences, listed in `NOTICE`.
