import { NextRequest, NextResponse } from 'next/server';
import { runUpdate } from '@/lib/database';
import { ApiResponse } from '@/types';

interface Correction {
  original_name: string;
  corrected_name: string;
  original_quantity: number;
  corrected_quantity: number;
  original_unit: string;
  corrected_unit: string;
  was_removed: boolean;
}

interface ConfirmRequest {
  recognition_id: number;
  corrections: Correction[];
}

// 認識結果の確定と学習データ保存
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body: ConfirmRequest = await request.json();
    
    if (!body.recognition_id) {
      return NextResponse.json({
        success: false,
        error: '認識IDが必要です'
      } as ApiResponse<never>, { status: 400 });
    }

    // 認識履歴にユーザーの修正内容を保存
    await runUpdate(
      'UPDATE recognition_history SET user_corrections = ? WHERE id = ?',
      [JSON.stringify(body.corrections), body.recognition_id]
    );

    // 将来的には、この修正データを使って機械学習モデルを改善する
    // 現在はログ出力のみ
    console.log('認識結果が確定されました:', {
      recognition_id: body.recognition_id,
      corrections_count: body.corrections.length
    });

    return NextResponse.json({
      success: true,
      message: '認識結果を確定しました'
    } as ApiResponse<any>);

  } catch (error) {
    console.error('認識結果確定エラー:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : '認識結果の確定に失敗しました'
    } as ApiResponse<never>, { status: 500 });
  }
}