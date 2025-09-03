'use client';

import { useState, useEffect } from 'react';
import { X, Search } from 'lucide-react';
import { FoodItem, CreateInventoryItemRequest } from '@/types';
import { useInventoryStore } from '@/store/inventory';

interface AddInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddInventoryModal({ isOpen, onClose }: AddInventoryModalProps) {
  const { foodItems, addInventoryItem, loading } = useInventoryStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFoodItem, setSelectedFoodItem] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('個');
  const [expiryDate, setExpiryDate] = useState('');
  const [location, setLocation] = useState('冷蔵庫');
  const [notes, setNotes] = useState('');

  // モーダルが開かれたときにデフォルト値を設定
  useEffect(() => {
    if (isOpen) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 7); // デフォルトで1週間後
      setExpiryDate(tomorrow.toISOString().split('T')[0]);
    }
  }, [isOpen]);

  // 食材を選択したときの処理
  useEffect(() => {
    if (selectedFoodItem) {
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + selectedFoodItem.default_expiry_days);
      setExpiryDate(expiryDate.toISOString().split('T')[0]);
    }
  }, [selectedFoodItem]);

  const filteredFoodItems = foodItems.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.recognition_keywords.some(keyword => 
      keyword.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFoodItem || !quantity || !expiryDate) {
      return;
    }

    const request: CreateInventoryItemRequest = {
      family_id: 1, // 固定値（Phase 1では単一ファミリー）
      food_item_id: selectedFoodItem.id,
      quantity: parseFloat(quantity),
      unit,
      expiry_date: expiryDate,
      location: location || undefined,
      notes: notes || undefined,
    };

    try {
      await addInventoryItem(request);
      // リセット
      setSelectedFoodItem(null);
      setQuantity('');
      setUnit('個');
      setLocation('冷蔵庫');
      setNotes('');
      setSearchTerm('');
      onClose();
    } catch (error) {
      console.error('在庫追加エラー:', error);
    }
  };

  const handleClose = () => {
    setSelectedFoodItem(null);
    setQuantity('');
    setUnit('個');
    setLocation('冷蔵庫');
    setNotes('');
    setSearchTerm('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end justify-center">
      <div className="bg-white w-full max-w-md rounded-t-xl max-h-[90vh] flex flex-col">
        {/* ヘッダー */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">在庫を追加</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* 食材選択 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                食材
              </label>
              {!selectedFoodItem ? (
                <div>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="食材を検索..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {filteredFoodItems.slice(0, 10).map((foodItem) => (
                      <button
                        key={foodItem.id}
                        type="button"
                        onClick={() => setSelectedFoodItem(foodItem)}
                        className="w-full text-left p-3 hover:bg-gray-50 rounded-lg border border-gray-200 transition-colors"
                      >
                        <div className="font-medium text-gray-900">{foodItem.name}</div>
                        <div className="text-sm text-gray-500">{foodItem.category}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{selectedFoodItem.name}</div>
                    <div className="text-sm text-gray-500">{selectedFoodItem.category}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFoodItem(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* 数量・単位 */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  数量
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  単位
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="個">個</option>
                  <option value="本">本</option>
                  <option value="袋">袋</option>
                  <option value="パック">パック</option>
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="L">L</option>
                  <option value="ml">ml</option>
                </select>
              </div>
            </div>

            {/* 期限日 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                期限日
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
            </div>

            {/* 場所 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                保存場所
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="冷蔵庫">冷蔵庫</option>
                <option value="冷凍庫">冷凍庫</option>
                <option value="常温">常温</option>
                <option value="野菜室">野菜室</option>
              </select>
            </div>

            {/* メモ */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                メモ（任意）
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
                placeholder="メモがあれば入力してください"
              />
            </div>
          </div>

          {/* フッター */}
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <button
              type="submit"
              disabled={!selectedFoodItem || !quantity || !expiryDate || loading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? '追加中...' : '追加する'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}