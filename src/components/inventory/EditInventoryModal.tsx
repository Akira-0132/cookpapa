'use client';

import { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';
import { InventoryItemWithStatus, UpdateInventoryItemRequest } from '@/types';
import { useInventoryStore } from '@/store/inventory';

interface EditInventoryModalProps {
  isOpen: boolean;
  item: InventoryItemWithStatus | null;
  onClose: () => void;
}

export default function EditInventoryModal({ isOpen, item, onClose }: EditInventoryModalProps) {
  const { updateInventoryItem, deleteInventoryItem, loading } = useInventoryStore();
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('個');
  const [expiryDate, setExpiryDate] = useState('');
  const [location, setLocation] = useState('冷蔵庫');
  const [notes, setNotes] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // モーダルが開かれたときに現在の値を設定
  useEffect(() => {
    if (isOpen && item) {
      setQuantity(item.quantity.toString());
      setUnit(item.unit);
      setExpiryDate(item.expiry_date.split('T')[0]); // ISO日付から日付部分のみ取得
      setLocation(item.location || '冷蔵庫');
      setNotes(item.notes || '');
      setShowDeleteConfirm(false);
    }
  }, [isOpen, item]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!item || !quantity || !expiryDate) {
      return;
    }

    const updates: UpdateInventoryItemRequest = {
      quantity: parseFloat(quantity),
      unit,
      expiry_date: expiryDate,
      location: location || undefined,
      notes: notes || undefined,
    };

    try {
      await updateInventoryItem(item.id, updates);
      onClose();
    } catch (error) {
      console.error('在庫更新エラー:', error);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    
    try {
      await deleteInventoryItem(item.id);
      onClose();
    } catch (error) {
      console.error('在庫削除エラー:', error);
    }
  };

  const handleClose = () => {
    setShowDeleteConfirm(false);
    onClose();
  };

  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end justify-center">
      <div className="bg-white w-full max-w-md rounded-t-xl max-h-[90vh] flex flex-col">
        {/* ヘッダー */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">在庫を編集</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* 食材表示（編集不可） */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                食材
              </label>
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="font-medium text-gray-900">{item.food_item?.name}</div>
                <div className="text-sm text-gray-500">{item.food_item?.category}</div>
              </div>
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

            {/* 削除セクション */}
            <div className="pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center gap-2 text-red-600 hover:text-red-700 font-medium text-sm"
              >
                <Trash2 className="w-4 h-4" />
                この在庫を削除
              </button>
            </div>
          </div>

          {/* フッター */}
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            {showDeleteConfirm ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-700 text-center">
                  本当に削除しますか？この操作は取り消せません。
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    キャンセル
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading}
                    className="py-2 px-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white rounded-lg transition-colors"
                  >
                    {loading ? '削除中...' : '削除する'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                disabled={!quantity || !expiryDate || loading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                {loading ? '更新中...' : '更新する'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}