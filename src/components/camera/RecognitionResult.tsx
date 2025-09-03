'use client';

import { useState, useEffect } from 'react';
import { X, Check, AlertTriangle, Loader2 } from 'lucide-react';
import { FoodItem } from '@/types';

interface RecognizedItemDto {
  id: string;
  name: string;
  confidence: number;
  quantity: number;
  unit: string;
}

interface RecognizedItem extends RecognizedItemDto {
  isSelected: boolean;
  isModified: boolean;
}

interface RecognitionResultProps {
  imageData: string;
  imageFile: File;
  onStartOver: () => void;
  onClose: () => void;
}

export default function RecognitionResult({
  imageData,
  imageFile,
  onStartOver,
  onClose
}: RecognitionResultProps) {
  const [recognizedItems, setRecognizedItems] = useState<RecognizedItem[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [isAddingToInventory, setIsAddingToInventory] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  // クライアントサイドでのみ実行
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;

    const analyzeImage = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append('image', imageFile);

        const response = await fetch('/api/recognition/analyze', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || '画像の解析に失敗しました');
        }

        const result = await response.json();
        
        if (result.success) {
          const items = result.data.map((item: RecognizedItemDto) => ({
            ...item,
            isSelected: true, // デフォルトで選択状態にする
            isModified: false,
          }));
          setRecognizedItems(items);
        } else {
          throw new Error(result.error || '認識結果の取得に失敗しました');
        }

      } catch (err) {
        console.error('画像解析エラー:', err);
        setError(err instanceof Error ? err.message : '不明なエラーが発生しました');
      } finally {
        setIsLoading(false);
      }
    };

    analyzeImage();
    fetchFoodItems();
  }, [imageFile, isClient]);

  const fetchFoodItems = async () => {
    try {
      const response = await fetch('/api/food-items');
      const data = await response.json();
      if (data.success) {
        setFoodItems(data.data);
      }
    } catch (error) {
      console.error('食材マスタの取得に失敗:', error);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-50';
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getConfidenceIcon = (confidence: number) => {
    if (confidence >= 0.8) return <Check className="w-4 h-4" />;
    if (confidence >= 0.6) return <AlertTriangle className="w-4 h-4" />;
    return <AlertTriangle className="w-4 h-4" />;
  };

  const toggleItemSelection = (id: string) => {
    setRecognizedItems(prev => 
      prev.map(item => 
        item.id === id ? { ...item, isSelected: !item.isSelected } : item
      )
    );
  };

  const updateItem = (id: string, field: string, value: any) => {
    setRecognizedItems(prev => 
      prev.map(item => 
        item.id === id 
          ? { ...item, [field]: value, isModified: true }
          : item
      )
    );
  };

  const removeItem = (id: string) => {
    setRecognizedItems(prev => prev.filter(item => item.id !== id));
  };

  const addToInventory = async () => {
    const selectedItems = recognizedItems.filter(item => item.isSelected);
    
    if (selectedItems.length === 0) {
      alert('追加する食材を選択してください');
      return;
    }

    setIsAddingToInventory(true);

    try {
      for (const item of selectedItems) {
        const foodItem = foodItems.find(f => f.name === item.name);
        
        if (foodItem) {
          const inventoryItem = {
            family_id: 1, // 仮のfamily_id
            food_item_id: foodItem.id,
            quantity: item.quantity,
            unit: item.unit,
            expiry_date: getDefaultExpiryDate(foodItem.default_expiry_days),
            location: '冷蔵庫',
            notes: `カメラ認識で追加 (信頼度: ${Math.round(item.confidence * 100)}%)`
          };

          const response = await fetch('/api/inventory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inventoryItem),
          });

          if (!response.ok) {
            throw new Error(`${item.name}の追加に失敗しました`);
          }
        }
      }

      alert(`${selectedItems.length}個の食材を在庫に追加しました！`);
      onClose();
      
    } catch (error) {
      console.error('在庫追加エラー:', error);
      alert('在庫の追加中にエラーが発生しました: ' + (error as Error).message);
    } finally {
      setIsAddingToInventory(false);
    }
  };

  const getDefaultExpiryDate = (defaultDays: number) => {
    const date = new Date();
    date.setDate(date.getDate() + defaultDays);
    return date.toISOString().split('T')[0];
  };

  // クライアントサイドでない場合は何も表示しない
  if (!isClient) {
    return null;
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center">
          <Loader2 className="w-12 h-12 text-green-500 animate-spin mb-4" />
          <p className="text-lg font-medium text-gray-700">画像を解析しています...</p>
          <p className="text-gray-500">AIが良い結果を考えています</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center p-4">
          <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
          <p className="text-lg font-medium text-red-700 mb-2">エラーが発生しました</p>
          <p className="text-gray-600 bg-red-50 p-2 rounded-md">{error}</p>
          <button
            onClick={onStartOver}
            className="mt-6 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
          >
            もう一度試す
          </button>
        </div>
      );
    }

    return (
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            認識された食材 ({recognizedItems.filter(item => item.isSelected).length}/{recognizedItems.length})
          </h2>
          <p className="text-sm text-gray-600">
            内容を確認して、必要に応じて修正してください
          </p>
        </div>

        {recognizedItems.length > 0 ? (
          <div className="space-y-3">
            {recognizedItems.map((item) => (
              <div
                key={item.id}
                className={`bg-white rounded-lg border-2 transition-colors ${item.isSelected ? 'border-green-200' : 'border-gray-200'}`}>
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.isSelected}
                        onChange={() => toggleItemSelection(item.id)}
                        className="w-5 h-5 text-green-600 rounded focus:ring-green-500"
                      />
                      <div>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                          className="text-lg font-medium text-gray-900 border-none p-0 bg-transparent focus:outline-none focus:ring-2 focus:ring-green-500 rounded px-2"
                        />
                        <div className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${getConfidenceColor(item.confidence)}`}>
                          {getConfidenceIcon(item.confidence)}
                          信頼度 {Math.round(item.confidence * 100)}%
                        </div>
                      </div>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="p-1 text-gray-400 hover:text-red-600">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">数量</label>
                      <input
                        type="number"
                        step="0.1"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">単位</label>
                      <select
                        value={item.unit}
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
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
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">🤔</div>
            <p className="text-gray-600">食材を認識できませんでした</p>
            <button onClick={onStartOver} className="mt-4 text-green-600 hover:text-green-700 font-medium">
              もう一度撮影する
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-gray-50 z-50 flex flex-col">
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <button onClick={onStartOver} className="text-gray-600 hover:text-gray-800">
            再撮影
          </button>
          <h1 className="text-lg font-semibold text-gray-900">認識結果を確認</h1>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="h-48 bg-black relative overflow-hidden">
          <img src={imageData} alt="撮影した画像" className="w-full h-full object-contain" />
        </div>
        {renderContent()}
      </div>

      {!isLoading && !error && recognizedItems.length > 0 && (
        <div className="p-4 bg-white border-t border-gray-200">
          <button
            onClick={addToInventory}
            disabled={recognizedItems.filter(item => item.isSelected).length === 0 || isAddingToInventory}
            className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
          >
            {isAddingToInventory 
              ? '追加中...' 
              : `選択した食材を在庫に追加 (${recognizedItems.filter(item => item.isSelected).length}個)`
            }
          </button>
        </div>
      )}
    </div>
  );
}
