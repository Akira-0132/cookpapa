# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 重要な規則
**すべてのやり取りは日本語で行います。**

## プロジェクト概要
FridgeChef - 食材在庫管理＆レシピ提案アプリの開発プロジェクト
家族向けの冷蔵庫食材在庫管理と時短レシピ提案を行うスマートフォンアプリケーション

## 技術スタック（修正版）
- **フロントエンド**: Next.js 15 + TypeScript
- **スタイリング**: Tailwind CSS v4
- **状態管理**: Zustand
- **PWA**: next-pwa
- **カメラ**: WebRTC getUserMedia API
- **API**: Next.js API Routes
- **データベース**: SQLite（開発）→ PostgreSQL（本番）
- **AI機能**: Google Cloud Vision API
- **テスト**: Jest + React Testing Library

## 開発コマンド
- **開発サーバー**: `npm run dev`（Turbopack使用）
- **ビルド**: `npm run build`
- **本番開始**: `npm start`
- **リント**: `npm run lint`
- **型チェック**: `npm run type-check`

## プロジェクト構成
```
cookpapa/
├── src/
│   ├── app/
│   │   ├── inventory/      # 在庫管理ページ
│   │   ├── recipes/        # レシピページ
│   │   ├── camera/         # カメラ撮影ページ
│   │   └── api/           # API Routes
│   ├── components/         # 共通コンポーネント
│   ├── hooks/             # カスタムフック
│   ├── services/          # API通信関数
│   ├── lib/              # ユーティリティ関数
│   ├── store/            # Zustand store
│   └── types/            # TypeScript型定義
├── public/               # 静的ファイル
└── 要件定義書.md          # プロジェクト要件
```

## MVP機能スコープ
1. 食材在庫の基本的なCRUD操作
2. カメラ撮影による食材認識（10種類）と手動修正
3. 在庫食材に基づく時短レシピ提案（30レシピ）

## 実装優先順位（Phase別）
### Phase 1（Week 1-2）: 基盤構築
- プロジェクト基本設定完了
- データベース設計・マイグレーション
- 基本的なAPI実装（在庫CRUD）
- 基本UI コンポーネント作成

### Phase 2（Week 3-4）: コア機能  
- ホーム画面（在庫一覧）実装
- 手動での在庫追加・編集機能
- レシピデータ投入とAPI実装
- レシピ提案ロジック実装

### Phase 3（Week 5-6）: AI機能
- PWA設定
- カメラ撮影機能実装（WebRTC）
- Google Cloud Vision API統合
- 認識結果の修正UI実装

## 認識対象食材（10種類）
野菜: にんじん🥕, たまねぎ🧅, じゃがいも🥔, キャベツ🥬, トマト🍅
肉類: 豚肉🥩, 鶏肉🍗, 牛肉🥩  
その他: 卵🥚, 牛乳🥛

## データベース設計
主要テーブル: families, food_items, inventory, recipes, recipe_ingredients, recognition_history

## 開発要件
- TypeScriptを使用した型安全な開発
- PWAとしてモバイル最適化
- カメラ機能の実装（WebRTC使用）
- レスポンシブデザインの実装
- 日本の計量単位対応（大さじ・小さじ・カップ・合など）

## セキュリティ要件  
- HTTPS通信必須
- 画像データの適切な処理
- 家族間のデータ分離
- ユーザー入力の検証とサニタイズ

## 注意事項
- 要件定義書の内容に基づいて実装
- 日本の食文化と料理慣習への配慮
- 食材認識の精度向上を重視
- モバイルファーストのUI設計