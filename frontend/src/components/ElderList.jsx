import React, { useState, useEffect } from 'react';
import API from '../services/api';

const ElderList = ({ user }) => {
  const [elders, setElders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingElder, setEditingElder] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [formData, setFormData] = useState({
    name: '',
    gender: '男',
    birth_date: '',
    phone: '',
    address: '',
    emergency_contact: '',
    emergency_phone: '',
    health_conditions: '',
    allergies: '',
    family_user_id: '',
  });
  const [familyUsers, setFamilyUsers] = useState([]);

  useEffect(() => {
    fetchElders();
    fetchFamilyUsers();
  }, []);

  const fetchElders = async () => {
    try {
      const response = await API.get('/elders/');
      setElders(response.data.results || response.data || []);
      setLoading(false);
    } catch (error) {
      console.error('获取老人列表失败:', error);
      setLoading(false);
    }
  };

  const fetchFamilyUsers = async () => {
    try {
      const response = await fetch('/api/family-users/', {
        headers: {
          'Authorization': `Token ${localStorage.getItem('token')}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setFamilyUsers(data.results || data || []);
      }
    } catch (error) {
      console.error('获取家属列表失败:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingElder) {
        await API.put(`/elders/${editingElder.id}/`, formData);
      } else {
        await API.post('/elders/', formData);
      }
      setShowModal(false);
      setEditingElder(null);
      resetForm();
      fetchElders();
    } catch (error) {
      console.error('保存老人信息失败:', error);
      alert('保存失败，请重试');
    }
  };

  const handleEdit = (elder) => {
    setEditingElder(elder);
    // 性别映射：后端返回 '男'/'女'，前端直接使用
    const gender = elder.gender === 'male' ? '男' : (elder.gender === 'female' ? '女' : (elder.gender || '男'));
    setFormData({
      name: elder.name || '',
      gender: gender,
      birth_date: elder.birth_date || '',
      phone: elder.phone || '',
      address: elder.address || '',
      emergency_contact: elder.emergency_contact || '',
      emergency_phone: elder.emergency_phone || '',
      health_conditions: elder.health_conditions || '',
      allergies: elder.allergies || '',
      family_user_id: elder.family_user_id || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (elder) => {
    if (window.confirm(`确定要删除老人"${elder.name}"吗？此操作不可恢复。`)) {
      try {
        await API.delete(`/elders/${elder.id}/`);
        fetchElders();
      } catch (error) {
        console.error('删除老人失败:', error);
        alert('删除失败，请重试');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      gender: '男',
      birth_date: '',
      phone: '',
      address: '',
      emergency_contact: '',
      emergency_phone: '',
      health_conditions: '',
      allergies: '',
      family_user_id: '',
    });
  };

  const calculateAge = (birthDate) => {
    if (!birthDate) return '未知';
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  // 过滤老人列表
  const filteredElders = elders.filter(elder => {
    const matchesSearch = elder.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         elder.phone?.includes(searchTerm);
    // 性别筛选映射
    const filterGender = genderFilter === 'all' ? 'all' : (genderFilter === 'male' ? '男' : '女');
    const matchesGender = filterGender === 'all' || elder.gender === filterGender;
    return matchesSearch && matchesGender;
  });

  if (loading) {
    return (
      <div className="page-container" style={{
        padding: 24,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        position: 'relative'
      }}>
        <div className="tech-bg" />
        <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{
            width: 50,
            height: 50,
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }} />
          <p style={{ color: '#64748b' }}>加载中...</p>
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
    <div className="page-container" style={{
      padding: '24px',
      position: 'relative',
      minHeight: '100vh'
    }}>
      {/* 科技感背景 */}
      <div className="tech-bg" />

      {/* 页面标题区域 */}
      <div style={{
        marginBottom: 24,
        animation: 'fadeIn 0.5s ease'
      }}>
        <h1 style={{
          fontSize: 28,
          fontWeight: 700,
          color: '#1e293b',
          margin: '0 0 8px 0',
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <span style={{ fontSize: 32 }}>👴</span>
          老人管理
        </h1>
        <p style={{
          color: '#64748b',
          fontSize: 14,
          margin: 0
        }}>
          管理老人基本信息、健康状况和家属关联
        </p>
      </div>

      {/* 操作栏 */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 24,
        alignItems: 'center',
        justifyContent: 'space-between',
        animation: 'fadeIn 0.6s ease'
      }}>
        {/* 搜索框 */}
        <div style={{
          position: 'relative',
          flex: '1 1 300px',
          maxWidth: 400
        }}>
          <input
            type="text"
            placeholder="搜索老人姓名或电话..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 16px 12px 44px',
              border: '1px solid rgba(226, 232, 240, 0.8)',
              borderRadius: 12,
              fontSize: 14,
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(10px)',
              outline: 'none',
              transition: 'all 0.2s ease',
              color: '#1e293b'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#6366f1';
              e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
              e.target.style.boxShadow = 'none';
            }}
          />
          <span style={{
            position: 'absolute',
            left: 16,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: 18
          }}>
            🔍
          </span>
        </div>

        {/* 性别筛选 */}
        <div style={{
          display: 'flex',
          gap: 8,
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          padding: 6,
          borderRadius: 12,
          border: '1px solid rgba(226, 232, 240, 0.8)'
        }}>
          {[
            { value: 'all', label: '全部', icon: '👥' },
            { value: 'male', label: '男', icon: '👨' },
            { value: 'female', label: '女', icon: '👩' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setGenderFilter(item.value)}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: 8,
                background: genderFilter === item.value 
                  ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' 
                  : 'transparent',
                color: genderFilter === item.value ? '#fff' : '#64748b',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        {/* 添加按钮 */}
        <button
          onClick={() => {
            resetForm();
            setEditingElder(null);
            setShowModal(true);
          }}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 15px rgba(99, 102, 241, 0.3)';
          }}
        >
          <span>➕</span>
          添加老人
        </button>
      </div>

      {/* 统计信息 */}
      <div style={{
        display: 'flex',
        gap: 16,
        marginBottom: 24,
        animation: 'fadeIn 0.7s ease'
      }}>
        <div style={{
          background: 'rgba(99, 102, 241, 0.08)',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>📊</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>共 <strong style={{ color: '#6366f1' }}>{elders.length}</strong> 位老人</span>
        </div>
        <div style={{
          background: 'rgba(99, 102, 241, 0.08)',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>👨</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>男性 <strong style={{ color: '#6366f1' }}>{elders.filter(e => e.gender === '男').length}</strong> 位</span>
        </div>
        <div style={{
          background: 'rgba(236, 72, 153, 0.08)',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>👩</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>女性 <strong style={{ color: '#ec4899' }}>{elders.filter(e => e.gender === '女').length}</strong> 位</span>
        </div>
      </div>

      {/* 老人卡片列表 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
        gap: 20,
        animation: 'fadeIn 0.8s ease'
      }}>
        {filteredElders.map((elder, index) => (
          <div
            key={elder.id}
            className="elder-card"
            style={{
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(10px)',
              borderRadius: 16,
              padding: 20,
              position: 'relative',
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.5)',
              boxShadow: '0 4px 20px rgba(99, 102, 241, 0.08)',
              transition: 'all 0.3s ease',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 280
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(99, 102, 241, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(99, 102, 241, 0.08)';
            }}
          >
            {/* 顶部装饰条 */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 4,
              background: elder.gender === '男'
                ? 'linear-gradient(90deg, #6366f1, #8b5cf6)'
                : 'linear-gradient(90deg, #ec4899, #f472b6)'
            }} />

            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 16,
              marginBottom: 16
            }}>
              {/* 头像 */}
              <div style={{
                width: 60,
                height: 60,
                borderRadius: 16,
                background: elder.gender === '男'
                  ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                  : 'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                flexShrink: 0,
                boxShadow: elder.gender === '男'
                  ? '0 4px 15px rgba(99, 102, 241, 0.3)'
                  : '0 4px 15px rgba(236, 72, 153, 0.3)'
              }}>
                {elder.gender === '男' ? '👨' : '👩'}
              </div>

              {/* 基本信息 */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{
                  fontSize: 18,
                  fontWeight: 600,
                  color: '#1e293b',
                  margin: '0 0 4px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}>
                  {elder.name}
                  <span style={{
                    padding: '2px 8px',
                    background: elder.gender === '男'
                      ? 'rgba(99, 102, 241, 0.1)'
                      : 'rgba(236, 72, 153, 0.1)',
                    color: elder.gender === '男' ? '#6366f1' : '#ec4899',
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 500
                  }}>
                    {elder.gender === '男' ? '男' : '女'}
                  </span>
                </h3>
                <p style={{
                  fontSize: 13,
                  color: '#64748b',
                  margin: 0
                }}>
                  {calculateAge(elder.birth_date)}岁 · {elder.phone || '未填写电话'}
                </p>
              </div>
            </div>

            {/* 详细信息 */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 16,
              padding: 12,
              background: 'rgba(248, 250, 252, 0.5)',
              borderRadius: 12,
              minHeight: 0
            }}>
              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>紧急联系人</p>
                <p style={{ fontSize: 13, color: '#1e293b', margin: 0, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {elder.emergency_contact || '未填写'}
                </p>
              </div>
              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>联系电话</p>
                <p style={{ fontSize: 13, color: '#1e293b', margin: 0, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {elder.phone || elder.emergency_phone || '未填写'}
                </p>
              </div>
            </div>

            {/* 关联家属 */}
            {elder.family_user_name && (
              <div style={{
                marginBottom: 12,
                padding: '8px 12px',
                background: 'rgba(34, 197, 94, 0.08)',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexShrink: 0
              }}>
                <span style={{ fontSize: 16 }}>👨‍👩‍👧</span>
                <span style={{ fontSize: 13, color: '#22c55e', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  已关联家属：{elder.family_user_name}
                </span>
              </div>
            )}

            {/* 操作按钮 - 固定在底部 */}
            <div style={{
              display: 'flex',
              gap: 10,
              paddingTop: 12,
              borderTop: '1px solid rgba(226, 232, 240, 0.6)',
              marginTop: 'auto',
              flexShrink: 0
            }}>
              <button
                onClick={() => handleEdit(elder)}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  background: 'rgba(99, 102, 241, 0.08)',
                  color: '#6366f1',
                  border: 'none',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(99, 102, 241, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(99, 102, 241, 0.08)';
                }}
              >
                ✏️ 编辑
              </button>
              <button
                onClick={() => handleDelete(elder)}
                style={{
                  flex: 1,
                  padding: '10px 16px',
                  background: 'rgba(244, 63, 94, 0.08)',
                  color: '#f43f5e',
                  border: 'none',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(244, 63, 94, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(244, 63, 94, 0.08)';
                }}
              >
                🗑️ 删除
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 空状态 */}
      {filteredElders.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          animation: 'fadeIn 0.5s ease'
        }}>
          <div style={{
            width: 120,
            height: 120,
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            fontSize: 48
          }}>
            👴
          </div>
          <h3 style={{
            fontSize: 18,
            fontWeight: 600,
            color: '#1e293b',
            margin: '0 0 8px 0'
          }}>
            {searchTerm ? '未找到匹配的老人' : '暂无老人信息'}
          </h3>
          <p style={{
            fontSize: 14,
            color: '#94a3b8',
            margin: '0 0 24px 0'
          }}>
            {searchTerm ? '请尝试其他搜索条件' : '点击上方"添加老人"按钮开始录入'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => {
                resetForm();
                setEditingElder(null);
                setShowModal(true);
              }}
              style={{
                padding: '12px 32px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)'
              }}
            >
              ➕ 添加第一位老人
            </button>
          )}
        </div>
      )}

      {/* 弹窗 */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: 20,
          animation: 'fadeIn 0.2s ease'
        }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: 24,
            width: '100%',
            maxWidth: 560,
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.2)',
            animation: 'slideIn 0.3s ease'
          }}>
            {/* 弹窗头部 */}
            <div style={{
              padding: '24px 28px',
              borderBottom: '1px solid rgba(226, 232, 240, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <h2 style={{
                fontSize: 20,
                fontWeight: 600,
                color: '#1e293b',
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 10
              }}>
                <span style={{
                  width: 36,
                  height: 36,
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18
                }}>
                  {editingElder ? '✏️' : '➕'}
                </span>
                {editingElder ? '编辑老人信息' : '添加老人'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  width: 36,
                  height: 36,
                  border: 'none',
                  background: 'rgba(243, 244, 246, 0.8)',
                  borderRadius: 10,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  color: '#64748b',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(244, 63, 94, 0.1)';
                  e.currentTarget.style.color = '#f43f5e';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(243, 244, 246, 0.8)';
                  e.currentTarget.style.color = '#64748b';
                }}
              >
                ✕
              </button>
            </div>

            {/* 表单内容 */}
            <form onSubmit={handleSubmit} style={{ padding: '24px 28px' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 16
              }}>
                {/* 姓名 */}
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    姓名 <span style={{ color: '#f43f5e' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="请输入姓名"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 性别 */}
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    性别
                  </label>
                  <div style={{
                    display: 'flex',
                    gap: 8,
                    background: 'rgba(248, 250, 252, 0.5)',
                    padding: 4,
                    borderRadius: 10,
                    border: '1px solid rgba(226, 232, 240, 0.8)'
                  }}>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: '男' })}
                      style={{
                        flex: 1,
                        padding: '10px',
                        border: 'none',
                        borderRadius: 8,
                        background: formData.gender === '男'
                          ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                          : 'transparent',
                        color: formData.gender === '男' ? '#fff' : '#64748b',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      👨 男
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: '女' })}
                      style={{
                        flex: 1,
                        padding: '10px',
                        border: 'none',
                        borderRadius: 8,
                        background: formData.gender === '女'
                          ? 'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)'
                          : 'transparent',
                        color: formData.gender === '女' ? '#fff' : '#64748b',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      👩 女
                    </button>
                  </div>
                </div>

                {/* 出生日期 */}
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    出生日期
                  </label>
                  <input
                    type="date"
                    value={formData.birth_date}
                    onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 联系电话 */}
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    联系电话
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="请输入电话号码"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 紧急联系人 */}
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    紧急联系人
                  </label>
                  <input
                    type="text"
                    value={formData.emergency_contact}
                    onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
                    placeholder="紧急联系人姓名"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 紧急联系电话 */}
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    紧急联系电话
                  </label>
                  <input
                    type="tel"
                    value={formData.emergency_phone}
                    onChange={(e) => setFormData({ ...formData, emergency_phone: e.target.value })}
                    placeholder="紧急联系电话"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 关联家属 */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    关联家属用户
                  </label>
                  <select
                    value={formData.family_user_id}
                    onChange={(e) => setFormData({ ...formData, family_user_id: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b',
                      cursor: 'pointer'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    <option value="">-- 不关联家属 --</option>
                    {familyUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.display_name || user.phone} ({user.phone})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 地址 */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    居住地址
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="请输入居住地址"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 健康状况 */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    健康状况
                  </label>
                  <textarea
                    value={formData.health_conditions}
                    onChange={(e) => setFormData({ ...formData, health_conditions: e.target.value })}
                    placeholder="请描述老人的健康状况，如慢性病、用药情况等"
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b',
                      resize: 'vertical'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>

                {/* 过敏史 */}
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    过敏史
                  </label>
                  <textarea
                    value={formData.allergies}
                    onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                    placeholder="请描述老人的过敏情况，如药物过敏、食物过敏等"
                    rows={2}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: 10,
                      fontSize: 14,
                      background: 'rgba(248, 250, 252, 0.5)',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                      color: '#1e293b',
                      resize: 'vertical'
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#6366f1';
                      e.target.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </div>

              {/* 提交按钮 */}
              <div style={{
                display: 'flex',
                gap: 12,
                marginTop: 28
              }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    flex: 1,
                    padding: '14px 24px',
                    background: 'rgba(243, 244, 246, 0.8)',
                    color: '#64748b',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(226, 232, 240, 0.8)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(243, 244, 246, 0.8)';
                  }}
                >
                  取消
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 2,
                    padding: '14px 24px',
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 15px rgba(99, 102, 241, 0.3)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(99, 102, 241, 0.3)';
                  }}
                >
                  {editingElder ? '保存修改' : '添加老人'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 动画样式 */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
};

export default ElderList;