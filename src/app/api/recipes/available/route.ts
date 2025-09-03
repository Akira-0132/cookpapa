import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';

// レシピのキャッシュ（簡易版）
const recipeCache = new Map<string, any>();
const RECIPE_CACHE_TTL = 10 * 60 * 1000; // 10分

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const familyId = searchParams.get('family_id') || '1';

    // キャッシュチェック
    const cacheKey = `available_recipes_${familyId}`;
    const cachedResult = recipeCache.get(cacheKey);
    if (cachedResult && Date.now() - cachedResult.timestamp < RECIPE_CACHE_TTL) {
      return NextResponse.json({
        success: true,
        data: cachedResult.data,
        cached: true,
        timestamp: cachedResult.timestamp
      });
    }

    const startTime = Date.now();

    // 1. 在庫情報を取得 (SQL query)
    const inventoryItems = await runQuery(`
      SELECT 
        i.food_item_id,
        i.quantity,
        i.unit,
        i.expiry_date,
        f.id as food_id,
        f.name as food_name,
        f.category as food_category,
        f.default_expiry_days
      FROM inventory i
      INNER JOIN food_items f ON i.food_item_id = f.id
      WHERE i.family_id = ?
    `, [parseInt(familyId)]);

    // 2. レシピとその材料を取得 (SQL query)
    const recipeQuery = `
      SELECT 
        r.id,
        r.name,
        r.description,
        r.cooking_time_minutes,
        r.difficulty_level,
        r.serves,
        r.image_url,
        ri.quantity as ingredients,
        ri.unit as ingredient_unit,
        ri.food_item_id,
        f.name as food_item_name,
        f.category as food_item_category
      FROM recipes r
      INNER JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      INNER JOIN food_items f ON ri.food_item_id = f.id
    `;
    
    let allRecipes: any[];
    try {
      allRecipes = await runQuery(recipeQuery);
    } catch (error) {
      console.error('❌ レシピクエリ実行エラー:', error);
      throw error;
    }

    // 3. レシピごとに材料の充足率を計算
    const recipeAvailability = new Map();
    
    allRecipes.forEach((recipe: any, index: number) => {
      
      if (!recipeAvailability.has(recipe.id)) {
        recipeAvailability.set(recipe.id, {
          id: recipe.id,
          name: recipe.name,
          description: recipe.description,
          cooking_time: recipe.cooking_time_minutes,
          difficulty: recipe.difficulty_level,
          servings: recipe.serves,
          image_url: recipe.image_url,
          category: '一般',
          ingredients: [],
          available_ingredients: 0,
          total_ingredients: 0,
          availability_rate: 0,
          missing_ingredients: []
        });
      }

      const recipeData = recipeAvailability.get(recipe.id);
      const inventoryItem = inventoryItems.find((inv: any) => inv.food_item_id === recipe.food_item_id);
      
      if (inventoryItem) {
        // 在庫がある場合
        recipeData.ingredients.push({
          name: recipe.food_item_name,
          required: recipe.ingredients,
          required_unit: recipe.ingredient_unit,
          available: inventoryItem.quantity,
          available_unit: inventoryItem.unit,
          in_stock: true
        });
        recipeData.available_ingredients++;
      } else {
        // 在庫がない場合
        recipeData.ingredients.push({
          name: recipe.food_item_name,
          required: recipe.ingredients,
          required_unit: recipe.ingredient_unit,
          available: 0,
          available_unit: recipe.ingredient_unit,
          in_stock: false
        });
        recipeData.missing_ingredients.push(recipe.food_item_name);
      }
      
      recipeData.total_ingredients++;
    });

    // 4. 充足率を計算してソート
    const availableRecipes = Array.from(recipeAvailability.values())
      .map(recipe => ({
        ...recipe,
        availability_rate: Math.round((recipe.available_ingredients / recipe.total_ingredients) * 100)
      }))
      .sort((a, b) => {
        // 充足率の高い順、その後は調理時間の短い順
        if (b.availability_rate !== a.availability_rate) {
          return b.availability_rate - a.availability_rate;
        }
        return a.cooking_time - b.cooking_time;
      });

    const processingTime = Date.now() - startTime;

    // 結果をキャッシュに保存
    recipeCache.set(cacheKey, {
      data: availableRecipes,
      timestamp: Date.now()
    });

    // キャッシュのクリーンアップ
    const now = Date.now();
    for (const [key, value] of recipeCache.entries()) {
      if (now - value.timestamp > RECIPE_CACHE_TTL) {
        recipeCache.delete(key);
      }
    }

    return NextResponse.json({
      success: true,
      data: availableRecipes,
      cached: false,
      processingTime,
      totalRecipes: availableRecipes.length,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('❌ 利用可能レシピ取得エラー:', error);
    console.error('❌ エラーの詳細:', {
      message: error instanceof Error ? error.message : '不明なエラー',
      stack: error instanceof Error ? error.stack : 'スタックトレースなし',
      name: error instanceof Error ? error.name : 'エラー名なし'
    });
    return NextResponse.json(
      { 
      success: false,
        error: 'レシピの取得に失敗しました',
        details: error instanceof Error ? error.message : '不明なエラー'
      },
      { status: 500 }
    );
  }
}