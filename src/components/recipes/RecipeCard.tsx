import React from 'react';
import { useRouter } from 'next/navigation';
import { RecipeMatch } from '@/types';

interface RecipeCardProps {
  recipe: RecipeMatch;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe }) => {
  const router = useRouter();
  const { recipe: recipeData, availableIngredients, missingIngredients, canMake } = recipe;
  
  // 材料充足率の計算
  const totalIngredients = availableIngredients.length + missingIngredients.length;
  const satisfactionRate = totalIngredients > 0 ? Math.round((availableIngredients.length / totalIngredients) * 100) : 0;
  
  // 調理時間のフォーマット
  const formatCookTime = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}分`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}時間${remainingMinutes}分` : `${hours}時間`;
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border transition-all duration-200 hover:shadow-md ${
      canMake ? 'border-green-200 hover:border-green-300' : 'border-orange-200 hover:border-orange-300'
    }`}>
      {/* カードヘッダー */}
      <div className="p-4 pb-0">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 overflow-hidden" style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}>{recipeData.name}</h3>
          {canMake && (
            <span className="ml-2 flex-shrink-0 bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
              作れる！
            </span>
          )}
        </div>
        
        <p className="text-gray-600 text-sm overflow-hidden mb-3" style={{
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
        }}>{recipeData.description}</p>
        
        {/* レシピ情報 */}
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <span>⏰</span>
            <span>{formatCookTime(recipeData.cooking_time_minutes || 0)}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>📊</span>
            <span>{recipeData.difficulty_level || '普通'}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>🍽️</span>
            <span>{recipeData.serves || 1}人分</span>
          </div>
        </div>
      </div>

      {/* 材料充足率 */}
      <div className="px-4 pb-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">材料充足率</span>
          <span className={`text-sm font-semibold ${
            satisfactionRate === 100 ? 'text-green-600' : 'text-orange-600'
          }`}>
            {satisfactionRate}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              satisfactionRate === 100 ? 'bg-green-500' : 'bg-orange-500'
            }`}
            style={{ width: `${satisfactionRate}%` }}
          />
        </div>
      </div>

      {/* 材料情報 */}
      <div className="px-4 pb-4">
        {/* 利用可能な材料 */}
        {availableIngredients.length > 0 && (
          <div className="mb-3">
            <h4 className="text-sm font-medium text-green-700 mb-2 flex items-center gap-1">
              <span>✅</span>
              利用可能な材料 ({availableIngredients.length})
            </h4>
            <div className="flex flex-wrap gap-1">
              {availableIngredients.map((ingredient, index) => (
                <span
                  key={index}
                  className="inline-block bg-green-50 text-green-800 text-xs px-2 py-1 rounded"
                >
                  {ingredient.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 不足している材料 */}
        {missingIngredients.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-orange-700 mb-2 flex items-center gap-1">
              <span>⚠️</span>
              不足している材料 ({missingIngredients.length})
            </h4>
            <div className="flex flex-wrap gap-1">
              {missingIngredients.map((ingredient, index) => (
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
      </div>

      {/* アクションボタン */}
      <div className="px-4 pb-4">
        <button 
          onClick={() => {
            if (canMake) {
              router.push(`/recipes/${recipeData.id}`);
            } else {
              // 買い物リスト機能は今後実装予定
              alert('買い物リスト機能は今後実装予定です');
            }
          }}
          className={`w-full py-2 px-4 rounded-md font-medium text-sm transition-colors ${
            canMake
              ? 'bg-green-600 hover:bg-green-700 text-white'
              : 'bg-orange-600 hover:bg-orange-700 text-white'
          }`}
        >
          {canMake ? '🍳 今すぐ作る' : '🛒 買い物リストに追加'}
        </button>
      </div>
    </div>
  );
};

export default RecipeCard;