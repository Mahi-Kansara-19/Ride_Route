import { useState } from 'react';

export function PaginationBar({ page, pages, total, onPageChange }) {
  if (pages <= 1 && total <= 0) return null;
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: '16px',
        flexWrap: 'wrap',
        gap: '12px',
        fontSize: '13px',
        color: 'var(--text-secondary)',
      }}
    >
      <span>
        Showing page <strong>{page}</strong> of <strong>{pages}</strong> ({total} total records)
      </span>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Previous
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || '').toLowerCase();
  const styles = {
    confirmed: { bg: '#E8F5E9', color: '#16A36A', label: 'CONFIRMED' },
    successful: { bg: '#E8F5E9', color: '#16A36A', label: 'SUCCESSFUL' },
    active: { bg: '#E8F5E9', color: '#16A36A', label: 'ACTIVE' },
    available: { bg: '#E8F5E9', color: '#16A36A', label: 'AVAILABLE' },
    pending: { bg: '#FEF3C7', color: '#92400E', label: 'PENDING' },
    on_trip: { bg: '#EFF6FF', color: '#1D4ED8', label: 'ON TRIP' },
    failed: { bg: '#FEF2F2', color: '#DC2626', label: 'FAILED' },
    cancelled: { bg: '#FEF2F2', color: '#DC2626', label: 'CANCELLED' },
    inactive: { bg: '#F1F5F9', color: '#64748B', label: 'INACTIVE' },
    off_duty: { bg: '#F1F5F9', color: '#64748B', label: 'OFF DUTY' },
  };
  const cfg = styles[s] || { bg: '#F1F5F9', color: '#475569', label: String(status || 'N/A').toUpperCase() };
  return (
    <span
      className="badge"
      style={{
        backgroundColor: cfg.bg,
        color: cfg.color,
        padding: '4px 10px',
        fontSize: '11px',
      }}
    >
      {cfg.label}
    </span>
  );
}

export function BarChartCard({ title, subtitle, data = [], valueKey = 'value', labelKey = 'label', color = '#2864D8', valuePrefix = '' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));

  return (
    <div className="rr-admin-panel-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '8px' }}>
        <div>
          <h3 style={{ fontSize: '16px', color: 'var(--primary)' }}>{title}</h3>
          {subtitle && <p style={{ fontSize: '12px', marginTop: '2px' }}>{subtitle}</p>}
        </div>
        {hoverIdx !== null && data[hoverIdx] && (
          <span className="badge badge-primary" style={{ fontSize: '11px' }}>
            {data[hoverIdx][labelKey]}: {valuePrefix}
            {Number(data[hoverIdx][valueKey] || 0).toLocaleString('en-IN')}
          </span>
        )}
      </div>

      {data.length === 0 ? (
        <div style={{ padding: '40px 0', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          No data available for this period.
        </div>
      ) : (
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '190px', paddingTop: '20px', minWidth: data.length > 8 ? `${data.length * 46}px` : '100%' }}>
            {data.map((item, idx) => {
              const val = Number(item[valueKey] || 0);
              const pct = Math.max(4, Math.round((val / maxVal) * 100));
              const isHover = hoverIdx === idx;
              return (
                <div
                  key={`${item[labelKey]}-${idx}`}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    height: '100%',
                    justifyContent: 'flex-end',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, color: isHover ? color : 'var(--text-secondary)', marginBottom: '4px' }}>
                    {val > 0 ? `${valuePrefix}${val.toLocaleString('en-IN')}` : '0'}
                  </div>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '38px',
                      height: `${pct}%`,
                      background: isHover ? 'var(--accent)' : color,
                      borderRadius: '8px 8px 4px 4px',
                      transition: 'all 0.2s ease',
                    }}
                  />
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--text-secondary)',
                      marginTop: '8px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '58px',
                    }}
                    title={item[labelKey]}
                  >
                    {item[labelKey]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function AreaLineChartCard({ title, subtitle, data = [], valueKey = 'revenue', labelKey = 'month', color = '#16A36A', valuePrefix = '₹' }) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const width = 520;
  const height = 180;
  const padX = 28;
  const padY = 22;
  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));

  const points = data.map((d, idx) => {
    const x =
      data.length <= 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (Number(d[valueKey] || 0) / maxVal) * (height - padY * 2);
    return { x, y, item: d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`
      : '';

  return (
    <div className="rr-admin-panel-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
        <div>
          <h3 style={{ fontSize: '16px', color: 'var(--primary)' }}>{title}</h3>
          {subtitle && <p style={{ fontSize: '12px', marginTop: '2px' }}>{subtitle}</p>}
        </div>
        {hoverIdx !== null && points[hoverIdx] && (
          <span className="badge badge-success" style={{ fontSize: '11px' }}>
            {points[hoverIdx].item[labelKey]}: {valuePrefix}
            {Number(points[hoverIdx].item[valueKey] || 0).toLocaleString('en-IN')}
          </span>
        )}
      </div>

      {data.length === 0 ? (
        <div style={{ padding: '40px 0', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          No revenue records available.
        </div>
      ) : (
        <div>
          <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '185px', overflow: 'visible' }}>
            <defs>
              <linearGradient id="rrAreaGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={color} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#E2E8F0" strokeWidth="1" />
            {areaPath && <path d={areaPath} fill="url(#rrAreaGrad)" />}
            {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
            {points.map((p, idx) => (
              <g
                key={idx}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoverIdx === idx ? 6 : 4}
                  fill="#ffffff"
                  stroke={color}
                  strokeWidth="2.5"
                />
                <text
                  x={p.x}
                  y={height - 4}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#64748B"
                >
                  {p.item[labelKey]}
                </text>
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

export function DonutChartCard({ title, subtitle, segments = [] }) {
  const total = segments.reduce((acc, s) => acc + Number(s.value || 0), 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="rr-admin-panel-card">
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '16px', color: 'var(--primary)' }}>{title}</h3>
        {subtitle && <p style={{ fontSize: '12px', marginTop: '2px' }}>{subtitle}</p>}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '150px', height: '150px', flexShrink: 0 }}>
          <svg viewBox="0 0 150 150" width="150" height="150">
            <circle cx="75" cy="75" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="18" />
            {total > 0 &&
              segments.map((seg) => {
                const val = Number(seg.value || 0);
                if (val <= 0) return null;
                const dash = (val / total) * circumference;
                const offset = -cumulative;
                cumulative += dash;
                return (
                  <circle
                    key={seg.label}
                    cx="75"
                    cy="75"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="18"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 75 75)"
                  />
                );
              })}
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: '22px', fontWeight: 800, color: 'var(--primary)' }}>{total}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total</span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '170px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((Number(seg.value || 0) / total) * 100) : 0;
            return (
              <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '999px', backgroundColor: seg.color }} />
                  <span style={{ fontWeight: 600 }}>{seg.label}</span>
                </div>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {seg.value} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function HorizontalBarList({ title, subtitle, items = [], labelKey = 'label', valueKey = 'value', maxValue, suffix = '', barColor = '#2864D8', subLabelRender }) {
  const max = maxValue || Math.max(1, ...items.map((i) => Number(i[valueKey] || 0)));

  return (
    <div className="rr-admin-panel-card">
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '16px', color: 'var(--primary)' }}>{title}</h3>
        {subtitle && <p style={{ fontSize: '12px', marginTop: '2px' }}>{subtitle}</p>}
      </div>

      {items.length === 0 ? (
        <div style={{ padding: '28px 0', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          No records found yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {items.map((item, idx) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.min(100, Math.round((val / max) * 100));
            return (
              <div key={`${item[labelKey]}-${idx}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px', gap: '8px' }}>
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{item[labelKey]}</span>
                  <span style={{ fontWeight: 700, color: 'var(--secondary)' }}>
                    {val}
                    {suffix}
                  </span>
                </div>
                <div style={{ height: '8px', background: '#F1F5F9', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: '999px' }} />
                </div>
                {subLabelRender && (
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                    {subLabelRender(item)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
