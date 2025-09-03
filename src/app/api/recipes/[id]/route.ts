import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';
import { Recipe, RecipeIngredient, ApiResponse } from '@/types';

// 個別レシピ取得 (GET)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const recipeId = parseInt(id);
    
    if (isNaN(recipeId)) {
      const response: ApiResponse<null> = {
        success: false,
        error: '無効なレシピIDです'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    // レシピ基本情報を取得
    const recipeRows = await runQuery(
      'SELECT * FROM recipes WHERE id = ?',
      [recipeId]
    );
    
    if (recipeRows.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定されたレシピが見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    // レシピ食材を取得
    const ingredientRows = await runQuery(`
      SELECT 
        ri.*,
        f.name as food_name,
        f.category as food_category,
        f.recognition_keywords,
        f.nutritional_info
      FROM recipe_ingredients ri
      INNER JOIN food_items f ON ri.food_item_id = f.id
      WHERE ri.recipe_id = ?
      ORDER BY ri.id
    `, [recipeId]);
    
    const row = recipeRows[0];
    
    // 食材データを整形
    const ingredients: RecipeIngredient[] = ingredientRows.map((ingredientRow: any) => ({
      id: ingredientRow.id,
      recipe_id: ingredientRow.recipe_id,
      food_item_id: ingredientRow.food_item_id,
      quantity: ingredientRow.quantity,
      unit: ingredientRow.unit,
      notes: ingredientRow.notes,
      food_item: {
        id: ingredientRow.food_item_id,
        name: ingredientRow.food_name,
        category: ingredientRow.food_category,
        default_expiry_days: 7, // 詳細は必要に応じて別途取得
        recognition_keywords: JSON.parse(ingredientRow.recognition_keywords || '[]'),
        nutritional_info: JSON.parse(ingredientRow.nutritional_info || 'null'),
        created_at: '',
        updated_at: ''
      }
    }));
    
    const recipe: Recipe = {
      id: row.id,
      name: row.name,
      description: row.description,
      cooking_time_minutes: row.cooking_time_minutes,
      difficulty_level: row.difficulty_level,
      serves: row.serves,
      instructions: JSON.parse(row.instructions || '[]'),
      image_url: row.image_url,
      tags: JSON.parse(row.tags || '[]'),
      created_at: row.created_at,
      updated_at: row.updated_at,
      ingredients
    };
    
    const response: ApiResponse<Recipe> = {
      success: true,
      data: recipe
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('レシピ取得エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : 'レシピの取得に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}