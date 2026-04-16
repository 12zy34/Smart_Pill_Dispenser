import React, { useState } from 'react';
import API from '../services/api';

const Register = () => {
  const [formData, setFormData] = useState({
    phone: '',
    password: '',
    confirmPassword: '',
    display_name: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // 验证手机号格式
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      setError('请输入正确的手机号');
      return;
    }
    
    // 验证密码
    if (formData.password.length < 6) {
      setError('密码至少需要6位');
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('两次密码输入不一致');
      return;
    }
    
    setLoading(true);
    
    try {
      await API.post('/auth/register/', {
        phone: formData.phone,
        password: formData.password,
        display_name: formData.display_name || formData.phone
      });
      setSuccess(true);
    } catch (err) {
      const errorMsg = err.response?.data?.error || '注册失败，请稍后重试';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
        padding: 20
      }}>
        <div style={{
          background: '#fff',
          borderRadius: 24,
          padding: '60px 50px',
          textAlign: 'center',
          maxWidth: 420,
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
          
          <div style={{
            width: 80,
            height: 80,
            background: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            boxShadow: '0 10px 30px rgba(82, 196, 26, 0.3)'
          }}>
            <span style={{ fontSize: 40 }}>✓</span>
          </div>
          
          <h2 style={{
            fontSize: 26,
            fontWeight: 700,
            color: '#1e293b',
            marginBottom: 12
          }}>
            注册成功！
          </h2>
          
          <p style={{
            color: '#64748b',
            marginBottom: 32,
            fontSize: 15,
            lineHeight: 1.6
          }}>
            您的账号已创建成功<br />现在可以使用手机号登录系统
          </p>
          
          <a
            href="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '16px 48px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: '#fff',
              borderRadius: 12,
              textDecoration: 'none',
              fontSize: 16,
              fontWeight: 600,
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 25px rgba(102, 126, 234, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
            }}
          >
            <span>🚀</span>
            立即登录
          </a>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
      padding: 20,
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
        width: '100%',
        maxWidth: 440,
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

        {/* Logo */}
        <div style={{
          textAlign: 'center',
          marginBottom: 28
        }}>
          <div style={{
            width: 70,
            height: 70,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)'
          }}>
            <span style={{ fontSize: 36 }}>💊</span>
          </div>
          <h2 style={{
            fontSize: 26,
            fontWeight: 700,
            color: '#1e293b',
            marginBottom: 6
          }}>
            创建新账号
          </h2>
          <p style={{
            color: '#64748b',
            fontSize: 14
          }}>
            注册成为家属用户，开始管理老人用药
          </p>
        </div>
        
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
          {/* 手机号 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{
              display: 'block',
              marginBottom: 8,
              color: '#374151',
              fontWeight: 600,
              fontSize: 14
            }}>
              手机号
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 18
              }}>
                📱
              </span>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="请输入手机号"
                required
                maxLength="11"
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

          {/* 昵称 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{
              display: 'block',
              marginBottom: 8,
              color: '#374151',
              fontWeight: 600,
              fontSize: 14
            }}>
              昵称 <span style={{ color: '#94a3b8', fontWeight: 400 }}>(选填)</span>
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 18
              }}>
                😊
              </span>
              <input
                type="text"
                name="display_name"
                value={formData.display_name}
                onChange={handleChange}
                placeholder="请输入您的昵称"
                maxLength="20"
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
          
          {/* 密码 */}
          <div style={{ marginBottom: 20 }}>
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
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="请输入密码（至少6位）"
                required
                minLength="6"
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

          {/* 确认密码 */}
          <div style={{ marginBottom: 28 }}>
            <label style={{
              display: 'block',
              marginBottom: 8,
              color: '#374151',
              fontWeight: 600,
              fontSize: 14
            }}>
              确认密码
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 18
              }}>
                🔐
              </span>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="请再次输入密码"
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
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>
          
          {/* 注册按钮 */}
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
                注册中...
              </>
            ) : (
              <>
                <span>✨</span>
                立即注册
              </>
            )}
          </button>
          
          {/* 登录链接 */}
          <div style={{
            textAlign: 'center',
            marginTop: 24,
            color: '#64748b',
            fontSize: 14
          }}>
            <span>已有账号？</span>
            <a
              href="/login"
              style={{
                color: '#667eea',
                textDecoration: 'none',
                fontWeight: 600,
                marginLeft: 4
              }}
            >
              立即登录
            </a>
          </div>
        </form>

        {/* 底部版权 */}
        <div style={{
          textAlign: 'center',
          marginTop: 28,
          paddingTop: 20,
          borderTop: '1px solid #e2e8f0',
          color: '#94a3b8',
          fontSize: 12
        }}>
          © 2024 智能分药盒系统 · 用心守护健康
        </div>
      </div>

      {/* 动画样式 */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default Register;
