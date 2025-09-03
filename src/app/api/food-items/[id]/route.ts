import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';
import { FoodItem, ApiResponse } from '@/types';

// 個別食材取得 (GET)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const foodItemId = parseInt(id);
    
    if (isNaN(foodItemId)) {
      const response: ApiResponse<null> = {
        success: false,
        error: '無効な食材IDです'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    const rows = await runQuery(
      'SELECT * FROM food_items WHERE id = ?',
      [foodItemId]
    );
    
    if (rows.length === 0) {
      const response: ApiResponse<null> = {
        success: false,
        error: '指定された食材が見つかりません'
      };
      return NextResponse.json(response, { status: 404 });
    }
    
    const row = rows[0];
    const foodItem: FoodItem = {
      id: row.id,
      name: row.name,
      category: row.category,
      default_expiry_days: row.default_expiry_days,
      recognition_keywords: JSON.parse(row.recognition_keywords || '[]'),
      nutritional_info: JSON.parse(row.nutritional_info || 'null'),
      created_at: row.created_at,
      updated_at: row.updated_at
    };
    
    const response: ApiResponse<FoodItem> = {
      success: true,
      data: foodItem
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('食材取得エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '食材の取得に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}