// FridgeChef API テストスクリプト
const BASE_URL = 'http://localhost:3002';

async function testAPI(endpoint, method = 'GET', data = null) {
  const url = `${BASE_URL}${endpoint}`;
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };
  
  if (data && method !== 'GET') {
    options.body = JSON.stringify(data);
  }
  
  try {
    console.log(`\n🔄 Testing ${method} ${endpoint}`);
    const response = await fetch(url, options);
    const result = await response.json();
    
    console.log(`✅ Status: ${response.status}`);
    console.log(`📊 Response:`, JSON.stringify(result, null, 2));
    
    return result;
  } catch (error) {
    console.error(`❌ Error testing ${endpoint}:`, error.message);
    return null;
  }
}

async function runTests() {
  console.log('🚀 FridgeChef API テスト開始\n');
  
  // システム状態確認
  await testAPI('/api/system/status');
  
  // シード状態確認
  await testAPI('/api/system/seed');
  
  // 食材一覧取得
  await testAPI('/api/food-items');
  
  // 食材カテゴリ別取得
  await testAPI('/api/food-items?category=野菜');
  
  // 食材検索
  await testAPI('/api/food-items', 'POST', { keyword: 'にんじん' });
  
  // 在庫一覧取得
  await testAPI('/api/inventory?family_id=1');
  
  // 在庫追加テスト
  const newInventory = {
    family_id: 1,
    food_item_id: 3, // たまねぎ
    quantity: 2,
    unit: '個',
    expiry_date: '2025-09-20',
    purchase_date: '2025-08-25',
    location: '冷蔵庫',
    notes: 'テスト追加'
  };
  await testAPI('/api/inventory', 'POST', newInventory);
  
  // レシピ一覧取得
  await testAPI('/api/recipes');
  
  // レシピ検索（利用可能な食材ベース）
  await testAPI('/api/recipes?family_id=1&max_cooking_time=30');
  
  // 特定レシピ取得
  await testAPI('/api/recipes/1');
  
  console.log('\n✨ テスト完了！');
}

// テスト実行
runTests().catch(console.error);