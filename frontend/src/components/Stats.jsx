import React, { useState, useEffect, useRef } from 'react';
import API from '../services/api';
import * as echarts from 'echarts';

const Stats = ({ user }) => {
  const [stats, setStats] = useState(null);
  const [elders, setElders] = useState([]);
  const [selectedElder, setSelectedElder] = useState('');
  const [dateRange, setDateRange] = useState('week');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  
  const chartRef1 = useRef(null);
  const chartRef2 = useRef(null);
  const chartRef3 = useRef(null);
  const chartInstances = useRef([]);

  useEffect(() => {
    fetchElders();
    fetchStats();
  }, [selectedElder, dateRange]);

  useEffect(() => {
    if (stats) {
      renderCharts();
    }
    return () => {
      chartInstances.current.forEach(chart => chart?.dispose());
    };
  }, [stats]);

  const fetchElders = async () => {
    try {
      const response = await API.get('/elders/');
      setElders(response.data.results || response.data);
    } catch (error) {
      console.error('获取老人列表失败', error);
    }
  };

  const fetchStats = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedElder) params.append('elderly', selectedElder);
      if (dateRange === 'custom' && startDate && endDate) {
        params.append('start_date', startDate);
        params.append('end_date', endDate);
      } else if (dateRange === 'week') {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 7);
        params.append('start_date', start.toISOString().split('T')[0]);
        params.append('end_date', end.toISOString().split('T')[0]);
      } else if (dateRange === 'month') {
        const end = new Date();
        const start = new Date();
        start.setMonth(start.getMonth() - 1);
        params.append('start_date', start.toISOString().split('T')[0]);
        params.append('end_date', end.toISOString().split('T')[0]);
      }
      
      const response = await API.get(`/stats/?${params.toString()}`);
      setStats(response.data);
    } catch (error) {
      console.error('获取统计数据失败', error);
    } finally {
      setLoading(false);
    }
  };

  const renderCharts = () => {
    chartInstances.current.forEach(chart => chart?.dispose());
    chartInstances.current = [];

    // 图表1: 服药状态饼图
    if (chartRef1.current && stats?.status_distribution) {
      const chart1 = echarts.init(chartRef1.current);
      chartInstances.current.push(chart1);
      
      const statusData = [
        { value: stats.status_distribution.taken || 0, name: '已服', itemStyle: { color: '#22c55e' } },
        { value: stats.status_distribution.missed || 0, name: '漏服', itemStyle: { color: '#ef4444' } },
        { value: stats.status_distribution.makeup || 0, name: '补服', itemStyle: { color: '#f59e0b' } }
      ].filter(d => d.value > 0);

      chart1.setOption({
        tooltip: { 
          trigger: 'item', 
          formatter: '{b}: {c}次 ({d}%)',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: 'rgba(99, 102, 241, 0.2)',
          borderWidth: 1,
          textStyle: { color: '#1e293b' }
        },
        legend: { 
          bottom: 10, 
          left: 'center',
          textStyle: { color: '#64748b' }
        },
        series: [{
          type: 'pie',
          radius: ['45%', '75%'],
          avoidLabelOverlap: false,
          itemStyle: { 
            borderRadius: 10, 
            borderColor: '#fff', 
            borderWidth: 3 
          },
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 16, fontWeight: 'bold', color: '#1e293b' }
          },
          labelLine: { show: false },
          data: statusData
        }]
      });
    }

    // 图表2: 每日服药趋势
    if (chartRef2.current && stats?.daily_trend) {
      const chart2 = echarts.init(chartRef2.current);
      chartInstances.current.push(chart2);
      
      const dates = stats.daily_trend.map(d => d.date);
      const takenData = stats.daily_trend.map(d => d.taken);
      const missedData = stats.daily_trend.map(d => d.missed);

      chart2.setOption({
        tooltip: { 
          trigger: 'axis',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: 'rgba(99, 102, 241, 0.2)',
          borderWidth: 1,
          textStyle: { color: '#1e293b' }
        },
        legend: { 
          data: ['已服', '漏服'], 
          bottom: 0,
          textStyle: { color: '#64748b' }
        },
        grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
        xAxis: { 
          type: 'category', 
          boundaryGap: false, 
          data: dates,
          axisLine: { lineStyle: { color: 'rgba(99, 102, 241, 0.2)' } },
          axisLabel: { color: '#64748b' }
        },
        yAxis: { 
          type: 'value',
          axisLine: { show: false },
          splitLine: { lineStyle: { color: 'rgba(99, 102, 241, 0.1)' } },
          axisLabel: { color: '#64748b' }
        },
        series: [
          {
            name: '已服',
            type: 'line',
            smooth: true,
            data: takenData,
            areaStyle: { 
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(34, 197, 94, 0.3)' },
                  { offset: 1, color: 'rgba(34, 197, 94, 0.05)' }
                ]
              }
            },
            lineStyle: { color: '#22c55e', width: 3 },
            itemStyle: { color: '#22c55e' }
          },
          {
            name: '漏服',
            type: 'line',
            smooth: true,
            data: missedData,
            areaStyle: { 
              color: {
                type: 'linear',
                x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(239, 68, 68, 0.3)' },
                  { offset: 1, color: 'rgba(239, 68, 68, 0.05)' }
                ]
              }
            },
            lineStyle: { color: '#ef4444', width: 3 },
            itemStyle: { color: '#ef4444' }
          }
        ]
      });
    }

    // 图表3: 老人服药对比
    if (chartRef3.current && stats?.elder_comparison && stats.elder_comparison.length > 0) {
      const chart3 = echarts.init(chartRef3.current);
      chartInstances.current.push(chart3);
      
      const elders = stats.elder_comparison.map(d => d.name);
      const rateData = stats.elder_comparison.map(d => d.rate);

      chart3.setOption({
        tooltip: { 
          trigger: 'axis', 
          formatter: '{b}: {c}%',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderColor: 'rgba(99, 102, 241, 0.2)',
          borderWidth: 1,
          textStyle: { color: '#1e293b' }
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: { 
          type: 'category', 
          data: elders, 
          axisLabel: { 
            interval: 0, 
            rotate: 30,
            color: '#64748b'
          },
          axisLine: { lineStyle: { color: 'rgba(99, 102, 241, 0.2)' } }
        },
        yAxis: { 
          type: 'value', 
          max: 100, 
          axisLabel: { formatter: '{value}%', color: '#64748b' },
          axisLine: { show: false },
          splitLine: { lineStyle: { color: 'rgba(99, 102, 241, 0.1)' } }
        },
        series: [{
          type: 'bar',
          data: rateData,
          barWidth: 40,
          itemStyle: {
            color: (params) => {
              if (params.value >= 90) return '#22c55e';
              if (params.value >= 70) return '#f59e0b';
              return '#ef4444';
            },
            borderRadius: [8, 8, 0, 0]
          },
          label: { 
            show: true, 
            position: 'top', 
            formatter: '{c}%',
            color: '#64748b',
            fontWeight: 600
          }
        }]
      });
    }
  };

  useEffect(() => {
    const handleResize = () => {
      chartInstances.current.forEach(chart => chart?.resize());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          数据统计
        </h1>
        <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          可视化展示服药数据，掌握用药规律
        </p>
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
          value={selectedElder}
          onChange={(e) => setSelectedElder(e.target.value)}
          style={{
            padding: '10px 14px',
            fontSize: 14,
            borderRadius: 10,
            border: '1px solid rgba(99, 102, 241, 0.2)',
            background: '#fff',
            cursor: 'pointer',
            minWidth: 140
          }}
        >
          <option value="">全部老人</option>
          {elders.map((elder) => (
            <option key={elder.id} value={elder.id}>
              {elder.name}
            </option>
          ))}
        </select>
        
        <div style={{ display: 'flex', gap: 8 }}>
          {[
            { value: 'week', label: '近一周' },
            { value: 'month', label: '近一月' },
            { value: 'custom', label: '自定义' }
          ].map((range) => (
            <button
              key={range.value}
              onClick={() => setDateRange(range.value)}
              style={{
                padding: '10px 18px',
                fontSize: 14,
                fontWeight: 500,
                borderRadius: 10,
                border: dateRange === range.value ? 'none' : '1px solid rgba(99, 102, 241, 0.2)',
                background: dateRange === range.value 
                  ? 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                  : '#fff',
                color: dateRange === range.value ? '#fff' : '#64748b',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {range.label}
            </button>
          ))}
        </div>

        {dateRange === 'custom' && (
          <>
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
              onClick={fetchStats}
              style={{
                padding: '10px 20px',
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
              查询
            </button>
          </>
        )}
      </div>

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
      ) : stats ? (
        <>
          {/* 统计卡片 */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
            marginBottom: 24
          }}>
            {[
              { label: '总服药次数', value: stats.total_records || 0, icon: '💊', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.1)' },
              { label: '已服药', value: stats.taken_count || 0, icon: '✓', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.1)' },
              { label: '漏服', value: stats.missed_count || 0, icon: '✗', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)' },
              { label: '服药率', value: `${stats.compliance_rate || 0}%`, icon: '↑', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' }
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
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12
                }}>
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
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#1e293b' }}>
                      {stat.value}
                    </div>
                    <div style={{ fontSize: 13, color: '#64748b' }}>
                      {stat.label}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 图表区域 */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
            gap: 20
          }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(10px)',
              borderRadius: 20,
              padding: 24,
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              border: '1px solid rgba(255, 255, 255, 0.5)'
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: '#1e293b', margin: '0 0 16px 0' }}>
                服药状态分布
              </h3>
              <div ref={chartRef1} style={{ height: '280px' }}></div>
            </div>
            
            <div style={{
              background: 'rgba(255, 255, 255, 0.7)',
              backdropFilter: 'blur(10px)',
              borderRadius: 20,
              padding: 24,
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              border: '1px solid rgba(255, 255, 255, 0.5)',
              gridColumn: 'span 2'
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: '#1e293b', margin: '0 0 16px 0' }}>
                每日服药趋势
              </h3>
              <div ref={chartRef2} style={{ height: '280px' }}></div>
            </div>

            {!selectedElder && stats?.elder_comparison?.length > 0 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.7)',
                backdropFilter: 'blur(10px)',
                borderRadius: 20,
                padding: 24,
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                border: '1px solid rgba(255, 255, 255, 0.5)',
                gridColumn: 'span 2'
              }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: '#1e293b', margin: '0 0 16px 0' }}>
                  老人服药率对比
                </h3>
                <div ref={chartRef3} style={{ height: '280px' }}></div>
              </div>
            )}
          </div>
        </>
      ) : (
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
            📊
          </div>
          <p style={{ fontSize: 16, color: '#64748b' }}>暂无统计数据</p>
        </div>
      )}
    </div>
  );
};

export default Stats;