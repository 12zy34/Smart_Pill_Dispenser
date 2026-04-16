import React, { useState, useEffect } from 'react';
import API from '../services/api';

const AlertCenter = ({ user }) => {
  const [alerts, setAlerts] = useState([]);
  const [elders, setElders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [elderFilter, setElderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [showHandleModal, setShowHandleModal] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [handleAction, setHandleAction] = useState('MAKEUP');
  const [handleRemark, setHandleRemark] = useState('');

  useEffect(() => {
    fetchAlerts();
    fetchElders();
  }, [elderFilter, statusFilter]);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (elderFilter) params.append('elderly', elderFilter);
      // 后端使用 handle_status 字段，PENDING对应UNHANDLED，HANDLED对应HANDLED
      if (statusFilter) {
        const backendStatus = statusFilter === 'PENDING' ? 'UNHANDLED' : 'HANDLED';
        params.append('handle_status', backendStatus);
      }
      
      const response = await API.get(`/alerts/?${params.toString()}`);
      setAlerts(response.data.results || response.data);
    } catch (error) {
      console.error('获取预警列表失败', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchElders = async () => {
    try {
      const response = await API.get('/elders/');
      setElders(response.data.results || response.data);
    } catch (error) {
      console.error('获取老人列表失败', error);
    }
  };

  const handleOpenHandleModal = (alert) => {
    setSelectedAlert(alert);
    setHandleAction('MAKEUP');
    setHandleRemark('');
    setShowHandleModal(true);
  };

  const handleCloseHandleModal = () => {
    setShowHandleModal(false);
    setSelectedAlert(null);
  };

  const handleAlert = async () => {
    if (!selectedAlert) return;
    
    try {
      const payload = {
        action: handleAction,
        remark: handleRemark
      };
      await API.post(`/alerts/${selectedAlert.id}/handle/`, payload);
      handleCloseHandleModal();
      fetchAlerts();
    } catch (error) {
      console.error('处理预警失败', error);
      alert(error.response?.data?.detail || '处理失败');
    }
  };

  // 将后端的 handle_status 映射为前端的 status
  const mapAlertStatus = (alert) => {
    const handleStatus = alert.handle_status;
    if (handleStatus === 'UNHANDLED') {
      return 'PENDING';
    }
    // HANDLED_MAKEUP, HANDLED_NO_MAKEUP, CORRECTED 都视为已处理
    return 'HANDLED';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '未设置';
    
    // 处理后端返回的各种时间字段名
    const timeValue = dateStr.alert_time || dateStr;
    
    try {
      const date = new Date(timeValue);
      if (isNaN(date.getTime())) {
        // 如果时间解析失败，尝试从 plan 对象获取时间
        if (dateStr.plan?.medication_time) {
          return `每天 ${dateStr.plan.medication_time}`;
        }
        return '无效时间';
      }
      
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '无效时间';
    }
  };

  // 统计数据 - 使用映射后的状态
  const pendingCount = alerts.filter(a => mapAlertStatus(a) === 'PENDING').length;
  const handledCount = alerts.filter(a => mapAlertStatus(a) === 'HANDLED').length;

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
          <span style={{ fontSize: 32 }}>🔔</span>
          预警中心
        </h1>
        <p style={{
          color: '#64748b',
          fontSize: 14,
          margin: 0
        }}>
          处理老人漏服药品的预警信息
        </p>
      </div>

      {/* 统计卡片 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16,
        marginBottom: 24,
        animation: 'fadeIn 0.6s ease'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: 16,
          padding: '20px 24px',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 4px 20px rgba(244, 63, 94, 0.1)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: 'linear-gradient(90deg, #f43f5e, #ec4899)'
          }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 48,
              height: 48,
              background: 'rgba(244, 63, 94, 0.1)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24
            }}>
              ⚠️
            </div>
            <div>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>待处理</p>
              <p style={{ fontSize: 28, fontWeight: 700, color: '#f43f5e', margin: 0 }}>{pendingCount}</p>
            </div>
          </div>
        </div>

        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: 16,
          padding: '20px 24px',
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 4px 20px rgba(34, 197, 94, 0.1)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: 'linear-gradient(90deg, #22c55e, #16a34a)'
          }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 48,
              height: 48,
              background: 'rgba(34, 197, 94, 0.1)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24
            }}>
              ✅
            </div>
            <div>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>已处理</p>
              <p style={{ fontSize: 28, fontWeight: 700, color: '#22c55e', margin: 0 }}>{handledCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 筛选栏 */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 24,
        alignItems: 'center',
        animation: 'fadeIn 0.7s ease'
      }}>
        <select
          value={elderFilter}
          onChange={(e) => setElderFilter(e.target.value)}
          style={{
            padding: '12px 36px 12px 16px',
            border: '1px solid rgba(226, 232, 240, 0.8)',
            borderRadius: 12,
            fontSize: 14,
            background: 'rgba(255, 255, 255, 0.7)',
            backdropFilter: 'blur(10px)',
            outline: 'none',
            cursor: 'pointer',
            color: '#1e293b',
            appearance: 'none',
            backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 12 12\'%3E%3Cpath fill=\'%2364748b\' d=\'M6 8L1 3h10z\'/%3E%3C/svg%3E")',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 12px center'
          }}
        >
          <option value="">全部老人</option>
          {elders.map((elder) => (
            <option key={elder.id} value={elder.id}>
              {elder.name}
            </option>
          ))}
        </select>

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
            { value: '', label: '全部', icon: '📋' },
            { value: 'PENDING', label: '待处理', icon: '⚠️' },
            { value: 'HANDLED', label: '已处理', icon: '✅' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setStatusFilter(item.value)}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: 8,
                background: statusFilter === item.value 
                  ? item.value === 'PENDING' 
                    ? 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)' 
                    : item.value === 'HANDLED'
                    ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                    : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                  : 'transparent',
                color: statusFilter === item.value ? '#fff' : '#64748b',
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
      </div>

      {/* 加载状态 */}
      {loading ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 20px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 50,
              height: 50,
              border: '3px solid rgba(244, 63, 94, 0.2)',
              borderTopColor: '#f43f5e',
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
      ) : alerts.length === 0 ? (
        /* 空状态 */
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          animation: 'fadeIn 0.5s ease'
        }}>
          <div style={{
            width: 120,
            height: 120,
            background: statusFilter === 'PENDING' 
              ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(16, 185, 129, 0.1) 100%)'
              : 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            fontSize: 48
          }}>
            {statusFilter === 'PENDING' ? '✨' : '📋'}
          </div>
          <h3 style={{
            fontSize: 18,
            fontWeight: 600,
            color: '#1e293b',
            margin: '0 0 8px 0'
          }}>
            {statusFilter === 'PENDING' ? '太棒了！暂无待处理预警' : '暂无预警记录'}
          </h3>
          <p style={{
            fontSize: 14,
            color: '#94a3b8',
            margin: 0
          }}>
            {statusFilter === 'PENDING' ? '所有老人都按时服药了' : '当前筛选条件下没有预警记录'}
          </p>
        </div>
      ) : (
        /* 预警列表 */
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          animation: 'fadeIn 0.8s ease'
        }}>
          {alerts.map((alert, index) => {
            const alertStatus = mapAlertStatus(alert);
            return (
            <div
              key={alert.id}
              style={{
                background: 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(10px)',
                borderRadius: 16,
                padding: 24,
                position: 'relative',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.5)',
                boxShadow: alertStatus === 'PENDING'
                  ? '0 4px 20px rgba(244, 63, 94, 0.1)'
                  : '0 4px 20px rgba(99, 102, 241, 0.08)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = alertStatus === 'PENDING'
                  ? '0 8px 30px rgba(244, 63, 94, 0.15)'
                  : '0 8px 30px rgba(99, 102, 241, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = alertStatus === 'PENDING'
                  ? '0 4px 20px rgba(244, 63, 94, 0.1)'
                  : '0 4px 20px rgba(99, 102, 241, 0.08)';
              }}
            >
              {/* 顶部装饰条 */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 4,
                background: alertStatus === 'PENDING'
                  ? 'linear-gradient(90deg, #f43f5e, #ec4899)'
                  : 'linear-gradient(90deg, #22c55e, #16a34a)'
              }} />

              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 16
              }}>
                {/* 图标 */}
                <div style={{
                  width: 56,
                  height: 56,
                  background: alertStatus === 'PENDING'
                    ? 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)'
                    : 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                  borderRadius: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  flexShrink: 0,
                  boxShadow: alertStatus === 'PENDING'
                    ? '0 4px 15px rgba(244, 63, 94, 0.3)'
                    : '0 4px 15px rgba(34, 197, 94, 0.3)'
                }}>
                  {alertStatus === 'PENDING' ? '⚠️' : '✅'}
                </div>

                {/* 内容 */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 8
                  }}>
                    <h3 style={{
                      fontSize: 16,
                      fontWeight: 600,
                      color: '#1e293b',
                      margin: 0
                    }}>
                      {alert.elderly_name}
                    </h3>
                    <span style={{
                      padding: '4px 12px',
                      background: alertStatus === 'PENDING'
                        ? 'rgba(244, 63, 94, 0.1)'
                        : 'rgba(34, 197, 94, 0.1)',
                      color: alertStatus === 'PENDING' ? '#f43f5e' : '#22c55e',
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: 500
                    }}>
                      {alertStatus === 'PENDING' ? '待处理' : '已处理'}
                    </span>
                  </div>

                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 16,
                    marginBottom: 12
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      color: '#64748b',
                      fontSize: 13
                    }}>
                      <span>💊</span>
                      <span>{alert.plan_name}</span>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      color: '#64748b',
                      fontSize: 13
                    }}>
                      <span>🕐</span>
                      <span>预警时间: {alert.alert_time ? formatDate(alert.alert_time) : '未知'}</span>
                    </div>
                    {alert.plan?.medication_time && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: '#64748b',
                        fontSize: 13
                      }}>
                        <span>📋</span>
                        <span>计划服药: {alert.plan.medication_time}</span>
                      </div>
                    )}
                  </div>

                  {alertStatus === 'HANDLED' && alert.handle_remark && (
                    <div style={{
                      padding: '12px 16px',
                      background: 'rgba(34, 197, 94, 0.05)',
                      borderRadius: 10,
                      border: '1px solid rgba(34, 197, 94, 0.1)'
                    }}>
                      <span style={{ fontSize: 12, color: '#64748b' }}>处理备注: </span>
                      <span style={{ fontSize: 13, color: '#1e293b' }}>{alert.handle_remark}</span>
                    </div>
                  )}
                </div>

                {/* 操作按钮 - 只有待处理的预警才显示 */}
                {alertStatus === 'PENDING' && (
                  <button
                    onClick={() => handleOpenHandleModal(alert)}
                    style={{
                      padding: '12px 24px',
                      background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 12,
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer',
                      boxShadow: '0 4px 15px rgba(244, 63, 94, 0.3)',
                      transition: 'all 0.2s ease',
                      flexShrink: 0
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.boxShadow = '0 6px 20px rgba(244, 63, 94, 0.4)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 4px 15px rgba(244, 63, 94, 0.3)';
                    }}
                  >
                    立即处理
                  </button>
                )}
              </div>
            </div>
          )})}
        </div>
      )}

      {/* 处理弹窗 */}
      {showHandleModal && selectedAlert && (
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
            maxWidth: 480,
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
                  background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18
                }}>
                  ⚠️
                </span>
                处理漏服预警
              </h2>
              <button
                onClick={handleCloseHandleModal}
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

            {/* 预警信息卡片 */}
            <div style={{
              margin: '24px 28px',
              padding: 20,
              background: 'rgba(244, 63, 94, 0.05)',
              borderRadius: 16,
              border: '1px solid rgba(244, 63, 94, 0.1)'
            }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>👴</span>
                  <span style={{ fontSize: 13, color: '#64748b' }}>老人:</span>
                  <span style={{ fontSize: 14, fontWeight: 500, color: '#1e293b' }}>{selectedAlert.elderly_name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>💊</span>
                  <span style={{ fontSize: 13, color: '#64748b' }}>药品:</span>
                  <span style={{ fontSize: 14, fontWeight: 500, color: '#1e293b' }}>{selectedAlert.plan_name}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>🕐</span>
                  <span style={{ fontSize: 13, color: '#64748b' }}>预警时间:</span>
                  <span style={{ fontSize: 14, fontWeight: 500, color: '#1e293b' }}>{selectedAlert.alert_time ? formatDate(selectedAlert.alert_time) : '未知'}</span>
                </div>
                {selectedAlert.plan?.medication_time && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 16 }}>📋</span>
                    <span style={{ fontSize: 13, color: '#64748b' }}>计划服药:</span>
                    <span style={{ fontSize: 14, fontWeight: 500, color: '#1e293b' }}>{selectedAlert.plan.medication_time}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 处理方式 */}
            <div style={{ padding: '0 28px 24px' }}>
              <label style={{
                display: 'block',
                fontSize: 13,
                fontWeight: 500,
                color: '#475569',
                marginBottom: 12
              }}>
                处理方式 <span style={{ color: '#f43f5e' }}>*</span>
              </label>
              
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setHandleAction('MAKEUP')}
                  style={{
                    flex: 1,
                    padding: '16px',
                    border: handleAction === 'MAKEUP' ? '2px solid #f59e0b' : '2px solid rgba(226, 232, 240, 0.8)',
                    borderRadius: 14,
                    background: handleAction === 'MAKEUP' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(248, 250, 252, 0.5)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ fontSize: 24, marginBottom: 8 }}>🔄</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>补服</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>老人稍后会补上这次服药</div>
                </button>
                
                <button
                  type="button"
                  onClick={() => setHandleAction('SKIP')}
                  style={{
                    flex: 1,
                    padding: '16px',
                    border: handleAction === 'SKIP' ? '2px solid #6366f1' : '2px solid rgba(226, 232, 240, 0.8)',
                    borderRadius: 14,
                    background: handleAction === 'SKIP' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(248, 250, 252, 0.5)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ fontSize: 24, marginBottom: 8 }}>⏭️</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#1e293b', marginBottom: 4 }}>跳过</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>老人不需要补服这次药品</div>
                </button>
              </div>
            </div>

            {/* 备注 */}
            <div style={{ padding: '0 28px 24px' }}>
              <label style={{
                display: 'block',
                fontSize: 13,
                fontWeight: 500,
                color: '#475569',
                marginBottom: 8
              }}>
                备注说明
              </label>
              <textarea
                value={handleRemark}
                onChange={(e) => setHandleRemark(e.target.value)}
                placeholder="请输入处理说明（可选）"
                maxLength="100"
                rows={3}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '1px solid rgba(226, 232, 240, 0.8)',
                  borderRadius: 12,
                  fontSize: 14,
                  background: 'rgba(248, 250, 252, 0.5)',
                  outline: 'none',
                  transition: 'all 0.2s ease',
                  color: '#1e293b',
                  resize: 'vertical'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f43f5e';
                  e.target.style.boxShadow = '0 0 0 3px rgba(244, 63, 94, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            {/* 提交按钮 */}
            <div style={{
              display: 'flex',
              gap: 12,
              padding: '0 28px 28px'
            }}>
              <button
                type="button"
                onClick={handleCloseHandleModal}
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
                type="button"
                onClick={handleAlert}
                style={{
                  flex: 2,
                  padding: '14px 24px',
                  background: handleAction === 'SKIP' 
                    ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' 
                    : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: handleAction === 'SKIP'
                    ? '0 4px 15px rgba(99, 102, 241, 0.3)'
                    : '0 4px 15px rgba(245, 158, 11, 0.3)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = handleAction === 'SKIP'
                    ? '0 6px 20px rgba(99, 102, 241, 0.4)'
                    : '0 6px 20px rgba(245, 158, 11, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = handleAction === 'SKIP'
                    ? '0 4px 15px rgba(99, 102, 241, 0.3)'
                    : '0 4px 15px rgba(245, 158, 11, 0.3)';
                }}
              >
                确认处理
              </button>
            </div>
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

export default AlertCenter;