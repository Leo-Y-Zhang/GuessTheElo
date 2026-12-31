"""The model must not learn from a player whom you see in the game. Standard library only.

    python3 -m unittest discover -s tests
"""
import sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.dont_write_bytecode = True
import process


def game(id, white, black, w=1500, b=1500):
    return dict(id=id, who=[white, black], w=w, b=b, avg=(w + b) / 2)


class Split(unittest.TestCase):
    def test_no_player_of_the_set_is_in_a_training_game(self):
        play = [game("p1", 1, 2), game("p2", 3, 4)]
        rows = play + [game("a", 5, 6), game("b", 1, 6), game("c", 6, 4), game("d", 2, 1), game("e", 7, 0)]
        self.assertEqual([g["id"] for g in process.training(rows, play)], ["a", "e"])

    def test_the_other_limits_still_hold(self):
        rows = [game("near", 5, 6, 1500, 1800), game("far", 5, 6, 1500, 1801), game("low", 5, 6, 599, 599),
                game("high", 5, 6, 3000, 3000)]
        self.assertEqual([g["id"] for g in process.training(rows, [game("p", 1, 2)])], ["near"])


if __name__ == "__main__":
    unittest.main()
