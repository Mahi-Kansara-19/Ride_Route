import { useState, useEffect } from 'react';
import { fetchAdminReports, downloadAdminReportCsv } from '../../api/admin';
import {
  BarChartCard,
  AreaLineChartCard,
  DonutChartCard,
  HorizontalBarList,
} from './AdminCharts';

export default function AdminReports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exporting, setExporting] = useState('');

  const loadReports = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminReports({ startDate, endDate });
      setReport(data);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to load analytics reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleExport = async (type) => {
    setExporting(type);
    try {
      await downloadAdminReportCsv({ type, startDate, endDate });
    } catch {
      setError('Failed to export CSV report.');
    } finally {
      setExporting('');
    }
  };

  const summary = report?.summary || {};

  return (
    <div>
      <div className="rr-admin-toolbar">
        <div>
          <h1 style={{ fontSize: '24px', color: 'var(--primary)' }}>Reports & Analytics</h1>
          <p style={{ fontSize: '13.5px' }}>Database-computed bookings, revenue, utilization, and CSV exports</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" disabled={!!exporting} onClick={() => handleExport('bookings')}>
            {exporting === 'bookings' ? 'Exporting...' : '⬇ Export Bookings CSV'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" disabled={!!exporting} onClick={() => handleExport('payments')}>
            {exporting === 'payments' ? 'Exporting...' : '⬇ Export Payments CSV'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" disabled={!!exporting} onClick={() => handleExport('routes')}>
            {exporting === 'routes' ? 'Exporting...' : '⬇ Export Routes CSV'}
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="rr-admin-panel-card" style={{ marginBottom: '20px', padding: '16px' }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadReports();
          }}
          className="rr-admin-filters"
        >
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-end' }}>
            Apply Date Range
          </button>
          {(startDate || endDate) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ alignSelf: 'flex-end' }}
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setTimeout(loadReports, 0);
              }}
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13.5px', fontWeight: 600 }}>
          ✕ {error}
        </div>
      )}

      {loading ? (
        <div className="rr-admin-panel-card" style={{ padding: '48px', textAlign: 'center' }}>
          Generating database analytics...
        </div>
      ) : (
        <>
          <div className="rr-admin-kpi-grid">
            <div className="rr-admin-kpi-card">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>BOOKINGS IN RANGE</div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--primary)' }}>{summary.totalBookings || 0}</div>
              </div>
            </div>
            <div className="rr-admin-kpi-card">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>VERIFIED REVENUE</div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--success)' }}>
                  ₹{Number(summary.totalRevenue || 0).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <div className="rr-admin-kpi-card">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>NEW PASSENGERS</div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--secondary)' }}>{summary.newPassengers || 0}</div>
              </div>
            </div>
            <div className="rr-admin-kpi-card">
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 700 }}>PAYMENTS (OK / FAIL)</div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)' }}>
                  {summary.successfulPayments || 0} / <span style={{ color: 'var(--danger)' }}>{summary.failedPayments || 0}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rr-admin-charts-grid">
            <BarChartCard
              title="Daily Bookings"
              subtitle="Bookings per day"
              data={report?.dailyBookings || []}
              labelKey="label"
              valueKey="bookings"
              color="#2864D8"
            />
            <BarChartCard
              title="Weekly Bookings"
              subtitle="Bookings grouped by ISO week"
              data={report?.weeklyBookings || []}
              labelKey="label"
              valueKey="bookings"
              color="#0EA5E9"
            />
            <AreaLineChartCard
              title="Monthly Revenue"
              subtitle="Verified revenue by month (INR)"
              data={report?.monthlyBookings || []}
              labelKey="label"
              valueKey="revenue"
              color="#16A36A"
            />
            <BarChartCard
              title="Annual Revenue"
              subtitle="Verified annual revenue (INR)"
              data={report?.annualRevenue || []}
              labelKey="label"
              valueKey="revenue"
              color="#FF8A3D"
              valuePrefix="₹"
            />
            <BarChartCard
              title="Passenger Growth"
              subtitle="New passenger registrations by month"
              data={report?.passengerGrowth || []}
              labelKey="month"
              valueKey="count"
              color="#8B5CF6"
            />
            <DonutChartCard
              title="Successful vs Failed Payments"
              subtitle="Razorpay payment outcomes"
              segments={[
                { label: 'Successful', value: report?.paymentBreakdown?.successful || 0, color: '#16A36A' },
                { label: 'Failed', value: report?.paymentBreakdown?.failed || 0, color: '#EF4444' },
                { label: 'Pending', value: report?.paymentBreakdown?.pending || 0, color: '#F59E0B' },
              ]}
            />
            <HorizontalBarList
              title="Popular Routes"
              subtitle="Top performing city pairs"
              items={(report?.popularRoutes || []).slice(0, 6)}
              labelKey="route"
              valueKey="bookings"
              suffix=" bookings"
              subLabelRender={(i) => `${i.seatsBooked} seats • ₹${Number(i.revenue || 0).toLocaleString('en-IN')} revenue`}
            />
            <HorizontalBarList
              title="Bus Utilization"
              subtitle="Seat utilization by bus"
              items={(report?.busUtilization || []).slice(0, 6)}
              labelKey="busNumber"
              valueKey="utilizationPercent"
              maxValue={100}
              suffix="%"
              barColor="#FF8A3D"
              subLabelRender={(i) => `${i.route} • ${i.occupiedSeats}/${i.totalSeats} seats`}
            />
          </div>
        </>
      )}
    </div>
  );
}
