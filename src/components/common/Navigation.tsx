import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

const Navigation: React.FC = () => {
  const router = useRouter();

  return (
    <nav className="bg-glass border-b border-white/30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-2xl font-bold text-gray-900 hover:text-gray-700 transition-colors">
              អក្សរខ្មែរ
            </Link>
          </div>
          
          <div className="flex space-x-2">
            <Link
              href="/"
              className={`px-4 py-2 rounded-2xl font-semibold transition-all ${
                router.pathname === '/'
                  ? 'bg-white/30 text-gray-900 shadow-inner'
                  : 'text-gray-700 hover:bg-white/20 hover:text-gray-900'
              }`}
            >
              Home
            </Link>
            <Link
              href="/collector"
              className={`px-4 py-2 rounded-2xl font-semibold transition-all ${
                router.pathname === '/collector'
                  ? 'bg-white/30 text-gray-900 shadow-inner'
                  : 'text-gray-700 hover:bg-white/20 hover:text-gray-900'
              }`}
            >
              Data Collector
            </Link>
            <Link
              href="/practice"
              className={`px-4 py-2 rounded-2xl font-semibold transition-all ${
                router.pathname === '/practice'
                  ? 'bg-white/30 text-gray-900 shadow-inner'
                  : 'text-gray-700 hover:bg-white/20 hover:text-gray-900'
              }`}
            >
              Practice
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;