import { create } from 'zustand';
import { RecipeMatch, Recipe, ApiResponse, RecipeAvailabilityResponse, IngredientRecipesResponse, RecipeWithMatch } from '@/types';

interface RecipeState {
  recipes: RecipeMatch[];
  ingredientRecipes: RecipeWithMatch[];
  targetIngredient: IngredientRecipesResponse['targetIngredient'] | null;
  isLoading: boolean;
  isLoadingIngredientRecipes: boolean;
  error: string | null;
  fetchRecipes: () => Promise<void>;
  fetchRecipesByIngredient: (ingredientId: number, familyId?: number) => Promise<void>;
  clearError: () => void;
}

export const useRecipeStore = create<RecipeState>((set) => ({
  recipes: [],
  ingredientRecipes: [],
  targetIngredient: null,
  isLoading: false,
  isLoadingIngredientRecipes: false,
  error: null,

  fetchRecipes: async () => {
    set({ isLoading: true, error: null });
    
    try {
      const response = await fetch('/api/recipes/available?family_id=1');
      
      if (!response.ok) {
        throw new Error(`レシピの取得に失敗しました: ${response.statusText}`);
      }
      
      const apiResponse: ApiResponse<any> = await response.json();
      
      if (!apiResponse.success) {
        throw new Error(apiResponse.error || 'APIエラーが発生しました');
      }

      const data = apiResponse.data;
      if (!data) {
        throw new Error('レシピデータが見つかりません');
      }

      let recipes: RecipeMatch[] = [];

      if (Array.isArray(data)) {
        // 新しいレスポンス形式: 利用可能レシピの配列
        recipes = data.map((r: any): RecipeMatch => {
          const canMake = (r.availability_rate ?? 0) === 100;
          return {
            recipe: {
              id: r.id,
              name: r.name,
              description: r.description ?? '',
              cooking_time_minutes: r.cooking_time ?? 0,
              difficulty_level: r.difficulty ?? '普通',
              serves: r.servings ?? 1,
              instructions: [],
              image_url: r.image_url ?? undefined,
              tags: [],
              created_at: new Date(0).toISOString(),
              updated_at: new Date(0).toISOString(),
            },
            canMake,
            availableIngredients: Array.isArray(r.ingredients)
              ? r.ingredients.filter((ing: any) => ing && ing.in_stock).map((ing: any) => ({
                  name: ing.name,
                  quantity: ing.available ?? 0,
                  unit: ing.available_unit ?? ing.required_unit ?? ''
                }))
              : [],
            missingIngredients: Array.isArray(r.ingredients)
              ? r.ingredients.filter((ing: any) => ing && !ing.in_stock).map((ing: any) => ({
                  name: ing.name,
                  needed: Math.max((ing.required ?? 0) - (ing.available ?? 0), 0),
                  available: ing.available ?? 0,
                  unit: ing.required_unit ?? ''
                }))
              : []
          };
        });
      } else {
        // 旧レスポンス形式: canMake / canMakePartially / missingIngredients
        const legacy = data as RecipeAvailabilityResponse;
        recipes = [
          ...(legacy.canMake ?? []).map((recipe: Recipe): RecipeMatch => ({
            recipe,
            canMake: true,
            availableIngredients: recipe.ingredients?.map(ing => ({
              name: ing.food_item?.name || `食材ID${ing.food_item_id}`,
              quantity: ing.quantity,
              unit: ing.unit
            })) || [],
            missingIngredients: []
          })),
          ...((legacy.canMakePartially ?? []).map((recipe: Recipe): RecipeMatch => {
            const missingInfo = legacy.missingIngredients?.[recipe.id] || {};
            return {
              recipe,
              canMake: false,
              availableIngredients: recipe.ingredients?.filter(ing => {
                const ingredientName = ing.food_item?.name || `食材ID${ing.food_item_id}`;
                return !missingInfo[ingredientName];
              }).map(ing => ({
                name: ing.food_item?.name || `食材ID${ing.food_item_id}`,
                quantity: ing.quantity,
                unit: ing.unit
              })) || [],
              missingIngredients: Object.entries(missingInfo).map(([name, info]: any) => ({
                name,
                needed: info?.needed ?? 0,
                available: info?.available ?? 0,
                unit: info?.unit ?? ''
              }))
            };
          }) || [])
        ];
      }

      set({ 
        recipes, 
        isLoading: false 
      });
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'レシピの取得中に予期しないエラーが発生しました';
      
      set({ 
        error: errorMessage, 
        isLoading: false,
        recipes: []
      });
    }
  },

  fetchRecipesByIngredient: async (ingredientId: number, familyId: number = 1) => {
    set({ isLoadingIngredientRecipes: true, error: null });
    
    try {
      const params = new URLSearchParams({
        ingredient_id: ingredientId.toString(),
        family_id: familyId.toString(),
      });
      
      const response = await fetch(`/api/recipes/by-ingredient?${params}`);
      
      if (!response.ok) {
        throw new Error(`食材別レシピの取得に失敗しました: ${response.statusText}`);
      }
      
      const apiResponse: ApiResponse<IngredientRecipesResponse> = await response.json();
      
      if (!apiResponse.success) {
        throw new Error(apiResponse.error || 'APIエラーが発生しました');
      }

      const data = apiResponse.data;
      if (!data) {
        throw new Error('レシピデータが見つかりません');
      }

      set({ 
        ingredientRecipes: data.recipes,
        targetIngredient: data.targetIngredient,
        isLoadingIngredientRecipes: false 
      });
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : '食材別レシピの取得中に予期しないエラーが発生しました';
      
      set({ 
        error: errorMessage, 
        isLoadingIngredientRecipes: false,
        ingredientRecipes: [],
        targetIngredient: null
      });
    }
  },

  clearError: () => set({ error: null }),
}));