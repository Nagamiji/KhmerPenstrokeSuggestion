import React from 'react';
import Link from 'next/link';

const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen text-gray-800">
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-5xl font-bold mb-8 text-gray-900">Khmer Handwriting AI</h1>
        <p className="text-xl mb-12 text-gray-700 max-w-2xl mx-auto">
          Collect data and practice Khmer handwriting with AI assistance. 
          Perfect for learning and preserving Khmer script.
        </p>
        
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <Link href="/collector">
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }} className="rounded-2xl p-8 hover:bg-white/20 transition-all cursor-pointer hover:scale-105 shadow-xl">
              <div className="text-4xl mb-4">📊</div>
              <h2 className="text-2xl font-bold mb-4 text-gray-900">Data Collector</h2>
              <p className="text-gray-700">Collect handwriting stroke data for training AI models</p>
            </div>
          </Link>
          
          <Link href="/practice">
            <div style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }} className="rounded-2xl p-8 hover:bg-white/20 transition-all cursor-pointer hover:scale-105 shadow-xl">
              <div className="text-4xl mb-4">✍️</div>
              <h2 className="text-2xl font-bold mb-4 text-gray-900">Practice App</h2>
              <p className="text-gray-700">Practice Khmer handwriting with guided stroke animation</p>
            </div>
          </Link>
        </div>

        <div className="mt-16 max-w-3xl mx-auto">
          <h3 className="text-2xl font-bold mb-6 text-gray-900">Available Characters</h3>
          <div className="flex justify-center gap-6 text-4xl font-bold flex-wrap">
            {['ក', 'ខ', 'គ', 'ឃ', 'ង'].map((char, index) => (
              <span 
                key={index}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                }}
                className="p-6 rounded-2xl shadow-lg"
              >
                {char}
              </span>
            ))}
          </div>
          <p className="mt-6 text-gray-600">Start with these basic consonants and expand your Khmer writing skills</p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;