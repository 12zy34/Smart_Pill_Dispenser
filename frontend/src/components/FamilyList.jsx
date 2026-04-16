import React, { useState, useEffect } from 'react';
import API from '../services/api';

const FamilyList = ({ user }) => {
  const [families, setFamilies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFamily, setSelectedFamily] = useState(null);
  const [searchPhone, setSearchPhone] = useState('');

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchFamilies();
    }
  }, [user]);

  const fetchFamilies = async () => {
    setLoading(true);
    try {
      const res = await API.get('/families/');
      setFamilies(res.data);
    } catch (error) {
      console.error('获取家属列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredFamilies = families.filter(f => 
    !searchPhone || f.phone?.includes(searchPhone) || f.real_name?.includes(searchPhone)
  );

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('zh-CN');
  };

  if (user?.role !== 'admin') {
    return (
      <div className="page-container" style={{ padding: 60, textAlign: 'center' }}>
        <div style={{
          width: 100,
          height: 100,
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.2) 100%)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px',
          fontSize: 48
        }}>
          🔒
        </div>
        <div style={{ fontSize: 18, color: '#64748b', fontWeight: 500 }}>您没有权限访问此页面</div>
        <p style={{ fontSize: 14, color: '#94a3b8', marginTop: 8 }}>仅管理员可查看家属管理</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page-container" style={{ padding: 60, textAlign: 'center' }}>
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
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          家属管理
        </h1>
        <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          查看所有注册家属的信息，保护每个家庭的隐私
        </p>
      </div>

      {/* 统计卡片 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16,
        marginBottom: 24
      }}>
        {[
          { label: '总家属数', value: families.length, color: '#6366f1', bg: 'rgba(99, 102, 241, 0.1)', icon: '👨‍👩‍👧‍👦' },
          { label: '已完善信息', value: families.filter(f => f.real_name && f.relationship).length, color: '#22c55e', bg: 'rgba(34, 197, 94, 0.1)', icon: '✓' },
          { label: '待完善信息', value: families.filter(f => !f.real_name || !f.relationship).length, color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', icon: '!' }
        ].map((stat, index) => (
          <div
            key={index}
            style={{
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(10px)',
              borderRadius: 16,
              padding: 20,
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              border: '1px solid rgba(255, 255, 255, 0.5)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              background: `linear-gradient(90deg, ${stat.color}, ${stat.color}dd)`
            }}></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: stat.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                color: stat.color
              }}>
                {stat.icon}
              </div>
              <div>
                <div style={{ fontSize: 24, fontWeight: 700, color: '#1e293b' }}>{stat.value}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{stat.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 搜索栏 */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(10px)',
        borderRadius: 16,
        padding: '16px 20px',
        marginBottom: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        display: 'flex',
        gap: 12,
        alignItems: 'center'
      }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          placeholder="搜索手机号或姓名..."
          value={searchPhone}
          onChange={(e) => setSearchPhone(e.target.value)}
          style={{
            flex: 1,
            padding: '8px 12px',
            fontSize: 14,
            border: 'none',
            background: 'transparent',
            outline: 'none',
            color: '#1e293b'
          }}
        />
      </div>

      {/* 家属列表 */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(10px)',
        borderRadius: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        overflow: 'hidden'
      }}>
        {filteredFamilies.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>
            <div style={{
              width: 80,
              height: 80,
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: 36
            }}>
              📭
            </div>
            <div style={{ fontSize: 16 }}>暂无家属数据</div>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(99, 102, 241, 0.05)' }}>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>手机号</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>真实姓名</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>邮箱</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>与老人关系</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>关联老人</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>注册时间</th>
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredFamilies.map((family, index) => (
                <tr key={family.id} style={{
                  background: index % 2 === 0 ? 'transparent' : 'rgba(99, 102, 241, 0.02)',
                  transition: 'background 0.2s'
                }}>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#1e293b' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: 'rgba(99, 102, 241, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12
                      }}>
                        📱
                      </span>
                      {family.phone || '-'}
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#1e293b', fontWeight: 500 }}>
                    {family.real_name || <span style={{ color: '#94a3b8' }}>未填写</span>}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#64748b' }}>
                    {family.email || <span style={{ color: '#94a3b8' }}>未填写</span>}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14 }}>
                    {family.relationship_display ? (
                      <span style={{
                        padding: '4px 10px',
                        background: 'rgba(236, 72, 153, 0.1)',
                        color: '#db2777',
                        borderRadius: 20,
                        fontSize: 12,
                        fontWeight: 500
                      }}>
                        {family.relationship_display}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>未填写</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14 }}>
                    {family.elders_names?.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {family.elders_names.map((name, idx) => (
                          <span key={idx} style={{
                            background: 'rgba(6, 182, 212, 0.1)',
                            color: '#0891b2',
                            padding: '3px 10px',
                            borderRadius: 12,
                            fontSize: 12,
                            fontWeight: 500
                          }}>
                            {name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>无</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#64748b' }}>
                    {formatDate(family.create_time)}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                    <button
                      onClick={() => setSelectedFamily(family)}
                      style={{
                        padding: '8px 14px',
                        fontSize: 13,
                        color: '#6366f1',
                        background: 'rgba(99, 102, 241, 0.1)',
                        border: 'none',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontWeight: 500,
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => {
                        e.target.style.background = 'rgba(99, 102, 241, 0.2)';
                      }}
                      onMouseOut={(e) => {
                        e.target.style.background = 'rgba(99, 102, 241, 0.1)';
                      }}
                    >
                      查看详情
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* 详情弹窗 */}
      {selectedFamily && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          animation: 'fadeIn 0.2s ease'
        }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: 24,
            padding: 28,
            width: 480,
            maxWidth: '90vw',
            maxHeight: '85vh',
            overflowY: 'auto',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.5)',
            animation: 'slideIn 0.3s ease'
          }}>
            {/* 弹窗头部 */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 24
            }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: 700
                }}>
                  {selectedFamily.real_name ? selectedFamily.real_name.charAt(0) : '家'}
                </span>
                家属详情
              </h2>
              <button
                onClick={() => setSelectedFamily(null)}
                style={{
                  background: 'rgba(99, 102, 241, 0.1)',
                  border: 'none',
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#6366f1',
                  fontSize: 18
                }}
              >
                ×
              </button>
            </div>

            {/* 详情内容 */}
            <div style={{ display: 'grid', gap: 12 }}>
              {[
                { label: '手机号', value: selectedFamily.phone, icon: '📱' },
                { label: '真实姓名', value: selectedFamily.real_name, icon: '👤' },
                { label: '邮箱', value: selectedFamily.email, icon: '📧' },
                { label: '与老人关系', value: selectedFamily.relationship_display, icon: '💝' }
              ].map((item, index) => (
                <div key={index} style={{
                  background: 'rgba(99, 102, 241, 0.03)',
                  padding: 16,
                  borderRadius: 12,
                  border: '1px solid rgba(99, 102, 241, 0.08)'
                }}>
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {item.icon} {item.label}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1e293b' }}>
                    {item.value || <span style={{ color: '#94a3b8', fontWeight: 400 }}>未填写</span>}
                  </div>
                </div>
              ))}

              {/* 关联老人 */}
              <div style={{
                background: 'rgba(99, 102, 241, 0.03)',
                padding: 16,
                borderRadius: 12,
                border: '1px solid rgba(99, 102, 241, 0.08)'
              }}>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                  👥 关联老人
                </div>
                {selectedFamily.elders_names?.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {selectedFamily.elders_names.map((name, idx) => (
                      <span key={idx} style={{
                        background: 'rgba(6, 182, 212, 0.1)',
                        color: '#0891b2',
                        padding: '6px 14px',
                        borderRadius: 16,
                        fontSize: 13,
                        fontWeight: 500
                      }}>
                        {name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: '#94a3b8' }}>暂无关联老人</span>
                )}
              </div>

              {/* 注册时间 */}
              <div style={{
                background: 'rgba(99, 102, 241, 0.03)',
                padding: 16,
                borderRadius: 12,
                border: '1px solid rgba(99, 102, 241, 0.08)'
              }}>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  📅 注册时间
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1e293b' }}>
                  {formatDate(selectedFamily.create_time)}
                </div>
              </div>
            </div>

            {/* 关闭按钮 */}
            <button
              onClick={() => setSelectedFamily(null)}
              style={{
                width: '100%',
                marginTop: 24,
                padding: '14px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                fontSize: 15,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
              }}
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FamilyList;