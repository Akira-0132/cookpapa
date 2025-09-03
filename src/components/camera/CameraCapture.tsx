'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, X, RotateCcw, Zap, ZapOff } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageData: string, file: File) => void;
  onClose: () => void;
}

export default function CameraCapture({ onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [hasFlash, setHasFlash] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // カメラストリームの開始
  const startCamera = useCallback(async () => {
    try {
      setError(null);
      
      // 既存のストリームを停止
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          setIsStreaming(true);
        };
      }

      // フラッシュ機能の確認
      const videoTrack = stream.getVideoTracks()[0];
      const capabilities = videoTrack.getCapabilities();
      if ('torch' in capabilities) {
        setHasFlash(true);
      }

    } catch (err) {
      console.error('カメラエラー:', err);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setError('カメラの使用が許可されていません。ブラウザの設定でカメラへのアクセスを許可してください。');
        } else if (err.name === 'NotFoundError') {
          setError('カメラが見つかりません。デバイスにカメラが接続されているか確認してください。');
        } else if (err.name === 'NotReadableError') {
          setError('カメラが他のアプリで使用中です。他のアプリを閉じてから再試行してください。');
        } else if (err.name === 'OverconstrainedError') {
          setError('カメラの設定に問題があります。設定を確認してください。');
        } else if (err.name === 'SecurityError') {
          setError('セキュリティ上の理由でカメラにアクセスできません。HTTPS接続でアクセスしてください。');
        } else {
          setError('カメラの起動に失敗しました: ' + err.message);
        }
      }
    }
  }, [facingMode]);

  // フラッシュのオン/オフ
  const toggleFlash = useCallback(async () => {
    if (!streamRef.current || !hasFlash) return;
    
    try {
      const videoTrack = streamRef.current.getVideoTracks()[0];
      await videoTrack.applyConstraints({
        advanced: [{ torch: !flashEnabled } as any]
      });
      setFlashEnabled(!flashEnabled);
    } catch (err) {
      console.error('フラッシュエラー:', err);
    }
  }, [flashEnabled, hasFlash]);

  // 写真撮影
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isStreaming) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) return;

    // キャンバスのサイズをビデオに合わせる
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // ビデオフレームをキャンバスに描画
    context.drawImage(video, 0, 0);
    
    // 画像データを取得
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedImage(imageData);
  }, [isStreaming]);

  // 撮影した写真を使用
  const usePhoto = useCallback(() => {
    if (!capturedImage || !canvasRef.current) return;

    // Base64からBlobに変換してFileオブジェクトを作成
    const canvas = canvasRef.current;
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
        onCapture(capturedImage, file);
      }
    }, 'image/jpeg', 0.8);
  }, [capturedImage, onCapture]);

  // 再撮影
  const retakePhoto = useCallback(() => {
    setCapturedImage(null);
  }, []);

  // カメラの切り替え
  const switchCamera = useCallback(() => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  }, []);

  // コンポーネントマウント時にカメラ開始
  useEffect(() => {
    // クライアントサイドでのみカメラを開始
    if (typeof window !== 'undefined') {
      setIsInitialized(true);
      startCamera();
    }
    
    // クリーンアップ
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [startCamera]);

  // カメラの切り替え時に再起動
  useEffect(() => {
    if (isInitialized) {
      startCamera();
    }
  }, [facingMode, isInitialized, startCamera]);

  // 初期化前は何も表示しない
  if (!isInitialized) {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>カメラを初期化中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* ヘッダー */}
      <div className="flex items-center justify-between p-4 text-white">
        <button
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        
        <h1 className="text-lg font-semibold">食材を撮影</h1>
        
        <div className="flex items-center gap-2">
          {/* フラッシュボタン */}
          {hasFlash && (
            <button
              onClick={toggleFlash}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              {flashEnabled ? <Zap className="w-5 h-5" /> : <ZapOff className="w-5 h-5" />}
            </button>
          )}
          
          {/* カメラ切り替えボタン */}
          <button
            onClick={switchCamera}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* カメラビュー */}
      <div className="flex-1 relative overflow-hidden">
        {error ? (
          <div className="flex items-center justify-center h-full text-white text-center p-4">
            <div>
              <div className="text-4xl mb-4">📷</div>
              <p className="mb-4 text-lg font-medium">{error}</p>
              
              {/* エラーの種類に応じた解決方法を表示 */}
              {error.includes('許可') && (
                <div className="mb-4 p-3 bg-white/10 rounded-lg text-left">
                  <p className="text-sm font-medium mb-2">解決方法:</p>
                  <ul className="text-sm space-y-1">
                    <li>• ブラウザのアドレスバーの🔒アイコンをクリック</li>
                    <li>• カメラの権限を「許可」に設定</li>
                    <li>• ページを再読み込み</li>
                  </ul>
                </div>
              )}
              
              {error.includes('他のアプリ') && (
                <div className="mb-4 p-3 bg-white/10 rounded-lg text-left">
                  <p className="text-sm font-medium mb-2">解決方法:</p>
                  <ul className="text-sm space-y-1">
                    <li>• 他のカメラアプリを完全に終了</li>
                    <li>• ビデオ通話アプリを閉じる</li>
                    <li>• デバイスを再起動</li>
                  </ul>
                </div>
              )}
              
              {error.includes('HTTPS') && (
                <div className="mb-4 p-3 bg-white/10 rounded-lg text-left">
                  <p className="text-sm font-medium mb-2">解決方法:</p>
                  <ul className="text-sm space-y-1">
                    <li>• HTTPS接続でアクセスしてください</li>
                    <li>• ローカル開発の場合は localhost を使用</li>
                  </ul>
                </div>
              )}
              
              <div className="space-y-2">
                <button
                  onClick={startCamera}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-md font-medium transition-colors w-full"
                >
                  再試行
                </button>
                
                <button
                  onClick={onClose}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-md font-medium transition-colors w-full"
                >
                  カメラを使わずに手動入力
                </button>
              </div>
            </div>
          </div>
        ) : capturedImage ? (
          /* 撮影結果表示 */
          <div className="h-full flex items-center justify-center">
            <img
              src={capturedImage}
              alt="Captured"
              className="max-h-full max-w-full object-contain"
            />
          </div>
        ) : (
          /* ライブカメラ */
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />
            
            {/* 撮影ガイド */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-white/50 rounded-lg">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white"></div>
              </div>
            </div>
            
            {/* 撮影ガイドテキスト */}
            <div className="absolute bottom-32 left-0 right-0 text-center text-white px-4">
              <p className="text-sm opacity-80">食材をフレーム内に配置して撮影してください</p>
            </div>
          </>
        )}
      </div>

      {/* 撮影後のコントロール */}
      {capturedImage ? (
        <div className="p-6 bg-black/80">
          <div className="flex gap-4">
            <button
              onClick={retakePhoto}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-lg font-medium transition-colors"
            >
              再撮影
            </button>
            <button
              onClick={usePhoto}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-medium transition-colors"
            >
              この写真を使用
            </button>
          </div>
        </div>
      ) : (
        /* 撮影コントロール */
        <div className="p-6 bg-black/80">
          <div className="flex justify-center">
            <button
              onClick={capturePhoto}
              disabled={!isStreaming}
              className="w-16 h-16 bg-white hover:bg-gray-100 disabled:bg-gray-300 rounded-full flex items-center justify-center transition-colors"
            >
              <Camera className="w-8 h-8 text-black" />
            </button>
          </div>
        </div>
      )}

      {/* 隠しキャンバス */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}