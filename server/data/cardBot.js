function parseGeminiCardMove(text, hand) {
  const jsonText = String(text || '').replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
  const result = JSON.parse(jsonText);
  if (!result || typeof result !== 'object' || typeof result.pass !== 'boolean' || !Array.isArray(result.cardIds)) {
    throw new Error('Gemini returned an invalid card move shape.');
  }

  const validIds = new Set(hand.map((card) => card.id));
  const cardIds = result.cardIds;
  if (
    cardIds.length > 5 ||
    new Set(cardIds).size !== cardIds.length ||
    cardIds.some((id) => typeof id !== 'string' || !validIds.has(id)) ||
    (result.pass && cardIds.length > 0) ||
    (!result.pass && cardIds.length === 0)
  ) {
    throw new Error('Gemini returned card IDs that do not match the current hand.');
  }

  return {
    pass: result.pass,
    cardIds,
    reason: typeof result.reason === 'string' ? result.reason.slice(0, 120) : ''
  };
}

module.exports = { parseGeminiCardMove };
