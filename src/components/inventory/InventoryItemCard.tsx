'use client';

import { useState } from 'react';
import { Clock, Calendar, MapPin, Edit, Trash2, ChefHat } from 'lucide-react';
import { InventoryItemWithStatus } from '@/types';
import { useRouter } from 'next/navigation';

interface InventoryItemCardProps {
  item: InventoryItemWithStatus;
  onClick?: () => void;
}

export default function InventoryItemCard({ item, onClick }: InventoryItemCardProps) {
  const [showActions, setShowActions] = useState(false);
  const router = useRouter();

  const handleRecipeButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.food_item?.id) {
      router.push(`/recipes/ingredient/${item.food_item.id}`);
    }
  };

  const getStatusColor = () => {
    if (item.is_expired) return 'border-red-300 bg-red-50';
    if (item.is_expiring_soon) return 'border-yellow-300 bg-yellow-50';
    if (item.expires_in_days <= 7) return 'border-orange-300 bg-orange-50';
    return 'border-green-300 bg-green-50';
  };

  const getStatusText = () => {
    if (item.is_expired) return '期限切れ';
    if (item.expires_in_days === 0) return '今日まで';
    if (item.expires_in_days === 1) return '明日まで';
    if (item.expires_in_days <= 3) return `${item.expires_in_days}日後`;
    if (item.expires_in_days <= 7) return `${item.expires_in_days}日後`;
    return `${item.expires_in_days}日後`;
  };

  const getStatusTextColor = () => {
    if (item.is_expired) return 'text-red-600';
    if (item.expires_in_days <= 1) return 'text-red-600';
    if (item.expires_in_days <= 3) return 'text-yellow-600';
    if (item.expires_in_days <= 7) return 'text-orange-600';
    return 'text-green-600';
  };

  const getEmoji = () => {
    const category = item.food_item?.category;
    switch (category) {
      case '野菜': return '🥬';
      case '肉類': return '🥩';
      case '魚類': return '🐟';
      case '乳製品': return '🥛';
      case '卵類': return '🥚';
      case '穀類': return '🌾';
      case '調味料': return '🧂';
      default: return '🍽️';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return '期限切れ';
    if (diffDays === 0) return '今日';
    if (diffDays === 1) return '明日';
    if (diffDays <= 7) return `${diffDays}日後`;
    return `${diffDays}日後`;
  };

  return (
    <div
      className={`rounded-lg border-2 p-4 transition-all duration-200 hover:shadow-md cursor-pointer ${getStatusColor()}`}
      onClick={onClick}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* ヘッダー */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{getEmoji()}</span>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {item.food_item?.name || '不明な食材'}
            </h3>
            <p className="text-sm text-gray-600">
              {item.food_item?.category || 'その他'}
            </p>
          </div>
        </div>
        
        {/* 緊急度バッジ */}
        <div className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusTextColor()} bg-white border`}>
          {getStatusText()}
        </div>
      </div>

      {/* 詳細情報 */}
      <div className="grid grid-cols-2 gap-4 mb-3">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Clock className="w-4 h-4" />
          <span>在庫: {item.quantity} {item.unit}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4" />
          <span>期限: {formatDate(item.expiry_date)}</span>
        </div>
      </div>

      {/* 場所・メモ */}
      {(item.location || item.notes) && (
        <div className="mb-3 space-y-1">
          {item.location && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <MapPin className="w-4 h-4" />
              <span>{item.location}</span>
            </div>
          )}
          {item.notes && (
            <p className="text-sm text-gray-600">{item.notes}</p>
          )}
        </div>
      )}

      {/* アクションボタン */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleRecipeButtonClick}
          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-3 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2"
        >
          <ChefHat className="w-4 h-4" />
          レシピを探す
        </button>
        
        {showActions && (
          <div className="flex gap-1">
            <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-md transition-colors">
              <Edit className="w-4 h-4" />
            </button>
            <button className="p-2 text-red-600 hover:bg-red-100 rounded-md transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}