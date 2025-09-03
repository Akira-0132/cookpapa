'use client';

import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRecipeStore } from '@/store/recipes';
import { ArrowLeft, Clock, Users, BarChart3, AlertTriangle } from 'lucide-react';
import { RecipeWithMatch } from '@/types';

// 食材別レシピ用のRecipeCardコンポーネント
function IngredientRecipeCard({ recipe }: { recipe: RecipeWithMatch }) {
  const router = useRouter();
  const { match_info } = recipe;
  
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
      case '簡単': return 'text-green-600 bg-green-50';
      case '普通': return 'text-yellow-600 bg-yellow-50';
      case '難しい': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border-2 transition-all duration-200 hover:shadow-md ${
      match_info.canMake ? 'border-green-200 hover:border-green-300' : 'border-orange-200 hover:border-orange-300'
    }`}>
      {/* ヘッダー */}
      <div className="p-4 pb-0">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 flex-1 mr-2">
            {recipe.name}
          </h3>
          {match_info.canMake && (
            <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap">
              完全に作れる！
            </span>
          )}
        </div>
        
        {recipe.description && (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {recipe.description}
          </p>
        )}
        
        {/* レシピ詳細 */}
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{formatCookTime(recipe.cooking_time_minutes || 0)}</span>
          </div>
          <div className="flex items-center gap-1">
            <BarChart3 className="w-4 h-4" />
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${getDifficultyColor(recipe.difficulty_level || '普通')}`}>
              {recipe.difficulty_level || '普通'}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            <span>{recipe.serves || 1}人分</span>
          </div>
        </div>
      </div>

      {/* ターゲット食材情報 */}
      <div className="px-4 pb-3">
        <div className="bg-blue-50 rounded-lg p-3 mb-3">
          <h4 className="text-sm font-medium text-blue-800 mb-2">この食材の使用量</h4>
          <div className="flex items-center justify-between">
            <span className="text-blue-700 font-medium">
              {match_info.target_ingredient_info.name}
            </span>
            <div className="text-right">
              <div className="text-blue-800 font-semibold">
                必要: {match_info.target_ingredient_info.quantity_needed}{match_info.target_ingredient_info.unit}
              </div>
              <div className="text-xs text-blue-600">
                在庫: {match_info.target_ingredient_info.quantity_available}{match_info.target_ingredient_info.unit}
              </div>
            </div>
          </div>
        </div>

        {/* マッチ情報 */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-700">材料マッチ率</span>
          <span className={`text-sm font-semibold ${
            match_info.match_percentage === 1 ? 'text-green-600' : 'text-orange-600'
          }`}>
            {Math.round(match_info.match_percentage * 100)}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              match_info.match_percentage === 1 ? 'bg-green-500' : 'bg-orange-500'
            }`}
            style={{ width: `${match_info.match_percentage * 100}%` }}
          />
        </div>
      </div>

      {/* 不足材料 */}
      {match_info.missing_ingredients.length > 0 && (
        <div className="px-4 pb-3">
          <h4 className="text-sm font-medium text-orange-700 mb-2 flex items-center gap-1">
            <AlertTriangle className="w-4 h-4" />
            不足している材料 ({match_info.missing_ingredients.length})
          </h4>
          <div className="flex flex-wrap gap-1">
            {match_info.missing_ingredients.map((ingredient, index) => (
              <span
                key={index}
                className="inline-block bg-orange-50 text-orange-800 text-xs px-2 py-1 rounded"
              >
                {ingredient.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* アクションボタン */}
      <div className="px-4 pb-4">
        <button 
          onClick={() => {
            if (match_info.canMake) {
              router.push(`/recipes/${recipe.id}`);
            } else {
              // 買い物リスト機能は今後実装予定
              alert('買い物リスト機能は今後実装予定です');
            }
          }}
          className={`w-full py-2 px-4 rounded-md font-medium text-sm transition-colors ${
            match_info.canMake
              ? 'bg-green-600 hover:bg-green-700 text-white'
              : 'bg-orange-600 hover:bg-orange-700 text-white'
          }`}
        >
          {match_info.canMake ? '🍳 今すぐ作る' : '🛒 買い物リストに追加'}
        </button>
      </div>
    </div>
  );
}

export default function IngredientRecipesPage() {
  const params = useParams();
  const router = useRouter();
  const { 
    ingredientRecipes, 
    targetIngredient, 
    isLoadingIngredientRecipes, 
    error, 
    fetchRecipesByIngredient,
    clearError 
  } = useRecipeStore();

  const ingredientId = params.id as string;

  useEffect(() => {
    if (ingredientId) {
      fetchRecipesByIngredient(parseInt(ingredientId), 1); // family_id = 1 (固定)
    }
  }, [ingredientId, fetchRecipesByIngredient]);

  const handleBack = () => {
    router.back();
  };

  const getUrgencyLevel = (expiresInDays: number) => {
    if (expiresInDays < 0) return { text: '期限切れ', color: 'text-red-600', bgColor: 'bg-red-50' };
    if (expiresInDays === 0) return { text: '今日まで', color: 'text-red-600', bgColor: 'bg-red-50' };
    if (expiresInDays === 1) return { text: '明日まで', color: 'text-orange-600', bgColor: 'bg-orange-50' };
    if (expiresInDays <= 3) return { text: `${expiresInDays}日後`, color: 'text-yellow-600', bgColor: 'bg-yellow-50' };
    return { text: `${expiresInDays}日後`, color: 'text-green-600', bgColor: 'bg-green-50' };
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
              onClick={() => {
                clearError();
                if (ingredientId) {
                  fetchRecipesByIngredient(parseInt(ingredientId), 1);
                }
              }}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              再試行
            </button>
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
            <h1 className="text-lg font-semibold text-gray-900">
              {targetIngredient?.name || '食材'}を使うレシピ
            </h1>
            {targetIngredient && (
              <p className="text-sm text-gray-500">
                在庫: {targetIngredient.available_quantity}{targetIngredient.unit}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 食材情報カード */}
      {targetIngredient && (
        <div className="p-4 pb-0">
          <div className={`rounded-lg p-4 mb-4 ${getUrgencyLevel(targetIngredient.expires_in_days).bgColor}`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-gray-900">{targetIngredient.name}</h2>
                <p className="text-sm text-gray-600">
                  在庫量: {targetIngredient.available_quantity}{targetIngredient.unit} • {targetIngredient.category}
                </p>
              </div>
              <div className="text-right">
                <span className={`text-sm font-medium ${getUrgencyLevel(targetIngredient.expires_in_days).color}`}>
                  期限: {getUrgencyLevel(targetIngredient.expires_in_days).text}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* レシピ一覧 */}
      <div className="p-4">
        {isLoadingIngredientRecipes ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-lg p-4 animate-pulse">
                <div className="h-6 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : ingredientRecipes.length === 0 ? (
          <div className="bg-white rounded-lg p-8 text-center">
            <div className="text-gray-400 text-4xl mb-4">🍽️</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">レシピが見つかりません</h3>
            <p className="text-gray-600">
              {targetIngredient?.name}を使用するレシピがありません。<br />
              他の食材と組み合わせてレシピを探してみてください。
            </p>
          </div>
        ) : (
          <>
            {/* 統計情報 */}
            <div className="bg-white rounded-lg p-4 mb-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {ingredientRecipes.filter(r => r.match_info.canMake).length}
                  </div>
                  <div className="text-sm text-gray-600">完全に作れる</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {ingredientRecipes.length}
                  </div>
                  <div className="text-sm text-gray-600">総レシピ数</div>
                </div>
              </div>
            </div>

            {/* レシピリスト */}
            <div className="space-y-4">
              {ingredientRecipes.map((recipe) => (
                <IngredientRecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}