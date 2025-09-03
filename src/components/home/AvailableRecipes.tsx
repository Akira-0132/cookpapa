'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRecipeStore } from '@/store/recipes';
import { RecipeMatch } from '@/types';
import { Clock, Users, ChefHat, ArrowRight } from 'lucide-react';

const AvailableRecipes: React.FC = () => {
  const router = useRouter();
  const { recipes, isLoading, error, fetchRecipes, clearError } = useRecipeStore();

  useEffect(() => {
    // レシピがまだ取得されていない場合のみ取得
    if (recipes && recipes.length === 0 && !isLoading) {
      fetchRecipes();
    }
  }, [recipes, isLoading, fetchRecipes]);

  // 作れるレシピを優先し、最大3件表示
  const displayRecipes = React.useMemo(() => {
    if (!recipes || !Array.isArray(recipes)) {
      return [];
    }
    
    const canMakeRecipes = recipes.filter(recipe => recipe && recipe.canMake).slice(0, 3);
    if (canMakeRecipes.length === 3) {
      return canMakeRecipes;
    }
    
    // 作れるレシピが3件未満の場合、一部不足レシピも含める
    const partialRecipes = recipes.filter(recipe => recipe && !recipe.canMake);
    return [...canMakeRecipes, ...partialRecipes].slice(0, 3);
  }, [recipes]);

  // 調理時間のフォーマット
  const formatCookTime = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}分`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}時間${remainingMinutes}分` : `${hours}時間`;
  };

  // 材料充足率の計算
  const calculateSatisfactionRate = (recipe: RecipeMatch) => {
    const totalIngredients = recipe.availableIngredients.length + recipe.missingIngredients.length;
    return totalIngredients > 0 ? Math.round((recipe.availableIngredients.length / totalIngredients) * 100) : 0;
  };

  // レシピカードコンポーネント
  const RecipeQuickCard: React.FC<{ recipe: RecipeMatch }> = ({ recipe }) => {
    const satisfactionRate = calculateSatisfactionRate(recipe);
    const cookTime = recipe.recipe.cooking_time_minutes || 0;
    const servings = recipe.recipe.serves || 1;

    return (
      <div className={`bg-white rounded-lg border transition-all duration-200 hover:shadow-md p-4 ${
        recipe.canMake ? 'border-green-200 hover:border-green-300' : 'border-orange-200 hover:border-orange-300'
      }`}>
        {/* レシピ名とステータス */}
        <div className="flex items-start justify-between mb-2">
          <h4 className="font-medium text-gray-900 text-sm leading-tight flex-1" style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}>
            {recipe.recipe.name}
          </h4>
          {recipe.canMake && (
            <span className="ml-2 flex-shrink-0 bg-green-100 text-green-700 text-xs font-medium px-2 py-1 rounded-full">
              作れる！
            </span>
          )}
        </div>

        {/* レシピ情報 */}
        <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{formatCookTime(cookTime)}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            <span>{servings}人分</span>
          </div>
        </div>

        {/* 材料充足率 */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600">材料充足率</span>
            <span className={`text-xs font-medium ${
              satisfactionRate === 100 ? 'text-green-600' : 'text-orange-600'
            }`}>
              {satisfactionRate}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full transition-all duration-300 ${
                satisfactionRate === 100 ? 'bg-green-500' : 'bg-orange-500'
              }`}
              style={{ width: `${satisfactionRate}%` }}
            />
          </div>
        </div>

        {/* アクションボタン */}
        <button 
          onClick={() => {
            if (recipe.canMake) {
              router.push(`/recipes/${recipe.recipe.id}`);
            } else {
              // 買い物リスト機能は今後実装予定
              alert('買い物リスト機能は今後実装予定です');
            }
          }}
          className={`w-full py-2 px-3 rounded-md text-xs font-medium transition-colors ${
            recipe.canMake
              ? 'bg-green-600 hover:bg-green-700 text-white'
              : 'bg-orange-600 hover:bg-orange-700 text-white'
          }`}
        >
          {recipe.canMake ? '🍳 作る' : '🛒 買い物リスト'}
        </button>
      </div>
    );
  };

  // エラー状態
  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4 mx-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900">今すぐ作れる料理</h2>
          </div>
        </div>
        <div className="text-center py-4">
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button
            onClick={() => {
              clearError();
              fetchRecipes();
            }}
            className="text-sm bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
          >
            再試行
          </button>
        </div>
      </div>
    );
  }

  // ローディング状態
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4 mx-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900">今すぐ作れる料理</h2>
          </div>
        </div>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-3"></div>
          <p className="text-sm text-gray-600">レシピを検索中...</p>
        </div>
      </div>
    );
  }

  // レシピがない場合
  if (displayRecipes.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-4 mx-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900">今すぐ作れる料理</h2>
          </div>
        </div>
        <div className="text-center py-6">
          <div className="text-4xl mb-3">🍽️</div>
          <p className="text-sm text-gray-600 mb-4">
            現在の食材では作れるレシピがありません
          </p>
          <Link
            href="/recipes"
            className="inline-flex items-center gap-2 text-sm bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
          >
            <span>レシピを探す</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  // メインUI
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 mx-4 mb-4">
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <ChefHat className="w-5 h-5 text-green-600" />
          <h2 className="text-lg font-semibold text-gray-900">今すぐ作れる料理</h2>
          {recipes && recipes.filter(r => r.canMake).length > 0 && (
            <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
              {recipes.filter(r => r.canMake).length}件
            </span>
          )}
        </div>
        <Link
          href="/recipes"
          className="flex items-center gap-1 text-sm text-green-600 hover:text-green-700 font-medium transition-colors"
        >
          <span>すべて見る</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* レシピカード */}
      <div className="grid gap-3">
        {displayRecipes.map((recipe) => (
          <RecipeQuickCard key={recipe.recipe.id} recipe={recipe} />
        ))}
      </div>

      {/* すべてのレシピを見るリンク */}
      <div className="mt-4 pt-3 border-t border-gray-100">
        <Link
          href="/recipes"
          className="flex items-center justify-center gap-2 w-full py-2 px-4 text-sm font-medium text-green-600 hover:text-green-700 hover:bg-green-50 rounded-md transition-colors"
        >
          <span>すべてのレシピを見る</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

export default AvailableRecipes;