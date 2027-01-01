// src/layouts/MainLayout.js
import React from 'react';
import { BackTop } from 'antd';
import { ArrowUpOutlined } from '@ant-design/icons';
import PublicHeader from '../components/PublicHeader'; // Changed to PublicHeader
import Footer from '../components/Footer';
import './MainLayout.css';

function MainLayout({ children }) {
  return (
    <div className="main-layout">
      <PublicHeader /> {/* Changed to PublicHeader */}
      <main className="main-content">
        {children}
      </main>
      <Footer />
      
      {/* Back to top button */}
      <BackTop>
        <div className="back-to-top">
          <ArrowUpOutlined />
        </div>
      </BackTop>
    </div>
  );
}

export default MainLayout;