import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';
import { seedDatabase } from '@/lib/seed-database';
import { Recipe, RecipeIngredient, RecipeSearchFilters, ApiResponse, PaginatedResponse, RecipeWithMatchScore } from '@/types';

// レシピ一覧取得 (GET)
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // データベース初期化（初回実行時）
    await seedDatabase();
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const difficulty = searchParams.get('difficulty');
    const maxCookingTime = searchParams.get('max_cooking_time');
    const minServes = searchParams.get('min_serves');
    const maxServes = searchParams.get('max_serves');
    const tags = searchParams.get('tags')?.split(',').filter(Boolean);
    const familyId = searchParams.get('family_id'); // 利用可能な食材による絞り込み用
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;
    
    // 基本的なレシピ検索クエリ
    let sql = `
      SELECT 
        r.*,
        GROUP_CONCAT(
          ri.food_item_id || ':' || ri.quantity || ':' || ri.unit || ':' || COALESCE(ri.notes, '') || ':' || f.name,
          '|'
        ) as ingredients_data
      FROM recipes r
      LEFT JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      LEFT JOIN food_items f ON ri.food_item_id = f.id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (search) {
      sql += ' AND (r.name LIKE ? OR r.description LIKE ? OR r.tags LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }
    
    if (difficulty) {
      sql += ' AND r.difficulty_level = ?';
      params.push(difficulty);
    }
    
    if (maxCookingTime) {
      sql += ' AND r.cooking_time_minutes <= ?';
      params.push(parseInt(maxCookingTime));
    }
    
    if (minServes) {
      sql += ' AND r.serves >= ?';
      params.push(parseInt(minServes));
    }
    
    if (maxServes) {
      sql += ' AND r.serves <= ?';
      params.push(parseInt(maxServes));
    }
    
    if (tags && tags.length > 0) {
      const tagConditions = tags.map(() => 'r.tags LIKE ?').join(' AND ');
      sql += ` AND (${tagConditions})`;
      tags.forEach(tag => params.push(`%"${tag}"%`));
    }
    
    sql += ' GROUP BY r.id ORDER BY r.name';
    
    // 総件数を取得
    const countSql = `
      SELECT COUNT(DISTINCT r.id) as total
      FROM recipes r
      LEFT JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      LEFT JOIN food_items f ON ri.food_item_id = f.id
      WHERE 1=1
      ${search ? 'AND (r.name LIKE ? OR r.description LIKE ? OR r.tags LIKE ?)' : ''}
      ${difficulty ? 'AND r.difficulty_level = ?' : ''}
      ${maxCookingTime ? 'AND r.cooking_time_minutes <= ?' : ''}
      ${minServes ? 'AND r.serves >= ?' : ''}
      ${maxServes ? 'AND r.serves <= ?' : ''}
      ${tags && tags.length > 0 ? `AND (${tags.map(() => 'r.tags LIKE ?').join(' AND ')})` : ''}
    `;
    
    const totalResult = await runQuery<{ total: number }>(countSql, params);
    const total = totalResult[0].total;
    
    // ページネーション付きでデータを取得
    sql += ' LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const rows = await runQuery(sql, params);
    
    // 利用可能な食材を取得（family_idが指定された場合）
    let availableIngredients: number[] = [];
    if (familyId) {
      const availableIngredientsResult = await runQuery(
        'SELECT DISTINCT food_item_id FROM inventory WHERE family_id = ? AND quantity > 0',
        [parseInt(familyId)]
      );
      availableIngredients = availableIngredientsResult.map((row: any) => row.food_item_id);
    }
    
    // データを整形
    const recipes: RecipeWithMatchScore[] = rows.map((row: any) => {
      const ingredients: RecipeIngredient[] = [];
      
      if (row.ingredients_data) {
        const ingredientParts = row.ingredients_data.split('|');
        ingredientParts.forEach((part: string) => {
          const [food_item_id, quantity, unit, notes, name] = part.split(':');
          if (food_item_id && quantity && unit) {
            ingredients.push({
              id: 0, // recipe_ingredients.idは必要ないため0
              recipe_id: row.id,
              food_item_id: parseInt(food_item_id),
              quantity: parseFloat(quantity),
              unit,
              notes: notes || undefined,
              food_item: {
                id: parseInt(food_item_id),
                name: name || '',
                category: 'その他', // 詳細情報は必要に応じて別途取得
                default_expiry_days: 7,
                recognition_keywords: [],
                created_at: '',
                updated_at: ''
              }
            });
          }
        });
      }
      
      // マッチスコアを計算（利用可能な食材との一致度）
      let matchScore = 0;
      const availableIngredientsInRecipe: number[] = [];
      const missingIngredients: RecipeIngredient[] = [];
      
      if (familyId && ingredients.length > 0) {
        ingredients.forEach(ingredient => {
          if (availableIngredients.includes(ingredient.food_item_id)) {
            availableIngredientsInRecipe.push(ingredient.food_item_id);
          } else {
            missingIngredients.push(ingredient);
          }
        });
        matchScore = availableIngredientsInRecipe.length / ingredients.length;
      }
      
      return {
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
        ingredients,
        match_score: matchScore,
        available_ingredients: availableIngredientsInRecipe,
        missing_ingredients: missingIngredients
      };
    });
    
    // マッチスコア順でソート（family_idが指定された場合）
    if (familyId) {
      recipes.sort((a, b) => b.match_score - a.match_score);
    }
    
    const totalPages = Math.ceil(total / limit);
    
    const response: PaginatedResponse<RecipeWithMatchScore> = {
      success: true,
      data: recipes,
      meta: {
        page,
        limit,
        total,
        totalPages
      },
      message: `${recipes.length}件のレシピを取得しました`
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