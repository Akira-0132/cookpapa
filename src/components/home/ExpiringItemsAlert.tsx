'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, X, BookOpen } from 'lucide-react';
import { InventoryItemWithStatus } from '@/types';
import { useRouter } from 'next/navigation';

interface ExpiringItemsAlertProps {
  items: InventoryItemWithStatus[];
  onClose?: () => void;
}

export default function ExpiringItemsAlert({ items, onClose }: ExpiringItemsAlertProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [expiringItems, setExpiringItems] = useState<InventoryItemWithStatus[]>([]);
  const router = useRouter();

  useEffect(() => {
    // itemsが存在しない場合は早期リターン
    if (!items || !Array.isArray(items)) {
      setExpiringItems([]);
      return;
    }

    try {
      // 期限切れ近い食材を優先度順でソート
      const sorted = items
        .filter(item => item && item.expires_in_days <= 7) // 7日以内
        .sort((a, b) => {
          // 期限切れ → 今日 → 明日 → 3日以内 → 1週間以内の順
          if (a.expires_in_days < 0 && b.expires_in_days >= 0) return -1;
          if (a.expires_in_days >= 0 && b.expires_in_days < 0) return 1;
          return a.expires_in_days - b.expires_in_days;
        })
        .slice(0, 5); // 最大5件表示

      setExpiringItems(sorted);
    } catch (error) {
      console.error('❌ ExpiringItemsAlert: 処理中にエラーが発生:', error);
      setExpiringItems([]);
    }
  }, [items]);

  // itemsが存在しない場合は何も表示しない
  if (!items || !Array.isArray(items)) {
    return null;
  }

  if (!isVisible || expiringItems.length === 0) {
    return null;
  }

  const getUrgencyLevel = (expiresInDays: number) => {
    if (expiresInDays < 0) return { text: '期限切れ', color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' };
    if (expiresInDays === 0) return { text: '今日まで', color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' };
    if (expiresInDays === 1) return { text: '明日まで', color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200' };
    if (expiresInDays <= 3) return { text: `${expiresInDays}日後`, color: 'text-yellow-600', bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200' };
    return { text: `${expiresInDays}日後`, color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' };
  };

  const handleClose = () => {
    setIsVisible(false);
    onClose?.();
  };

  return (
    <div className={`mx-4 mt-4 rounded-lg border-2 p-4 ${getUrgencyLevel(expiringItems[0]?.expires_in_days || 0).borderColor}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className={`w-5 h-5 ${getUrgencyLevel(expiringItems[0]?.expires_in_days || 0).color}`} />
          <div>
            <h3 className={`font-medium ${getUrgencyLevel(expiringItems[0]?.expires_in_days || 0).color}`}>
              期限が近い食材が {expiringItems.length} 個あります
            </h3>
            <p className="text-sm text-gray-600">
              早めにご利用ください
            </p>
          </div>
        </div>
        <button
          onClick={handleClose}
          className="p-1 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      <div className="space-y-2">
        {expiringItems.map((item) => {
          const urgency = getUrgencyLevel(item.expires_in_days);
          return (
            <div
              key={item.id}
              className={`flex items-center justify-between p-2 rounded-md ${urgency.bgColor}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{item.food_item?.name || '不明な食材'}</span>
                <span className="text-sm text-gray-600">
                  {item.quantity}{item.unit}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className={`w-4 h-4 ${urgency.color}`} />
                <span className={`text-sm font-medium ${urgency.color}`}>
                  {urgency.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {expiringItems.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <button
            onClick={() => router.push('/recipes/expiring')}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            期限切れ食材を使うレシピを提案
          </button>
        </div>
      )}
    </div>
  );
}
