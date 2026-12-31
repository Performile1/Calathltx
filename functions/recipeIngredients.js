/** Official records may repeat an ingredient for nutrient-retention factors.
 * Collapse identical entries, never sum these repeated gram quantities. */
export function parseRecipeIngredients(data) {
  if (!Array.isArray(data))
    throw Error('Recipe format unavailable; no ingredients imported.');
  if (!data.length)
    return {
      available: false,
      reason: 'no-ingredient-data',
      ingredients: [],
      beforeTotal: null,
      afterTotal: null,
    };
  const unique = new Map(),
    beforeTotals = new Set(),
    afterTotals = new Set();
  for (const row of data) {
    if (
      !row ||
      !Number.isInteger(row.nummer) ||
      row.nummer < 1 ||
      typeof row.namn !== 'string' ||
      !row.namn.trim() ||
      !Number.isFinite(row.viktforetillagning) ||
      row.viktforetillagning < 0 ||
      (row.viktforetillagning > 0 && row.viktforetillagning < 0.1) ||
      row.viktforetillagning > 10000
    )
      throw Error(
        'Recipe weights unavailable; review a manual recipe instead.'
      );
    const ingredient = {
      foodId: row.nummer,
      name: row.namn,
      grams: row.viktforetillagning,
    };
    const prior = unique.get(row.nummer);
    if (
      prior &&
      (prior.grams !== ingredient.grams || prior.name !== ingredient.name)
    )
      throw Error('Conflicting recipe quantities; no ingredients imported.');
    unique.set(row.nummer, ingredient);
    if (
      Number.isFinite(row.viktforetillagningtotalt) &&
      row.viktforetillagningtotalt > 0
    )
      beforeTotals.add(row.viktforetillagningtotalt);
    if (
      Number.isFinite(row.vikteftertillagningtotalt) &&
      row.vikteftertillagningtotalt > 0
    )
      afterTotals.add(row.vikteftertillagningtotalt);
  }
  if (beforeTotals.size > 1 || afterTotals.size > 1)
    throw Error('Conflicting recipe yield; review manually.');
  const ingredients = [...unique.values()].filter((i) => i.grams > 0);
  if (!ingredients.length || ingredients.length > 30)
    throw Error('Recipe must contain 1–30 ingredients.');
  return {
    available: true,
    ingredients,
    beforeTotal: beforeTotals.size ? [...beforeTotals][0] : null,
    afterTotal: afterTotals.size ? [...afterTotals][0] : null,
  };
}
