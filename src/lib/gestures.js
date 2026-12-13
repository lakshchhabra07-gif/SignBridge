// ISL gesture reference data and MediaPipe pattern helpers.
// Pattern entries are limited static, illustrative finger-rule mappings.
// Signs requiring movement, orientation, facial expression or a trained model
// are retained for learning but are not claimed by the binary recognizer.

const GESTURE_DEFINITIONS = [
  { id: 1, pattern: '11111', label: 'Hello', emoji: '👋', category: 'greetings', description: 'Open hand reference pose used by the static recogniser. Official ISL execution requires visual verification.', example: 'Hello, nice to meet you.', recognitionType: 'static-fingers', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Open hand with palm facing forward', webcamSupported: true, physicalTestStatus: 'not-tested' },
  { id: 2, pattern: '00000', label: 'Yes', emoji: '👍', category: 'affirmation', description: 'Illustrative agreement sign using a closed fist. Nodding or palm movement may be required in natural ISL.', example: 'Yes, I agree.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Closed fist; use directional nodding for context' },
  { id: 3, pattern: '10000', label: 'Good', emoji: '👍', category: 'affirmation', description: 'Thumb-up shape used for the English concept of good. This is a learner aid, not a universal ISL-only mapping.', example: 'That is good.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Thumb extended upright' },
  { id: 4, pattern: '01000', label: 'Wait', emoji: '✋', category: 'daily', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'Wait for me, please.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Index finger extended; legacy pattern 01000' },
  { id: 5, pattern: '01100', label: 'Peace', emoji: '✌️', category: 'emotions', description: 'V hand shape used in many contexts. Regional and conversational meaning should be confirmed.', example: 'Peace be with you.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Index and middle fingers raised in a V' },
  { id: 6, pattern: '01110', label: 'Three', emoji: '3️⃣', category: 'numbers', description: 'Static three-finger pattern for numeric practice; ISL number execution varies by context and style.', example: 'Three people.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Index, middle and ring fingers extended' },
  { id: 7, pattern: '01111', label: 'Four', emoji: '4️⃣', category: 'numbers', description: 'Static four-finger pattern for numeric learning. Verify hand and palm orientation for formal ISL use.', example: 'Four items.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Four fingers extended, thumb folded' },
  { id: 8, pattern: '10001', label: 'Call Me', emoji: '🤙', category: 'daily', description: 'Phone-like hand shape. Natural form and movement may differ from this simplified mapping.', example: 'Call me later.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Thumb and little finger extended beside the ear' },
  { id: 9, pattern: '11000', label: 'L - Love', emoji: '🫳', category: 'common', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'The letter L.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Thumb and index extended; legacy pattern 11000' },
  { id: 10, pattern: '11001', label: 'I Love You', emoji: '🤟', category: 'greetings', description: 'Cross-culture ILY handshape; verify as a familiar gesture rather than a general ISL synonym.', example: 'I love you.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Thumb, index and little finger extended' },
  { id: 11, pattern: null, label: 'Goodbye', emoji: '👋', category: 'greetings', description: 'Farewell sign learned as an open-hand movement. Requires wrist or hand motion.', example: 'Goodbye, see you tomorrow.', recognitionType: 'movement', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Open hand with a repeated side-to-side wave' },
  { id: 12, pattern: '11100', label: 'Please', emoji: '🙏', category: 'daily', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'Please help me.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Thumb, index and middle fingers extended; legacy pattern 11100' },
  { id: 13, pattern: '00111', label: 'Thank You', emoji: '🫶', category: 'greetings', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'Thank you very much.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Middle, ring and pinky extended; legacy pattern 00111' },
  { id: 14, pattern: null, label: 'Sorry', emoji: '🤲', category: 'emotions', description: 'An apology sign generally uses a circular closed-fist or flat-hand movement on the chest.', example: 'I am sorry.', recognitionType: 'movement', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Circular movement on the chest' },
  { id: 15, pattern: '00100', label: 'No', emoji: '🙅', category: 'affirmation', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'No, thank you.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Middle finger extended; legacy pattern 00100' },
  { id: 16, pattern: null, label: 'One', emoji: '1️⃣', category: 'numbers', description: 'Retained historical entry. Its 01000 pattern conflicts with the original Wait mapping and is disabled.', example: 'One person.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Disabled: pattern 01000 is assigned to Wait' },
  { id: 17, pattern: null, label: 'Five', emoji: '5️⃣', category: 'numbers', description: 'Retained historical entry. Its 00111 pattern conflicts with the original Thank You mapping and is disabled.', example: 'Five rupees.', recognitionType: 'illustrative', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Disabled: pattern 00111 is assigned to Thank You' },
  { id: 18, pattern: '00001', label: 'Six', emoji: '6️⃣', category: 'numbers', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'Six books.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Pinky extended; legacy pattern 00001' },
  { id: 19, pattern: null, label: 'Seven', emoji: '7️⃣', category: 'numbers', description: 'Learning entry requiring an orientation-aware or trained sign model.', example: 'Seven seats.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL numeric handshape reference' },
  { id: 20, pattern: null, label: 'Eight', emoji: '8️⃣', category: 'numbers', description: 'Learning entry requiring an orientation-aware or trained sign model.', example: 'Eight o’clock.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL numeric handshape reference' },
  { id: 21, pattern: null, label: 'Nine', emoji: '9️⃣', category: 'numbers', description: 'Learning entry requiring an orientation-aware or trained sign model.', example: 'Nine people.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL numeric handshape reference' },
  { id: 22, pattern: null, label: 'Ten', emoji: '🔟', category: 'numbers', description: 'Numeric sign learning entry requiring movement or a trained model for reliable recognition.', example: 'Ten rupees.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL numeric handshape reference' },
  { id: 23, pattern: null, label: 'What?', emoji: '❓', category: 'questions', description: 'Question meaning is often conveyed with a sign and facial expression. It cannot be recognized by finger shape alone.', example: 'What happened?', recognitionType: 'facial-expression', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Question hand movement with raised eyebrows' },
  { id: 24, pattern: null, label: 'Who?', emoji: '🧑', category: 'questions', description: 'A question-word sign requiring location, movement and often a question facial expression.', example: 'Who is calling?', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'advanced', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL question sign reference' },
  { id: 25, pattern: null, label: 'Where?', emoji: '📍', category: 'questions', description: 'Spatial question sign requiring movement and gaze or palm orientation.', example: 'Where is the station?', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'advanced', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Question movement with directional gaze' },
  { id: 26, pattern: null, label: 'When?', emoji: '🕐', category: 'questions', description: 'Time-related question sign with a specific hand location and movement.', example: 'When will you arrive?', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'advanced', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL question sign reference' },
  { id: 27, pattern: null, label: 'Why?', emoji: '🤔', category: 'questions', description: 'Question sign requiring handshape, location and facial expression.', example: 'Why are you late?', recognitionType: 'facial-expression', recognitionStatus: 'reference-needed', difficulty: 'advanced', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Question movement around the face with questioning expression' },
  { id: 28, pattern: null, label: 'How?', emoji: '🫱', category: 'questions', description: 'Question sign often involving two hands or a handshape-to-handshape movement.', example: 'How are you?', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'advanced', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL question sign reference' },
  { id: 29, pattern: null, label: 'Mother', emoji: '👩', category: 'family', description: 'Family relation sign. Formal execution varies and should be learned from a trusted ISL reference.', example: 'My mother is at home.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL family relation reference' },
  { id: 30, pattern: null, label: 'Father', emoji: '👨', category: 'family', description: 'Family relation sign requiring location and handshape detail.', example: 'My father works here.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL family relation reference' },
  { id: 31, pattern: null, label: 'Friend', emoji: '🧑‍🤝‍🧑', category: 'family', description: 'Interpersonal relation sign that commonly uses two-hand interaction.', example: 'She is my friend.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL relation sign reference' },
  { id: 32, pattern: null, label: 'Happy', emoji: '😊', category: 'emotions', description: 'Emotion sign can involve facial expression and a chest or face movement.', example: 'I am happy today.', recognitionType: 'facial-expression', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Chest or cheek movement with a smile' },
  { id: 33, pattern: null, label: 'Sad', emoji: '😢', category: 'emotions', description: 'Emotion sign may rely strongly on facial expression and downward hand movement.', example: 'I feel sad.', recognitionType: 'facial-expression', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Downward movement paired with a sad expression' },
  { id: 34, pattern: null, label: 'Hungry', emoji: '🍽️', category: 'daily', description: 'Daily need sign requiring location and movement near the body or stomach.', example: 'I am hungry.', recognitionType: 'movement', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Use the ISL food and need reference' },
  { id: 35, pattern: null, label: 'Help', emoji: '🆘', category: 'daily', description: 'Support request sign commonly uses a supported-fist or upward-two-hand movement.', example: 'Please help me.', recognitionType: 'trained-ml', recognitionStatus: 'reference-needed', difficulty: 'intermediate', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Supported hand moves upward' },
  { id: 36, pattern: null, label: 'Stop', emoji: '🛑', category: 'daily', description: 'Command sign generally uses a flat palm and a firm held or directed movement.', example: 'Stop here.', recognitionType: 'movement', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Flat palm directed forward in a firm stop pose' },
  { id: 37, pattern: '01001', label: 'Hang Loose', emoji: '🤙', category: 'daily', description: 'Legacy demo finger pattern. This mapping is not an authoritative ISL translation.', example: 'Hang loose.', recognitionType: 'static-fingers', recognitionStatus: 'illustrative', difficulty: 'beginner', referenceUrl: 'https://www.islrtc.nic.in/isl-dictionary', visual: 'Index and pinky extended; legacy pattern 01001' },
  { id: 38, gestureCode: 'isl.water', pattern: null, label: 'Water', emoji: '💧', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'I need water.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 39, gestureCode: 'isl.restroom', pattern: null, label: 'Restroom', emoji: '🚻', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'Where is the restroom?', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 40, gestureCode: 'isl.work', pattern: null, label: 'Work', emoji: '💼', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'I am going to work.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 41, gestureCode: 'isl.food', pattern: null, label: 'Food', emoji: '🍽️', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'The food is ready.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 43, gestureCode: 'isl.home', pattern: null, label: 'Home', emoji: '🏠', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'I am going home.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 44, gestureCode: 'isl.eat', pattern: null, label: 'Eat', emoji: '🍴', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'We can eat now.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 45, gestureCode: 'isl.drink', pattern: null, label: 'Drink', emoji: '🥤', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'Drink some water.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 46, gestureCode: 'isl.sleep', pattern: null, label: 'Sleep', emoji: '😴', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'I need to sleep.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 47, gestureCode: 'isl.go', pattern: null, label: 'Go', emoji: '🚶', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'We should go now.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 48, gestureCode: 'isl.study', pattern: null, label: 'Study', emoji: '📚', category: 'daily', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'I study every day.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 49, gestureCode: 'isl.hospital', pattern: null, label: 'Hospital', emoji: '🏥', category: 'places', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'Take me to the hospital.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 50, gestureCode: 'isl.family', pattern: null, label: 'Family', emoji: '👪', category: 'family', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'My family is at home.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 51, gestureCode: 'isl.teacher', pattern: null, label: 'Teacher', emoji: '🧑‍🏫', category: 'common', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'The teacher is here.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 52, gestureCode: 'isl.doctor', pattern: null, label: 'Doctor', emoji: '🧑‍⚕️', category: 'common', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'I need a doctor.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 53, gestureCode: 'isl.school', pattern: null, label: 'School', emoji: '🏫', category: 'places', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'The school is nearby.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 54, gestureCode: 'isl.car', pattern: null, label: 'Car', emoji: '🚗', category: 'places', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'The car is outside.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
  { id: 55, gestureCode: 'isl.bus', pattern: null, label: 'Bus', emoji: '🚌', category: 'places', description: 'Pending ISLRTC entry verification. Emoji is a word placeholder only, not a depiction or verified ISL sign.', example: 'The bus is late.', recognitionType: 'illustrative', recognitionStatus: 'reference-needed', difficulty: 'beginner', referenceUrl: 'https://islrtc.nic.in/isl-dictionary/', visual: 'Emoji placeholder only; no verified handshape or orientation is recorded.' },
]

const LEGACY_STATIC_GESTURE_IDS = new Set([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 18, 37,
])
// The original 15 static patterns were used in the user's earlier evaluation.
// They are re-enabled as a restored legacy baseline. This is not a new webcam
// accuracy measurement; the user must still repeat the manual webcam checklist.
export const GESTURES = GESTURE_DEFINITIONS.map((gesture) => {
  const isLegacyStaticCandidate = LEGACY_STATIC_GESTURE_IDS.has(gesture.id) &&
    gesture.recognitionType === 'static-fingers' &&
    Boolean(gesture.pattern)
  const physicalTestStatus = gesture.physicalTestStatus || 'not-tested'
  const validationState = isLegacyStaticCandidate
    ? 'active'
    : gesture.gestureCode
      ? 'pending-validation'
      : 'disabled'
  return {
    ...gesture,
    validationState,
    webcamSupported: isLegacyStaticCandidate,
    recognitionImplementation: isLegacyStaticCandidate ? 'static' : 'unsupported',
    physicalTestStatus,
    legacyBaseline: isLegacyStaticCandidate,
  }
})

export const ACTIVE_GESTURES = GESTURES.filter(
  (gesture) => gesture.validationState === 'active',
)
export const PENDING_GESTURES = GESTURES.filter(
  (gesture) => gesture.validationState === 'pending-validation',
)
export const DISABLED_GESTURES = GESTURES.filter(
  (gesture) => gesture.validationState === 'disabled',
)

export function createGestureMap(gestures) {
  const map = new Map()
  for (const gesture of gestures) {
    if (
      !gesture.pattern ||
      gesture.recognitionType !== 'static-fingers' ||
      gesture.validationState !== 'active'
    ) continue
    if (map.has(gesture.pattern)) {
      throw new Error(
        `Duplicate static gesture pattern "${gesture.pattern}" for "${map.get(gesture.pattern).label}" and "${gesture.label}"`,
      )
    }
    map.set(gesture.pattern, gesture)
  }
  return Object.fromEntries(map)
}

export const GESTURE_MAP = createGestureMap(ACTIVE_GESTURES)
export const GESTURE_CANDIDATE_MAP = createGestureMap(PENDING_GESTURES)

export const STABLE_FRAMES_REQUIRED = 8

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
]

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0))
}

export function isFingerExtended(landmarks, tipIdx, pipIdx) {
  // Match the original evaluation baseline: extended fingers point above the PIP joint.
  return landmarks[tipIdx].y < landmarks[pipIdx].y - 0.02
}

export function isThumbExtended(landmarks) {
  const tip = landmarks[4]
  const ip = landmarks[3]
  const pinkyMcp = landmarks[17]
  return distance(tip, pinkyMcp) > distance(ip, pinkyMcp) + 0.03
}

export function getFingerPattern(landmarks) {
  const thumb = isThumbExtended(landmarks) ? 1 : 0
  const index = isFingerExtended(landmarks, 8, 6) ? 1 : 0
  const middle = isFingerExtended(landmarks, 12, 10) ? 1 : 0
  const ring = isFingerExtended(landmarks, 16, 14) ? 1 : 0
  const pinky = isFingerExtended(landmarks, 20, 18) ? 1 : 0
  return `${thumb}${index}${middle}${ring}${pinky}`
}

export function lookupGesture(pattern) {
  return GESTURE_MAP[pattern] || null
}

export const CATEGORY_LABELS = {
  greetings: 'Greetings',
  affirmation: 'Affirmations',
  numbers: 'Numbers',
  common: 'Common Words',
  questions: 'Questions',
  family: 'Family',
  emotions: 'Emotions',
  daily: 'Daily Communication',
  custom: 'My Custom Signs',
  places: 'Places',
}
