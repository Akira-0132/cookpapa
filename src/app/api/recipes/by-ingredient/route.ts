import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';
import { seedDatabase } from '@/lib/seed-database';
import { 
  Recipe, 
  RecipeIngredient, 
  ApiResponse, 
  RecipeWithMatch,
  IngredientRecipesResponse,
  FoodItem 
} from '@/types';

/**
 * 特定食材を使うレシピを取得するAPI
 * GET /api/recipes/by-ingredient?ingredient_id=123&family_id=456
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // データベース初期化
    await seedDatabase();
    
    const { searchParams } = new URL(request.url);
    const ingredientId = searchParams.get('ingredient_id');
    const familyId = searchParams.get('family_id');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    
    if (!ingredientId) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'ingredient_idパラメータが必要です'
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 指定された食材の情報を取得
    const targetIngredientQuery = `
      SELECT 
        f.id,
        f.name,
        f.category,
        COALESCE(i.total_quantity, 0) as available_quantity,
        COALESCE(i.unit, 'g') as unit,
        COALESCE(i.expires_in_days, 999) as expires_in_days
      FROM food_items f
      LEFT JOIN (
        SELECT 
          food_item_id,
          SUM(quantity) as total_quantity,
          unit,
          MIN(julianday(expiry_date) - julianday('now')) as expires_in_days
        FROM inventory 
        WHERE ${familyId ? 'family_id = ? AND' : ''} quantity > 0
        GROUP BY food_item_id, unit
      ) i ON f.id = i.food_item_id
      WHERE f.id = ?
    `;
    
    const targetIngredientParams = familyId ? [parseInt(familyId), parseInt(ingredientId)] : [parseInt(ingredientId)];
    const targetIngredientResult = await runQuery(targetIngredientQuery, targetIngredientParams);
    
    if (targetIngredientResult.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定された食材が見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }

    const targetIngredient = targetIngredientResult[0];

    // 指定食材を使うレシピを検索
    const recipesQuery = `
      SELECT 
        r.id,
        r.name,
        r.description,
        r.cooking_time_minutes,
        r.difficulty_level,
        r.serves,
        r.instructions,
        r.image_url,
        r.tags,
        r.created_at,
        r.updated_at
      FROM recipes r
      INNER JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      WHERE ri.food_item_id = ?
      ORDER BY r.name
      LIMIT ?
    `;
    
    const recipesResult = await runQuery(recipesQuery, [parseInt(ingredientId), limit]);

    if (recipesResult.length === 0) {
      const responseData: IngredientRecipesResponse = {
        targetIngredient: {
          id: targetIngredient.id,
          name: targetIngredient.name,
          category: targetIngredient.category,
          available_quantity: targetIngredient.available_quantity,
          unit: targetIngredient.unit,
          expires_in_days: targetIngredient.expires_in_days
        },
        recipes: [],
        canMakeCount: 0,
        totalCount: 0
      };

      const response: ApiResponse<IngredientRecipesResponse> = {
        success: true,
        data: responseData,
        message: `${targetIngredient.name}を使うレシピが見つかりません`
      };
      return NextResponse.json(response);
    }

    // レシピIDのリストを取得
    const recipeIds = recipesResult.map((recipe: any) => recipe.id);

    // 各レシピの全食材情報を取得
    const ingredientsQuery = `
      SELECT 
        ri.recipe_id,
        ri.food_item_id,
        ri.quantity as needed_quantity,
        ri.unit as needed_unit,
        ri.notes,
        f.name as ingredient_name,
        f.category as ingredient_category
      FROM recipe_ingredients ri
      INNER JOIN food_items f ON ri.food_item_id = f.id
      WHERE ri.recipe_id IN (${recipeIds.map(() => '?').join(',')})
      ORDER BY ri.recipe_id, f.name
    `;
    
    const ingredientsResult = await runQuery(ingredientsQuery, recipeIds);

    // family_idが指定されている場合、在庫情報を取得
    let inventoryMap = new Map();
    if (familyId) {
      const inventoryQuery = `
        SELECT 
          food_item_id,
          SUM(quantity) as total_quantity,
          unit,
          MIN(julianday(expiry_date) - julianday('now')) as expires_in_days
        FROM inventory 
        WHERE family_id = ? AND quantity > 0
        GROUP BY food_item_id, unit
      `;
      
      const inventoryResult = await runQuery(inventoryQuery, [parseInt(familyId)]);
      inventoryResult.forEach((item: any) => {
        inventoryMap.set(item.food_item_id, {
          quantity: item.total_quantity,
          unit: item.unit,
          expires_in_days: item.expires_in_days
        });
      });
    }

    // レシピ別に食材をグループ化
    const recipeIngredientsMap = new Map();
    ingredientsResult.forEach((ingredient: any) => {
      if (!recipeIngredientsMap.has(ingredient.recipe_id)) {
        recipeIngredientsMap.set(ingredient.recipe_id, []);
      }
      recipeIngredientsMap.get(ingredient.recipe_id).push(ingredient);
    });

    // 各レシピのマッチング情報を計算
    const recipesWithMatch: RecipeWithMatch[] = recipesResult.map((recipe: any) => {
      const recipeIngredients = recipeIngredientsMap.get(recipe.id) || [];
      
      let availableCount = 0;
      let missingIngredients: { name: string; needed: number; available: number; unit: string }[] = [];
      let targetIngredientInfo = {
        food_item_id: parseInt(ingredientId),
        name: targetIngredient.name,
        quantity_needed: 0,
        quantity_available: targetIngredient.available_quantity,
        unit: targetIngredient.unit,
        expires_in_days: targetIngredient.expires_in_days
      };

      // 各食材のマッチング状況をチェック
      recipeIngredients.forEach((ingredient: any) => {
        const available = inventoryMap.get(ingredient.food_item_id);
        
        // ターゲット食材の必要量を記録
        if (ingredient.food_item_id === parseInt(ingredientId)) {
          targetIngredientInfo.quantity_needed = ingredient.needed_quantity;
          targetIngredientInfo.unit = ingredient.needed_unit;
        }
        
        if (available) {
          // 在庫がある場合
          if (available.unit === ingredient.needed_unit && available.quantity >= ingredient.needed_quantity) {
            availableCount++;
          } else {
            // 数量不足または単位が異なる
            missingIngredients.push({
              name: ingredient.ingredient_name,
              needed: ingredient.needed_quantity,
              available: available.quantity,
              unit: `必要:${ingredient.needed_unit}, 在庫:${available.unit}`
            });
          }
        } else {
          // 在庫がない
          missingIngredients.push({
            name: ingredient.ingredient_name,
            needed: ingredient.needed_quantity,
            available: 0,
            unit: ingredient.needed_unit
          });
        }
      });

      const totalIngredients = recipeIngredients.length;
      const canMake = familyId ? missingIngredients.length === 0 : false;
      const matchPercentage = totalIngredients > 0 ? availableCount / totalIngredients : 0;

      // レシピの食材リストを構築
      const ingredients: RecipeIngredient[] = recipeIngredients.map((ing: any) => ({
        id: 0,
        recipe_id: ing.recipe_id,
        food_item_id: ing.food_item_id,
        quantity: ing.needed_quantity,
        unit: ing.needed_unit,
        notes: ing.notes,
        food_item: {
          id: ing.food_item_id,
          name: ing.ingredient_name,
          category: ing.ingredient_category,
          default_expiry_days: 7,
          recognition_keywords: [],
          created_at: '',
          updated_at: ''
        }
      }));

      return {
        id: recipe.id,
        name: recipe.name,
        description: recipe.description,
        cooking_time_minutes: recipe.cooking_time_minutes,
        difficulty_level: recipe.difficulty_level,
        serves: recipe.serves,
        instructions: JSON.parse(recipe.instructions || '[]'),
        image_url: recipe.image_url,
        tags: JSON.parse(recipe.tags || '[]'),
        created_at: recipe.created_at,
        updated_at: recipe.updated_at,
        ingredients,
        match_info: {
          canMake,
          match_percentage: matchPercentage,
          available_ingredients_count: availableCount,
          missing_ingredients_count: missingIngredients.length,
          target_ingredient_info: targetIngredientInfo,
          missing_ingredients: missingIngredients
        }
      };
    });

    // 作れるレシピ数をカウント
    const canMakeCount = recipesWithMatch.filter(recipe => recipe.match_info.canMake).length;

    // レシピを優先度順でソート（作れるもの → マッチ率が高いもの → 期限切れ近い順）
    recipesWithMatch.sort((a, b) => {
      // 1. 完全に作れるもの優先
      if (a.match_info.canMake !== b.match_info.canMake) {
        return b.match_info.canMake ? 1 : -1;
      }
      
      // 2. マッチ率順
      if (a.match_info.match_percentage !== b.match_info.match_percentage) {
        return b.match_info.match_percentage - a.match_info.match_percentage;
      }
      
      // 3. ターゲット食材の期限切れまでの日数順（近い方が優先）
      return a.match_info.target_ingredient_info.expires_in_days - b.match_info.target_ingredient_info.expires_in_days;
    });

    const responseData: IngredientRecipesResponse = {
      targetIngredient: {
        id: targetIngredient.id,
        name: targetIngredient.name,
        category: targetIngredient.category,
        available_quantity: targetIngredient.available_quantity,
        unit: targetIngredient.unit,
        expires_in_days: targetIngredient.expires_in_days
      },
      recipes: recipesWithMatch,
      canMakeCount,
      totalCount: recipesWithMatch.length
    };

    const response: ApiResponse<IngredientRecipesResponse> = {
      success: true,
      data: responseData,
      message: `${targetIngredient.name}を使うレシピを${recipesWithMatch.length}件取得しました（完全に作れるもの: ${canMakeCount}件）`
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('特定食材レシピ取得エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '特定食材を使うレシピの取得に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}