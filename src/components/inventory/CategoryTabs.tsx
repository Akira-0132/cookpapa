'use client';

import { FoodCategory } from '@/types';

interface CategoryTabsProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  availableCategories: string[];
}

export default function CategoryTabs({ selectedCategory, onCategoryChange, availableCategories }: CategoryTabsProps) {
  // 「すべて」を先頭に配置し、その他のカテゴリをアルファベット順にソート
  const sortedCategories = ['すべて', ...availableCategories.filter(cat => cat !== 'すべて').sort()];
  
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="flex overflow-x-auto scrollbar-hide px-4">
        {sortedCategories.map((category) => (
          <button
            key={category}
            onClick={() => onCategoryChange(category)}
            className={`flex-shrink-0 px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              selectedCategory === category
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {category}
          </button>
        ))}
      </div>
    </div>
  );
}