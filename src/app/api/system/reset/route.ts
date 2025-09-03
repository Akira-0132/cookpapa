import { NextRequest, NextResponse } from 'next/server';
import { resetDatabase } from '@/lib/database';
import { seedDatabase } from '@/lib/seed-database';

export async function POST(request: NextRequest) {
  try {
    console.log('データベースリセット要求を受信しました');
    
    // データベースをリセット（テーブル削除＋再作成）
    await resetDatabase();
    
    // 初期データを投入
    await seedDatabase();
    
    return NextResponse.json({
      success: true,
      message: 'データベースを正常にリセットし、初期データを投入しました',
    });
  } catch (error) {
    console.error('データベースリセットエラー:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'データベースリセットに失敗しました',
        details: error instanceof Error ? error.message : '不明なエラー',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    message: 'データベースリセットエンドポイントが利用可能です',
    usage: 'POST /api/system/reset でデータベースをリセットできます',
  });
}