import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const BAR_COLOR_PRESENT = '#3b82f6';
const BAR_COLOR_ABSENT = '#f87171';

const AttendanceBarChart = ({ schoolId, classId, wardId, municipalityId }) => {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchChartData();
  }, [month, year, schoolId, classId, wardId, municipalityId]);

  const fetchChartData = async () => {
    setLoading(true);
    try {
      const from = `${year}-${String(month).padStart(2, '0')}-01`;
      const daysInMonth = new Date(year, month, 0).getDate();
      const to = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

      let data = [];

      if (classId) {
        // Teacher/class level
        const res = await api.get(
          `/reports/class/${classId}/monthly?month=${month}&year=${year}`
        );
        data = buildDailyFromClassReport(res.data, year, month);
      } else if (schoolId) {
        // School level - fetch daily attendance for each day
        data = await fetchDailyForSchool(schoolId, from, to, daysInMonth);
      } else if (wardId) {
        // Ward level
        data = await fetchDailyForWard(wardId, from, to, daysInMonth);
      } else if (municipalityId) {
        // Municipality level - ✅ FIX: pass municipalityId correctly
        data = await fetchDailyForMunicipality(municipalityId, from, to, daysInMonth);
      }

      setChartData(data);
    } catch (err) {
      console.error('Error fetching chart data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailyForSchool = async (schoolId, from, to, daysInMonth) => {
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      try {
        const res = await api.get(`/attendance/school/${schoolId}?date=${dateStr}`);
        const totals = res.data.data?.totals || { present: 0, absent: 0 };
        days.push({ day: d, present: totals.present, absent: totals.absent });
      } catch {
        days.push({ day: d, present: 0, absent: 0 });
      }
    }
    return days;
  };

  const fetchDailyForWard = async (wardId, from, to, daysInMonth) => {
    // Ward level - aggregate all schools in the ward
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      try {
        const res = await api.get(
          `/reports/ward/${wardId}/daily?date=${dateStr}`
        );
        const totals = res.data.data?.totals || { present: 0, absent: 0 };
        days.push({ day: d, present: totals.present, absent: totals.absent });
      } catch {
        days.push({ day: d, present: 0, absent: 0 });
      }
    }
    return days;
  };

  // ✅ FIX: Corrected fetchDailyForMunicipality function
  const fetchDailyForMunicipality = async (municipalityId, from, to, daysInMonth) => {
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      try {
        const res = await api.get(
          `/reports/municipality/${municipalityId}/daily?date=${dateStr}`
        );
        const totals = res.data.data?.totals || { present: 0, absent: 0 };
        days.push({ day: d, present: totals.present, absent: totals.absent });
      } catch {
        days.push({ day: d, present: 0, absent: 0 });
      }
    }
    return days;
  };

  const buildDailyFromClassReport = (reportData, year, month) => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const dayMap = {};

    reportData.data?.forEach((studentData) => {
      studentData.dailyRecords?.forEach((record) => {
        const d = new Date(record.date).getDate();
        if (!dayMap[d]) dayMap[d] = { present: 0, absent: 0 };
        if (record.status === 'present' || record.status === 'late') {
          dayMap[d].present++;
        } else if (record.status === 'absent') {
          dayMap[d].absent++;
        }
      });
    });

    return Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      present: dayMap[i + 1]?.present || 0,
      absent: dayMap[i + 1]?.absent || 0,
    }));
  };

  const maxValue = Math.max(
    ...chartData.map((d) => d.present + d.absent), 1
  );

  const chartHeight = 200;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="font-semibold text-gray-800">Daily Attendance</h2>
          <p className="text-xs text-gray-400 mt-0.5">Present vs Absent per day</p>
        </div>

        {/* Month/Year Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (month === 1) { setMonth(12); setYear(y => y - 1); }
              else setMonth(m => m - 1);
            }}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm"
          >
            ‹
          </button>
          <span className="text-sm font-medium text-gray-700 min-w-32 text-center">
            {MONTHS[month - 1]} {year}
          </span>
          <button
            onClick={() => {
              if (month === 12) { setMonth(1); setYear(y => y + 1); }
              else setMonth(m => m + 1);
            }}
            disabled={month === now.getMonth() + 1 && year === now.getFullYear()}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ›
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm" style={{ background: BAR_COLOR_PRESENT }} />
          <span className="text-xs text-gray-500">Present</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm" style={{ background: BAR_COLOR_ABSENT }} />
          <span className="text-xs text-gray-500">Absent</span>
        </div>
      </div>

      {/* Chart */}
      {loading ? (
        <div className="flex items-end gap-1 h-52 animate-pulse">
          {Array.from({ length: 30 }, (_, i) => (
            <div
              key={i}
              className="flex-1 bg-gray-100 rounded-t"
              style={{ height: `${Math.random() * 100 + 40}px` }}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div
            style={{ minWidth: `${chartData.length * 28}px` }}
            className="flex items-end gap-0.5"
          >
            {chartData.map((d) => {
              const total = d.present + d.absent;
              const presentH = total > 0
                ? Math.max((d.present / maxValue) * chartHeight, d.present > 0 ? 4 : 0)
                : 0;
              const absentH = total > 0
                ? Math.max((d.absent / maxValue) * chartHeight, d.absent > 0 ? 4 : 0)
                : 0;

              const isToday =
                d.day === now.getDate() &&
                month === now.getMonth() + 1 &&
                year === now.getFullYear();

              return (
                <div
                  key={d.day}
                  className="flex-1 flex flex-col items-center group relative"
                  style={{ minWidth: '24px' }}
                >
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs rounded-lg px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap">
                    <div className="font-medium">{MONTHS[month-1]} {d.day}</div>
                    <div className="text-green-300">Present: {d.present}</div>
                    <div className="text-red-300">Absent: {d.absent}</div>
                  </div>

                  {/* Bars */}
                  <div
                    className="flex items-end gap-px w-full"
                    style={{ height: `${chartHeight}px` }}
                  >
                    {/* Present bar */}
                    <div
                      className="flex-1 rounded-t-sm transition-all duration-300"
                      style={{
                        height: `${presentH}px`,
                        background: BAR_COLOR_PRESENT,
                        opacity: total === 0 ? 0.15 : 1,
                      }}
                    />
                    {/* Absent bar */}
                    <div
                      className="flex-1 rounded-t-sm transition-all duration-300"
                      style={{
                        height: `${absentH}px`,
                        background: BAR_COLOR_ABSENT,
                        opacity: total === 0 ? 0.15 : 1,
                      }}
                    />
                  </div>

                  {/* Day label */}
                  <div
                    className={`text-xs mt-1 ${
                      isToday
                        ? 'font-bold text-blue-600'
                        : 'text-gray-400'
                    }`}
                  >
                    {d.day}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary footer */}
      {!loading && chartData.length > 0 && (
        <div className="flex gap-6 mt-4 pt-4 border-t border-gray-50">
          <div>
            <p className="text-xs text-gray-400">Total Present</p>
            <p className="text-lg font-bold text-blue-600">
              {chartData.reduce((a, d) => a + d.present, 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Total Absent</p>
            <p className="text-lg font-bold text-red-400">
              {chartData.reduce((a, d) => a + d.absent, 0)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Working Days</p>
            <p className="text-lg font-bold text-gray-700">
              {chartData.filter((d) => d.present + d.absent > 0).length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceBarChart;
