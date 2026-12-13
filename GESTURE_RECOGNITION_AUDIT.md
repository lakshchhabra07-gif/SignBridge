# Gesture Recognition Audit - Stage 1

## Reference Basis

ISLRTC is the Indian government ISL Research and Training Centre reference
used for the project. The official ISL Dictionary and Alphabet in ISL document
are referenced, but no existing label or handshape is considered physically
verified until webcam testing is completed.

## Static Recognition Implemented

The following 10 database gestures have static recognition rules:

1. Hello
2. Yes
3. Good
4. Peace
5. Three
6. Four
7. Call Me
8. I Love You
9. One
10. Five

Recognition is based on normalized MediaPipe landmark coordinates, joint
angles, finger distances and palm orientation. It is not a binary-only
matcher.

## Ambiguity Findings

- One previously used `00001`, but its description referred to the index
  finger. It was corrected to `01000`.
- Wait is dynamic and is not included in static recognition.
- Several existing signs are illustrative or cross-cultural mappings and
  require official ISL visual verification.
- The recogniser intentionally pauses when two hands are detected.

## Remaining Unsupported Gestures

26 gestures remain unsupported for live recognition and require dynamic,
two-hand, facial-expression or trained-ML recognition.
