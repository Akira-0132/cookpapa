'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

// 動的インポートでカメラコンポーネントを読み込み
const CameraCapture = dynamic(() => import('@/components/camera/CameraCapture'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
      <div className="text-white text-center">
        <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
        <p>カメラを読み込み中...</p>
      </div>
    </div>
  ),
});

const RecognitionResult = dynamic(() => import('@/components/camera/RecognitionResult'), {
  ssr: false,
});

export default function CameraPage() {
  const [step, setStep] = useState<'capture' | 'result'>('capture');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [shouldRedirect, setShouldRedirect] = useState(false);
  const router = useRouter();

  // クライアントサイドでのみ実行
  useEffect(() => {
    setIsClient(true);
  }, []);

  // 不正な状態の場合はリダイレクトフラグを設定
  useEffect(() => {
    if (isClient && step !== 'capture' && step !== 'result') {
      setShouldRedirect(true);
    }
  }, [isClient, step]);

  // リダイレクトフラグが設定されたらホームページに移動
  useEffect(() => {
    if (shouldRedirect) {
      router.push('/');
    }
  }, [shouldRedirect, router]);

  const handleCapture = (imageData: string, file: File) => {
    setCapturedImage(imageData);
    setImageFile(file);
    setStep('result');
  };

  const handleStartOver = () => {
    setCapturedImage(null);
    setImageFile(null);
    setStep('capture');
  };

  const handleClose = () => {
    router.push('/');
  };

  // クライアントサイドでない場合はローディング表示
  if (!isClient) {
    return (
      <div className="fixed inset-0 bg-gray-50 z-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-green-500" />
          <p className="text-gray-600">ページを読み込み中...</p>
        </div>
      </div>
    );
  }

  // リダイレクト中は何も表示しない
  if (shouldRedirect) {
    return null;
  }

  if (step === 'capture') {
    return <CameraCapture onCapture={handleCapture} onClose={handleClose} />;
  }

  if (step === 'result' && capturedImage && imageFile) {
    return (
      <RecognitionResult
        imageData={capturedImage}
        imageFile={imageFile}
        onStartOver={handleStartOver}
        onClose={handleClose}
      />
    );
  }

  return null;
}
