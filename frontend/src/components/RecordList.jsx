import React, { useState, useEffect } from 'react';
import API from '../services/api';

const RecordList = ({ user }) => {
  const [records, setRecords] = useState([]);
  const [elders, setElders] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [elderFilter, setElderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    elderly: '',
    plan: '',
    medication_status: 'TAKEN',
    actual_time: '',
    remark: ''
  });

  useEffect(() => {
    fetchRecords();
    fetchElders();
    fetchPlans();
  }, [elderFilter, statusFilter, startDate, endDate]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (elderFilter) params.append('elderly', elderFilter);
      if (statusFilter) params.append('status', statusFilter);
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);
      
      const response = await API.get(`/records/?${params.toString()}`);
      setRecords(response.data.results || response.data);
    } catch (error) {
      console.error('获取记录列表失败', error);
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

  const fetchPlans = async () => {
    try {
      const response = await API.get('/plans/?status=ENABLED');
      setPlans(response.data.results || response.data);
    } catch (error) {
      console.error('获取计划列表失败', error);
    }
  };

  const fetchPlansByElder = async (elderId) => {
    if (!elderId) {
      fetchPlans();
      return;
    }
    try {
      const response = await API.get(`/plans/?elderly=${elderId}&status=ENABLED`);
      setPlans(response.data.results || response.data);
    } catch (error) {
      console.error('获取计划列表失败', error);
    }
  };

  const handleOpenModal = () => {
    setFormData({
      elderly: '',
      plan: '',
      medication_status: 'TAKEN',
      actual_time: new Date().toISOString().slice(0, 16),
      remark: ''
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post('/records/', formData);
      handleCloseModal();
      fetchRecords();
    } catch (error) {
      console.error('保存失败', error);
      alert(error.response?.data?.detail || '保存失败');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('确定要删除该服药记录吗？')) {
      return;
    }
    try {
      await API.delete(`/records/${id}/`);
      fetchRecords();
    } catch (error) {
      console.error('删除失败', error);
      alert('删除失败');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'TAKEN': { text: '已服', bgColor: 'rgba(34, 197, 94, 0.15)', color: '#16a34a', icon: '✓' },
      'MISSED': { text: '漏服', bgColor: 'rgba(239, 68, 68, 0.15)', color: '#dc2626', icon: '✗' },
      'MAKEUP': { text: '补服', bgColor: 'rgba(245, 158, 11, 0.15)', color: '#d97706', icon: '↻' }
    };
    const info = statusMap[status] || { text: status, bgColor: '#f1f5f9', color: '#64748b', icon: '?' };
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 10px',
        borderRadius: 20,
        fontSize: 12,
        fontWeight: 600,
        background: info.bgColor,
        color: info.color
      }}>
        {info.icon} {info.text}
      </span>
    );
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="page-container">
      {/* 页面标题 */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24
      }}>
        <div>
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
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            服药记录
          </h1>
          <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
            记录和管理老人的服药情况
          </p>
        </div>
        <button
          onClick={handleOpenModal}
          style={{
            padding: '10px 20px',
            fontSize: 14,
            fontWeight: 600,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => {
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 16px rgba(99, 102, 241, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 12px rgba(99, 102, 241, 0.3)';
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          录入记录
        </button>
      </div>

      {/* 筛选栏 */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(10px)',
        borderRadius: 16,
        padding: '16px 20px',
        marginBottom: 24,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        border: '1px solid rgba(255, 255, 255, 0.5)'
      }}>
        <select
          value={elderFilter}
          onChange={(e) => setElderFilter(e.target.value)}
          style={{
            padding: '10px 14px',
            fontSize: 14,
            borderRadius: 10,
            border: '1px solid rgba(99, 102, 241, 0.2)',
            background: '#fff',
            cursor: 'pointer',
            minWidth: 120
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
            padding: '10px 14px',
            fontSize: 14,
            borderRadius: 10,
            border: '1px solid rgba(99, 102, 241, 0.2)',
            background: '#fff',
            cursor: 'pointer',
            minWidth: 120
          }}
        >
          <option value="">全部状态</option>
          <option value="TAKEN">已服</option>
          <option value="MISSED">漏服</option>
          <option value="MAKEUP">补服</option>
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          style={{
            padding: '10px 14px',
            fontSize: 14,
            borderRadius: 10,
            border: '1px solid rgba(99, 102, 241, 0.2)'
          }}
        />
        <span style={{ color: '#94a3b8' }}>至</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          style={{
            padding: '10px 14px',
            fontSize: 14,
            borderRadius: 10,
            border: '1px solid rgba(99, 102, 241, 0.2)'
          }}
        />
        <button
          onClick={() => {
            setElderFilter('');
            setStatusFilter('');
            setStartDate('');
            setEndDate('');
          }}
          style={{
            padding: '10px 16px',
            fontSize: 14,
            borderRadius: 10,
            border: 'none',
            background: 'rgba(99, 102, 241, 0.1)',
            color: '#6366f1',
            cursor: 'pointer',
            fontWeight: 500
          }}
        >
          清除筛选
        </button>
      </div>

      {/* 记录列表 */}
      {loading ? (
        <div style={{
          padding: 60,
          textAlign: 'center',
          color: '#64748b'
        }}>
          <div className="loading-spinner" style={{
            width: 40,
            height: 40,
            border: '3px solid rgba(99, 102, 241, 0.2)',
            borderTopColor: '#6366f1',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          加载中...
        </div>
      ) : records.length === 0 ? (
        <div style={{
          padding: 60,
          textAlign: 'center',
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: 20,
          border: '1px solid rgba(255, 255, 255, 0.5)'
        }}>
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
            📋
          </div>
          <p style={{ fontSize: 16, color: '#64748b', marginBottom: 16 }}>还没有服药记录</p>
          <button
            onClick={handleOpenModal}
            style={{
              padding: '12px 24px',
              fontSize: 14,
              fontWeight: 600,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
            }}
          >
            立即录入
          </button>
        </div>
      ) : (
        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: 20,
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          border: '1px solid rgba(255, 255, 255, 0.5)'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(99, 102, 241, 0.05)' }}>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>老人</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>药品名称</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>服药状态</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>实际时间</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>备注</th>
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: 13, fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(99, 102, 241, 0.1)' }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr key={record.id} style={{
                  background: index % 2 === 0 ? 'transparent' : 'rgba(99, 102, 241, 0.02)',
                  transition: 'background 0.2s'
                }}>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#1e293b', fontWeight: 500 }}>
                    {record.elderly_name}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#475569' }}>
                    {record.plan_name}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    {getStatusBadge(record.medication_status)}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#64748b' }}>
                    {formatDate(record.actual_time)}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, color: '#94a3b8' }}>
                    {record.remark || '-'}
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                    <button
                      onClick={() => handleDelete(record.id)}
                      style={{
                        padding: '6px 12px',
                        fontSize: 13,
                        color: '#ef4444',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: 'none',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontWeight: 500,
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => {
                        e.target.style.background = 'rgba(239, 68, 68, 0.2)';
                      }}
                      onMouseOut={(e) => {
                        e.target.style.background = 'rgba(239, 68, 68, 0.1)';
                      }}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 录入弹窗 */}
      {showModal && (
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
        }} onClick={handleCloseModal}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: 24,
              padding: 28,
              width: 480,
              maxWidth: '90vw',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid rgba(255, 255, 255, 0.5)',
              animation: 'slideIn 0.3s ease'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 24
            }}>
              <h3 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: 0 }}>
                录入服药记录
              </h3>
              <button
                onClick={handleCloseModal}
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

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 20 }}>
                <label style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: 8
                }}>
                  关联老人 *
                </label>
                <select
                  value={formData.elderly}
                  onChange={(e) => {
                    setFormData({ ...formData, elderly: e.target.value, plan: '' });
                    fetchPlansByElder(e.target.value);
                  }}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: 14,
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    borderRadius: 12,
                    background: '#fff',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box'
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

              <div style={{ marginBottom: 20 }}>
                <label style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: 8
                }}>
                  关联计划 *
                </label>
                <select
                  value={formData.plan}
                  onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                  required
                  disabled={!formData.elderly}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: 14,
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    borderRadius: 12,
                    background: formData.elderly ? '#fff' : '#f8fafc',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box'
                  }}
                >
                  <option value="">请选择服药计划</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.medication_name} - {plan.medication_time_display || plan.medication_time}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: 8
                }}>
                  服药状态 *
                </label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {[
                    { value: 'TAKEN', label: '已服', icon: '✓', color: '#22c55e', bgColor: 'rgba(34, 197, 94, 0.15)' },
                    { value: 'MISSED', label: '漏服', icon: '✗', color: '#ef4444', bgColor: 'rgba(239, 68, 68, 0.15)' },
                    { value: 'MAKEUP', label: '补服', icon: '↻', color: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.15)' }
                  ].map((status) => (
                    <button
                      key={status.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, medication_status: status.value })}
                      style={{
                        flex: 1,
                        padding: '12px 16px',
                        fontSize: 14,
                        fontWeight: 600,
                        borderRadius: 12,
                        border: formData.medication_status === status.value ? `2px solid ${status.color}` : '2px solid transparent',
                        background: formData.medication_status === status.value ? status.bgColor : '#f8fafc',
                        color: formData.medication_status === status.value ? status.color : '#64748b',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6
                      }}
                    >
                      {status.icon} {status.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: 8
                }}>
                  实际服药时间 *
                </label>
                <input
                  type="datetime-local"
                  value={formData.actual_time}
                  onChange={(e) => setFormData({ ...formData, actual_time: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: 14,
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    borderRadius: 12,
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: 24 }}>
                <label style={{
                  display: 'block',
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: 8
                }}>
                  备注
                </label>
                <textarea
                  value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  placeholder="特殊情况说明（最多50字）"
                  maxLength="50"
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: 14,
                    border: '1px solid rgba(99, 102, 241, 0.2)',
                    borderRadius: 12,
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    resize: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={{
                    flex: 1,
                    padding: '14px',
                    fontSize: 15,
                    fontWeight: 600,
                    color: '#64748b',
                    background: '#f1f5f9',
                    border: 'none',
                    borderRadius: 12,
                    cursor: 'pointer'
                  }}
                >
                  取消
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: '14px',
                    fontSize: 15,
                    fontWeight: 600,
                    color: '#fff',
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    border: 'none',
                    borderRadius: 12,
                    cursor: 'pointer',
                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
                  }}
                >
                  保存
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordList;