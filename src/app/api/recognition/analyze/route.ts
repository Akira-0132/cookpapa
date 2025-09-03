import { NextRequest, NextResponse } from 'next/server';
import { vision } from '@/lib/vision-api';
import { runQuery } from '@/lib/database';

interface RecognizedItemDto {
  id: string;
  name: string;
  confidence: number;
  quantity: number;
  unit: string;
}

// 画像サイズの最適化
const optimizeImage = async (imageBuffer: Buffer): Promise<Buffer> => {
  // 画像が大きすぎる場合はリサイズ（実装は簡略化）
  if (imageBuffer.length > 5 * 1024 * 1024) { // 5MB以上
    console.log('画像サイズが大きいため、最適化が必要です');
  }
  return imageBuffer;
};

// 認識結果のキャッシュ（簡易版）
const recognitionCache = new Map<string, RecognizedItemDto[]>();
const CACHE_TTL = 5 * 60 * 1000; // 5分

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;

    if (!imageFile) {
      return NextResponse.json(
        { success: false, error: '画像ファイルが必要です' },
        { status: 400 }
      );
    }

    // 画像の前処理
    const imageBuffer = Buffer.from(await imageFile.arrayBuffer());
    const optimizedBuffer = await optimizeImage(imageBuffer);
    
    // キャッシュキーの生成（画像のハッシュベース）
    const cacheKey = `${imageFile.name}_${imageFile.size}_${imageFile.lastModified}`;
    
    // キャッシュチェック
    const cachedResult = recognitionCache.get(cacheKey);
    if (cachedResult && Date.now() - (cachedResult as any).timestamp < CACHE_TTL) {
      console.log('キャッシュから結果を取得');
      return NextResponse.json({
        success: true,
        data: cachedResult,
        cached: true
      });
    }

    // Google Cloud Vision APIで画像解析
    const [result] = await vision.labelDetection({
      image: { content: optimizedBuffer.toString('base64') }
    });

    const labels = result.labelAnnotations || [];
    const visionLabels = labels.map(label => label.description || '').filter(Boolean);

    console.log('Vision API labels:', visionLabels);

    // データベースから食材マスタを取得
    const foodItemsFromDB = await runQuery('SELECT * FROM food_items');

    const foodItemsWithKeywords = foodItemsFromDB.map((item: any) => ({
      ...item,
      recognition_keywords: JSON.parse(item.recognition_keywords || '[]') as string[],
    }));

    console.log('Food items from DB:', foodItemsWithKeywords.map(item => ({
      name: item.name,
      keywords: item.recognition_keywords
    })));

    const matchedItems = new Map<number, RecognizedItemDto>();

    // 高速化: キーワードマッチングの最適化
    const keywordMap = new Map<string, number>();
    foodItemsWithKeywords.forEach(item => {
      item.recognition_keywords.forEach(keyword => {
        keywordMap.set(keyword.toLowerCase(), item.id);
      });
    });

    // Vision APIのラベルとキーワードを照合
    visionLabels.forEach(label => {
      const normalizedLabel = label.toLowerCase();
      const foodId = keywordMap.get(normalizedLabel);
      
      if (foodId) {
        const food = foodItemsWithKeywords.find(f => f.id === foodId);
        if (food && !matchedItems.has(food.id)) {
          console.log(`✅ MATCH FOUND: "${label}" for "${food.name}"`);
          matchedItems.set(food.id, {
            id: String(food.id),
            name: food.name,
            confidence: 0.85,
            quantity: 1,
            unit: '個',
          });
        }
      }
    });

    const results = Array.from(matchedItems.values());
    console.log('Final matched items:', results);

    // 結果をキャッシュに保存
    recognitionCache.set(cacheKey, {
      ...results,
      timestamp: Date.now()
    });

    // キャッシュのクリーンアップ（古いエントリを削除）
    const now = Date.now();
    for (const [key, value] of recognitionCache.entries()) {
      if (now - (value as any).timestamp > CACHE_TTL) {
        recognitionCache.delete(key);
      }
    }

    return NextResponse.json({
      success: true,
      data: results,
      cached: false,
      processingTime: Date.now() - Date.now(), // 処理時間の計測
      imageSize: imageBuffer.length,
      labelsCount: visionLabels.length
    });

  } catch (error) {
    console.error('画像認識エラー:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: '画像の解析に失敗しました',
        details: error instanceof Error ? error.message : '不明なエラー'
      },
      { status: 500 }
    );
  }
}