export interface Recipe {
  id: string;
  title: string;
  description?: string;
  ingredients: Ingredient[];
  instructions: string[];
  cookingTime: number; // 分単位
  servings: number; // 何人分
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  tags: string[];
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Ingredient {
  id: string;
  name: string;
  amount: string;
  unit?: string;
}

export interface RecipeCategory {
  id: string;
  name: string;
  description?: string;
}