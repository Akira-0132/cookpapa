import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';
import { seedDatabase } from '@/lib/seed-database';
import { Recipe, RecipeIngredient, ApiResponse, DifficultyLevel, RecipeSuggestion } from '@/types';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // データベース初期化（初回実行時）
    await seedDatabase();
    
    const { searchParams } = new URL(request.url);
    const familyId = searchParams.get('family_id');
    const maxCookingTime = searchParams.get('max_cooking_time');
    const category = searchParams.get('category');
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20);
    
    if (!familyId) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'family_idパラメータが必要です'
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 現在の在庫を取得（期限切れ近い順、数量 > 0 のもののみ）
    const inventory = await runQuery(`
      SELECT 
        i.food_item_id,
        SUM(i.quantity) as total_quantity,
        i.unit,
        f.name as food_name,
        f.category as food_category,
        MIN(julianday(i.expiry_date) - julianday('now')) as expires_in_days,
        CASE 
          WHEN julianday(i.expiry_date) - julianday('now') < 0 THEN 5
          WHEN julianday(i.expiry_date) - julianday('now') <= 1 THEN 4
          WHEN julianday(i.expiry_date) - julianday('now') <= 3 THEN 3
          WHEN julianday(i.expiry_date) - julianday('now') <= 7 THEN 2
          ELSE 1
        END as urgency_level
      FROM inventory i
      INNER JOIN food_items f ON i.food_item_id = f.id
      WHERE i.family_id = ? AND i.quantity > 0
      GROUP BY i.food_item_id, i.unit, f.name, f.category
    `, [parseInt(familyId)]);

    // 在庫を Map に変換
    const availableIngredients = new Map();
    inventory.forEach((item: any) => {
      availableIngredients.set(item.food_item_id, {
        quantity: item.total_quantity,
        unit: item.unit,
        name: item.food_name,
        category: item.food_category,
        expires_in_days: item.expires_in_days,
        urgency_level: item.urgency_level
      });
    });

    // レシピ検索のベースクエリ
    let recipeSql = `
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
        r.updated_at,
        ri.food_item_id,
        ri.quantity as needed_quantity,
        ri.unit as needed_unit,
        ri.notes as ingredient_notes,
        f.name as ingredient_name
      FROM recipes r
      INNER JOIN recipe_ingredients ri ON r.id = ri.recipe_id
      INNER JOIN food_items f ON ri.food_item_id = f.id
      WHERE 1=1
    `;

    const params: any[] = [];

    // 調理時間でフィルタ
    if (maxCookingTime) {
      recipeSql += ' AND r.cooking_time_minutes <= ?';
      params.push(parseInt(maxCookingTime));
    }

    // カテゴリでフィルタ（タグに含まれているかで判定）
    if (category) {
      recipeSql += ' AND r.tags LIKE ?';
      params.push(`%"${category}"%`);
    }

    recipeSql += ' ORDER BY r.id, ri.food_item_id';

    const recipesWithIngredients = await runQuery(recipeSql, params);

    // レシピごとにグループ化
    const recipesMap = new Map();
    recipesWithIngredients.forEach((row: any) => {
      if (!recipesMap.has(row.id)) {
        recipesMap.set(row.id, {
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
          ingredients: []
        });
      }
      
      const recipe = recipesMap.get(row.id);
      recipe.ingredients.push({
        id: 0,
        recipe_id: row.id,
        food_item_id: row.food_item_id,
        quantity: row.needed_quantity,
        unit: row.needed_unit,
        notes: row.ingredient_notes,
        food_item: {
          id: row.food_item_id,
          name: row.ingredient_name,
          category: 'その他',
          default_expiry_days: 7,
          recognition_keywords: [],
          created_at: '',
          updated_at: ''
        }
      });
    });

    const recipes = Array.from(recipesMap.values());

    // 各レシピの優先度スコアを計算
    const recipeSuggestions: RecipeSuggestion[] = recipes.map((recipe: Recipe) => {
      let matchedIngredients = 0;
      let totalIngredients = recipe.ingredients?.length || 0;
      let urgencyScore = 0;
      let reasons: string[] = [];

      // 材料のマッチング分析
      recipe.ingredients?.forEach((ingredient: RecipeIngredient) => {
        const available = availableIngredients.get(ingredient.food_item_id);
        if (available) {
          matchedIngredients++;
          urgencyScore += available.urgency_level;
          
          // 期限切れ近い材料をチェック
          if (available.expires_in_days < 0) {
            reasons.push(`${available.name}が期限切れです`);
          } else if (available.expires_in_days <= 1) {
            reasons.push(`${available.name}が明日期限切れです`);
          } else if (available.expires_in_days <= 3) {
            reasons.push(`${available.name}がまもなく期限切れです`);
          }
        }
      });

      const matchPercentage = totalIngredients > 0 ? matchedIngredients / totalIngredients : 0;
      
      // 優先度スコアの計算
      // - マッチ率が高いほど高スコア (0-100点)
      // - 期限切れ近い材料を使うほど高スコア (0-50点)
      // - 調理時間が短いほど高スコア (0-30点)
      // - 難易度が簡単なほど高スコア (0-20点)
      const matchScore = matchPercentage * 100;
      const urgencyBonus = Math.min(urgencyScore * 5, 50); // 上限50点
      const timeBonus = Math.max(30 - (recipe.cooking_time_minutes / 2), 0); // 60分で0点
      const difficultyBonus = recipe.difficulty_level === '簡単' ? 20 : recipe.difficulty_level === '普通' ? 10 : 0;
      
      const priorityScore = matchScore + urgencyBonus + timeBonus + difficultyBonus;

      // レコメンド理由を生成
      let mainReason = '';
      if (matchPercentage >= 1.0) {
        mainReason = '全ての材料が揃っています';
      } else if (matchPercentage >= 0.7) {
        mainReason = 'ほとんどの材料が揃っています';
      } else if (matchPercentage >= 0.5) {
        mainReason = '半数以上の材料が揃っています';
      } else {
        mainReason = '一部の材料が揃っています';
      }

      if (reasons.length > 0) {
        mainReason += `（${reasons[0]}）`;
      }

      return {
        ...recipe,
        priority_score: priorityScore,
        match_percentage: matchPercentage,
        expiry_urgency: urgencyScore,
        reason: mainReason
      };
    });

    // 優先度スコア順でソート（降順）
    const sortedSuggestions = recipeSuggestions
      .sort((a, b) => b.priority_score - a.priority_score)
      .slice(0, limit);

    const response: ApiResponse<RecipeSuggestion[]> = {
      success: true,
      data: sortedSuggestions,
      message: `${sortedSuggestions.length}件のおすすめレシピを取得しました`
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('レシピ提案取得エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : 'レシピ提案の取得に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}