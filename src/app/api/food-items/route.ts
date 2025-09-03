import { NextRequest, NextResponse } from 'next/server';
import { runQuery } from '@/lib/database';
import { seedDatabase } from '@/lib/seed-database';
import { FoodItem, ApiResponse, PaginatedResponse } from '@/types';

// 食材マスタ一覧取得 (GET)
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // データベース初期化（初回実行時）
    await seedDatabase();
    
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100); // 最大100件まで
    const offset = (page - 1) * limit;
    
    // 検索条件を構築
    let sql = 'SELECT * FROM food_items WHERE 1=1';
    const params: any[] = [];
    
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    
    if (search) {
      sql += ' AND (name LIKE ? OR recognition_keywords LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }
    
    // 総件数を取得
    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const totalResult = await runQuery<{ total: number }>(countSql, params);
    const total = totalResult[0].total;
    
    // ページネーション付きでデータを取得
    sql += ' ORDER BY category, name LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const rows = await runQuery(sql, params);
    
    // データを整形
    const foodItems: FoodItem[] = rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      default_expiry_days: row.default_expiry_days,
      recognition_keywords: JSON.parse(row.recognition_keywords || '[]'),
      nutritional_info: JSON.parse(row.nutritional_info || 'null'),
      created_at: row.created_at,
      updated_at: row.updated_at
    }));
    
    const totalPages = Math.ceil(total / limit);
    
    const response: PaginatedResponse<FoodItem> = {
      success: true,
      data: foodItems,
      meta: {
        page,
        limit,
        total,
        totalPages
      },
      message: `${foodItems.length}件の食材を取得しました`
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

// 食材検索（認識キーワードベース）
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { keyword } = await request.json();
    
    if (!keyword || typeof keyword !== 'string') {
      const response: ApiResponse<null> = {
        success: false,
        error: '検索キーワードが必要です'
      };
      return NextResponse.json(response, { status: 400 });
    }
    
    // 認識キーワードでの検索
    const sql = `
      SELECT * FROM food_items 
      WHERE name LIKE ? 
         OR recognition_keywords LIKE ?
      ORDER BY 
        CASE 
          WHEN name = ? THEN 1
          WHEN name LIKE ? THEN 2
          ELSE 3
        END,
        name
    `;
    
    const searchTerm = `%${keyword}%`;
    const exactMatch = keyword;
    const startsWith = `${keyword}%`;
    
    const rows = await runQuery(sql, [searchTerm, searchTerm, exactMatch, startsWith]);
    
    const foodItems: FoodItem[] = rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      default_expiry_days: row.default_expiry_days,
      recognition_keywords: JSON.parse(row.recognition_keywords || '[]'),
      nutritional_info: JSON.parse(row.nutritional_info || 'null'),
      created_at: row.created_at,
      updated_at: row.updated_at
    }));
    
    const response: ApiResponse<FoodItem[]> = {
      success: true,
      data: foodItems,
      message: `キーワード「${keyword}」で${foodItems.length}件の食材が見つかりました`
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('食材検索エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : '食材の検索に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}