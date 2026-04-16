import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import ElderList from './components/ElderList';
import PlanList from './components/PlanList';
import RecordList from './components/RecordList';
import AlertCenter from './components/AlertCenter';
import Stats from './components/Stats';
import Profile from './components/Profile';
import FamilyList from './components/FamilyList';
import './App.css';

// 图标组件 - 使用SVG图标
const Icons = {
  home: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  family: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  elder: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="5"/>
      <path d="M20 21a8 8 0 1 0-16 0"/>
    </svg>
  ),
  pill: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.5 20.5L3.5 13.5c-1.95-1.95-1.95-5.1 0-7.05 1.95-1.95 5.1-1.95 7.05 0l7 7c1.95 1.95 1.95 5.1 0 7.05-1.95 1.95-5.1 1.95-7.05 0z"/>
      <path d="M8.5 8.5l7 7"/>
    </svg>
  ),
  record: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  alert: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  ),
  stats: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  user: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  logout: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/>
      <line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  menu: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="12" x2="21" y2="12"/>
      <line x1="3" y1="6" x2="21" y2="6"/>
      <line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  ),
  close: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  )
};

// 布局组件 - 包含导航栏
const Layout = ({ user, onLogout, onUpdateUser, children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 根据用户角色显示不同菜单
  const getMenuItems = () => {
    const baseItems = [
      { path: '/', icon: Icons.home, label: '首页', color: '#6366f1' },
    ];
    
    if (user?.role === 'admin') {
      return [
        ...baseItems,
        { path: '/families', icon: Icons.family, label: '家属管理', color: '#8b5cf6' },
        { path: '/elders', icon: Icons.elder, label: '老人管理', color: '#06b6d4' },
        { path: '/plans', icon: Icons.pill, label: '服药计划', color: '#14b8a6' },
        { path: '/alerts', icon: Icons.alert, label: '预警中心', color: '#f43f5e' },
        { path: '/stats', icon: Icons.stats, label: '数据统计', color: '#f59e0b' },
      ];
    } else {
      return [
        ...baseItems,
        { path: '/elders', icon: Icons.elder, label: '老人管理', color: '#06b6d4' },
        { path: '/plans', icon: Icons.pill, label: '服药计划', color: '#14b8a6' },
        { path: '/records', icon: Icons.record, label: '服药记录', color: '#8b5cf6' },
        { path: '/alerts', icon: Icons.alert, label: '预警中心', color: '#f43f5e' },
        { path: '/stats', icon: Icons.stats, label: '数据统计', color: '#f59e0b' },
        { path: '/profile', icon: Icons.user, label: '个人资料', color: '#6366f1' },
      ];
    }
  };

  const menuItems = getMenuItems();

  return (
    <div style={{ 
      display: 'flex', 
      height: '100vh', 
      overflow: 'hidden',
      background: '#f0f4f8',
      position: 'relative'
    }}>
      {/* 科技感背景线条 */}
      <div className="tech-bg" />
      
      {/* 移动端遮罩层 */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(4px)',
            zIndex: 998,
            animation: 'fadeIn 0.2s ease'
          }}
        />
      )}

      {/* 侧边导航 */}
      <nav style={{
        width: sidebarCollapsed ? 80 : 260,
        background: 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        position: 'relative',
        zIndex: 1000,
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '4px 0 24px rgba(99, 102, 241, 0.06)',
        borderRight: '1px solid rgba(226, 232, 240, 0.6)'
      }} className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        {/* Logo区域 */}
        <div style={{
          padding: sidebarCollapsed ? '20px 16px' : '20px 24px',
          borderBottom: '1px solid rgba(226, 232, 240, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
          gap: 12
        }}>
          <div
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer'
            }}
          >
            {/* Logo图标 */}
            <div style={{
              width: 40,
              height: 40,
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
              flexShrink: 0
            }}>
              <span style={{ fontSize: 22 }}>💊</span>
            </div>
            
            {/* Logo文字 */}
            {!sidebarCollapsed && (
              <div>
                <div style={{
                  fontSize: 16,
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  whiteSpace: 'nowrap',
                  letterSpacing: '0.5px'
                }}>
                  智能分药盒
                </div>
                <div style={{
                  fontSize: 11,
                  color: '#94a3b8',
                  whiteSpace: 'nowrap'
                }}>
                  老人服药管理平台
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 菜单项 */}
        <div style={{ 
          flex: 1, 
          padding: sidebarCollapsed ? '12px 8px' : '16px 12px', 
          overflowY: 'auto',
          overflowX: 'hidden'
        }}>
          <div style={{ 
            marginBottom: 12, 
            paddingLeft: sidebarCollapsed ? 0 : 8,
            opacity: sidebarCollapsed ? 0 : 1,
            transition: 'opacity 0.2s'
          }}>
            {!sidebarCollapsed && (
              <span style={{
                fontSize: 11,
                fontWeight: 600,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '1px'
              }}>
                主菜单
              </span>
            )}
          </div>
          
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <div
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setMobileMenuOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: sidebarCollapsed ? 0 : 12,
                  padding: sidebarCollapsed ? '14px 0' : '12px 16px',
                  marginBottom: 4,
                  borderRadius: 12,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  background: isActive 
                    ? `linear-gradient(135deg, ${item.color}15 0%, ${item.color}08 100%)` 
                    : 'transparent',
                  color: isActive ? item.color : '#64748b',
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                  position: 'relative',
                  borderLeft: isActive && !sidebarCollapsed ? `3px solid ${item.color}` : '3px solid transparent',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(99, 102, 241, 0.05)';
                    e.currentTarget.style.color = '#6366f1';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#64748b';
                  }
                }}
              >
                {/* 图标 */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 24,
                  height: 24,
                  flexShrink: 0,
                  color: isActive ? item.color : 'inherit'
                }}>
                  {item.icon}
                </div>
                
                {/* 文字 */}
                {!sidebarCollapsed && (
                  <span style={{ 
                    fontSize: 14, 
                    fontWeight: isActive ? 600 : 500,
                    whiteSpace: 'nowrap'
                  }}>
                    {item.label}
                  </span>
                )}

                {/* 激活指示器 */}
                {isActive && sidebarCollapsed && (
                  <div style={{
                    position: 'absolute',
                    right: 8,
                    width: 4,
                    height: 20,
                    background: `linear-gradient(180deg, ${item.color}, ${item.color}80)`,
                    borderRadius: 2
                  }} />
                )}
              </div>
            );
          })}
        </div>

        {/* 折叠按钮 - 桌面端 */}
        <div style={{
          padding: '12px',
          borderTop: '1px solid rgba(226, 232, 240, 0.6)',
          display: 'flex',
          justifyContent: 'center'
        }} className="collapse-btn">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              border: 'none',
              background: 'rgba(99, 102, 241, 0.05)',
              color: '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(99, 102, 241, 0.1)';
              e.currentTarget.style.color = '#6366f1';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(99, 102, 241, 0.05)';
              e.currentTarget.style.color = '#64748b';
            }}
          >
            <svg 
              width="20" 
              height="20" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
              style={{
                transform: sidebarCollapsed ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.3s ease'
              }}
            >
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
        </div>

        {/* 用户信息 */}
        <div style={{
          padding: sidebarCollapsed ? '16px 12px' : '16px',
          borderTop: '1px solid rgba(226, 232, 240, 0.6)',
          background: 'rgba(248, 250, 252, 0.5)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: sidebarCollapsed ? 0 : 12,
            marginBottom: sidebarCollapsed ? 0 : 12,
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start'
          }}>
            {/* 用户头像 */}
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: user?.role === 'admin' 
                ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' 
                : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: user?.role === 'admin' 
                ? '0 4px 12px rgba(245, 158, 11, 0.25)' 
                : '0 4px 12px rgba(99, 102, 241, 0.25)'
            }}>
              {user?.role === 'admin' ? '👑' : '👤'}
            </div>
            
            {/* 用户信息 */}
            {!sidebarCollapsed && (
              <div style={{ overflow: 'hidden', flex: 1 }}>
                <div style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#1e293b',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {user?.display_name || user?.phone || user?.username}
                </div>
                <div style={{ 
                  fontSize: 12, 
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}>
                  <span style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: user?.role === 'admin' ? '#f59e0b' : '#22c55e',
                    display: 'inline-block'
                  }} />
                  {user?.role === 'admin' ? '管理员' : '家属用户'}
                </div>
              </div>
            )}
          </div>
          
          {/* 退出按钮 */}
          {!sidebarCollapsed && (
            <button
              onClick={onLogout}
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(243, 244, 246, 0.8)',
                border: '1px solid rgba(226, 232, 240, 0.8)',
                borderRadius: 10,
                color: '#64748b',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.2)';
                e.currentTarget.style.color = '#dc2626';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(243, 244, 246, 0.8)';
                e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                e.currentTarget.style.color = '#64748b';
              }}
            >
              {Icons.logout}
              退出登录
            </button>
          )}

          {/* 折叠状态下的退出按钮 */}
          {sidebarCollapsed && (
            <button
              onClick={onLogout}
              style={{
                width: 40,
                height: 40,
                padding: 0,
                background: 'rgba(243, 244, 246, 0.8)',
                border: 'none',
                borderRadius: 10,
                color: '#64748b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto'
              }}
            >
              {Icons.logout}
            </button>
          )}
        </div>
      </nav>

      {/* 主内容区 */}
      <main style={{
        flex: 1,
        overflow: 'auto',
        display: 'flex',
        flexDirection: 'column',
        background: 'transparent',
        position: 'relative',
        zIndex: 1
      }}>
        {/* 顶部栏 - 移动端 */}
        <header style={{
          display: 'none',
          padding: '12px 20px',
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid rgba(226, 232, 240, 0.6)',
          alignItems: 'center',
          justifyContent: 'space-between'
        }} className="mobile-header">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }}>
            <div style={{
              width: 36,
              height: 36,
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ fontSize: 18 }}>💊</span>
            </div>
            <span style={{
              fontSize: 16,
              fontWeight: 700,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>智能分药盒</span>
          </div>
          
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{
              width: 40,
              height: 40,
              background: 'rgba(99, 102, 241, 0.05)',
              border: 'none',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748b'
            }}
          >
            {mobileMenuOpen ? Icons.close : Icons.menu}
          </button>
        </header>

        {/* 页面内容 */}
        <div style={{
          flex: 1,
          overflow: 'auto'
        }}>
          {children}
        </div>
      </main>

      {/* 全局样式 */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @media (max-width: 768px) {
          .sidebar {
            position: fixed !important;
            left: -260px !important;
            top: 0 !important;
            bottom: 0 !important;
            width: 260px !important;
            z-index: 999 !important;
          }
          
          .sidebar.mobile-open {
            left: 0 !important;
          }
          
          .mobile-header {
            display: flex !important;
          }
          
          .collapse-btn {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 检查本地存储的用户信息
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f0f4f8 0%, #e8f0fe 100%)',
        position: 'relative'
      }}>
        {/* 背景线条 */}
        <div className="tech-bg" />
        
        <div style={{
          textAlign: 'center',
          color: '#6366f1',
          position: 'relative',
          zIndex: 1
        }}>
          <div style={{
            width: 50,
            height: 50,
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <p style={{ fontSize: 16, color: '#64748b' }}>加载中...</p>
        </div>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <Router>
      <div className="app">
        <Routes>
          {/* 公开路由 */}
          <Route
            path="/login"
            element={user ? <Navigate to="/" /> : <Login onLogin={handleLogin} />}
          />
          <Route
            path="/register"
            element={user ? <Navigate to="/" /> : <Register />}
          />
          
          {/* 受保护路由 - 需要登录 */}
          <Route
            path="/"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <Dashboard user={user} onLogout={handleLogout} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          {/* 个人资料页面（家属端） */}
          <Route
            path="/profile"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <Profile user={user} onUpdateUser={handleLogin} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          {/* 家属管理页面（管理员端） */}
          <Route
            path="/families"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <FamilyList user={user} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/elders"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <ElderList user={user} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/plans"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <PlanList user={user} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/records"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <RecordList user={user} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/alerts"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <AlertCenter user={user} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          <Route
            path="/stats"
            element={
              user ? (
                <Layout user={user} onLogout={handleLogout} onUpdateUser={handleLogin}>
                  <Stats user={user} />
                </Layout>
              ) : (
                <Navigate to="/login" />
              )
            }
          />
          
          {/* 默认重定向 */}
          <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
