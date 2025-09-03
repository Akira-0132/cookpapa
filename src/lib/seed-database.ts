import { runQuery, runInsert, initDatabase } from './database';
import { INITIAL_FOOD_ITEMS, INITIAL_RECIPES, INITIAL_RECIPE_INGREDIENTS, DEFAULT_FAMILY, INITIAL_INVENTORY_ITEMS } from './seed-data';
import { Family, FoodItem, Recipe } from '@/types';

export const seedDatabase = async (): Promise<void> => {
  try {
    console.log('データベースの初期化を開始します...');
    
    // データベース初期化
    await initDatabase();
    
    // 既存のデータをチェック
    const existingFamilies = await runQuery<Family>('SELECT * FROM families LIMIT 1');
    const existingFoodItems = await runQuery<FoodItem>('SELECT * FROM food_items LIMIT 1');
    const existingRecipes = await runQuery<Recipe>('SELECT * FROM recipes LIMIT 1');
    
    // デフォルトファミリーの作成
    if (existingFamilies.length === 0) {
      console.log('デフォルトファミリーを作成しています...');
      await runInsert(
        'INSERT INTO families (name) VALUES (?)',
        [DEFAULT_FAMILY.name]
      );
      console.log('デフォルトファミリーを作成しました');
    }
    
    // 食材マスタデータの投入
    if (existingFoodItems.length === 0) {
      console.log('食材マスタデータを投入しています...');
      
      for (const foodItem of INITIAL_FOOD_ITEMS) {
        await runInsert(
          `INSERT INTO food_items (name, category, default_expiry_days, recognition_keywords, nutritional_info)
           VALUES (?, ?, ?, ?, ?)`,
          [
            foodItem.name,
            foodItem.category,
            foodItem.default_expiry_days,
            JSON.stringify(foodItem.recognition_keywords),
            JSON.stringify(foodItem.nutritional_info)
          ]
        );
      }
      
      console.log(`${INITIAL_FOOD_ITEMS.length}件の食材マスタデータを投入しました`);
    }
    
    // レシピデータの投入
    if (existingRecipes.length === 0) {
      console.log('レシピデータを投入しています...');
      
      for (const recipe of INITIAL_RECIPES) {
        const recipeId = await runInsert(
          `INSERT INTO recipes (name, description, cooking_time_minutes, difficulty_level, serves, instructions, image_url, tags)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            recipe.name,
            recipe.description,
            recipe.cooking_time_minutes,
            recipe.difficulty_level,
            recipe.serves,
            JSON.stringify(recipe.instructions),
            recipe.image_url,
            JSON.stringify(recipe.tags)
          ]
        );
        
        console.log(`レシピ「${recipe.name}」を作成しました (ID: ${recipeId})`);
      }
      
      console.log(`${INITIAL_RECIPES.length}件のレシピデータを投入しました`);
      
      // レシピ食材データの投入
      console.log('レシピ食材データを投入しています...');
      
      for (const ingredient of INITIAL_RECIPE_INGREDIENTS) {
        await runInsert(
          `INSERT INTO recipe_ingredients (recipe_id, food_item_id, quantity, unit, notes)
           VALUES (?, ?, ?, ?, ?)`,
          [
            ingredient.recipe_id,
            ingredient.food_item_id,
            ingredient.quantity,
            ingredient.unit,
            ingredient.notes
          ]
        );
      }
      
      console.log(`${INITIAL_RECIPE_INGREDIENTS.length}件のレシピ食材データを投入しました`);
    }
    
    // 在庫データの投入
    const existingInventory = await runQuery('SELECT * FROM inventory LIMIT 1');
    if (existingInventory.length === 0) {
      console.log('サンプル在庫データを投入しています...');
      
      for (const inventoryItem of INITIAL_INVENTORY_ITEMS) {
        await runInsert(
          `INSERT INTO inventory (family_id, food_item_id, quantity, unit, expiry_date, purchase_date, location, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            inventoryItem.family_id,
            inventoryItem.food_item_id,
            inventoryItem.quantity,
            inventoryItem.unit,
            inventoryItem.expiry_date,
            inventoryItem.purchase_date,
            inventoryItem.location,
            inventoryItem.notes
          ]
        );
      }
      
      console.log(`${INITIAL_INVENTORY_ITEMS.length}件のサンプル在庫データを投入しました`);
    }
    
    console.log('データベースの初期化が完了しました！');
    
  } catch (error) {
    console.error('データベース初期化エラー:', error);
    throw error;
  }
};

// データベースの状態を確認する関数
export const checkDatabaseStatus = async (): Promise<{
  families: number;
  foodItems: number;
  recipes: number;
  recipeIngredients: number;
  inventory: number;
}> => {
  const [
    familiesCount,
    foodItemsCount,
    recipesCount,
    recipeIngredientsCount,
    inventoryCount
  ] = await Promise.all([
    runQuery<{ count: number }>('SELECT COUNT(*) as count FROM families'),
    runQuery<{ count: number }>('SELECT COUNT(*) as count FROM food_items'),
    runQuery<{ count: number }>('SELECT COUNT(*) as count FROM recipes'),
    runQuery<{ count: number }>('SELECT COUNT(*) as count FROM recipe_ingredients'),
    runQuery<{ count: number }>('SELECT COUNT(*) as count FROM inventory')
  ]);

  return {
    families: familiesCount[0].count,
    foodItems: foodItemsCount[0].count,
    recipes: recipesCount[0].count,
    recipeIngredients: recipeIngredientsCount[0].count,
    inventory: inventoryCount[0].count
  };
};

// メインの実行関数（直接実行される場合）
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('シーディング完了');
      process.exit(0);
    })
    .catch((error) => {
      console.error('シーディングエラー:', error);
      process.exit(1);
    });
}