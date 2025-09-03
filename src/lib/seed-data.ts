import { FoodItem, Recipe, RecipeIngredient } from '@/types';

// 認識対象食材（10種類）のマスタデータ
export const INITIAL_FOOD_ITEMS: Omit<FoodItem, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: 'にんじん',
    category: '野菜',
    default_expiry_days: 14,
    recognition_keywords: ['にんじん', 'ニンジン', '人参', 'carrot', 'Carrot', 'CARROT'],
    nutritional_info: {
      calories_per_100g: 37,
      protein_per_100g: 0.7,
      carbs_per_100g: 8.3,
      fat_per_100g: 0.2,
      fiber_per_100g: 2.8
    }
  },
  {
    name: 'じゃがいも',
    category: '野菜',
    default_expiry_days: 21,
    recognition_keywords: ['じゃがいも', 'ジャガイモ', '馬鈴薯', 'potato', 'Potato', 'POTATO'],
    nutritional_info: {
      calories_per_100g: 76,
      protein_per_100g: 1.6,
      carbs_per_100g: 17.6,
      fat_per_100g: 0.1,
      fiber_per_100g: 1.3
    }
  },
  {
    name: 'たまねぎ',
    category: '野菜',
    default_expiry_days: 30,
    recognition_keywords: ['たまねぎ', 'タマネギ', '玉ねぎ', '玉葱', 'onion', 'Onion', 'ONION'],
    nutritional_info: {
      calories_per_100g: 37,
      protein_per_100g: 1.0,
      carbs_per_100g: 8.8,
      fat_per_100g: 0.1,
      fiber_per_100g: 1.6
    }
  },
  {
    name: '鶏むね肉',
    category: '肉類',
    default_expiry_days: 3,
    recognition_keywords: ['鶏むね肉', '鶏胸肉', 'とりむね', 'chicken breast', 'Chicken Breast', 'CHICKEN BREAST'],
    nutritional_info: {
      calories_per_100g: 108,
      protein_per_100g: 22.3,
      carbs_per_100g: 0.0,
      fat_per_100g: 1.5,
      fiber_per_100g: 0.0
    }
  },
  {
    name: '鶏もも肉',
    category: '肉類',
    default_expiry_days: 3,
    recognition_keywords: ['鶏もも肉', '鶏腿肉', 'とりもも', 'chicken thigh', 'Chicken Thigh', 'CHICKEN THIGH'],
    nutritional_info: {
      calories_per_100g: 200,
      protein_per_100g: 16.2,
      carbs_per_100g: 0.0,
      fat_per_100g: 14.0,
      fiber_per_100g: 0.0
    }
  },
  {
    name: 'たまご',
    category: '卵類',
    default_expiry_days: 14,
    recognition_keywords: ['たまご', 'タマゴ', '卵', 'egg', 'Egg', 'EGG'],
    nutritional_info: {
      calories_per_100g: 151,
      protein_per_100g: 12.3,
      carbs_per_100g: 0.3,
      fat_per_100g: 10.3,
      fiber_per_100g: 0.0
    }
  },
  {
    name: '米',
    category: '穀類',
    default_expiry_days: 365,
    recognition_keywords: ['米', 'こめ', 'コメ', 'rice', 'Rice', 'RICE'],
    nutritional_info: {
      calories_per_100g: 358,
      protein_per_100g: 6.1,
      carbs_per_100g: 77.6,
      fat_per_100g: 0.9,
      fiber_per_100g: 0.5
    }
  },
  {
    name: '醤油',
    category: '調味料',
    default_expiry_days: 730,
    recognition_keywords: ['醤油', 'しょうゆ', 'ショウユ', 'soy sauce', 'Soy Sauce', 'SOY SAUCE'],
    nutritional_info: {
      calories_per_100g: 71,
      protein_per_100g: 10.7,
      carbs_per_100g: 7.8,
      fat_per_100g: 0.0,
      fiber_per_100g: 0.0
    }
  },
  {
    name: '塩',
    category: '調味料',
    default_expiry_days: 1825, // 5年
    recognition_keywords: ['塩', 'しお', 'シオ', 'salt'],
    nutritional_info: {
      calories_per_100g: 0,
      protein_per_100g: 0.0,
      carbs_per_100g: 0.0,
      fat_per_100g: 0.0,
      fiber_per_100g: 0.0
    }
  },
  {
    name: 'サラダ油',
    category: '調味料',
    default_expiry_days: 365,
    recognition_keywords: ['サラダ油', 'サラダあぶら', '植物油', 'vegetable oil'],
    nutritional_info: {
      calories_per_100g: 921,
      protein_per_100g: 0.0,
      carbs_per_100g: 0.0,
      fat_per_100g: 100.0,
      fiber_per_100g: 0.0
    }
  }
];

// サンプルレシピ（5種類）
export const INITIAL_RECIPES: Omit<Recipe, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: '親子丼',
    description: 'ふわふわ卵と鶏肉の絶品どんぶり',
    cooking_time_minutes: 20,
    difficulty_level: '簡単',
    serves: 2,
    instructions: [
      '鶏もも肉を一口大に切る',
      'たまねぎを薄切りにする',
      'フライパンに油を熱し、鶏肉を炒める',
      'たまねぎを加えて炒める',
      '醤油、みりん、だし汁を加えて煮込む',
      '溶き卵を回しかけて半熟状になったら火を止める',
      'ご飯の上にのせて完成'
    ],
    image_url: '/images/recipes/oyakodon.jpg',
    tags: ['和食', 'どんぶり', '鶏肉', '卵']
  },
  {
    name: 'チキンカレー',
    description: '野菜たっぷりのまろやかチキンカレー',
    cooking_time_minutes: 45,
    difficulty_level: '普通',
    serves: 4,
    instructions: [
      '鶏もも肉を一口大に切る',
      'じゃがいも、にんじん、たまねぎを乱切りにする',
      '鍋に油を熱し、たまねぎを炒める',
      '鶏肉を加えて色が変わるまで炒める',
      'じゃがいも、にんじんを加えて炒める',
      '水を加えて20分煮込む',
      'カレールーを加えて10分煮込む',
      'ご飯と一緒に盛り付けて完成'
    ],
    image_url: '/images/recipes/chicken-curry.jpg',
    tags: ['洋食', 'カレー', '鶏肉', '野菜']
  },
  {
    name: '肉じゃが',
    description: 'ほっこり温まる定番の家庭料理',
    cooking_time_minutes: 30,
    difficulty_level: '簡単',
    serves: 3,
    instructions: [
      'じゃがいもは皮をむいて乱切りにする',
      'にんじんは乱切り、たまねぎは薄切りにする',
      '鶏もも肉を一口大に切る',
      '鍋に油を熱し、肉を炒める',
      '野菜を加えて炒める',
      'だし汁、醤油、みりん、砂糖を加える',
      '落し蓋をして20分煮込む',
      '味を調えて完成'
    ],
    image_url: '/images/recipes/nikujaga.jpg',
    tags: ['和食', '煮物', '鶏肉', 'じゃがいも']
  },
  {
    name: '炒飯',
    description: 'パラパラご飯の絶品チャーハン',
    cooking_time_minutes: 15,
    difficulty_level: '簡単',
    serves: 2,
    instructions: [
      'たまごを溶いておく',
      'たまねぎをみじん切りにする',
      'フライパンに油を熱し、溶き卵を炒めて一度取り出す',
      '同じフライパンでたまねぎを炒める',
      'ご飯を加えて炒める',
      '卵を戻し入れて炒め合わせる',
      '醤油、塩で味付けして完成'
    ],
    image_url: '/images/recipes/fried-rice.jpg',
    tags: ['中華', '炒め物', '卵', 'ご飯']
  },
  {
    name: 'オムライス',
    description: 'とろとろ卵のふわふわオムライス',
    cooking_time_minutes: 25,
    difficulty_level: '普通',
    serves: 2,
    instructions: [
      'たまねぎをみじん切り、鶏むね肉を小さく切る',
      'フライパンに油を熱し、鶏肉を炒める',
      'たまねぎを加えて炒める',
      'ご飯を加えて炒め、ケチャップで味付け',
      '器に盛り付ける',
      '別のフライパンでオムレツを作る',
      'オムレツをご飯の上にのせる',
      'ケチャップをかけて完成'
    ],
    image_url: '/images/recipes/omuraisu.jpg',
    tags: ['洋食', '卵', '鶏肉', 'ケチャップ']
  }
];

// レシピ食材の関連データ
export const INITIAL_RECIPE_INGREDIENTS: Omit<RecipeIngredient, 'id'>[] = [
  // 親子丼 (recipe_id: 1)
  { recipe_id: 1, food_item_id: 5, quantity: 200, unit: 'g', notes: 'もも肉' }, // 鶏もも肉
  { recipe_id: 1, food_item_id: 3, quantity: 0.5, unit: '個', notes: '薄切り' }, // たまねぎ
  { recipe_id: 1, food_item_id: 6, quantity: 3, unit: '個' }, // たまご
  { recipe_id: 1, food_item_id: 7, quantity: 2, unit: '合' }, // 米
  { recipe_id: 1, food_item_id: 8, quantity: 30, unit: 'ml' }, // 醤油

  // チキンカレー (recipe_id: 2)
  { recipe_id: 2, food_item_id: 5, quantity: 400, unit: 'g' }, // 鶏もも肉
  { recipe_id: 2, food_item_id: 2, quantity: 2, unit: '個', notes: '中サイズ' }, // じゃがいも
  { recipe_id: 2, food_item_id: 1, quantity: 1, unit: '本' }, // にんじん
  { recipe_id: 2, food_item_id: 3, quantity: 1, unit: '個', notes: '大きめ' }, // たまねぎ
  { recipe_id: 2, food_item_id: 7, quantity: 4, unit: '合' }, // 米
  { recipe_id: 2, food_item_id: 10, quantity: 15, unit: 'ml' }, // サラダ油

  // 肉じゃが (recipe_id: 3)
  { recipe_id: 3, food_item_id: 5, quantity: 200, unit: 'g' }, // 鶏もも肉
  { recipe_id: 3, food_item_id: 2, quantity: 3, unit: '個' }, // じゃがいも
  { recipe_id: 3, food_item_id: 1, quantity: 1, unit: '本' }, // にんじん
  { recipe_id: 3, food_item_id: 3, quantity: 1, unit: '個' }, // たまねぎ
  { recipe_id: 3, food_item_id: 8, quantity: 45, unit: 'ml' }, // 醤油

  // 炒飯 (recipe_id: 4)
  { recipe_id: 4, food_item_id: 6, quantity: 2, unit: '個' }, // たまご
  { recipe_id: 4, food_item_id: 3, quantity: 0.5, unit: '個' }, // たまねぎ
  { recipe_id: 4, food_item_id: 7, quantity: 2, unit: '合' }, // 米
  { recipe_id: 4, food_item_id: 8, quantity: 15, unit: 'ml' }, // 醤油
  { recipe_id: 4, food_item_id: 9, quantity: 3, unit: 'g' }, // 塩
  { recipe_id: 4, food_item_id: 10, quantity: 15, unit: 'ml' }, // サラダ油

  // オムライス (recipe_id: 5)
  { recipe_id: 5, food_item_id: 4, quantity: 150, unit: 'g' }, // 鶏むね肉
  { recipe_id: 5, food_item_id: 3, quantity: 0.5, unit: '個' }, // たまねぎ
  { recipe_id: 5, food_item_id: 6, quantity: 4, unit: '個' }, // たまご
  { recipe_id: 5, food_item_id: 7, quantity: 2, unit: '合' }, // 米
  { recipe_id: 5, food_item_id: 10, quantity: 20, unit: 'ml' } // サラダ油
];

// デフォルトファミリー
export const DEFAULT_FAMILY = {
  name: 'デフォルトファミリー'
};

// サンプル在庫データ
export const INITIAL_INVENTORY_ITEMS = [
  {
    family_id: 1,
    food_item_id: 1, // にんじん
    quantity: 3,
    unit: '本',
    expiry_date: '2025-09-05',
    purchase_date: '2025-08-23',
    location: '冷蔵庫',
    notes: '新鮮'
  },
  {
    family_id: 1,
    food_item_id: 2, // じゃがいも
    quantity: 5,
    unit: '個',
    expiry_date: '2025-09-15',
    purchase_date: '2025-08-20',
    location: '冷蔵庫',
    notes: null
  },
  {
    family_id: 1,
    food_item_id: 3, // たまねぎ
    quantity: 2,
    unit: '個',
    expiry_date: '2025-09-20',
    purchase_date: '2025-08-22',
    location: '冷蔵庫',
    notes: null
  },
  {
    family_id: 1,
    food_item_id: 5, // 鶏もも肉
    quantity: 400,
    unit: 'g',
    expiry_date: '2025-08-27',
    purchase_date: '2025-08-25',
    location: '冷蔵庫',
    notes: '冷凍可能'
  },
  {
    family_id: 1,
    food_item_id: 6, // たまご
    quantity: 8,
    unit: '個',
    expiry_date: '2025-09-08',
    purchase_date: '2025-08-20',
    location: '冷蔵庫',
    notes: null
  },
  {
    family_id: 1,
    food_item_id: 7, // 米
    quantity: 2,
    unit: 'kg',
    expiry_date: '2026-02-01',
    purchase_date: '2025-08-15',
    location: '冷蔵庫',
    notes: '新米'
  },
  {
    family_id: 1,
    food_item_id: 8, // 醤油
    quantity: 500,
    unit: 'ml',
    expiry_date: '2026-08-01',
    purchase_date: '2025-07-01',
    location: '冷蔵庫',
    notes: '濃口醤油'
  }
];