import { GESTURES } from '../../src/lib/gestures.js'

const CATEGORY_NAMES = {
  common: 'Common Words',
  daily: 'Daily Communication',
  family: 'Family',
  places: 'Places',
}

function toSeedRecord(gesture) {
  return {
    id: gesture.id,
    code: gesture.gestureCode ?? null,
    name: gesture.label,
    category: CATEGORY_NAMES[gesture.category],
    description: gesture.description,
    example: gesture.example,
    emoji: gesture.emoji,
    referenceUrl: gesture.referenceUrl,
    referenceStatus: gesture.recognitionStatus,
    difficulty: gesture.difficulty,
    visual: gesture.visual,
    recognitionType: gesture.recognitionType.replace('-', '_'),
    pattern: gesture.pattern,
    validationState: gesture.validationState,
    webcamSupported: gesture.webcamSupported,
    recognitionImplementation: gesture.recognitionImplementation,
    physicalTestStatus: gesture.physicalTestStatus,
  }
}

export const PENDING_GESTURE_SEED_DATA = GESTURES
  .filter((gesture) => gesture.gestureCode)
  .map(toSeedRecord)

const missingOriginalGesture = GESTURES
  .filter((gesture) => gesture.id === 37)
  .map(toSeedRecord)

export const GESTURE_VOCABULARY_SEED_DATA = [
  ...missingOriginalGesture,
  ...PENDING_GESTURE_SEED_DATA,
]

async function backfillCatalogPresentationMetadata(pool) {
  await pool.execute(
    'UPDATE gestures SET gesture_name = ? WHERE gesture_id = ? AND gesture_name = ?',
    ['L - Love', 9, 'Letter L'],
  )

  for (const gesture of GESTURES) {
    await pool.execute(
      `UPDATE gestures
       SET emoji = ?
       WHERE gesture_id = ? AND gesture_name = ?
         AND (emoji IS NULL OR emoji = '')`,
      [gesture.emoji, gesture.id, gesture.label],
    )
  }
}

export async function seedGestureVocabulary(pool) {
  const categories = new Map(
    GESTURE_VOCABULARY_SEED_DATA.map(({ category }) => [category, category]),
  )

  for (const category of categories.keys()) {
    await pool.execute(
      'INSERT IGNORE INTO gesture_categories (category_name, description) VALUES (?, ?)',
      [category, `Vocabulary category for ${category.toLowerCase()} gestures`],
    )
  }

  for (const gesture of GESTURE_VOCABULARY_SEED_DATA) {
    if (!gesture.category) {
      throw new Error(`No database category is configured for ${gesture.name}`)
    }

    const [existingById] = await pool.execute(
      'SELECT gesture_id, gesture_code, gesture_name FROM gestures WHERE gesture_id = ? LIMIT 1',
      [gesture.id],
    )
    const [existingByCode] = gesture.code
      ? await pool.execute(
        'SELECT gesture_id, gesture_code, gesture_name FROM gestures WHERE gesture_code = ? LIMIT 1',
        [gesture.code],
      )
      : [[]]
    const [existingByName] = await pool.execute(
      'SELECT gesture_id, gesture_code, gesture_name FROM gestures WHERE gesture_name = ? LIMIT 1',
      [gesture.name],
    )
    const matchesExpectedRecord = [
      existingById[0],
      existingByCode[0],
      existingByName[0],
    ]
      .filter(Boolean)
      .every((record) =>
        Number(record.gesture_id) === gesture.id &&
        record.gesture_name === gesture.name &&
        (gesture.code
          ? record.gesture_code === gesture.code
          : record.gesture_code == null),
      )

    if (existingById.length || existingByCode.length || existingByName.length) {
      if (!matchesExpectedRecord) {
        throw new Error(
          `Gesture ID, code, or name conflict for ${gesture.name}; refusing to rewrite existing records`,
        )
      }
      continue
    }

    const [categoryRows] = await pool.execute(
      'SELECT category_id FROM gesture_categories WHERE category_name = ? LIMIT 1',
      [gesture.category],
    )
    if (!categoryRows.length) {
      throw new Error(`Missing database category ${gesture.category} for ${gesture.name}`)
    }

    await pool.execute(
      `INSERT INTO gestures
       (gesture_id, gesture_code, gesture_name, category_id, description,
        example_sentence, recognition_type, recognition_pattern, visual_instruction,
        reference_status, difficulty, reference_url, is_active, webcam_supported,
        recognition_implementation, physical_test_status, validation_status, emoji)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        gesture.id,
        gesture.code,
        gesture.name,
        categoryRows[0].category_id,
        gesture.description,
        gesture.example,
        gesture.recognitionType,
        gesture.pattern,
        gesture.visual,
        gesture.referenceStatus,
        gesture.difficulty,
        gesture.referenceUrl,
        gesture.validationState === 'active',
        gesture.webcamSupported,
        gesture.recognitionImplementation,
        gesture.physicalTestStatus,
        gesture.validationState,
        gesture.emoji,
      ],
    )
  }

  await backfillCatalogPresentationMetadata(pool)
}
