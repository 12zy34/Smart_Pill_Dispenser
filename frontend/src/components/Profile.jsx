import React, { useState, useEffect } from 'react';
import API from '../services/api';

const RELATIONSHIP_OPTIONS = [
  { value: '子女', label: '子女' },
  { value: '配偶', label: '配偶' },
  { value: '父母', label: '父母' },
  { value: '兄弟姐妹', label: '兄弟姐妹' },
  { value: '孙辈', label: '孙辈' },
  { value: '其他亲属', label: '其他亲属' },
  { value: '保姆/护工', label: '保姆/护工' },
  { value: '其他', label: '其他' },
];

const Profile = ({ user, onUpdateUser }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  const [formData, setFormData] = useState({
    real_name: '',
    phone: '',
    email: '',
    relationship: '',
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await API.get('/auth/profile/');
      const userData = res.data;
      setFormData({
        real_name: userData.real_name || '',
        phone: userData.phone || '',
        email: userData.email || '',
        relationship: userData.relationship || '',
      });
    } catch (error) {
      setMessage({ type: 'error', text: '获取个人信息失败' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await API.put('/auth/profile/', formData);
      setMessage({ type: 'success', text: '保存成功！' });
      
      if (onUpdateUser) {
        onUpdateUser(res.data);
      }
      
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...storedUser, ...res.data }));
    } catch (error) {
      const errorMsg = error.response?.data?.error || '保存失败，请重试';
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <div className="loading-spinner" style={{
          width: 40,
          height: 40,
          border: '3px solid rgba(99, 102, 241, 0.2)',
          borderTopColor: '#6366f1',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 16px'
        }}></div>
        <div style={{ fontSize: 16, color: '#64748b' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* 页面标题 */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{
          fontSize: 24,
          fontWeight: 700,
          color: '#1e293b',
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#8b5cf6' }}>
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          个人资料
        </h1>
        <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          完善您的个人信息，方便管理员联系您
        </p>
      </div>

      {/* 消息提示 */}
      {message.text && (
        <div style={{
          padding: '14px 20px',
          marginBottom: 20,
          borderRadius: 12,
          background: message.type === 'success' 
            ? 'rgba(34, 197, 94, 0.1)' 
            : 'rgba(239, 68, 68, 0.1)',
          color: message.type === 'success' ? '#166534' : '#991b1b',
          fontSize: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          border: `1px solid ${message.type === 'success' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
        }}>
          {message.type === 'success' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          )}
          {message.text}
        </div>
      )}

      {/* 表单卡片 */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(10px)',
        borderRadius: 20,
        padding: 28,
        maxWidth: 560,
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        border: '1px solid rgba(255, 255, 255, 0.5)'
      }}>
        {/* 头像区域 */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          marginBottom: 28,
          paddingBottom: 24,
          borderBottom: '1px solid rgba(99, 102, 241, 0.1)'
        }}>
          <div style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
            color: '#fff',
            fontWeight: 700,
            boxShadow: '0 8px 20px rgba(99, 102, 241, 0.3)'
          }}>
            {formData.real_name ? formData.real_name.charAt(0).toUpperCase() : '家'}
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#1e293b' }}>
              {formData.real_name || '家属用户'}
            </div>
            <div style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
              {user?.phone || '未设置手机号'}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* 手机号 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{
              display: 'block',
              fontSize: 14,
              fontWeight: 600,
              color: '#374151',
              marginBottom: 8
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: 'middle' }}>
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect>
                <line x1="12" y1="18" x2="12.01" y2="18"></line>
              </svg>
              手机号
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="请输入手机号"
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: 14,
                border: '1px solid rgba(99, 102, 241, 0.2)',
                borderRadius: 12,
                outline: 'none',
                transition: 'all 0.2s',
                boxSizing: 'border-box',
                background: '#fff'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6366f1';
                e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(99, 102, 241, 0.2)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* 真实姓名 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{
              display: 'block',
              fontSize: 14,
              fontWeight: 600,
              color: '#374151',
              marginBottom: 8
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: 'middle' }}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              真实姓名
            </label>
            <input
              type="text"
              name="real_name"
              value={formData.real_name}
              onChange={handleChange}
              placeholder="请输入您的真实姓名"
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: 14,
                border: '1px solid rgba(99, 102, 241, 0.2)',
                borderRadius: 12,
                outline: 'none',
                transition: 'all 0.2s',
                boxSizing: 'border-box',
                background: '#fff'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6366f1';
                e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(99, 102, 241, 0.2)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* 邮箱 */}
          <div style={{ marginBottom: 20 }}>
            <label style={{
              display: 'block',
              fontSize: 14,
              fontWeight: 600,
              color: '#374151',
              marginBottom: 8
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: 'middle' }}>
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
              邮箱
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="请输入您的邮箱地址"
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: 14,
                border: '1px solid rgba(99, 102, 241, 0.2)',
                borderRadius: 12,
                outline: 'none',
                transition: 'all 0.2s',
                boxSizing: 'border-box',
                background: '#fff'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6366f1';
                e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(99, 102, 241, 0.2)';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* 与老人关系 */}
          <div style={{ marginBottom: 28 }}>
            <label style={{
              display: 'block',
              fontSize: 14,
              fontWeight: 600,
              color: '#374151',
              marginBottom: 8
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6, verticalAlign: 'middle' }}>
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              与老人关系
            </label>
            <select
              name="relationship"
              value={formData.relationship}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontSize: 14,
                border: '1px solid rgba(99, 102, 241, 0.2)',
                borderRadius: 12,
                outline: 'none',
                background: '#fff',
                cursor: 'pointer',
                boxSizing: 'border-box'
              }}
            >
              <option value="">请选择关系</option>
              {RELATIONSHIP_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* 提交按钮 */}
          <button
            type="submit"
            disabled={saving}
            style={{
              width: '100%',
              padding: '14px 24px',
              fontSize: 15,
              fontWeight: 600,
              color: '#fff',
              background: saving 
                ? '#94a3b8' 
                : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              border: 'none',
              borderRadius: 12,
              cursor: saving ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: saving ? 'none' : '0 4px 12px rgba(99, 102, 241, 0.3)'
            }}
          >
            {saving ? (
              <>
                <div style={{
                  width: 18,
                  height: 18,
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: '#fff',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                保存中...
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                  <polyline points="17 21 17 13 7 13 7 21"></polyline>
                  <polyline points="7 3 7 8 15 8"></polyline>
                </svg>
                保存修改
              </>
            )}
          </button>
        </form>
      </div>

      {/* 提示信息 */}
      <div style={{
        marginTop: 20,
        padding: 16,
        background: 'rgba(99, 102, 241, 0.05)',
        borderRadius: 12,
        fontSize: 13,
        color: '#6366f1',
        maxWidth: 560,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10
      }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
        <span>提示：完善个人信息可以帮助管理员更好地与您联系，确保老人的用药安全。</span>
      </div>
    </div>
  );
};

export default Profile;