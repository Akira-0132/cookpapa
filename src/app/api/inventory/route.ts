import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runInsert } from '@/lib/database';
import { seedDatabase } from '@/lib/seed-database';
import { InventoryItem, CreateInventoryItemRequest, ApiResponse, InventoryItemWithStatus } from '@/types';

// 在庫一覧取得 (GET)
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // データベース初期化（初回実行時）
    await seedDatabase();
    
    const { searchParams } = new URL(request.url);
    const familyId = searchParams.get('family_id');
    const category = searchParams.get('category');
    const expiring = searchParams.get('expiring'); // 'true'で期限切れ近い商品のみ
    
    let sql = `
      SELECT 
        i.*,
        f.name as food_name,
        f.category as food_category,
        f.default_expiry_days,
        f.recognition_keywords,
        f.nutritional_info,
        CASE 
          WHEN DATE(i.expiry_date) < DATE('now') THEN 1 
          ELSE 0 
        END as is_expired,
        CAST(julianday(i.expiry_date) - julianday('now') AS INTEGER) as expires_in_days
      FROM inventory i
      INNER JOIN food_items f ON i.food_item_id = f.id
      WHERE 1=1
    `;
    
    const params: any[] = [];
    
    if (familyId) {
      sql += ' AND i.family_id = ?';
      params.push(parseInt(familyId));
    }
    
    if (category) {
      sql += ' AND f.category = ?';
      params.push(category);
    }
    
    if (expiring === 'true') {
      sql += ' AND julianday(i.expiry_date) - julianday(\'now\') <= 3';
    }
    
    sql += ' ORDER BY i.expiry_date ASC';
    
    const rows = await runQuery(sql, params);
    
    // データを整形
    const inventory: InventoryItemWithStatus[] = rows.map((row: any) => ({
      id: row.id,
      family_id: row.family_id,
      food_item_id: row.food_item_id,
      quantity: row.quantity,
      unit: row.unit,
      expiry_date: row.expiry_date,
      purchase_date: row.purchase_date,
      location: row.location,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
      expires_in_days: row.expires_in_days,
      is_expired: row.is_expired === 1,
      is_expiring_soon: row.expires_in_days <= 3 && row.expires_in_days >= 0,
      food_item: {
        id: row.food_item_id,
        name: row.food_name,
        category: row.food_category,
        default_expiry_days: row.default_expiry_days,
        recognition_keywords: JSON.parse(row.recognition_keywords || '[]'),
        nutritional_info: JSON.parse(row.nutritional_info || 'null'),
        created_at: '', // APIレスポンスでは必要ないため空文字
        updated_at: ''
      }
    }));
    
    const response: ApiResponse<InventoryItemWithStatus[]> = {
      success: true,
      data: inventory,
      message: `${inventory.length}件の在庫を取得しました`
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('在庫取得エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '在庫の取得に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}

// 在庫追加 (POST)
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: CreateInventoryItemRequest = await request.json();
    
    // バリデーション
    if (!body.family_id || !body.food_item_id || !body.quantity || !body.unit || !body.expiry_date) {
      const response: ApiResponse<null> = {
        success: false,
        error: '必須フィールドが不足しています'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    if (body.quantity <= 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '数量は0より大きい値を入力してください'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    // 食材が存在するかチェック
    const foodItemExists = await runQuery(
      'SELECT id FROM food_items WHERE id = ?',
      [body.food_item_id]
    );
    
    if (foodItemExists.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定された食材が見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    // ファミリーが存在するかチェック
    const familyExists = await runQuery(
      'SELECT id FROM families WHERE id = ?',
      [body.family_id]
    );
    
    if (familyExists.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定されたファミリーが見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    // 在庫追加
    const inventoryId = await runInsert(
      `INSERT INTO inventory (family_id, food_item_id, quantity, unit, expiry_date, purchase_date, location, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        body.family_id,
        body.food_item_id,
        body.quantity,
        body.unit,
        body.expiry_date,
        body.purchase_date || null,
        body.location || null,
        body.notes || null
      ]
    );
    
    // 作成された在庫を取得
    const newInventory = await runQuery(`
      SELECT 
        i.*,
        f.name as food_name,
        f.category as food_category
      FROM inventory i
      INNER JOIN food_items f ON i.food_item_id = f.id
      WHERE i.id = ?
    `, [inventoryId]);
    
    const response: ApiResponse<any> = {
      success: true,
      data: newInventory[0],
      message: '在庫を追加しました'
    };
    
    return NextResponse.json(response, { status: 201 });
    
  } catch (error) {
    console.error('在庫追加エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '在庫の追加に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}