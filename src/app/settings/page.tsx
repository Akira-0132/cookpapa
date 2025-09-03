'use client';

import React from 'react';
import Header from '@/components/layout/Header';
import BottomNavigation from '@/components/layout/BottomNavigation';

const SettingsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="設定" />
      
      <main className="pt-16 pb-24 px-4">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="text-6xl mb-4">⚙️</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">設定</h3>
          <p className="text-gray-600 text-center mb-4">
            設定機能は今後のPhaseで実装予定です。
          </p>
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
};

export default SettingsPage;