import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import penalty_methods as pm


class ExactFormulas(unittest.TestCase):
    def test_quadratic(self):
        for r in (1, 9, 99, 999):
            self.assertAlmostEqual(pm.solve(pm.quadratic, r), r / (1 + r), delta=2e-7)

    def test_linear(self):
        for r in (1, 2, 3):
            self.assertAlmostEqual(pm.solve(pm.exact, r), min(r / 2, 1), delta=2e-7)

    def test_barrier(self):
        for mu in (1.5, 0.22, 0.0202):
            self.assertAlmostEqual(pm.solve(pm.barrier, mu), (1 + (1 + 2 * mu) ** 0.5) / 2, delta=2e-7)

    def test_violation(self):
        self.assertAlmostEqual(pm.violation(0.8), 0.2)
        self.assertEqual(pm.violation(1.2), 0)


if __name__ == "__main__":
    unittest.main()
