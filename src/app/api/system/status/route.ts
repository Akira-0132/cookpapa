import { NextRequest, NextResponse } from 'next/server';
import { checkDatabaseStatus } from '@/lib/seed-database';
import { ApiResponse } from '@/types';

// システム状態確認 (GET)
export async function GET(): Promise<NextResponse> {
  try {
    const dbStatus = await checkDatabaseStatus();
    
    const response: ApiResponse<any> = {
      success: true,
      data: {
        database: {
          status: 'connected',
          tables: {
            families: dbStatus.families,
            food_items: dbStatus.foodItems,
            recipes: dbStatus.recipes,
            recipe_ingredients: dbStatus.recipeIngredients,
            inventory: dbStatus.inventory
          }
        },
        system: {
          environment: process.env.NODE_ENV || 'development',
          timestamp: new Date().toISOString()
        }
      },
      message: 'システム状態を取得しました'
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('システム状態確認エラー:', error);
    const response: ApiResponse<null> = {
      success: false,
      error: error instanceof Error ? error.message : 'システム状態の確認に失敗しました'
    };
    return NextResponse.json(response, { status: 500 });
  }
}