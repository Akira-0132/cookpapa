'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Camera, Edit, X } from 'lucide-react';

interface FloatingActionButtonProps {
  onManualAdd: () => void;
  className?: string;
}

export default function FloatingActionButton({ onManualAdd, className }: FloatingActionButtonProps) {
  const router = useRouter();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCameraClick = () => {
    router.push('/camera');
    setIsExpanded(false);
  };

  const handleManualClick = () => {
    onManualAdd();
    setIsExpanded(false);
  };

  return (
    <div className={`fixed right-4 z-50 ${className || 'bottom-20'}`}>
      {/* 展開されたメニュー */}
      {isExpanded && (
        <>
          {/* オーバーレイ */}
          <div 
            className="fixed inset-0 bg-black/20 -z-10"
            onClick={() => setIsExpanded(false)}
          />
          
          {/* アクションボタンたち */}
          <div className="flex flex-col gap-3 mb-4">
            {/* カメラ追加 */}
            <button
              onClick={handleCameraClick}
              className="flex items-center gap-3 bg-white hover:bg-gray-50 text-gray-800 px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <Camera className="w-5 h-5" />
              <span className="text-sm font-medium">カメラで撮影</span>
            </button>
            
            {/* 手動追加 */}
            <button
              onClick={handleManualClick}
              className="flex items-center gap-3 bg-white hover:bg-gray-50 text-gray-800 px-4 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200"
            >
              <Edit className="w-5 h-5" />
              <span className="text-sm font-medium">手動で追加</span>
            </button>
          </div>
        </>
      )}
      
      {/* メインボタン */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-14 h-14 bg-green-600 hover:bg-green-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center ${
          isExpanded ? 'rotate-45' : 'rotate-0'
        }`}
        aria-label="在庫を追加"
      >
        {isExpanded ? (
          <X className="w-6 h-6" />
        ) : (
          <Plus className="w-6 h-6" />
        )}
      </button>
    </div>
  );
}