import React, { useState, useEffect } from 'react';
import API from '../services/api';

const PlanList = ({ user }) => {
  const [plans, setPlans] = useState([]);
  const [elders, setElders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [elderFilter, setElderFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editPlan, setEditPlan] = useState(null);
  const [formData, setFormData] = useState({
    elderly: '',
    medication_name: '',
    dose: '',
    medication_time: '08:00',
    medication_times: ['08:00'],
    frequency: '每日一次',
    remark: '',
    effective_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchPlans();
    fetchElders();
  }, [search, statusFilter, elderFilter]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      if (elderFilter) params.append('elderly', elderFilter);
      
      const response = await API.get(`/plans/?${params.toString()}`);
      setPlans(response.data.results || response.data);
    } catch (error) {
      console.error('获取计划列表失败', error);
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

  // 根据频率获取需要的时间数量
  const getTimeCount = (frequency) => {
    const map = {
      '每日一次': 1,
      '每日两次': 2,
      '每日三次': 3
    };
    return map[frequency] || 1;
  };

  // 处理频率变化，自动调整时间数组
  const handleFrequencyChange = (newFrequency) => {
    const timeCount = getTimeCount(newFrequency);
    let newTimes = [...formData.medication_times];
    
    // 确保时间数组长度匹配
    while (newTimes.length < timeCount) {
      // 添加默认时间（每6小时一个）
      const defaultTimes = ['08:00', '12:00', '18:00'];
      newTimes.push(defaultTimes[newTimes.length] || '08:00');
    }
    while (newTimes.length > timeCount) {
      newTimes.pop();
    }
    
    setFormData({
      ...formData,
      frequency: newFrequency,
      medication_times: newTimes,
      medication_time: newTimes[0] // 保持兼容性
    });
  };

  // 更新特定位置的时间
  const handleTimeChange = (index, value) => {
    const newTimes = [...formData.medication_times];
    newTimes[index] = value;
    setFormData({
      ...formData,
      medication_times: newTimes,
      medication_time: newTimes[0] // 保持兼容性
    });
  };

  const handleOpenModal = (plan = null) => {
    if (plan) {
      setEditPlan(plan);
      // 解析medication_times
      let times = plan.medication_times || ['08:00'];
      if (typeof times === 'string') {
        try {
          times = JSON.parse(times);
        } catch {
          times = [plan.medication_time || '08:00'];
        }
      }
      if (!Array.isArray(times) || times.length === 0) {
        times = [plan.medication_time || '08:00'];
      }
      
      setFormData({
        elderly: plan.elderly,
        medication_name: plan.medication_name,
        dose: plan.dose,
        medication_time: times[0],
        medication_times: times,
        frequency: plan.frequency,
        remark: plan.remark || '',
        effective_date: plan.effective_date
      });
    } else {
      setEditPlan(null);
      setFormData({
        elderly: elders[0]?.id || '',
        medication_name: '',
        dose: '',
        medication_time: '08:00',
        medication_times: ['08:00'],
        frequency: '每日一次',
        remark: '',
        effective_date: new Date().toISOString().split('T')[0]
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditPlan(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        medication_time: formData.medication_times[0], // 主时间字段保持兼容
        medication_times: formData.medication_times
      };
      
      if (editPlan) {
        await API.put(`/plans/${editPlan.id}/`, submitData);
      } else {
        await API.post('/plans/', submitData);
      }
      handleCloseModal();
      fetchPlans();
    } catch (error) {
      console.error('保存失败', error);
      alert(error.response?.data?.detail || '保存失败');
    }
  };

  const handleToggleStatus = async (plan, action) => {
    try {
      const newStatus = action === 'enable' ? 'ENABLED' : 'DISABLED';
      await API.patch(`/plans/${plan.id}/`, { status: newStatus });
      fetchPlans();
    } catch (error) {
      console.error('操作失败', error);
      alert('操作失败');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定要删除该服药计划吗？')) {
      return;
    }
    try {
      await API.delete(`/plans/${id}/`);
      fetchPlans();
    } catch (error) {
      console.error('删除失败', error);
      alert('删除失败');
    }
  };

  // 格式化显示时间
  const formatTimes = (plan) => {
    let times = plan.medication_times || [];
    if (typeof times === 'string') {
      try {
        times = JSON.parse(times);
      } catch {
        times = [plan.medication_time_display || plan.medication_time];
      }
    }
    if (!Array.isArray(times) || times.length === 0) {
      times = [plan.medication_time_display || plan.medication_time];
    }
    return times.join('、');
  };

  // 获取状态样式
  const getStatusStyle = (status) => {
    const statusMap = {
      'PENDING': { 
        text: '待生效', 
        bg: 'rgba(245, 158, 11, 0.1)',
        color: '#f59e0b',
        border: 'rgba(245, 158, 11, 0.2)'
      },
      'ENABLED': { 
        text: '已生效', 
        bg: 'rgba(34, 197, 94, 0.1)',
        color: '#22c55e',
        border: 'rgba(34, 197, 94, 0.2)'
      },
      'DISABLED': { 
        text: '已失效', 
        bg: 'rgba(148, 163, 184, 0.1)',
        color: '#94a3b8',
        border: 'rgba(148, 163, 184, 0.2)'
      }
    };
    return statusMap[status] || { text: status, bg: 'rgba(148, 163, 184, 0.1)', color: '#64748b' };
  };

  const timeOptions = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      const time = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      timeOptions.push(time);
    }
  }

  // 时间标签
  const timeLabels = {
    '每日一次': ['服药时间'],
    '每日两次': ['第一次服药', '第二次服药'],
    '每日三次': ['第一次服药', '第二次服药', '第三次服药']
  };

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
          <span style={{ fontSize: 32 }}>💊</span>
          服药计划
        </h1>
        <p style={{
          color: '#64748b',
          fontSize: 14,
          margin: 0
        }}>
          管理老人的服药计划安排，支持每日多次服药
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
            placeholder="搜索药品名称..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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

        {/* 筛选器 */}
        <div style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap'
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
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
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
            <option value="">全部状态</option>
            <option value="PENDING">待生效</option>
            <option value="ENABLED">已生效</option>
            <option value="DISABLED">已失效</option>
          </select>
        </div>

        {/* 添加按钮 */}
        <button
          onClick={() => handleOpenModal()}
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 4px 15px rgba(20, 184, 166, 0.3)',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 20px rgba(20, 184, 166, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 15px rgba(20, 184, 166, 0.3)';
          }}
        >
          <span>➕</span>
          添加计划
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
          background: 'rgba(34, 197, 94, 0.08)',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>✅</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>已生效 <strong style={{ color: '#22c55e' }}>{plans.filter(p => p.status === 'ENABLED').length}</strong></span>
        </div>
        <div style={{
          background: 'rgba(245, 158, 11, 0.08)',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>⏳</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>待生效 <strong style={{ color: '#f59e0b' }}>{plans.filter(p => p.status === 'PENDING').length}</strong></span>
        </div>
        <div style={{
          background: 'rgba(148, 163, 184, 0.08)',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>⏸️</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>已失效 <strong style={{ color: '#94a3b8' }}>{plans.filter(p => p.status === 'DISABLED').length}</strong></span>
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
      ) : plans.length === 0 ? (
        /* 空状态 */
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          animation: 'fadeIn 0.5s ease'
        }}>
          <div style={{
            width: 120,
            height: 120,
            background: 'linear-gradient(135deg, rgba(20, 184, 166, 0.1) 0%, rgba(6, 182, 212, 0.1) 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px',
            fontSize: 48
          }}>
            💊
          </div>
          <h3 style={{
            fontSize: 18,
            fontWeight: 600,
            color: '#1e293b',
            margin: '0 0 8px 0'
          }}>
            还没有服药计划
          </h3>
          <p style={{
            fontSize: 14,
            color: '#94a3b8',
            margin: '0 0 24px 0'
          }}>
            点击上方"添加计划"按钮开始创建
          </p>
          <button
            onClick={() => handleOpenModal()}
            style={{
              padding: '12px 32px',
              background: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 15px rgba(20, 184, 166, 0.3)'
            }}
          >
            ➕ 添加第一个计划
          </button>
        </div>
      ) : (
        /* 计划列表 */
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
          gap: 20,
          animation: 'fadeIn 0.8s ease'
        }}>
          {plans.map((plan, index) => {
            const statusStyle = getStatusStyle(plan.status);
            return (
              <div
                key={plan.id}
                style={{
                  background: 'rgba(255, 255, 255, 0.7)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: 16,
                  padding: 24,
                  position: 'relative',
                  overflow: 'hidden',
                  border: '1px solid rgba(255, 255, 255, 0.5)',
                  boxShadow: '0 4px 20px rgba(99, 102, 241, 0.08)',
                  transition: 'all 0.3s ease'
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
                  background: plan.status === 'ENABLED' 
                    ? 'linear-gradient(90deg, #22c55e, #16a34a)' 
                    : plan.status === 'PENDING'
                    ? 'linear-gradient(90deg, #f59e0b, #d97706)'
                    : 'linear-gradient(90deg, #94a3b8, #64748b)'
                }} />

                {/* 头部 */}
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  marginBottom: 16
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12
                  }}>
                    <div style={{
                      width: 48,
                      height: 48,
                      background: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
                      borderRadius: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 24,
                      boxShadow: '0 4px 15px rgba(20, 184, 166, 0.3)'
                    }}>
                      💊
                    </div>
                    <div>
                      <h3 style={{
                        fontSize: 16,
                        fontWeight: 600,
                        color: '#1e293b',
                        margin: 0
                      }}>
                        {plan.medication_name}
                      </h3>
                      <p style={{
                        fontSize: 12,
                        color: '#64748b',
                        margin: '2px 0 0 0'
                      }}>
                        {plan.elderly_name}
                      </p>
                    </div>
                  </div>
                  
                  {/* 状态标签 */}
                  <span style={{
                    padding: '4px 12px',
                    background: statusStyle.bg,
                    color: statusStyle.color,
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 500,
                    border: `1px solid ${statusStyle.border}`
                  }}>
                    {statusStyle.text}
                  </span>
                </div>

                {/* 详细信息 */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 12,
                  marginBottom: 16,
                  padding: 16,
                  background: 'rgba(248, 250, 252, 0.5)',
                  borderRadius: 12
                }}>
                  <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>剂量</p>
                    <p style={{ fontSize: 13, color: '#1e293b', margin: 0, fontWeight: 500 }}>
                      {plan.dose}
                    </p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>频率</p>
                    <p style={{ fontSize: 13, color: '#1e293b', margin: 0, fontWeight: 500 }}>
                      {plan.frequency_display || plan.frequency}
                    </p>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>服药时间</p>
                    <p style={{ fontSize: 13, color: '#14b8a6', margin: 0, fontWeight: 600 }}>
                      🕐 {formatTimes(plan)}
                    </p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>生效日期</p>
                    <p style={{ fontSize: 13, color: '#1e293b', margin: 0 }}>
                      {plan.effective_date}
                    </p>
                  </div>
                  {plan.remark && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px 0' }}>备注</p>
                      <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                        {plan.remark}
                      </p>
                    </div>
                  )}
                </div>

                {/* 操作按钮 */}
                <div style={{
                  display: 'flex',
                  gap: 10,
                  paddingTop: 16,
                  borderTop: '1px solid rgba(226, 232, 240, 0.6)'
                }}>
                  {plan.status === 'PENDING' && (
                    <button
                      onClick={() => handleToggleStatus(plan, 'enable')}
                      style={{
                        flex: 1,
                        padding: '10px 16px',
                        background: 'rgba(34, 197, 94, 0.08)',
                        color: '#22c55e',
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
                        e.currentTarget.style.background = 'rgba(34, 197, 94, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(34, 197, 94, 0.08)';
                      }}
                    >
                      ✅ 生效
                    </button>
                  )}
                  {plan.status === 'ENABLED' && (
                    <button
                      onClick={() => handleToggleStatus(plan, 'disable')}
                      style={{
                        flex: 1,
                        padding: '10px 16px',
                        background: 'rgba(148, 163, 184, 0.08)',
                        color: '#64748b',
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
                        e.currentTarget.style.background = 'rgba(148, 163, 184, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(148, 163, 184, 0.08)';
                      }}
                    >
                      ⏸️ 失效
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenModal(plan)}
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
                    onClick={() => handleDelete(plan.id)}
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
            );
          })}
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
            maxWidth: 520,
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
                  background: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18
                }}>
                  {editPlan ? '✏️' : '➕'}
                </span>
                {editPlan ? '编辑服药计划' : '添加服药计划'}
              </h2>
              <button
                onClick={handleCloseModal}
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
              {/* 关联老人 */}
              <div style={{ marginBottom: 16 }}>
                <label style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#475569',
                  marginBottom: 6
                }}>
                  关联老人 <span style={{ color: '#f43f5e' }}>*</span>
                </label>
                <select
                  value={formData.elderly}
                  onChange={(e) => setFormData({ ...formData, elderly: e.target.value })}
                  required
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
                    e.target.style.borderColor = '#14b8a6';
                    e.target.style.boxShadow = '0 0 0 3px rgba(20, 184, 166, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                    e.target.style.boxShadow = 'none';
                  }}
                >
                  <option value="">请选择老人</option>
                  {elders.map((elder) => (
                    <option key={elder.id} value={elder.id}>
                      {elder.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 药品名称 */}
              <div style={{ marginBottom: 16 }}>
                <label style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#475569',
                  marginBottom: 6
                }}>
                  药品名称 <span style={{ color: '#f43f5e' }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.medication_name}
                  onChange={(e) => setFormData({ ...formData, medication_name: e.target.value })}
                  placeholder="请输入药品名称"
                  required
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
                    e.target.style.borderColor = '#14b8a6';
                    e.target.style.boxShadow = '0 0 0 3px rgba(20, 184, 166, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* 剂量 */}
              <div style={{ marginBottom: 16 }}>
                <label style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#475569',
                  marginBottom: 6
                }}>
                  剂量 <span style={{ color: '#f43f5e' }}>*</span>
                </label>
                <input
                  type="text"
                  value={formData.dose}
                  onChange={(e) => setFormData({ ...formData, dose: e.target.value })}
                  placeholder="如：1片、0.5克"
                  required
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
                    e.target.style.borderColor = '#14b8a6';
                    e.target.style.boxShadow = '0 0 0 3px rgba(20, 184, 166, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* 服药频率 */}
              <div style={{ marginBottom: 16 }}>
                <label style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#475569',
                  marginBottom: 6
                }}>
                  服药频率 <span style={{ color: '#f43f5e' }}>*</span>
                </label>
                <div style={{
                  display: 'flex',
                  gap: 8,
                  background: 'rgba(248, 250, 252, 0.5)',
                  padding: 4,
                  borderRadius: 10,
                  border: '1px solid rgba(226, 232, 240, 0.8)'
                }}>
                  {['每日一次', '每日两次', '每日三次'].map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => handleFrequencyChange(freq)}
                      style={{
                        flex: 1,
                        padding: '10px',
                        border: 'none',
                        borderRadius: 8,
                        background: formData.frequency === freq 
                          ? 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)' 
                          : 'transparent',
                        color: formData.frequency === freq ? '#fff' : '#64748b',
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {freq.replace('每日', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* 动态时间选择 */}
              {formData.medication_times.map((time, index) => (
                <div key={index} style={{ marginBottom: 16 }}>
                  <label style={{
                    display: 'block',
                    fontSize: 13,
                    fontWeight: 500,
                    color: '#475569',
                    marginBottom: 6
                  }}>
                    {timeLabels[formData.frequency][index]} <span style={{ color: '#f43f5e' }}>*</span>
                  </label>
                  <select
                    value={time}
                    onChange={(e) => handleTimeChange(index, e.target.value)}
                    required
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
                      e.target.style.borderColor = '#14b8a6';
                      e.target.style.boxShadow = '0 0 0 3px rgba(20, 184, 166, 0.1)';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    {timeOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {/* 生效日期 */}
              <div style={{ marginBottom: 16 }}>
                <label style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#475569',
                  marginBottom: 6
                }}>
                  生效日期 <span style={{ color: '#f43f5e' }}>*</span>
                </label>
                <input
                  type="date"
                  value={formData.effective_date}
                  onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  required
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
                    e.target.style.borderColor = '#14b8a6';
                    e.target.style.boxShadow = '0 0 0 3px rgba(20, 184, 166, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* 备注 */}
              <div style={{ marginBottom: 16 }}>
                <label style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#475569',
                  marginBottom: 6
                }}>
                  备注
                </label>
                <textarea
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  placeholder="特殊提醒（最多100字）"
                  maxLength="100"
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
                    e.target.style.borderColor = '#14b8a6';
                    e.target.style.boxShadow = '0 0 0 3px rgba(20, 184, 166, 0.1)';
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
                marginTop: 24
              }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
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
                    background: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 4px 15px rgba(20, 184, 166, 0.3)',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(20, 184, 166, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(20, 184, 166, 0.3)';
                  }}
                >
                  {editPlan ? '保存修改' : '添加计划'}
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

export default PlanList;