import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runInsert, runUpdate } from '@/lib/database';

// 調理API: 在庫を消費し、履歴を保存する
// POST /api/cook
// body: { family_id: number, recipe_id: number, servings: number }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { family_id, recipe_id, servings } = body || {};

    if (!family_id || !recipe_id || !servings || servings <= 0) {
      return NextResponse.json({ success: false, error: 'family_id, recipe_id, servings は必須です' }, { status: 400 });
    }

    // レシピの材料取得
    const ingredients = await runQuery<any>(
      `SELECT ri.food_item_id, ri.quantity, ri.unit, f.name as food_name
       FROM recipe_ingredients ri
       INNER JOIN food_items f ON f.id = ri.food_item_id
       WHERE ri.recipe_id = ?`,
      [recipe_id]
    );

    // 必要量（人数倍率）
    const scaled = ingredients.map((ing) => ({
      ...ing,
      required_quantity: ing.quantity * servings,
    }));

    // 在庫取得（期限が近いものから消費）
    const inventory = await runQuery<any>(
      `SELECT id, food_item_id, quantity, unit, expiry_date
       FROM inventory
       WHERE family_id = ? AND quantity > 0
       ORDER BY expiry_date ASC`,
      [family_id]
    );

    const inventoryByFood = new Map<number, any[]>(
      inventory.reduce((acc: [number, any[]][], row: any) => {
        const list = (acc.find(([k]) => k === row.food_item_id)?.[1]) || [];
        list.push(row);
        if (!acc.find(([k]) => k === row.food_item_id)) acc.push([row.food_item_id, list]);
        return acc;
      }, [])
    );

    const consumptionLog: any[] = [];

    for (const ing of scaled) {
      let remainingRequired = ing.required_quantity;
      const stocks = inventoryByFood.get(ing.food_item_id) || [];
      const inventoryChanges: any[] = [];

      for (const stock of stocks) {
        if (remainingRequired <= 0) break;
        const consume = Math.min(stock.quantity, remainingRequired);
        remainingRequired -= consume;
        stock.quantity -= consume;

        // 在庫更新
        await runUpdate(`UPDATE inventory SET quantity = ? WHERE id = ?`, [stock.quantity, stock.id]);
        inventoryChanges.push({ inventory_id: stock.id, consumed: consume, remained: stock.quantity });
      }

      consumptionLog.push({
        food_item_id: ing.food_item_id,
        food_name: ing.food_name,
        quantity: ing.required_quantity,
        unit: ing.unit,
        inventory_changes: inventoryChanges,
        shortage: Math.max(0, remainingRequired)
      });
    }

    // 履歴保存
    const historyId = await runInsert(
      `INSERT INTO cooking_history (family_id, recipe_id, servings, consumed_items)
       VALUES (?, ?, ?, ?)`,
      [family_id, recipe_id, servings, JSON.stringify(consumptionLog)]
    );

    // 不足があるかチェック
    const shortages = consumptionLog.filter((c) => c.shortage && c.shortage > 0);

    return NextResponse.json({
      success: true,
      data: {
        history_id: historyId,
        consumption: consumptionLog,
        shortages
      }
    });
  } catch (error) {
    console.error('❌ 調理APIエラー:', error);
    return NextResponse.json({ success: false, error: '調理に失敗しました' }, { status: 500 });
  }
}



