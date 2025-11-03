import React from 'react';
import Navigation from './Navigation';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen" style={{
      background: 'linear-gradient(135deg, #F5F5F5 0%, #F4E4D6 50%, #F4A261 100%)'
    }}>
      <Navigation />
      <main>{children}</main>
    </div>
  );
};

export default Layout;