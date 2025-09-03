import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const familyId = searchParams.get('family_id');

    if (!familyId) {
      return NextResponse.json(
        { success: false, error: 'family_id is required' },
        { status: 400 }
      );
    }

    // 期限切れ食材（7日以内）を取得
    const expiringItems = await runQuery(`
      SELECT 
        i.id,
        i.food_item_id,
        i.quantity,
        i.unit,
        i.expiry_date,
        f.name as food_name,
        f.category
      FROM inventory i
      INNER JOIN food_items f ON i.food_item_id = f.id
      WHERE i.family_id = ? 
        AND i.expiry_date <= date('now', '+7 days')
        AND i.quantity > 0
      ORDER BY i.expiry_date ASC
    `, [familyId]);

    if (!expiringItems || expiringItems.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        message: '期限切れ食材がありません'
      });
    }

    // 期限切れ食材のIDリスト
    const expiringFoodIds = expiringItems.map(item => item.food_item_id);

    // 期限切れ食材を使用するレシピを取得
    const recipes = await runQuery(`
      SELECT DISTINCT
        r.id,
        r.name,
        r.description,
        r.cooking_time_minutes,
        r.difficulty_level,
        r.serves,
        r.image_url,
        COUNT(ri.food_item_id) as total_ingredients,
        SUM(CASE WHEN i.id IS NOT NULL THEN 1 ELSE 0 END) as available_ingredients,
        SUM(CASE WHEN i.id IS NOT NULL THEN 1 ELSE 0 END) * 100.0 / COUNT(ri.food_item_id) as match_percentage
      FROM recipes r
      INNER JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      LEFT JOIN inventory i ON ri.food_item_id = i.food_item_id 
        AND i.family_id = ? 
        AND i.quantity >= ri.quantity
      WHERE ri.food_item_id IN (${expiringFoodIds.map(() => '?').join(',')})
      GROUP BY r.id, r.name, r.description, r.cooking_time_minutes, r.difficulty_level, r.serves, r.image_url
      HAVING available_ingredients > 0
      ORDER BY 
        CASE 
          WHEN match_percentage = 100 THEN 1
          WHEN match_percentage >= 80 THEN 2
          ELSE 3
        END,
        match_percentage DESC,
        r.cooking_time_minutes ASC
    `, [familyId, ...expiringFoodIds]);

    // レシピの詳細情報（材料と在庫状況）を取得
    const recipesWithDetails = await Promise.all(
      recipes.map(async (recipe) => {
        const ingredients = await runQuery(`
          SELECT 
            ri.quantity as required_quantity,
            ri.unit as required_unit,
            f.name as food_name,
            f.category,
            i.quantity as available_quantity,
            i.unit as available_unit,
            i.expiry_date,
            CASE 
              WHEN i.id IS NOT NULL AND i.quantity >= ri.quantity THEN 'available'
              WHEN i.id IS NOT NULL AND i.quantity < ri.quantity THEN 'insufficient'
              ELSE 'missing'
            END as status
          FROM recipe_ingredients ri
          INNER JOIN food_items f ON ri.food_item_id = f.id
          LEFT JOIN inventory i ON ri.food_item_id = i.food_item_id 
            AND i.family_id = ?
          WHERE ri.recipe_id = ?
        `, [familyId, recipe.id]);

        return {
          ...recipe,
          ingredients,
          canMake: recipe.match_percentage === 100,
          canMakePartially: recipe.match_percentage >= 80 && recipe.match_percentage < 100,
          urgency: expiringItems.some(item => 
            ingredients.some(ing => 
              ing.food_name === item.food_name && 
              ing.status === 'available'
            )
          ) ? 'high' : 'medium'
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: recipesWithDetails,
      expiringItems: expiringItems.length
    });

  } catch (error) {
    console.error('❌ 期限切れ食材レシピ取得エラー:', error);
    return NextResponse.json(
      { success: false, error: 'レシピの取得に失敗しました' },
      { status: 500 }
    );
  }
}