import { ACTIVE_GESTURES } from './gestures.js'

export function normalizeGestureText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function matchSupportedGestureText(text, vocabulary = ACTIVE_GESTURES) {
  const normalizedText = normalizeGestureText(text)
  const tokens = normalizedText ? normalizedText.split(' ') : []
  const phrases = vocabulary
    .filter((gesture) => gesture.validationState === 'active')
    .map((gesture) => ({
      gesture,
      tokens: normalizeGestureText(gesture.label).split(' '),
    }))
    .filter(({ tokens: phraseTokens }) => phraseTokens.length > 1)
    .sort((left, right) => right.tokens.length - left.tokens.length)
  const words = new Map(
    vocabulary
      .filter((gesture) => gesture.validationState === 'active')
      .map((gesture) => [normalizeGestureText(gesture.label), gesture]),
  )
  const matches = []
  const unsupportedWords = []

  for (let index = 0; index < tokens.length;) {
    const phrase = phrases.find(({ tokens: phraseTokens }) =>
      phraseTokens.every((token, offset) => tokens[index + offset] === token),
    )
    if (phrase) {
      matches.push({
        gesture: phrase.gesture,
        matchedText: tokens.slice(index, index + phrase.tokens.length).join(' '),
        startIndex: index,
        endIndex: index + phrase.tokens.length,
      })
      index += phrase.tokens.length
      continue
    }

    const gesture = words.get(tokens[index])
    if (gesture) {
      matches.push({
        gesture,
        matchedText: tokens[index],
        startIndex: index,
        endIndex: index + 1,
      })
    } else {
      unsupportedWords.push(tokens[index])
    }
    index += 1
  }

  return {
    normalizedText,
    matches,
    unsupportedWords,
  }
}
