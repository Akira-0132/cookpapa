'use client';

import { useEffect, useState } from 'react';
import { useInventoryStore } from '@/store/inventory';
import { InventoryItemWithStatus } from '@/types';
import Header from '@/components/layout/Header';
import BottomNavigation from '@/components/layout/BottomNavigation';
import CategoryTabs from '@/components/inventory/CategoryTabs';
import InventoryItemCard from '@/components/inventory/InventoryItemCard';
import AddInventoryModal from '@/components/inventory/AddInventoryModal';
import EditInventoryModal from '@/components/inventory/EditInventoryModal';
import FloatingActionButton from '@/components/ui/FloatingActionButton';
import AvailableRecipes from '@/components/home/AvailableRecipes';
import ExpiringItemsAlert from '@/components/home/ExpiringItemsAlert';
import { AlertCircle, Package } from 'lucide-react';

export default function Home() {
  const {
    items,
    loading,
    error,
    selectedCategory,
    setSelectedCategory,
    fetchInventory,
    fetchFoodItems,
    getFilteredItems,
    getExpiringItems,
    getAvailableCategories,
  } = useInventoryStore();

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItemWithStatus | null>(null);

  useEffect(() => {
    fetchInventory();
    fetchFoodItems();
  }, [fetchInventory, fetchFoodItems]);

  const filteredItems = getFilteredItems();
  const expiringItems = getExpiringItems();
  const availableCategories = getAvailableCategories();

  // デバッグ用のログ（エラー特定のため）
  try {
    console.log('🔍 ホームページ データ状態:', {
      items: items ? `${items.length}件` : 'undefined',
      filteredItems: filteredItems ? `${filteredItems.length}件` : 'undefined',
      expiringItems: expiringItems ? `${expiringItems.length}件` : 'undefined',
      availableCategories: availableCategories ? `${availableCategories.length}件` : 'undefined'
    });
  } catch (error) {
    console.error('❌ ホームページ データ状態ログエラー:', error);
  }

  // データ処理関数のエラーハンドリング
  let safeFilteredItems: any[] = [];
  let safeExpiringItems: any[] = [];
  let safeAvailableCategories: any[] = [];

  try {
    safeFilteredItems = Array.isArray(filteredItems) ? filteredItems : [];
  } catch (error) {
    console.error('❌ getFilteredItems エラー:', error);
    safeFilteredItems = [];
  }

  try {
    safeExpiringItems = Array.isArray(expiringItems) ? expiringItems : [];
  } catch (error) {
    console.error('❌ getExpiringItems エラー:', error);
    safeExpiringItems = [];
  }

  try {
    safeAvailableCategories = Array.isArray(availableCategories) ? availableCategories : [];
  } catch (error) {
    console.error('❌ getAvailableCategories エラー:', error);
    safeAvailableCategories = [];
  }

  if (loading && (!items || items.length === 0)) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p className="text-gray-600">在庫を読み込み中...</p>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  // itemsが存在しない場合はエラー表示
  if (!items || !Array.isArray(items)) {
    console.error('❌ ホームページ: itemsが不正な状態:', items);
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mx-4 mt-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <p className="text-red-700">在庫データの読み込みに失敗しました</p>
            <details className="text-sm">
              <summary className="cursor-pointer">詳細</summary>
              <pre className="mt-2 text-xs bg-red-100 p-2 rounded">
                {JSON.stringify({ items, loading, error }, null, 2)}
              </pre>
            </details>
          </div>
        </div>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* エラー表示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mx-4 mt-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* 期限切れ食材アラート（新機能） */}
      <ExpiringItemsAlert items={items} />

      {/* レシピ提案セクション */}
      <div className="mt-4">
        <AvailableRecipes />
      </div>

      <CategoryTabs
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        availableCategories={safeAvailableCategories}
      />

      {/* 在庫一覧 */}
      <div className="px-4 py-4 pb-24">
        {safeFilteredItems.length > 0 ? (
          <div className="space-y-3">
            {safeFilteredItems.map((item) => (
              <InventoryItemCard
                key={item.id}
                item={item}
                onClick={() => {
                  setSelectedItem(item);
                  setIsEditModalOpen(true);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {selectedCategory === 'すべて' ? '在庫がありません' : `${selectedCategory}の在庫がありません`}
            </h3>
            <p className="text-gray-500 mb-6">
              右下の「+」ボタンから食材を追加できます
            </p>
          </div>
        )}
      </div>

      {/* フローティングアクションボタン */}
      <FloatingActionButton onManualAdd={() => setIsAddModalOpen(true)} />

      {/* 在庫追加モーダル */}
      <AddInventoryModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      {/* 在庫編集モーダル */}
      <EditInventoryModal
        isOpen={isEditModalOpen}
        item={selectedItem}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedItem(null);
        }}
      />

      <BottomNavigation />
    </div>
  );
}