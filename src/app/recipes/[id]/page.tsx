'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock, Users, BarChart3, ChefHat, CheckCircle, Loader2 } from 'lucide-react';
import { Recipe, ApiResponse } from '@/types';

export default function RecipeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [servings, setServings] = useState<number>(2);
  const [cooking, setCooking] = useState<boolean>(false);
  const [cookResult, setCookResult] = useState<{ shortages: any[] } | null>(null);

  const recipeId = params.id as string;

  useEffect(() => {
    if (recipeId) {
      fetchRecipeDetail(parseInt(recipeId));
    }
  }, [recipeId]);

  const fetchRecipeDetail = async (id: number) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/recipes/${id}`);
      const apiResponse: ApiResponse<Recipe> = await response.json();

      if (!apiResponse.success) {
        throw new Error(apiResponse.error || 'レシピの取得に失敗しました');
      }

      setRecipe(apiResponse.data!);
    } catch (error) {
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'レシピの取得中にエラーが発生しました';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const formatCookTime = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}分`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}時間${remainingMinutes}分` : `${hours}時間`;
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case '簡単': return 'text-green-600 bg-green-50 border-green-200';
      case '普通': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case '難しい': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-lg font-semibold text-gray-900">エラーが発生しました</h1>
          </div>
        </div>
        
        <div className="p-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <p className="text-red-800 mb-4">{error}</p>
            <button
              onClick={() => fetchRecipeDetail(parseInt(recipeId))}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              再試行
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
          </div>
        </div>
        
        <div className="p-4 space-y-4">
          <div className="bg-white rounded-lg p-4 animate-pulse">
            <div className="h-8 bg-gray-200 rounded mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-lg font-semibold text-gray-900">レシピが見つかりません</h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-gray-900 truncate">
              {recipe.name}
            </h1>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* レシピ基本情報 */}
        <div className="bg-white rounded-lg p-4">
          <h2 className="text-xl font-bold text-gray-900 mb-3">{recipe.name}</h2>
          
          {recipe.description && (
            <p className="text-gray-600 mb-4">{recipe.description}</p>
          )}

          {/* レシピ詳細情報 */}
          <div className="flex items-center gap-4 text-sm mb-4">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-gray-700">{formatCookTime(recipe.cooking_time_minutes || 0)}</span>
            </div>
            <div className="flex items-center gap-1">
              <BarChart3 className="w-4 h-4 text-gray-500" />
              <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getDifficultyColor(recipe.difficulty_level || '普通')}`}>
                {recipe.difficulty_level || '普通'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4 text-gray-500" />
              <span className="text-gray-700">{recipe.serves || 1}人分</span>
            </div>
          </div>

          {/* タグ */}
          {recipe.tags && recipe.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {recipe.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-block bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 材料一覧 */}
        <div className="bg-white rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">材料</h3>
          <div className="space-y-2">
            {recipe.ingredients?.map((ingredient, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                <span className="text-gray-900">{ingredient.food_item?.name || '不明な材料'}</span>
                <span className="text-gray-600 font-medium">
                  {ingredient.quantity} {ingredient.unit}
                </span>
              </div>
            )) || (
              <p className="text-gray-500">材料情報がありません</p>
            )}
          </div>
        </div>

        {/* 作り方 */}
        <div className="bg-white rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">作り方</h3>
          <div className="space-y-3">
            {recipe.instructions && recipe.instructions.length > 0 ? (
              recipe.instructions.map((step, index) => (
                <div key={index} className="flex gap-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-700 leading-relaxed">{step}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500">作り方の詳細がありません</p>
            )}
          </div>
        </div>

        {/* アクションボタン */}
        <div className="bg-white rounded-lg p-4">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">人数</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={servings}
                  onChange={(e) => setServings(Math.max(1, parseInt(e.target.value || '1')))}
                  className="w-24 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <span className="text-gray-600">人分</span>
              </div>
            </div>

            <button
              disabled={cooking}
              onClick={async () => {
                if (!recipe) return;
                try {
                  setCooking(true);
                  setCookResult(null);
                  const res = await fetch('/api/cook', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ family_id: 1, recipe_id: recipe.id, servings })
                  });
                  const data = await res.json();
                  if (!res.ok || !data.success) throw new Error(data.error || '調理に失敗しました');
                  setCookResult({ shortages: data.data?.shortages || [] });
                } catch (e) {
                  alert(e instanceof Error ? e.message : '調理に失敗しました');
                } finally {
                  setCooking(false);
                }
              }}
              className={`w-full ${cooking ? 'bg-green-400' : 'bg-green-600 hover:bg-green-700'} text-white py-3 px-4 rounded-md font-medium text-sm transition-colors flex items-center justify-center gap-2`}
            >
              {cooking ? <Loader2 className="w-5 h-5 animate-spin" /> : <ChefHat className="w-5 h-5" />}
              作った！
            </button>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => router.push('/')}
                className="bg-blue-50 hover:bg-blue-100 text-blue-700 py-2 px-4 rounded-md font-medium text-sm transition-colors"
              >
                在庫を確認
              </button>
              <button 
                onClick={() => alert('買い物リスト機能は今後実装予定です')}
                className="bg-orange-50 hover:bg-orange-100 text-orange-700 py-2 px-4 rounded-md font-medium text-sm transition-colors"
              >
                買い物リストに追加
              </button>
            </div>

            {cookResult && (
              <div className="border rounded-md p-3 bg-gray-50">
                {cookResult.shortages.length === 0 ? (
                  <div className="text-green-700 text-sm flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    在庫を減算しました。足りない材料はありません。
                  </div>
                ) : (
                  <div>
                    <div className="text-orange-700 text-sm font-medium mb-2">不足している材料</div>
                    <ul className="list-disc list-inside text-sm text-orange-800">
                      {cookResult.shortages.map((s, i) => (
                        <li key={i}>{s.food_name} が {s.shortage}{s.unit} 足りません</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}