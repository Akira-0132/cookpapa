import { ImageAnnotatorClient } from '@google-cloud/vision';

let visionClient: ImageAnnotatorClient | null = null;

const getVisionClient = () => {
  if (!visionClient) {
    if (!process.env.GOOGLE_CREDENTIALS_JSON) {
      console.error('Google Cloudの認証情報が設定されていません。.env.localを確認してください。');
      throw new Error('Google Cloudの認証情報がありません。');
    }

    try {
      const credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
      visionClient = new ImageAnnotatorClient({ credentials });
      console.log('Google Vision Clientが正常に初期化されました。');
    } catch (error) {
      console.error('Google認証情報の解析に失敗しました:', error);
      throw new Error('Google認証情報のフォーマットが正しくありません。');
    }
  }
  return visionClient;
};

/**
 * 画像のバイトデータをGoogle Cloud Vision APIに送信し、ラベルを検出します。
 * @param imageBuffer - 解析する画像のバッファ
 * @returns 検出されたラベルの配列
 */
export const detectImageLabels = async (imageBuffer: Buffer): Promise<string[]> => {
  try {
    const client = getVisionClient();

    const request = {
      image: {
        content: imageBuffer,
      },
      features: [{ type: 'LABEL_DETECTION', maxResults: 15 }],
    };

    const [result] = await client.annotateImage(request);

    const labels = result.labelAnnotations;
    if (!labels) {
      return [];
    }

    // 検出されたラベルの名前だけを抽出して返す
    return labels
      .filter(label => label.description != null && label.score != null && label.score > 0.7)
      .map(label => label.description!);

  } catch (error) {
    console.error('Google Cloud Vision APIエラー:', error);
    // エラーを再スローして、呼び出し元で処理できるようにする
    throw new Error('Google Cloud Vision APIの呼び出しに失敗しました。');
  }
};
