import React, { useState } from 'react';
import API from '../services/api';

const Login = ({ onLogin }) => {
  const [role, setRole] = useState('family');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const response = await API.post('/auth/login/', {
        role,
        account,
        password,
      });
      
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      onLogin(response.data.user);
    } catch (err) {
      const errorMsg = err.response?.data?.error || '登录失败，请检查账号密码';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* 装饰背景元素 */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        left: '-5%',
        width: '40%',
        height: '40%',
        background: 'rgba(255,255,255,0.1)',
        borderRadius: '50%',
        filter: 'blur(60px)'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-15%',
        right: '-10%',
        width: '50%',
        height: '50%',
        background: 'rgba(255,255,255,0.08)',
        borderRadius: '50%',
        filter: 'blur(80px)'
      }} />
      <div style={{
        position: 'absolute',
        top: '40%',
        right: '20%',
        width: '30%',
        height: '30%',
        background: 'rgba(240,147,251,0.15)',
        borderRadius: '50%',
        filter: 'blur(50px)'
      }} />

      {/* 左侧品牌区域 - 桌面端显示 */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '60px',
        position: 'relative',
        zIndex: 1
      }} className="login-brand-section">
        <div style={{
          textAlign: 'center',
          color: '#fff'
        }}>
          {/* Logo动画 */}
          <div style={{
            width: 120,
            height: 120,
            background: 'rgba(255,255,255,0.2)',
            borderRadius: '30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 30px',
            backdropFilter: 'blur(10px)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            animation: 'float 3s ease-in-out infinite'
          }}>
            <span style={{ fontSize: 60 }}>💊</span>
          </div>
          
          <h1 style={{
            fontSize: 42,
            fontWeight: 800,
            marginBottom: 16,
            textShadow: '0 4px 20px rgba(0,0,0,0.2)'
          }}>
            智能分药盒
          </h1>
          
          <p style={{
            fontSize: 18,
            opacity: 0.9,
            maxWidth: 400,
            lineHeight: 1.8,
            marginBottom: 40
          }}>
            专业老人服药管理平台<br />
            让每一次用药都精准、安心
          </p>

          {/* 特色功能展示 */}
          <div style={{
            display: 'flex',
            gap: 30,
            justifyContent: 'center',
            flexWrap: 'wrap'
          }}>
            {[
              { icon: '⏰', text: '智能提醒' },
              { icon: '📊', text: '用药统计' },
              { icon: '🔔', text: '漏服预警' },
              { icon: '👨‍👩‍👧‍👦', text: '家属关联' }
            ].map((item, index) => (
              <div key={index} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(255,255,255,0.15)',
                padding: '12px 20px',
                borderRadius: 30,
                backdropFilter: 'blur(10px)'
              }}>
                <span style={{ fontSize: 20 }}>{item.icon}</span>
                <span style={{ fontSize: 14, fontWeight: 500 }}>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 右侧登录表单 */}
      <div style={{
        width: 480,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px',
        position: 'relative',
        zIndex: 2
      }}>
        <div style={{
          width: '100%',
          maxWidth: 400,
          background: '#fff',
          borderRadius: 24,
          padding: '40px',
          boxShadow: '0 25px 80px rgba(0,0,0,0.25)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* 顶部装饰条 */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: 'linear-gradient(90deg, #667eea, #764ba2, #f093fb)'
          }} />

          {/* 移动端Logo */}
          <div style={{
            display: 'none',
            textAlign: 'center',
            marginBottom: 24
          }} className="mobile-logo">
            <span style={{ fontSize: 48 }}>💊</span>
            <h2 style={{
              fontSize: 24,
              fontWeight: 700,
              color: '#1e293b',
              marginTop: 12
            }}>智能分药盒</h2>
          </div>

          <h2 style={{
            fontSize: 26,
            fontWeight: 700,
            color: '#1e293b',
            marginBottom: 8,
            textAlign: 'center'
          }} className="desktop-title">
            欢迎回来
          </h2>
          
          <p style={{
            textAlign: 'center',
            color: '#64748b',
            marginBottom: 32,
            fontSize: 14
          }}>
            登录您的账户继续使用
          </p>
          
          {error && (
            <div style={{
              background: '#fef2f2',
              color: '#dc2626',
              padding: '12px 16px',
              borderRadius: 12,
              marginBottom: 20,
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              border: '1px solid #fecaca'
            }}>
              <span>⚠️</span>
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            {/* 角色选择 */}
            <div style={{ marginBottom: 24 }}>
              <label style={{
                display: 'block',
                marginBottom: 10,
                color: '#374151',
                fontWeight: 600,
                fontSize: 14
              }}>
                选择身份
              </label>
              <div style={{
                display: 'flex',
                gap: 12,
                background: '#f8fafc',
                padding: 6,
                borderRadius: 14,
                border: '1px solid #e2e8f0'
              }}>
                <button
                  type="button"
                  onClick={() => setRole('family')}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 14,
                    fontWeight: 600,
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: role === 'family' 
                      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                      : 'transparent',
                    color: role === 'family' ? '#fff' : '#64748b',
                    boxShadow: role === 'family' ? '0 4px 15px rgba(102, 126, 234, 0.4)' : 'none'
                  }}
                >
                  <span style={{ fontSize: 18 }}>👨‍👩‍👧</span>
                  家属
                </button>
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 14,
                    fontWeight: 600,
                    transition: 'all 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    background: role === 'admin' 
                      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                      : 'transparent',
                    color: role === 'admin' ? '#fff' : '#64748b',
                    boxShadow: role === 'admin' ? '0 4px 15px rgba(102, 126, 234, 0.4)' : 'none'
                  }}
                >
                  <span style={{ fontSize: 18 }}>👨‍💼</span>
                  管理员
                </button>
              </div>
            </div>
            
            {/* 账号输入 */}
            <div style={{ marginBottom: 20 }}>
              <label style={{
                display: 'block',
                marginBottom: 8,
                color: '#374151',
                fontWeight: 600,
                fontSize: 14
              }}>
                {role === 'family' ? '手机号' : '用户名'}
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: 16,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 18
                }}>
                  {role === 'family' ? '📱' : '👤'}
                </span>
                <input
                  type="text"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder={role === 'family' ? '请输入手机号' : '请输入用户名'}
                  required
                  style={{
                    width: '100%',
                    padding: '16px 16px 16px 48px',
                    border: '2px solid #e2e8f0',
                    borderRadius: 12,
                    fontSize: 15,
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    background: '#f8fafc'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.background = '#fff';
                    e.target.style.boxShadow = '0 0 0 4px rgba(102, 126, 234, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e2e8f0';
                    e.target.style.background = '#f8fafc';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>
            
            {/* 密码输入 */}
            <div style={{ marginBottom: 28 }}>
              <label style={{
                display: 'block',
                marginBottom: 8,
                color: '#374151',
                fontWeight: 600,
                fontSize: 14
              }}>
                密码
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: 16,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 18
                }}>
                  🔒
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  required
                  style={{
                    width: '100%',
                    padding: '16px 48px 16px 48px',
                    border: '2px solid #e2e8f0',
                    borderRadius: 12,
                    fontSize: 15,
                    transition: 'all 0.3s ease',
                    outline: 'none',
                    background: '#f8fafc'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.background = '#fff';
                    e.target.style.boxShadow = '0 0 0 4px rgba(102, 126, 234, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e2e8f0';
                    e.target.style.background = '#f8fafc';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: 16,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: 18,
                    padding: 0,
                    opacity: 0.6
                  }}
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>
            
            {/* 登录按钮 */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '16px',
                background: loading 
                  ? '#94a3b8' 
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                fontSize: 16,
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)'
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 25px rgba(102, 126, 234, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
              }}
            >
              {loading ? (
                <>
                  <span style={{
                    width: 18,
                    height: 18,
                    border: '2px solid #fff',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  登录中...
                </>
              ) : (
                <>
                  <span>🚀</span>
                  立即登录
                </>
              )}
            </button>
            
            {/* 注册链接 */}
            {role === 'family' && (
              <div style={{
                textAlign: 'center',
                marginTop: 24,
                color: '#64748b',
                fontSize: 14
              }}>
                <span>还没有账号？</span>
                <a
                  href="/register"
                  style={{
                    color: '#667eea',
                    textDecoration: 'none',
                    fontWeight: 600,
                    marginLeft: 4
                  }}
                >
                  立即注册
                </a>
              </div>
            )}
          </form>

          {/* 底部版权 */}
          <div style={{
            textAlign: 'center',
            marginTop: 32,
            paddingTop: 20,
            borderTop: '1px solid #e2e8f0',
            color: '#94a3b8',
            fontSize: 12
          }}>
            © 2024 智能分药盒系统 · 用心守护健康
          </div>
        </div>
      </div>

      {/* 动画样式 */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @media (max-width: 900px) {
          .login-brand-section {
            display: none !important;
          }
          .mobile-logo {
            display: block !important;
          }
          .desktop-title {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Login;
