"""Reproduce grading boundary and session isolation with synthetic inputs only."""
import unittest
import uuid

from daily import Engine, cards, intent
from daily_feedback import decide, required


class DailyTests(unittest.TestCase):
    def test_assistance(self):
        self.assertEqual(intent("Could you say that in easier words?"), "simplify")
        self.assertEqual(intent("I don't know."), "support")
        self.assertEqual(intent("Let's stop."), "stop")

    def test_sessions(self):
        engine = Engine(None, review=True)
        for card in cards:
            opening = dict(op="open", request=str(uuid.uuid4()), card=card, friend="Mia")
            first = engine.handle("A", opening)
            self.assertEqual(engine.handle("A", opening), first)
            second = engine.handle("B", opening)
            self.assertNotEqual(second["sid"], first["sid"])
            close = dict(op="close", request=str(uuid.uuid4()), sid=first["sid"])
            with self.assertRaises(PermissionError):
                engine.handle("B", close)
            self.assertTrue(engine.handle("A", close)["closed"])

    def test_grade_requires_evidence(self):
        self.assertEqual([required(i) for i in range(2, 7)], [2, 2, 3, 4, 4])
        card = next(iter(cards.values()))
        pairs = [(card["starter"], "Blue."), ("Why blue?", "I like the ocean.")]
        evidence = dict(on=[True, True], goal=True, evidence=[1], focus=1,
                        kind="expression", better="KEEP", why="색을 골라 말했어요.",
                        reason="파란색을 고르고 이유도 말했어요.",
                        examples=["Light blue.", "Purple, please."],
                        next="다음에는 색을 두 가지 골라 봐요.")
        for change, status in [({}, "pass"), (dict(on=[True, False]), "retry"),
                               (dict(goal=False, evidence=[]), "retry"),
                               (dict(evidence=[3]), "hold")]:
            self.assertEqual(decide(card, pairs, {**evidence, **change})["status"], status)


if __name__ == "__main__":
    unittest.main()
