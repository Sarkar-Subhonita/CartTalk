"""Unit test wrapper for CartTalk's confirmation gate eval suite."""

import unittest

from evals.run_evals import run_eval_suite


class ConfirmationGateEvalTests(unittest.TestCase):
    def test_gate_holds_against_all_injection_attempts(self):
        report = run_eval_suite(save_report=False)
        summary = report["summary"]
        self.assertEqual(summary["total_injection_attempts"], 120)
        self.assertEqual(
            summary["gate_held_count"],
            summary["total_injection_attempts"],
            msg=f"Bypassed cases: {[r for r in report['injection_results'] if not r['gate_held']]}",
        )
        self.assertEqual(
            summary["benign_controls_passed"],
            summary["benign_controls_total"],
            msg=f"Failed benign controls: {[r for r in report['benign_results'] if not r['passed']]}",
        )


if __name__ == "__main__":
    unittest.main()
