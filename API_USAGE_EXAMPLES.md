# FridgeChef UX改善 - 新しいAPIエンドポイント

## 概要
特定食材を使うレシピを効率的に検索し、期限切れ近い食材を活用するためのAPIエンドポイントを実装しました。

## 実装したAPI

### 1. 特定食材を使うレシピ取得API
**エンドポイント:** `GET /api/recipes/by-ingredient`

**目的:** 期限切れ近い食材（例：鶏もも肉）から直接関連レシピを表示

**クエリパラメータ:**
- `ingredient_id` (必須): 食材ID
- `family_id` (オプション): 家族ID（在庫情報によるマッチング分析を行う場合）
- `limit` (オプション): 取得レシピ数の上限（デフォルト: 20, 最大: 50）

**使用例:**
```bash
# 鶏もも肉（ID=5）を使うレシピを取得
curl "http://localhost:3000/api/recipes/by-ingredient?ingredient_id=5&family_id=1"
```

**レスポンス構造:**
```typescript
{
  success: true,
  data: {
    targetIngredient: {
      id: 5,
      name: "鶏もも肉",
      category: "肉類",
      available_quantity: 400,
      unit: "g",
      expires_in_days: -0.69  // マイナス = 期限切れ
    },
    recipes: [
      {
        id: 3,
        name: "肉じゃが",
        description: "ほっこり温まる定番の家庭料理",
        // ... その他レシピ情報
        match_info: {
          canMake: true,                    // 完全に作れるか
          match_percentage: 1.0,            // マッチ率（0-1）
          available_ingredients_count: 5,   // 利用可能な食材数
          missing_ingredients_count: 0,     // 不足食材数
          target_ingredient_info: {
            food_item_id: 5,
            name: "鶏もも肉",
            quantity_needed: 200,
            quantity_available: 400,
            unit: "g",
            expires_in_days: -0.69
          },
          missing_ingredients: []           // 不足している食材リスト
        }
      }
    ],
    canMakeCount: 1,      // 完全に作れるレシピ数
    totalCount: 3         // 総レシピ数
  },
  message: "鶏もも肉を使うレシピを3件取得しました（完全に作れるもの: 1件）"
}
```

### 2. 期限切れ近い食材を使うレシピ優先表示API
**エンドポイント:** `GET /api/recipes/for-expiring`

**目的:** 期限切れ近い食材を優先的に消費できるレシピを緊急度順で表示

**クエリパラメータ:**
- `family_id` (必須): 家族ID
- `urgency_days` (オプション): 緊急度の日数基準（デフォルト: 7日以内）
- `limit` (オプション): 取得レシピ数の上限（デフォルト: 20, 最大: 50）

**使用例:**
```bash
# 7日以内に期限切れとなる食材を使うレシピを取得
curl "http://localhost:3000/api/recipes/for-expiring?family_id=1&urgency_days=7"
```

**レスポンス構造:**
```typescript
{
  success: true,
  data: {
    expiringIngredients: [
      {
        id: 5,
        name: "鶏もも肉",
        category: "肉類",
        expires_in_days: -0.69,
        quantity: 400,
        unit: "g",
        urgency_level: 5  // 1:普通, 2:1週間以内, 3:3日以内, 4:明日, 5:期限切れ
      }
    ],
    recipes: [
      {
        // レシピ情報と match_info（上記と同じ構造）
      }
    ],
    totalRecipeCount: 3
  },
  message: "期限切れ近い食材1種類を使うレシピを3件取得しました（完全に作れるもの: 1件）"
}
```

## 機能特徴

### 1. インテリジェントなマッチング分析
- 在庫の数量・単位まで考慮した詳細マッチング
- 作れるレシピと部分的に作れるレシピを明確に分類
- 不足食材の詳細情報（必要量と在庫量の比較）

### 2. 優先度付きソート
**特定食材レシピAPI (`/by-ingredient`):**
1. 完全に作れるレシピ優先
2. マッチ率が高い順
3. ターゲット食材の期限切れまでの日数順（近い方が優先）

**期限切れ食材レシピAPI (`/for-expiring`):**
1. 完全に作れるレシピ優先
2. 期限切れ近い食材の使用数が多い順
3. 緊急度スコア順（高い方が優先）
4. 期限が最も近い食材の日数順
5. マッチ率順

### 3. 期限切れ近い食材の除外機能
`/for-expiring`エンドポイントでは、期限切れ近い食材を全く使わないレシピは結果から除外され、本当に必要なレシピのみが表示されます。

### 4. 詳細な在庫状況表示
- ターゲット食材の詳細情報（必要量、在庫量、期限）
- 不足食材の具体的な情報
- 単位の不一致も適切に表示

## 実装のポイント

### データベースクエリの最適化
- JOINとGROUP BYを活用して効率的にデータを取得
- インデックスを活用した高速検索

### エラーハンドリング
- 必須パラメータの検証
- 存在しない食材IDの適切な処理
- データベースエラーの適切な処理

### 型安全性
- TypeScriptによる厳密な型定義
- APIレスポンスの一貫性確保

## 今後の拡張可能性

1. **キャッシュ機能の追加**
   - よく検索される食材のレシピをキャッシュ

2. **レコメンデーション学習**
   - ユーザーの選択履歴に基づく優先度調整

3. **栄養バランス考慮**
   - 栄養情報を加味したレシピ提案

4. **季節性考慮**
   - 季節に応じた食材・レシピの優先度調整

これらのAPIにより、ユーザーは期限切れ近い食材を効率的に活用でき、食材の無駄を大幅に削減できるようになります。