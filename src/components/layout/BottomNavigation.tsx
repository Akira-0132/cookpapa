'use client';

import { Home, BookOpen, Settings } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

interface NavigationItem {
  id: string;
  label: string;
  icon: typeof Home;
  href: string;
}

const navigationItems: NavigationItem[] = [
  { id: 'inventory', label: '在庫', icon: Home, href: '/' },
  { id: 'recipes', label: 'レシピ', icon: BookOpen, href: '/recipes' },
  { id: 'settings', label: '設定', icon: Settings, href: '/settings' },
];

export default function BottomNavigation() {
  const router = useRouter();
  const pathname = usePathname();

  const getActiveTab = () => {
    if (pathname === '/') return 'inventory';
    if (pathname === '/recipes') return 'recipes';
    if (pathname === '/settings') return 'settings';
    return 'inventory';
  };

  const activeTab = getActiveTab();

  const handleNavigation = (item: NavigationItem) => {
    router.push(item.href);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 safe-area-pb">
      <div className="flex justify-around">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => handleNavigation(item)}
              className={`flex flex-col items-center justify-center py-2 px-4 rounded-lg transition-colors ${
                isActive 
                  ? 'text-green-600 bg-green-50' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon className="w-6 h-6 mb-1" />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}