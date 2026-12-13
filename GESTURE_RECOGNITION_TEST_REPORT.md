# Gesture Recognition Test Report - Stage 1

## Automated Synthetic Tests

Command:

```powershell
npm run test:gesture-static
```

Actual result: 10 of 10 synthetic static-pattern checks passed.

These checks verify the landmark rule and pattern logic. They do not verify
camera accuracy, pose authenticity or real-person hand variation.

## Physical Webcam Tests

Actual physical tests: 0

No gesture is marked `passed` in MySQL or the user interface until an
individual real-person webcam test has been performed.

## Manual Test Procedure

1. Start the frontend and backend.
2. Open `http://localhost:5173/?developer=1`.
3. Log in.
4. Open Translator, then Gesture Calibration.
5. Allow camera access.
6. Select each of the 10 static gestures individually.
7. Hold the displayed pose for at least 10 consecutive stable frames.
8. Record prediction, confidence, false positives and missed detections.
9. Repeat under straight, left, right and mirrored camera views.
10. Only update `physical_test_status` after repeated successful tests.
