import { GESTURES } from './gestures.js'

export function normalizeGestureText(value) {
  return String(value ?? '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isTrue(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function getCategorySlug(value) {
  const normalized = String(value ?? '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, '')
  const categories = {
    affirmations: 'affirmation',
    commonwords: 'common',
    dailycommunication: 'daily',
    family: 'family',
    greetings: 'greetings',
    emotions: 'emotions',
    places: 'places',
    questions: 'questions',
  }
  return categories[normalized] || normalized || 'common'
}

export function normalizeGestureRecord(record) {
  const validationState = record.validationState ??
    record.validation_status ??
    record.validationStatus
  const isActive = validationState
    ? validationState === 'active'
    : isTrue(record.is_active ?? record.isActive)
  const webcamSupported = isTrue(record.webcam_supported ?? record.webcamSupported)
  const physicalTestStatus = record.physical_test_status ??
    record.physicalTestStatus ??
    'not-tested'
  const recognitionImplementation = record.recognition_implementation ??
    record.recognitionImplementation ??
    'unsupported'
  const recognitionType = record.recognition_type ?? record.recognitionType ?? ''

  return {
    ...record,
    id: Number(record.gesture_id ?? record.id),
    label: record.gesture_name ?? record.label ?? '',
    category: record.category_name ?? record.category ?? '',
    description: record.description ?? '',
    visualInstruction: record.visual_instruction ?? record.visualInstruction ?? '',
    pattern: record.recognition_pattern ?? record.pattern ?? null,
    isActive,
    webcamSupported,
    recognitionImplementation,
    recognitionType,
    emoji: record.emoji || '🤟',
    isVerified: isActive &&
      webcamSupported &&
      physicalTestStatus === 'passed' &&
      recognitionImplementation === 'static' &&
      recognitionType === 'static_fingers',
    physicalTestStatus,
    validationState: validationState || (isActive ? 'active' : 'disabled'),
  }
}

export function getGestureDisplayStatus(gesture) {
  if (gesture.validationState === 'pending-validation') {
    return 'Pending · ISL reference and webcam verification required'
  }
  if (gesture.validationState === 'active' && gesture.legacyBaseline) {
    return 'Restored baseline · retest'
  }
  if (gesture.validationState === 'active' && gesture.isVerified) {
    return 'Active · verified'
  }
  if (gesture.validationState === 'active') {
    return 'Active candidate · webcam verification pending'
  }
  return 'Reference · not supported by live recognition'
}

export function mergeGestureCatalog(records = [], library = GESTURES) {
  const recordsById = new Map(
    records.map((record) => [Number(record.gesture_id ?? record.id), record]),
  )
  const libraryIds = new Set(library.map((gesture) => Number(gesture.id)))
  const libraryRecords = library.map((gesture) => {
    const databaseRecord = recordsById.get(Number(gesture.id))
    const validationState = databaseRecord?.validation_status ?? gesture.validationState
    const label = databaseRecord?.gesture_name ?? databaseRecord?.label ?? gesture.label
    return {
      ...databaseRecord,
      gesture_id: databaseRecord?.gesture_id ?? gesture.id,
      id: gesture.id,
      gesture_name: label,
      label,
      category_name: databaseRecord?.category_name ?? gesture.category,
      category: gesture.category,
      description: databaseRecord?.description || gesture.description,
      example: databaseRecord?.example_sentence ?? gesture.example,
      recognitionType: databaseRecord?.recognition_type ??
        gesture.recognitionType.replace('-', '_'),
      recognitionStatus: databaseRecord?.reference_status ?? gesture.recognitionStatus,
      difficulty: databaseRecord?.difficulty ?? gesture.difficulty,
      referenceUrl: databaseRecord?.reference_url ?? gesture.referenceUrl,
      visual_instruction: databaseRecord?.visual_instruction || gesture.visual,
      visual: databaseRecord?.visual_instruction || gesture.visual,
      recognition_pattern: databaseRecord?.recognition_pattern ?? gesture.pattern,
      pattern: databaseRecord?.recognition_pattern ?? gesture.pattern,
      recognition_type: databaseRecord?.recognition_type ??
        gesture.recognitionType.replace('-', '_'),
      is_active: databaseRecord?.is_active ?? (validationState === 'active'),
      webcam_supported: databaseRecord?.webcam_supported ?? gesture.webcamSupported,
      webcamSupported: databaseRecord?.webcam_supported ?? gesture.webcamSupported,
      recognition_implementation: databaseRecord?.recognition_implementation ??
        gesture.recognitionImplementation,
      recognitionImplementation: databaseRecord?.recognition_implementation ??
        gesture.recognitionImplementation,
      physical_test_status: databaseRecord?.physical_test_status ??
        gesture.physicalTestStatus,
      physicalTestStatus: databaseRecord?.physical_test_status ??
        gesture.physicalTestStatus,
      validation_status: validationState,
      validationState,
      legacyBaseline: gesture.legacyBaseline && validationState === 'active',
      gesture_code: databaseRecord?.gesture_code ?? gesture.gestureCode,
      gestureCode: databaseRecord?.gesture_code ?? gesture.gestureCode,
      emoji: databaseRecord?.emoji || gesture.emoji,
    }
  })
  const databaseOnlyRecords = records
    .filter((record) => !libraryIds.has(Number(record.gesture_id ?? record.id)))
    .map((record) => {
      const categoryName = record.category_name ?? record.category
      const validationState = [
        'active',
        'pending-validation',
        'disabled',
      ].includes(record.validation_status)
        ? record.validation_status
        : 'disabled'
      return {
        ...record,
        id: Number(record.gesture_id ?? record.id),
        label: record.gesture_name ?? record.label ?? '',
        category: getCategorySlug(categoryName),
        example: record.example_sentence ?? record.example ?? '',
        recognitionType: record.recognition_type ?? record.recognitionType ?? 'illustrative',
        recognitionStatus: record.reference_status ?? 'reference-needed',
        difficulty: record.difficulty ?? 'beginner',
        referenceUrl: record.reference_url ?? null,
        visual: record.visual_instruction ?? record.visual ?? '',
        pattern: record.recognition_pattern ?? record.pattern ?? null,
        gestureCode: record.gesture_code ?? record.gestureCode ?? null,
        validationState,
        legacyBaseline: false,
        webcamSupported: isTrue(record.webcam_supported ?? record.webcamSupported),
        recognitionImplementation: record.recognition_implementation ??
          record.recognitionImplementation ??
          'unsupported',
        physicalTestStatus: record.physical_test_status ??
          record.physicalTestStatus ??
          'not-tested',
        emoji: record.emoji || '🤟',
      }
    })

  return [...libraryRecords, ...databaseOnlyRecords]
}

export function translateGestureText(text, records = []) {
  const normalizedText = normalizeGestureText(text)
  const tokens = normalizedText ? normalizedText.split(' ') : []
  const vocabulary = records
    .map(normalizeGestureRecord)
    .filter((gesture) => gesture.label)
    .map((gesture) => ({
      gesture,
      tokens: normalizeGestureText(gesture.label).split(' '),
    }))
    .sort((left, right) => right.tokens.length - left.tokens.length)
  const sequence = []
  const unsupportedWords = []

  for (let index = 0; index < tokens.length;) {
    const candidate = vocabulary.find(({ tokens: phraseTokens }) =>
      phraseTokens.every((token, offset) => tokens[index + offset] === token),
    )

    if (candidate) {
      const endIndex = index + candidate.tokens.length
      sequence.push({
        kind: candidate.gesture.isVerified ? 'verified' : 'reference',
        gesture: candidate.gesture,
        matchedText: tokens.slice(index, endIndex).join(' '),
        startIndex: index,
        endIndex,
      })
      index = endIndex
      continue
    }

    const word = tokens[index]
    sequence.push({
      kind: 'unsupported',
      matchedText: word,
      startIndex: index,
      endIndex: index + 1,
    })
    unsupportedWords.push(word)
    index += 1
  }

  return {
    normalizedText,
    sequence,
    unsupportedWords,
  }
}
