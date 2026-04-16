import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';

const Dashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    eldersCount: 0,
    plansCount: 0,
    todayRecords: 0,
    pendingAlerts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [todayPlans, setTodayPlans] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [eldersRes, plansRes, alertsRes, recordsRes] = await Promise.all([
          API.get('/elders/').catch(() => ({ data: { results: [] } })),
          API.get('/plans/').catch(() => ({ data: { results: [] } })),
          API.get('/alerts/').catch(() => ({ data: { results: [] } })),
          API.get('/records/').catch(() => ({ data: { results: [] } })),
        ]);

        const elders = eldersRes.data?.results || eldersRes.data || [];
        const plans = plansRes.data?.results || plansRes.data || [];
        const alerts = alertsRes.data?.results || alertsRes.data || [];
        const records = recordsRes.data?.results || recordsRes.data || [];

        // 创建老人ID到姓名的映射
        const elderMap = {};
        elders.forEach(elder => {
          elderMap[elder.id] = elder.name;
        });

        // 计算今日服药次数
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = records.filter(r => r.taken_at?.startsWith(today)).length;

        // 计算待处理的预警
        const pendingAlerts = alerts.filter(a => a.status === 'pending' || a.handle_status === 'UNHANDLED').length;

        // 获取最近的预警
        const recentAlerts = alerts
          .filter(a => a.status === 'pending' || a.handle_status === 'UNHANDLED')
          .slice(0, 3);

        // 获取今日待执行的服药计划
        const todayDate = new Date();
        const todayStr = todayDate.toISOString().split('T')[0];
        const dayOfWeek = todayDate.getDay(); // 0-6

        const todayPlansList = [];
        
        plans.forEach(plan => {
          if (!plan.is_active && plan.status !== 'ENABLED') return;
          
          // 检查日期范围
          if (plan.start_date && plan.start_date > todayStr) return;
          if (plan.end_date && plan.end_date < todayStr) return;
          
          // 检查今天是否需要服用（根据服药周期）
          if (plan.cycle_days) {
            const startDate = new Date(plan.start_date);
            const diffDays = Math.floor((todayDate - startDate) / (1000 * 60 * 60 * 24));
            if (diffDays % plan.cycle_days !== 0) return;
          }
          
          // 解析服药时间 - 使用后端返回的 medication_time 字段
          const time = plan.medication_time || '08:00';
          // medication_time 可能是 "10:00:00" 格式，需要截取前5位
          const displayTime = time.length > 5 ? time.substring(0, 5) : time;
          
          // 每个计划只显示一次（单时间）
          todayPlansList.push({
            ...plan,
            elderName: elderMap[plan.elderly] || elderMap[plan.elderly_id] || '未知老人',
            displayTime: displayTime,
            timeSort: displayTime,
            instanceId: `${plan.id}-0`
          });
        });

        // 按时间排序
        todayPlansList.sort((a, b) => a.timeSort.localeCompare(b.timeSort));

        setStats({
          eldersCount: elders.length || 0,
          plansCount: plans.length || 0,
          todayRecords: todayRecords || 0,
          pendingAlerts: pendingAlerts || 0,
        });
        setRecentAlerts(recentAlerts);
        setTodayPlans(todayPlansList.slice(0, 8)); // 显示前8个
        setLoading(false);
      } catch (error) {
        console.error('获取数据失败:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // 获取问候语
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 6) return '夜深了';
    if (hour < 9) return '早上好';
    if (hour < 12) return '上午好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    if (hour < 22) return '晚上好';
    return '夜深了';
  };

  // 快捷操作
  const quickActions = [
    {
      title: '添加老人',
      desc: '录入老人信息',
      icon: '👴',
      path: '/elders',
      color: '#6366f1',
      gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
    },
    {
      title: '服药计划',
      desc: '管理用药安排',
      icon: '💊',
      path: '/plans',
      color: '#14b8a6',
      gradient: 'linear-gradient(135deg, #14b8a6 0%, #06b6d4 100%)'
    },
    {
      title: '预警中心',
      desc: '查看异常提醒',
      icon: '🔔',
      path: '/alerts',
      color: '#f43f5e',
      gradient: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)'
    },
    {
      title: '数据统计',
      desc: '查看服药报告',
      icon: '📊',
      path: '/stats',
      color: '#f59e0b',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)'
    },
  ];

  // 统计卡片
  const statCards = [
    {
      title: '老人总数',
      value: stats.eldersCount,
      icon: '👥',
      color: '#6366f1',
      bgGradient: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.08) 100%)'
    },
    {
      title: '服药计划',
      value: stats.plansCount,
      icon: '📋',
      color: '#14b8a6',
      bgGradient: 'linear-gradient(135deg, rgba(20, 184, 166, 0.15) 0%, rgba(6, 182, 212, 0.08) 100%)'
    },
    {
      title: '今日服药',
      value: stats.todayRecords,
      icon: '✅',
      color: '#22c55e',
      bgGradient: 'linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(16, 185, 129, 0.08) 100%)'
    },
    {
      title: '待处理预警',
      value: stats.pendingAlerts,
      icon: '⚠️',
      color: '#f43f5e',
      bgGradient: 'linear-gradient(135deg, rgba(244, 63, 94, 0.15) 0%, rgba(236, 72, 153, 0.08) 100%)'
    },
  ];

  if (loading) {
    return (
      <div className="dashboard-container" style={{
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
    <div className="dashboard-container" style={{
      padding: '24px',
      position: 'relative',
      minHeight: '100vh'
    }}>
      {/* 科技感背景 */}
      <div className="tech-bg" />

      {/* 欢迎横幅 */}
      <div style={{
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%)',
        borderRadius: 20,
        padding: '32px 40px',
        marginBottom: 24,
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 10px 40px rgba(99, 102, 241, 0.25)',
        animation: 'fadeIn 0.5s ease'
      }}>
        {/* 装饰元素 */}
        <div style={{
          position: 'absolute',
          top: -30,
          right: -30,
          width: 150,
          height: 150,
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '50%'
        }} />
        <div style={{
          position: 'absolute',
          bottom: -20,
          right: 100,
          width: 80,
          height: 80,
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '50%'
        }} />
        <div style={{
          position: 'absolute',
          top: 20,
          right: 200,
          width: 40,
          height: 40,
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '50%'
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            marginBottom: 8
          }}>
            <span style={{ fontSize: 32 }}>👋</span>
            <h1 style={{
              color: '#fff',
              margin: 0,
              fontSize: 28,
              fontWeight: 700
            }}>
              {getGreeting()}，{user?.display_name || user?.phone || user?.username}
            </h1>
          </div>
          <p style={{
            color: 'rgba(255, 255, 255, 0.85)',
            margin: 0,
            fontSize: 15,
            fontWeight: 400
          }}>
            欢迎使用智能分药盒管理系统，祝您工作顺利！
          </p>
        </div>
      </div>

      {/* 统计卡片 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: 20,
        marginBottom: 24,
        animation: 'fadeIn 0.6s ease'
      }}>
        {statCards.map((card, index) => (
          <div
            key={index}
            style={{
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(10px)',
              borderRadius: 16,
              padding: '24px',
              position: 'relative',
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.5)',
              boxShadow: '0 4px 20px rgba(99, 102, 241, 0.08)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = `0 8px 30px rgba(99, 102, 241, 0.15)`;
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
              height: 3,
              background: card.gradient || `linear-gradient(90deg, ${card.color}, ${card.color}80)`
            }} />

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <p style={{
                  color: '#64748b',
                  fontSize: 13,
                  margin: '0 0 8px 0',
                  fontWeight: 500
                }}>
                  {card.title}
                </p>
                <p style={{
                  fontSize: 36,
                  fontWeight: 700,
                  color: card.color,
                  margin: 0
                }}>
                  {card.value}
                </p>
              </div>
              <div style={{
                width: 56,
                height: 56,
                background: card.bgGradient,
                borderRadius: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28
              }}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 快捷操作 */}
      <div style={{ animation: 'fadeIn 0.7s ease' }}>
        <h2 style={{
          fontSize: 18,
          fontWeight: 600,
          color: '#1e293b',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 8
        }}>
          <span style={{ fontSize: 20 }}>⚡</span>
          快捷操作
        </h2>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16
        }}>
          {quickActions.map((action, index) => (
            <div
              key={index}
              onClick={() => navigate(action.path)}
              style={{
                background: 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(10px)',
                borderRadius: 16,
                padding: '20px',
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.5)',
                boxShadow: '0 4px 15px rgba(99, 102, 241, 0.06)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = `0 8px 25px ${action.color}20`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(99, 102, 241, 0.06)';
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14
              }}>
                <div style={{
                  width: 48,
                  height: 48,
                  background: action.gradient,
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 24,
                  boxShadow: `0 4px 15px ${action.color}30`
                }}>
                  {action.icon}
                </div>
                <div>
                  <h3 style={{
                    fontSize: 15,
                    fontWeight: 600,
                    color: '#1e293b',
                    margin: '0 0 4px 0'
                  }}>
                    {action.title}
                  </h3>
                  <p style={{
                    fontSize: 12,
                    color: '#94a3b8',
                    margin: 0
                  }}>
                    {action.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 底部信息区 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 20,
        marginTop: 24,
        animation: 'fadeIn 0.8s ease'
      }}>
        {/* 今日服药计划 */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: 16,
          padding: 24,
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 4px 20px rgba(99, 102, 241, 0.08)'
        }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 600,
            color: '#1e293b',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <span style={{ fontSize: 18 }}>💊</span>
            今日服药计划
          </h3>
          {todayPlans.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {todayPlans.map((plan) => (
                <div key={plan.instanceId} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  background: 'rgba(99, 102, 241, 0.05)',
                  borderRadius: 10,
                  border: '1px solid rgba(99, 102, 241, 0.1)',
                  transition: 'all 0.2s ease'
                }}>
                  {/* 时间标签 */}
                  <div style={{
                    padding: '4px 8px',
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    borderRadius: 6,
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    minWidth: 40,
                    textAlign: 'center'
                  }}>
                    {plan.displayTime}
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: '#1e293b',
                      margin: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {plan.medication_name}
                    </p>
                    <p style={{
                      fontSize: 11,
                      color: '#64748b',
                      margin: '2px 0 0 0',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      <span style={{ color: '#6366f1', fontWeight: 500 }}>{plan.elderName}</span>
                      {' · '}
                      {plan.dosage || '按医嘱'}
                    </p>
                  </div>
                </div>
              ))}
              {todayPlans.length >= 8 && (
                <div style={{
                  textAlign: 'center',
                  padding: '8px',
                  color: '#6366f1',
                  fontSize: 13,
                  cursor: 'pointer',
                  borderRadius: 8,
                  transition: 'background 0.2s'
                }}
                onClick={() => navigate('/plans')}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(99, 102, 241, 0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  查看更多 →
                </div>
              )}
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: '#94a3b8'
            }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
              <p>暂无今日服药计划</p>
            </div>
          )}
        </div>

        {/* 最近预警 */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(10px)',
          borderRadius: 16,
          padding: 24,
          border: '1px solid rgba(255, 255, 255, 0.5)',
          boxShadow: '0 4px 20px rgba(99, 102, 241, 0.08)'
        }}>
          <h3 style={{
            fontSize: 16,
            fontWeight: 600,
            color: '#1e293b',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <span style={{ fontSize: 18 }}>🔔</span>
            最近预警
          </h3>
          {recentAlerts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentAlerts.map((alert, index) => (
                <div key={index} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 14px',
                  background: 'rgba(244, 63, 94, 0.05)',
                  borderRadius: 10,
                  border: '1px solid rgba(244, 63, 94, 0.1)'
                }}>
                  <div style={{
                    width: 36,
                    height: 36,
                    background: 'linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16
                  }}>
                    ⚠️
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: '#1e293b',
                      margin: 0
                    }}>
                      {alert.alert_type === 'missed' ? '漏服预警' : '异常提醒'}
                    </p>
                    <p style={{
                      fontSize: 12,
                      color: '#64748b',
                      margin: '2px 0 0 0'
                    }}>
                      {alert.created_at ? new Date(alert.created_at).toLocaleString('zh-CN') : ''}
                    </p>
                  </div>
                  <span style={{
                    padding: '4px 10px',
                    background: 'rgba(244, 63, 94, 0.1)',
                    color: '#f43f5e',
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 500
                  }}>
                    待处理
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: '#94a3b8'
            }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>✨</div>
              <p>暂无待处理预警</p>
            </div>
          )}
        </div>
      </div>

      {/* 动画样式 */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
