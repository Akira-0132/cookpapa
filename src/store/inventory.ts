import { create } from 'zustand';
import { InventoryItem, FoodItem, InventoryItemWithStatus, CreateInventoryItemRequest } from '@/types';

interface InventoryState {
  // 状態
  items: InventoryItem[];
  foodItems: FoodItem[];
  loading: boolean;
  error: string | null;
  selectedCategory: string;

  // アクション
  setItems: (items: InventoryItem[]) => void;
  setFoodItems: (foodItems: FoodItem[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedCategory: (category: string) => void;
  
  // API関連アクション
  fetchInventory: () => Promise<void>;
  fetchFoodItems: () => Promise<void>;
  addInventoryItem: (item: CreateInventoryItemRequest) => Promise<void>;
  updateInventoryItem: (id: number, updates: Partial<InventoryItem>) => Promise<void>;
  deleteInventoryItem: (id: number) => Promise<void>;
  
  // ヘルパー関数
  getItemsWithStatus: () => InventoryItemWithStatus[];
  getFilteredItems: () => InventoryItemWithStatus[];
  getExpiringItems: () => InventoryItemWithStatus[];
  getAvailableCategories: () => string[];
}

const API_BASE_URL = process.env.NODE_ENV === 'production' ? '' : '';

export const useInventoryStore = create<InventoryState>((set, get) => ({
  // 初期状態
  items: [],
  foodItems: [],
  loading: false,
  error: null,
  selectedCategory: 'すべて',

  // 基本的なセッター
  setItems: (items) => set({ items }),
  setFoodItems: (foodItems) => set({ foodItems }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setSelectedCategory: (category) => set({ selectedCategory: category }),

  // 在庫一覧の取得
  fetchInventory: async () => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_BASE_URL}/api/inventory`);
      if (!response.ok) {
        throw new Error('在庫データの取得に失敗しました');
      }
      const data = await response.json();
      if (data.success) {
        set({ items: data.data, loading: false });
      } else {
        throw new Error(data.error || '在庫データの取得に失敗しました');
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : '不明なエラーが発生しました', 
        loading: false 
      });
    }
  },

  // 食材マスタの取得
  fetchFoodItems: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/food-items`);
      if (!response.ok) {
        throw new Error('食材データの取得に失敗しました');
      }
      const data = await response.json();
      if (data.success) {
        set({ foodItems: data.data });
      } else {
        throw new Error(data.error || '食材データの取得に失敗しました');
      }
    } catch (error) {
      console.error('食材マスタの取得に失敗:', error);
    }
  },

  // 在庫アイテムの追加
  addInventoryItem: async (item) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_BASE_URL}/api/inventory`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(item),
      });
      
      if (!response.ok) {
        throw new Error('在庫の追加に失敗しました');
      }
      
      const data = await response.json();
      if (data.success) {
        // 在庫一覧を再取得
        await get().fetchInventory();
      } else {
        throw new Error(data.error || '在庫の追加に失敗しました');
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : '不明なエラーが発生しました', 
        loading: false 
      });
      throw error;
    }
  },

  // 在庫アイテムの更新
  updateInventoryItem: async (id, updates) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_BASE_URL}/api/inventory/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });
      
      if (!response.ok) {
        throw new Error('在庫の更新に失敗しました');
      }
      
      const data = await response.json();
      if (data.success) {
        // 在庫一覧を再取得
        await get().fetchInventory();
      } else {
        throw new Error(data.error || '在庫の更新に失敗しました');
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : '不明なエラーが発生しました', 
        loading: false 
      });
      throw error;
    }
  },

  // 在庫アイテムの削除
  deleteInventoryItem: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await fetch(`${API_BASE_URL}/api/inventory/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('在庫の削除に失敗しました');
      }
      
      const data = await response.json();
      if (data.success) {
        // 在庫一覧を再取得
        await get().fetchInventory();
      } else {
        throw new Error(data.error || '在庫の削除に失敗しました');
      }
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : '不明なエラーが発生しました', 
        loading: false 
      });
      throw error;
    }
  },

  // 期限付きアイテムの取得
  getItemsWithStatus: () => {
    const { items } = get();
    const now = new Date();
    
    return items.map(item => {
      const expiryDate = new Date(item.expiry_date);
      const diffTime = expiryDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return {
        ...item,
        expires_in_days: diffDays,
        is_expired: diffDays < 0,
        is_expiring_soon: diffDays >= 0 && diffDays <= 3,
      } as InventoryItemWithStatus;
    });
  },

  // フィルタリングされたアイテムの取得
  getFilteredItems: () => {
    const { selectedCategory } = get();
    const itemsWithStatus = get().getItemsWithStatus();
    
    if (selectedCategory === 'すべて') {
      return itemsWithStatus;
    }
    
    return itemsWithStatus.filter(item => 
      item.food_item?.category === selectedCategory
    );
  },

  // 期限切れ近いアイテムの取得
  getExpiringItems: () => {
    const itemsWithStatus = get().getItemsWithStatus();
    return itemsWithStatus.filter(item => 
      item.is_expired || item.is_expiring_soon
    );
  },

  // 利用可能なカテゴリの取得
  getAvailableCategories: () => {
    const { items } = get();
    const categories = new Set<string>();
    
    items.forEach(item => {
      if (item.food_item?.category) {
        categories.add(item.food_item.category);
      }
    });
    
    return Array.from(categories);
  },
}));