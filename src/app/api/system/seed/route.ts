import { NextRequest, NextResponse } from 'next/server';
import { seedDatabase, checkDatabaseStatus } from '@/lib/seed-database';

// POST /api/system/seed - データベースのシーディングを実行
export async function POST(request: NextRequest) {
  try {
    await seedDatabase();
    
    const status = await checkDatabaseStatus();
    
    return NextResponse.json({
      success: true,
      message: 'データベースの初期化が完了しました',
      data: status
    });
    
  } catch (error) {
    console.error('シーディングエラー:', error);
    
    return NextResponse.json({
      success: false,
      message: 'データベースの初期化に失敗しました',
      error: error instanceof Error ? error.message : '不明なエラーが発生しました'
    }, {
      status: 500
    });
  }
}

// GET /api/system/seed - データベースの初期化状態を確認
export async function GET() {
  try {
    const status = await checkDatabaseStatus();
    
    return NextResponse.json({
      success: true,
      data: status,
      isSeeded: status.foodItems > 0 && status.recipes > 0
    });
    
  } catch (error) {
    console.error('データベース状態確認エラー:', error);
    
    return NextResponse.json({
      success: false,
      message: 'データベースの状態確認に失敗しました',
      error: error instanceof Error ? error.message : '不明なエラーが発生しました'
    }, {
      status: 500
    });
  }
}