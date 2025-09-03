import { ChefHat } from 'lucide-react';

interface HeaderProps {
  title?: string;
}

export default function Header({ title }: HeaderProps = {}) {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-full">
            <ChefHat className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {title || 'FridgeChef'}
            </h1>
            <p className="text-sm text-gray-500">
              {title ? 'FridgeChef' : '冷蔵庫管理'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}