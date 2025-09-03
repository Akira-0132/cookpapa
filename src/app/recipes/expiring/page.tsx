'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock, AlertTriangle } from 'lucide-react';

interface RecipeIngredient {
  required_quantity: number;
  required_unit: string;
  food_name: string;
  category: string;
  available_quantity: number;
  available_unit: string;
  expiry_date: string;
  status: 'available' | 'insufficient' | 'missing';
}

interface ExpiringRecipe {
  id: number;
  name: string;
  description: string;
  cooking_time_minutes: number;
  difficulty_level: string;
  serves: number;
  image_url: string;
  total_ingredients: number;
  available_ingredients: number;
  match_percentage: number;
  ingredients: RecipeIngredient[];
  canMake: boolean;
  canMakePartially: boolean;
  urgency: 'high' | 'medium';
}

export default function ExpiringRecipesPage() {
  const [recipes, setRecipes] = useState<ExpiringRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expiringItemsCount, setExpiringItemsCount] = useState(0);
  const router = useRouter();

  useEffect(() => {
    fetchExpiringRecipes();
  }, []);

  const fetchExpiringRecipes = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/recipes/for-expiring?family_id=1');
      
      if (!response.ok) {
        throw new Error('レシピの取得に失敗しました');
      }

      const data = await response.json();
      
      if (data.success) {
        setRecipes(data.data);
        setExpiringItemsCount(data.expiringItems || 0);
      } else {
        setError(data.error || 'レシピの取得に失敗しました');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '予期しないエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getUrgencyIcon = (urgency: string) => {
    switch (urgency) {
      case 'high':
        return <AlertTriangle className="w-4 h-4" />;
      case 'medium':
        return <Clock className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (recipe: ExpiringRecipe) => {
    if (recipe.canMake) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          作れる！
        </span>
      );
    } else if (recipe.canMakePartially) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          一部不足
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          材料不足
        </span>
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg p-6 shadow-sm">
                  <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-red-800 mb-2">エラーが発生しました</h2>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchExpiringRecipes}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              再試行
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (expiringItemsCount === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <Clock className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-green-800 mb-2">期限切れ食材がありません</h2>
            <p className="text-green-600 mb-4">現在、期限切れの食材はありません。食材管理が上手にできていますね！</p>
            <button
              onClick={() => router.push('/')}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              ホームに戻る
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-600" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">期限切れ食材のレシピ</h1>
              <p className="text-gray-600">
                {expiringItemsCount}件の食材が7日以内に期限切れになります
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* メインコンテンツ */}
      <div className="max-w-4xl mx-auto p-4">
        {recipes.length === 0 ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-yellow-800 mb-2">レシピが見つかりません</h2>
            <p className="text-yellow-600">
              期限切れ食材を使用するレシピが見つかりませんでした。
              新しいレシピを追加するか、別の食材でレシピを探してみてください。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {recipes.map((recipe) => (
              <div
                key={recipe.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => router.push(`/recipes/${recipe.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-semibold text-gray-900">{recipe.name}</h3>
                      {getStatusBadge(recipe)}
                    </div>
                    <p className="text-gray-600 mb-3">{recipe.description}</p>
                    
                    {/* レシピ情報 */}
                    <div className="flex items-center space-x-6 text-sm text-gray-500 mb-4">
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>{recipe.cooking_time_minutes}分</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>難易度: {recipe.difficulty_level}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>{recipe.serves}人前</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>材料: {recipe.available_ingredients}/{recipe.total_ingredients}</span>
                      </div>
                    </div>

                    {/* 緊急度バッジ */}
                    <div className="flex items-center space-x-2 mb-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getUrgencyColor(recipe.urgency)}`}>
                        {getUrgencyIcon(recipe.urgency)}
                        <span className="ml-1">
                          {recipe.urgency === 'high' ? '緊急' : '要注意'}
                        </span>
                      </span>
                      <span className="text-sm text-gray-500">
                        マッチ率: {Math.round(recipe.match_percentage)}%
                      </span>
                    </div>

                    {/* 材料状況 */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-gray-700">材料状況:</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {recipe.ingredients.slice(0, 6).map((ingredient, index) => (
                          <div
                            key={index}
                            className={`text-xs px-2 py-1 rounded ${
                              ingredient.status === 'available'
                                ? 'bg-green-100 text-green-800'
                                : ingredient.status === 'insufficient'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {ingredient.food_name}: {ingredient.required_quantity}{ingredient.required_unit}
                            {ingredient.status === 'available' && (
                              <span className="ml-1">✓</span>
                            )}
                          </div>
                        ))}
                        {recipe.ingredients.length > 6 && (
                          <div className="text-xs text-gray-500">
                            他{recipe.ingredients.length - 6}件...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* レシピ画像 */}
                  <div className="ml-4 flex-shrink-0">
                    {/* 画像フォールバック対応 */}
                    <img
                      src={recipe.image_url || ''}
                      alt={recipe.name}
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        target.onerror = null;
                        target.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'><rect width='100%' height='100%' fill='%23f3f4f6'/><g fill='%239ca3af'><rect x='20' y='20' width='56' height='36' rx='6' ry='6'/><circle cx='48' cy='72' r='6'/></g></svg>";
                      }}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
