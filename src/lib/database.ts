import Database from 'better-sqlite3';
import path from 'path';
import { AppError } from '@/types';

const DB_PATH = process.env.NODE_ENV === 'production' 
  ? path.join(process.cwd(), 'data', 'cookpapa.db')
  : path.join(process.cwd(), 'cookpapa.dev.db');

// データベースインスタンス
let db: Database.Database | null = null;

export const initDatabase = async (): Promise<Database.Database> => {
  if (db) {
    return db;
  }

  try {
    db = new Database(DB_PATH);
    
    // UTF-8エンコーディングを設定
    db.pragma('encoding = "UTF-8"');
    db.pragma('journal_mode = WAL');
    db.pragma('synchronous = NORMAL');
    
    console.log('SQLiteデータベースに接続しました');
    
    // テーブル作成
    await createTables(db);
    return db;
  } catch (err) {
    console.error('データベース接続エラー:', err);
    throw new AppError('データベースに接続できませんでした', 500, 'DB_CONNECTION_ERROR');
  }
};

const createTables = async (database: Database.Database): Promise<void> => {
  try {
    const tables = [
      // ファミリーテーブル
      `CREATE TABLE IF NOT EXISTS families (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // 食材マスタテーブル
      `CREATE TABLE IF NOT EXISTS food_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL CHECK (category IN ('野菜', '肉類', '魚類', '乳製品', '卵類', '穀類', '調味料', 'その他')),
        default_expiry_days INTEGER NOT NULL DEFAULT 7,
        recognition_keywords TEXT NOT NULL,
        nutritional_info TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // 在庫テーブル
      `CREATE TABLE IF NOT EXISTS inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        family_id INTEGER NOT NULL,
        food_item_id INTEGER NOT NULL,
        quantity REAL NOT NULL CHECK (quantity > 0),
        unit TEXT NOT NULL,
        expiry_date DATE NOT NULL,
        purchase_date DATE,
        location TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (family_id) REFERENCES families (id) ON DELETE CASCADE,
        FOREIGN KEY (food_item_id) REFERENCES food_items (id) ON DELETE CASCADE
      )`,
      
      // レシピテーブル
      `CREATE TABLE IF NOT EXISTS recipes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        cooking_time_minutes INTEGER NOT NULL CHECK (cooking_time_minutes > 0),
        difficulty_level TEXT NOT NULL CHECK (difficulty_level IN ('簡単', '普通', '難しい')),
        serves INTEGER NOT NULL CHECK (serves > 0),
        instructions TEXT NOT NULL,
        image_url TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // レシピ食材テーブル
      `CREATE TABLE IF NOT EXISTS recipe_ingredients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        recipe_id INTEGER NOT NULL,
        food_item_id INTEGER NOT NULL,
        quantity REAL NOT NULL CHECK (quantity > 0),
        unit TEXT NOT NULL,
        notes TEXT,
        FOREIGN KEY (recipe_id) REFERENCES recipes (id) ON DELETE CASCADE,
        FOREIGN KEY (food_item_id) REFERENCES food_items (id) ON DELETE CASCADE,
        UNIQUE(recipe_id, food_item_id)
      )`,
      
      // 認識履歴テーブル
      `CREATE TABLE IF NOT EXISTS recognition_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        family_id INTEGER NOT NULL,
        image_url TEXT,
        recognition_result TEXT NOT NULL,
        user_corrections TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (family_id) REFERENCES families (id) ON DELETE CASCADE
      )`,

      // 調理履歴テーブル
      `CREATE TABLE IF NOT EXISTS cooking_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        family_id INTEGER NOT NULL,
        recipe_id INTEGER NOT NULL,
        servings INTEGER NOT NULL CHECK (servings > 0),
        consumed_items TEXT NOT NULL, -- JSON array of {food_item_id, quantity, unit, inventory_changes: [{inventory_id, consumed, remained}]}
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (family_id) REFERENCES families (id) ON DELETE CASCADE,
        FOREIGN KEY (recipe_id) REFERENCES recipes (id) ON DELETE CASCADE
      )`
    ];

    console.log('テーブル作成を開始します...');
    
    // テーブル作成
    for (const sql of tables) {
      database.exec(sql);
    }
    console.log('テーブル作成完了');

    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_inventory_family_id ON inventory (family_id)',
      'CREATE INDEX IF NOT EXISTS idx_inventory_food_item_id ON inventory (food_item_id)',
      'CREATE INDEX IF NOT EXISTS idx_inventory_expiry_date ON inventory (expiry_date)',
      'CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id ON recipe_ingredients (recipe_id)',
      'CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_food_item_id ON recipe_ingredients (food_item_id)',
      'CREATE INDEX IF NOT EXISTS idx_food_items_category ON food_items (category)',
      'CREATE INDEX IF NOT EXISTS idx_recognition_history_family_id ON recognition_history (family_id)',
      'CREATE INDEX IF NOT EXISTS idx_recognition_history_created_at ON recognition_history (created_at)',
      'CREATE INDEX IF NOT EXISTS idx_cooking_history_family_id ON cooking_history (family_id)',
      'CREATE INDEX IF NOT EXISTS idx_cooking_history_recipe_id ON cooking_history (recipe_id)',
      'CREATE INDEX IF NOT EXISTS idx_cooking_history_created_at ON cooking_history (created_at)'
    ];

    // インデックス作成
    for (const sql of indexes) {
      database.exec(sql);
    }
    console.log('インデックス作成完了');

    const triggers = [
      // 在庫テーブルのupdated_at自動更新
      `CREATE TRIGGER IF NOT EXISTS update_inventory_timestamp
        AFTER UPDATE ON inventory
        BEGIN
          UPDATE inventory SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END`,
      
      // 食材マスタテーブルのupdated_at自動更新
      `CREATE TRIGGER IF NOT EXISTS update_food_items_timestamp
        AFTER UPDATE ON food_items
        BEGIN
          UPDATE food_items SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END`,
      
      // レシピテーブルのupdated_at自動更新
      `CREATE TRIGGER IF NOT EXISTS update_recipes_timestamp
        AFTER UPDATE ON recipes
        BEGIN
          UPDATE recipes SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END`,
      
      // ファミリーテーブルのupdated_at自動更新
      `CREATE TRIGGER IF NOT EXISTS update_families_timestamp
        AFTER UPDATE ON families
        BEGIN
          UPDATE families SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
        END`
    ];

    // トリガー作成
    for (const sql of triggers) {
      database.exec(sql);
    }
    console.log('トリガー作成完了');
    
    console.log('データベース初期化完了');
  } catch (error) {
    console.error('テーブル作成エラー:', error);
    throw new AppError('データベーステーブルの作成に失敗しました', 500, 'TABLE_CREATION_ERROR');
  }
};

export const getDatabase = async (): Promise<Database.Database> => {
  if (!db) {
    return await initDatabase();
  }
  return db;
};

// クエリ実行のヘルパー関数
export const runQuery = async <T = any>(sql: string, params: any[] = []): Promise<T[]> => {
  try {
    const database = await getDatabase();
    const stmt = database.prepare(sql);
    const rows = stmt.all(params) as T[];
    return rows;
  } catch (error) {
    console.error('クエリ実行エラー:', error);
    throw new AppError('データベースクエリの実行に失敗しました', 500, 'QUERY_ERROR');
  }
};

export const runInsert = async (sql: string, params: any[] = []): Promise<number> => {
  try {
    const database = await getDatabase();
    const stmt = database.prepare(sql);
    const result = stmt.run(params);
    return result.lastInsertRowid as number;
  } catch (error) {
    console.error('INSERT実行エラー:', error);
    throw new AppError('データの挿入に失敗しました', 500, 'INSERT_ERROR');
  }
};

export const runUpdate = async (sql: string, params: any[] = []): Promise<number> => {
  try {
    const database = await getDatabase();
    const stmt = database.prepare(sql);
    const result = stmt.run(params);
    return result.changes;
  } catch (error) {
    console.error('UPDATE実行エラー:', error);
    throw new AppError('データの更新に失敗しました', 500, 'UPDATE_ERROR');
  }
};

export const runDelete = async (sql: string, params: any[] = []): Promise<number> => {
  try {
    const database = await getDatabase();
    const stmt = database.prepare(sql);
    const result = stmt.run(params);
    return result.changes;
  } catch (error) {
    console.error('DELETE実行エラー:', error);
    throw new AppError('データの削除に失敗しました', 500, 'DELETE_ERROR');
  }
};

// データベース接続を閉じる
export const closeDatabase = (): Promise<void> => {
  return new Promise((resolve) => {
    if (db) {
      db.close();
      db = null;
      console.log('データベース接続を閉じました');
    }
    resolve();
  });
};

// データベースを完全にリセット（テーブル削除＋再作成）
export const resetDatabase = async (): Promise<void> => {
  const database = await getDatabase();
  
  console.log('データベースをリセットしています...');
  
  // 全テーブル削除
  const tables = ['inventory', 'recipe_ingredients', 'recipes', 'food_items', 'families'];
  for (const table of tables) {
    try {
      database.exec(`DROP TABLE IF EXISTS ${table}`);
    } catch (err) {
      console.warn(`テーブル ${table} の削除で警告:`, err);
    }
  }
  
  // テーブル再作成
  await createTables(database);
  
  console.log('データベースリセット完了');
};

// プロセス終了時にデータベース接続を閉じる
process.on('SIGINT', async () => {
  await closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closeDatabase();
  process.exit(0);
});