'use client';

import React, { useEffect } from 'react';
import { useRecipeStore } from '@/store/recipes';
import Header from '@/components/layout/Header';
import BottomNavigation from '@/components/layout/BottomNavigation';
import RecipeCard from '@/components/recipes/RecipeCard';
import FloatingActionButton from '@/components/ui/FloatingActionButton';

const RecipesPage: React.FC = () => {
  const { recipes, isLoading, error, fetchRecipes, clearError } = useRecipeStore();

  useEffect(() => {
    fetchRecipes();
  }, [fetchRecipes]);

  // レシピを作れるかどうかで分類
  const canMakeRecipes = recipes.filter(recipe => recipe.canMake);
  const partialRecipes = recipes.filter(recipe => !recipe.canMake);

  const handleRetry = () => {
    clearError();
    fetchRecipes();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="レシピ" />
      
      <main className="pt-16 pb-24 px-4">
        {/* 期限切れ食材のレシピへのリンク */}
        <div className="mb-6">
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <h3 className="font-medium text-orange-800">期限切れ食材の活用</h3>
                  <p className="text-sm text-orange-700">期限が近い食材を使ったレシピを提案します</p>
                </div>
              </div>
              <button
                onClick={() => window.location.href = '/recipes/expiring'}
                className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                レシピを見る
              </button>
            </div>
          </div>
        </div>

        {/* エラー表示 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-red-500">⚠️</span>
              <h3 className="text-red-800 font-medium">エラーが発生しました</h3>
            </div>
            <p className="text-red-700 text-sm mb-3">{error}</p>
            <button
              onClick={handleRetry}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              再試行
            </button>
          </div>
        )}

        {/* ローディング状態 */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
            <p className="text-gray-600">レシピを検索しています...</p>
          </div>
        )}

        {/* レシピが見つからない場合 */}
        {!isLoading && !error && recipes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="text-6xl mb-4">🍽️</div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">レシピが見つかりません</h3>
            <p className="text-gray-600 text-center mb-4">
              現在の食材では作れるレシピがありません。<br />
              食材を追加してみましょう。
            </p>
            <button
              onClick={() => window.location.href = '/'}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-md font-medium transition-colors"
            >
              食材を追加する
            </button>
          </div>
        )}

        {/* 今すぐ作れる料理 */}
        {!isLoading && !error && canMakeRecipes.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">✨</span>
              <h2 className="text-xl font-bold text-gray-900">今すぐ作れる料理</h2>
              <span className="bg-green-100 text-green-800 text-sm font-medium px-2 py-1 rounded-full">
                {canMakeRecipes.length}件
              </span>
            </div>
            <div className="grid gap-4">
              {canMakeRecipes.map((recipe) => (
                <RecipeCard key={recipe.recipe.id} recipe={recipe} />
              ))}
            </div>
          </section>
        )}

        {/* あと少しで作れる料理 */}
        {!isLoading && !error && partialRecipes.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">🧡</span>
              <h2 className="text-xl font-bold text-gray-900">あと少しで作れる料理</h2>
              <span className="bg-orange-100 text-orange-800 text-sm font-medium px-2 py-1 rounded-full">
                {partialRecipes.length}件
              </span>
            </div>
            <div className="grid gap-4">
              {partialRecipes.map((recipe) => (
                <RecipeCard key={recipe.recipe.id} recipe={recipe} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* フローティングアクションボタン（将来の検索・フィルタ機能用） */}
      <FloatingActionButton
        icon="🔍"
        onClick={() => {
          // Phase 2.4で実装予定
          console.log('検索・フィルタ機能は Phase 2.4 で実装予定');
        }}
        className="bottom-32"
      />

      <BottomNavigation />
    </div>
  );
};

export default RecipesPage;