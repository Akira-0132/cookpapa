import { NextRequest, NextResponse } from 'next/server';
import { runQuery, runUpdate, runDelete } from '@/lib/database';
import { UpdateInventoryItemRequest, ApiResponse } from '@/types';

// 個別在庫取得 (GET)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const inventoryId = parseInt(id);
    
    if (isNaN(inventoryId)) {
      const response: ApiResponse<null> = {
        success: false,
        error: '無効な在庫IDです'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    const inventory = await runQuery(`
      SELECT 
        i.*,
        f.name as food_name,
        f.category as food_category,
        f.recognition_keywords,
        f.nutritional_info,
        CASE 
          WHEN DATE(i.expiry_date) < DATE('now') THEN 1 
          ELSE 0 
        END as is_expired,
        CAST(julianday(i.expiry_date) - julianday('now') AS INTEGER) as expires_in_days
      FROM inventory i
      INNER JOIN food_items f ON i.food_item_id = f.id
      WHERE i.id = ?
    `, [inventoryId]);
    
    if (inventory.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定された在庫が見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    const item = inventory[0];
    const inventoryWithStatus = {
      ...item,
      is_expired: item.is_expired === 1,
      is_expiring_soon: item.expires_in_days <= 3 && item.expires_in_days >= 0,
      food_item: {
        id: item.food_item_id,
        name: item.food_name,
        category: item.food_category,
        recognition_keywords: JSON.parse(item.recognition_keywords || '[]'),
        nutritional_info: JSON.parse(item.nutritional_info || 'null')
      }
    };
    
    const response: ApiResponse<any> = {
      success: true,
      data: inventoryWithStatus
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

// 在庫更新 (PUT)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const inventoryId = parseInt(id);
    
    if (isNaN(inventoryId)) {
      const response: ApiResponse<null> = {
        success: false,
        error: '無効な在庫IDです'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    const body: UpdateInventoryItemRequest = await request.json();
    
    // バリデーション
    if (body.quantity !== undefined && body.quantity <= 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '数量は0より大きい値を入力してください'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    // 在庫が存在するかチェック
    const existingInventory = await runQuery(
      'SELECT id FROM inventory WHERE id = ?',
      [inventoryId]
    );
    
    if (existingInventory.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定された在庫が見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    // 更新するフィールドを動的に構築
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    
    if (body.quantity !== undefined) {
      updateFields.push('quantity = ?');
      updateValues.push(body.quantity);
    }
    
    if (body.unit !== undefined) {
      updateFields.push('unit = ?');
      updateValues.push(body.unit);
    }
    
    if (body.expiry_date !== undefined) {
      updateFields.push('expiry_date = ?');
      updateValues.push(body.expiry_date);
    }
    
    if (body.purchase_date !== undefined) {
      updateFields.push('purchase_date = ?');
      updateValues.push(body.purchase_date);
    }
    
    if (body.location !== undefined) {
      updateFields.push('location = ?');
      updateValues.push(body.location);
    }
    
    if (body.notes !== undefined) {
      updateFields.push('notes = ?');
      updateValues.push(body.notes);
    }
    
    if (updateFields.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '更新するフィールドがありません'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    updateValues.push(inventoryId);
    
    // 在庫更新
    const changedRows = await runUpdate(
      `UPDATE inventory SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );
    
    if (changedRows === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '在庫の更新に失敗しました'
      };
      return NextResponse.json(response, { status: 500 });
    }
    
    // 更新された在庫を取得
    const updatedInventory = await runQuery(`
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
      data: updatedInventory[0],
      message: '在庫を更新しました'
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('在庫更新エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '在庫の更新に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}

// 在庫削除 (DELETE)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const inventoryId = parseInt(id);
    
    if (isNaN(inventoryId)) {
      const response: ApiResponse<null> = {
        success: false,
        error: '無効な在庫IDです'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    // 在庫が存在するかチェック
    const existingInventory = await runQuery(
      'SELECT id FROM inventory WHERE id = ?',
      [inventoryId]
    );
    
    if (existingInventory.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定された在庫が見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    // 在庫削除
    const deletedRows = await runDelete(
      'DELETE FROM inventory WHERE id = ?',
      [inventoryId]
    );
    
    if (deletedRows === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '在庫の削除に失敗しました'
      };
      return NextResponse.json(response, { status: 500 });
    }
    
    const response: ApiResponse<null> = {
      success: true,
      message: '在庫を削除しました'
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('在庫削除エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '在庫の削除に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}