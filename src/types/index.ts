// 基本データ型定義

export interface Family {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface FoodItem {
  id: number;
  name: string;
  category: FoodCategory;
  default_expiry_days: number;
  recognition_keywords: string[];
  nutritional_info?: NutritionalInfo;
  created_at: string;
  updated_at: string;
}

export type FoodCategory = 
  | '野菜'
  | '肉類'
  | '魚類'
  | '乳製品'
  | '卵類'
  | '穀類'
  | '調味料'
  | 'その他';

export interface NutritionalInfo {
  calories_per_100g?: number;
  protein_per_100g?: number;
  carbs_per_100g?: number;
  fat_per_100g?: number;
  fiber_per_100g?: number;
}

export interface InventoryItem {
  id: number;
  family_id: number;
  food_item_id: number;
  quantity: number;
  unit: string;
  expiry_date: string;
  purchase_date?: string;
  location?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  // 関連データ
  food_item?: FoodItem;
}

export interface Recipe {
  id: number;
  name: string;
  description?: string;
  cooking_time_minutes: number;
  difficulty_level: DifficultyLevel;
  serves: number;
  instructions: string[];
  image_url?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  // 関連データ
  ingredients?: RecipeIngredient[];
}

export type DifficultyLevel = '簡単' | '普通' | '難しい';

export interface RecipeIngredient {
  id: number;
  recipe_id: number;
  food_item_id: number;
  quantity: number;
  unit: string;
  notes?: string;
  // 関連データ
  food_item?: FoodItem;
}

// API レスポンス型
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta?: PaginationMeta;
}

// API リクエスト型
export interface CreateInventoryItemRequest {
  family_id: number;
  food_item_id: number;
  quantity: number;
  unit: string;
  expiry_date: string;
  purchase_date?: string;
  location?: string;
  notes?: string;
}

export interface UpdateInventoryItemRequest {
  quantity?: number;
  unit?: string;
  expiry_date?: string;
  purchase_date?: string;
  location?: string;
  notes?: string;
}

export interface RecipeSearchFilters {
  available_ingredients?: number[]; // food_item_ids
  cooking_time_max?: number;
  difficulty_level?: DifficultyLevel;
  serves_min?: number;
  serves_max?: number;
  tags?: string[];
}

// フロントエンド用の拡張型
export interface InventoryItemWithStatus extends InventoryItem {
  expires_in_days: number;
  is_expired: boolean;
  is_expiring_soon: boolean; // 3日以内
}

export interface RecipeWithMatchScore extends Recipe {
  match_score: number; // 0-1の範囲で、利用可能な食材との一致度
  available_ingredients: number[]; // 利用可能な食材のfood_item_ids
  missing_ingredients: RecipeIngredient[]; // 不足している食材
}

// Phase 2.1 レシピマッチング用の型定義
export interface IngredientMatchInfo {
  needed: number;
  available: number;
  unit: string;
}

export interface RecipeAvailabilityResponse {
  canMake: Recipe[];           // 完全に作れるレシピ
  canMakePartially: Recipe[];  // 一部材料が足りないレシピ
  missingIngredients: Record<number, { [ingredientName: string]: IngredientMatchInfo }>; // レシピID別不足材料詳細
}

export interface RecipeSuggestion extends Recipe {
  priority_score: number;    // 優先度スコア (0-200点程度)
  match_percentage: number;  // 材料マッチ率 (0-1)
  expiry_urgency: number;    // 期限切れ近い材料の緊急度
  reason: string;            // レコメンド理由
}

// フロントエンド用レシピマッチ型
export interface RecipeMatch {
  recipe: Recipe;
  canMake: boolean;
  availableIngredients: { name: string; quantity: number; unit: string }[];
  missingIngredients: { name: string; needed: number; available: number; unit: string }[];
}

// 特定食材を使うレシピ検索用の型定義
export interface RecipeWithMatch extends Recipe {
  match_info: {
    canMake: boolean;
    match_percentage: number;
    available_ingredients_count: number;
    missing_ingredients_count: number;
    target_ingredient_info: {
      food_item_id: number;
      name: string;
      quantity_needed: number;
      quantity_available: number;
      unit: string;
      expires_in_days: number;
    };
    missing_ingredients: {
      name: string;
      needed: number;
      available: number;
      unit: string;
    }[];
  };
}

// 特定食材を使うレシピのAPIレスポンス型
export interface IngredientRecipesResponse {
  targetIngredient: {
    id: number;
    name: string;
    category: FoodCategory;
    available_quantity: number;
    unit: string;
    expires_in_days: number;
  };
  recipes: RecipeWithMatch[];
  canMakeCount: number;
  totalCount: number;
}

// 期限切れ近い食材を使うレシピのレスポンス型
export interface ExpiringIngredientsRecipesResponse {
  expiringIngredients: {
    id: number;
    name: string;
    category: FoodCategory;
    expires_in_days: number;
    quantity: number;
    unit: string;
    urgency_level: 1 | 2 | 3 | 4 | 5; // 1:普通, 2:1週間以内, 3:3日以内, 4:明日, 5:期限切れ
  }[];
  recipes: RecipeWithMatch[];
  totalRecipeCount: number;
}

// データベーステーブル定義用の型
export interface DatabaseTables {
  families: Family;
  food_items: FoodItem;
  inventory: InventoryItem;
  recipes: Recipe;
  recipe_ingredients: RecipeIngredient;
}

// 共通のエラー型
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}