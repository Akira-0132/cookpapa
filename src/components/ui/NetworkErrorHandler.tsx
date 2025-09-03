'use client';

import { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, AlertTriangle } from 'lucide-react';

interface NetworkErrorHandlerProps {
  children: React.ReactNode;
}

export default function NetworkErrorHandler({ children }: NetworkErrorHandlerProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [showOfflineAlert, setShowOfflineAlert] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowOfflineAlert(false);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineAlert(true);
    };

    // 初期状態の確認
    setIsOnline(navigator.onLine);

    // イベントリスナーの登録
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetry = () => {
    if (navigator.onLine) {
      window.location.reload();
    }
  };

  if (!isOnline && showOfflineAlert) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <WifiOff className="w-8 h-8 text-red-600" />
          </div>
          
          <h1 className="text-xl font-semibold text-gray-900 mb-2">
            インターネット接続がありません
          </h1>
          
          <p className="text-gray-600 mb-6">
            インターネット接続を確認してから、もう一度お試しください。
          </p>

          <div className="space-y-3">
            <button
              onClick={handleRetry}
              disabled={!navigator.onLine}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-2 px-4 rounded-md font-medium transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              接続確認
            </button>
            
            <div className="text-sm text-gray-500">
              <p>接続が復旧すると自動的に更新されます</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      
      {/* オンライン復旧時の通知 */}
      {isOnline && showOfflineAlert && (
        <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2 animate-in slide-in-from-right">
          <Wifi className="w-4 h-4" />
          <span>インターネット接続が復旧しました</span>
          <button
            onClick={() => setShowOfflineAlert(false)}
            className="ml-2 hover:bg-green-600 rounded-full p-1"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
