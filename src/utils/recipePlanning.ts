import type { Meal } from '../types/wellness';
/** Always a new planned record, with independent ingredient IDs and amounts. */
export function newRecipeMeal(
  recipe: Pick<Meal, 'name' | 'servings' | 'ingredients' | 'recipeNote'>,
  date: string
): Meal {
  return {
    ...structuredClone(recipe),
    id: crypto.randomUUID(),
    date,
    status: 'planned',
    ingredients: recipe.ingredients.map((i) => ({
      ...structuredClone(i),
      id: crypto.randomUUID(),
    })),
  };
}
export function recipeShoppingList(meals: Meal[], excluded: string[] = []) {
  const map = new Map<string, { name: string; grams: number }>();
  for (const meal of meals.filter((m) => !excluded.includes(m.id)))
    for (const i of meal.ingredients) {
      const key = i.foodId
        ? String(i.foodId)
        : i.name.trim().toLocaleLowerCase('sv');
      const old = map.get(key);
      map.set(key, { name: i.name, grams: (old?.grams || 0) + i.grams });
    }
  return map;
}
