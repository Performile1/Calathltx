export type Nutrients = {
  kcal: number | null;
  protein: number | null;
  carbohydrate: number | null;
  fat: number | null;
  fibre: number | null;
};
export type Ingredient = {
  id: string;
  name: string;
  grams: number;
  foodId: number | null;
  source: string;
  per100: Nutrients;
};
export type Meal = {
  id: string;
  date: string;
  name: string;
  servings: number;
  status?: 'planned' | 'eaten';
  consumedServings?: number;
  ingredients: Ingredient[];
  recipeNote?: string;
};
export type Wellness = {
  meals: Meal[];
  recovery: { id: string; date: string; kind: string; note: string }[];
  goal: { daysPerWeek: number; focus: string; encouragement: boolean };
  coachConsent: boolean;
};
