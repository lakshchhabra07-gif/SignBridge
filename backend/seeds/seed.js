import { pool } from '../config/db.js'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { GESTURES } from '../../src/lib/gestures.js'
import {
  PENDING_GESTURE_SEED_DATA,
  seedGestureVocabulary,
} from './gestureVocabularySeed.js'

const categories = [
  ['Greetings', 'Signs used for introductions and farewells'],
  ['Affirmations', 'Agreement and refusal signs'],
  ['Numbers', 'ISL number signs'],
  ['Common Words', 'Frequently used everyday words'],
  ['Questions', 'Question and clarification signs'],
  ['Family', 'Family relationship signs'],
  ['Emotions', 'Emotional and feeling signs'],
  ['Daily Communication', 'Practical communication phrases'],
  ['Places', 'People, transport, and place vocabulary'],
]

export const GESTURE_SEED_DATA = [
  [1, 'Hello','Greetings','Open hand reference pose used by the static recogniser. Official ISL execution requires visual verification.','Hello, nice to meet you.','static_fingers','11111','beginner','reference-needed','Open hand with palm facing forward'],
  [2, 'Yes','Affirmations','Illustrative agreement sign using a closed fist. Nodding or palm movement may be required in natural ISL.','Yes, I agree.','static_fingers','00000','beginner','illustrative','Closed fist; use directional nodding for context'],
  [3, 'Good','Affirmations','Thumb-up shape used for the English concept of good. This is a learner aid, not a universal ISL-only mapping.','That is good.','static_fingers','10000','beginner','illustrative','Thumb extended upright'],
  [4, 'Wait','Daily Communication','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','Wait for me, please.','static_fingers','01000','beginner','illustrative','Index finger extended; legacy pattern 01000'],
  [5, 'Peace','Emotions','V hand shape used in many contexts. Regional and conversational meaning should be confirmed.','Peace be with you.','static_fingers','01100','beginner','illustrative','Index and middle fingers raised in a V'],
  [6, 'Three','Numbers','Static three-finger pattern for numeric practice; ISL number execution varies by context and style.','Three people.','static_fingers','01110','beginner','illustrative','Index, middle and ring fingers extended'],
  [7, 'Four','Numbers','Static four-finger pattern for numeric learning. Verify hand and palm orientation for formal ISL use.','Four items.','static_fingers','01111','beginner','illustrative','Four fingers extended, thumb folded'],
  [8, 'Call Me','Daily Communication','Phone-like hand shape. Natural form and movement may differ from this simplified mapping.','Call me later.','static_fingers','10001','beginner','illustrative','Thumb and little finger extended beside the ear'],
  [9, 'Letter L','Common Words','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','The letter L.','static_fingers','11000','beginner','illustrative','Thumb and index extended; legacy pattern 11000'],
  [10, 'I Love You','Greetings','Cross-culture ILY handshape; verify as a familiar gesture rather than a general ISL synonym.','I love you.','static_fingers','11001','beginner','illustrative','Thumb, index and little finger extended'],
  [11, 'Goodbye','Greetings','Farewell sign learned as an open-hand movement. Requires wrist or hand motion.','Goodbye, see you tomorrow.','movement',null,'beginner','reference-needed','Open hand with a repeated side-to-side wave'],
  [12, 'Please','Daily Communication','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','Please help me.','static_fingers','11100','intermediate','illustrative','Thumb, index and middle fingers extended; legacy pattern 11100'],
  [13, 'Thank You','Greetings','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','Thank you very much.','static_fingers','00111','intermediate','illustrative','Middle, ring and pinky extended; legacy pattern 00111'],
  [14, 'Sorry','Emotions','An apology sign generally uses a circular closed-fist or flat-hand movement on the chest.','I am sorry.','movement',null,'intermediate','reference-needed','Circular movement on the chest'],
  [15, 'No','Affirmations','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','No, thank you.','static_fingers','00100','intermediate','illustrative','Middle finger extended; legacy pattern 00100'],
  [16, 'One','Numbers','Retained historical entry. Its 01000 pattern conflicts with the original Wait mapping and is disabled.','One person.','illustrative',null,'beginner','reference-needed','Disabled: pattern 01000 is assigned to Wait'],
  [17, 'Five','Numbers','Retained historical entry. Its 00111 pattern conflicts with the original Thank You mapping and is disabled.','Five rupees.','illustrative',null,'beginner','illustrative','Disabled: pattern 00111 is assigned to Thank You'],
  [18, 'Six','Numbers','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','Six books.','static_fingers','00001','intermediate','illustrative','Pinky extended; legacy pattern 00001'],
  [19, 'Seven','Numbers','Learning entry requiring an orientation-aware or trained sign model.','Seven seats.','trained_ml',null,'intermediate','reference-needed','Use the ISL numeric handshape reference'],
  [20, 'Eight','Numbers','Learning entry requiring an orientation-aware or trained sign model.','Eight o’clock.','trained_ml',null,'intermediate','reference-needed','Use the ISL numeric handshape reference'],
  [21, 'Nine','Numbers','Learning entry requiring an orientation-aware or trained sign model.','Nine people.','trained_ml',null,'intermediate','reference-needed','Use the ISL numeric handshape reference'],
  [22, 'Ten','Numbers','Numeric sign learning entry requiring movement or a trained model for reliable recognition.','Ten rupees.','trained_ml',null,'intermediate','reference-needed','Use the ISL numeric handshape reference'],
  [23, 'What?','Questions','Question meaning is often conveyed with a sign and facial expression. It cannot be recognized by finger shape alone.','What happened?','facial_expression',null,'intermediate','reference-needed','Question hand movement with raised eyebrows'],
  [24, 'Who?','Questions','A question-word sign requiring location, movement and often a question facial expression.','Who is calling?','trained_ml',null,'advanced','reference-needed','Use the ISL question sign reference'],
  [25, 'Where?','Questions','Spatial question sign requiring movement and gaze or palm orientation.','Where is the station?','trained_ml',null,'advanced','reference-needed','Question movement with directional gaze'],
  [26, 'When?','Questions','Time-related question sign with a specific hand location and movement.','When will you arrive?','trained_ml',null,'advanced','reference-needed','Use the ISL question sign reference'],
  [27, 'Why?','Questions','Question sign requiring handshape, location and facial expression.','Why are you late?','facial_expression',null,'advanced','reference-needed','Question movement around the face with questioning expression'],
  [28, 'How?','Questions','Question sign often involving two hands or a handshape-to-handshape movement.','How are you?','trained_ml',null,'advanced','reference-needed','Use the ISL question sign reference'],
  [29, 'Mother','Family','Family relation sign. Formal execution varies and should be learned from a trusted ISL reference.','My mother is at home.','trained_ml',null,'intermediate','reference-needed','Use the ISL family relation reference'],
  [30, 'Father','Family','Family relation sign requiring location and handshape detail.','My father works here.','trained_ml',null,'intermediate','reference-needed','Use the ISL family relation reference'],
  [31, 'Friend','Family','Interpersonal relation sign that commonly uses two-hand interaction.','She is my friend.','trained_ml',null,'intermediate','reference-needed','Use the ISL relation sign reference'],
  [32, 'Happy','Emotions','Emotion sign can involve facial expression and a chest or face movement.','I am happy today.','facial_expression',null,'intermediate','reference-needed','Chest or cheek movement with a smile'],
  [33, 'Sad','Emotions','Emotion sign may rely strongly on facial expression and downward hand movement.','I feel sad.','facial_expression',null,'intermediate','reference-needed','Downward movement paired with a sad expression'],
  [34, 'Hungry','Daily Communication','Daily need sign requiring location and movement near the body or stomach.','I am hungry.','movement',null,'intermediate','reference-needed','Use the ISL food and need reference'],
  [35, 'Help','Daily Communication','Support request sign commonly uses a supported-fist or upward-two-hand movement.','Please help me.','trained_ml',null,'intermediate','reference-needed','Supported hand moves upward'],
  [36, 'Stop','Daily Communication','Command sign generally uses a flat palm and a firm held or directed movement.','Stop here.','movement',null,'beginner','reference-needed','Flat palm directed forward in a firm stop pose'],
  [37, 'Hang Loose','Daily Communication','Legacy demo finger pattern. This mapping is not an authoritative ISL translation.','Hang loose.','static_fingers','01001','beginner','illustrative','Index and pinky extended; legacy pattern 01001'],
]

async function seed() {
  for (const [name, description] of categories) {
    await pool.execute(
      'INSERT INTO gesture_categories (category_name, description) VALUES (?, ?) ON DUPLICATE KEY UPDATE description = VALUES(description)',
      [name, description],
    )
  }

  for (const [id, name] of GESTURE_SEED_DATA) {
    const [existingByName] = await pool.execute(
      'SELECT gesture_id FROM gestures WHERE gesture_name = ? LIMIT 1',
      [name],
    )
    const [existingById] = await pool.execute(
      'SELECT gesture_name FROM gestures WHERE gesture_id = ? LIMIT 1',
      [id],
    )
    if (
      (existingByName.length && Number(existingByName[0].gesture_id) !== id) ||
      (existingById.length && existingById[0].gesture_name !== name)
    ) {
      throw new Error(`Gesture ID conflict for ${name}; refusing to rewrite existing IDs`)
    }
  }

  for (const gesture of GESTURE_SEED_DATA) {
    const [id, name, category, description, example, recognitionType, pattern, difficulty, status, visual] = gesture
    const hasStaticImplementation = recognitionType === 'static_fingers' && pattern !== null
    const validationStatus = GESTURES.find((entry) => entry.id === id)?.validationState ??
      'disabled'
    const [categoryRows] = await pool.execute(
      'SELECT category_id FROM gesture_categories WHERE category_name = ?',
      [category],
    )
    if (!categoryRows.length) continue
    await pool.execute(
      `INSERT INTO gestures
       (gesture_id, gesture_name, category_id, description, example_sentence, recognition_type,
        recognition_pattern, difficulty, reference_url, visual_instruction,
        reference_status, is_active, webcam_supported, recognition_implementation,
        physical_test_status, validation_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, 'not-tested', ?)
       ON DUPLICATE KEY UPDATE
         category_id = VALUES(category_id),
         description = VALUES(description),
         example_sentence = VALUES(example_sentence),
         recognition_type = VALUES(recognition_type),
         recognition_pattern = VALUES(recognition_pattern),
         difficulty = VALUES(difficulty),
         visual_instruction = VALUES(visual_instruction),
         reference_status = VALUES(reference_status),
         webcam_supported = IF(
           VALUES(recognition_implementation) = 'static' AND physical_test_status = 'passed',
           TRUE,
           VALUES(webcam_supported)
         ),
         recognition_implementation = VALUES(recognition_implementation),
         is_active = TRUE`,
      [id, name, categoryRows[0].category_id, description, example, recognitionType, pattern,
       difficulty, 'https://www.islrtc.nic.in/isl-dictionary', visual, status,
       false, hasStaticImplementation ? 'static' : 'unsupported', validationStatus],
    )
  }

  await seedGestureVocabulary(pool)

  console.log(
    `Seeded ${categories.length} categories, ${GESTURE_SEED_DATA.length} baseline gestures, and ${PENDING_GESTURE_SEED_DATA.length} pending vocabulary records.`,
  )
  await pool.end()
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  seed().catch((error) => {
    console.error('Seed failed:', error.message)
    process.exit(1)
  })
}
