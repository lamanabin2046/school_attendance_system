import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

// ✅ MENU ITEMS WITH SUB-MENU
const menuItems = [
  { path: '/municipality/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/municipality/schools', icon: '🏫', label: 'Schools' },
  { path: '/municipality/attendance', icon: '📋', label: 'Attendance' },
  { path: '/municipality/reports', icon: '📊', label: 'Reports' },
  { path: '/municipality/users', icon: '👥', label: 'Users' },
  
  // ✅ Management group with sub-menu
  {
    label: 'Management',
    icon: '⚙️',
    basePath: '/municipality/manage',
    submenu: [
      { path: '/municipality/holidays', icon: '🗓️', label: 'Holidays' },
      { path: '/municipality/leaves', icon: '📝', label: 'Leaves' },
    ]
  },
];

const MunicipalityDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [municipalityId, setMunicipalityId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSchools: 0,
    totalStudents: 0,
    todayPresent: 0,
    attendanceRate: 0,
  });
  const [todayDate, setTodayDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [schoolsList, setSchoolsList] = useState([]);

  // ─── Fetch Municipality ID ──────────────────────────────────────────────
  useEffect(() => {
    if (user?.municipalityId) {
      setMunicipalityId(user.municipalityId);
    } else if (user?.municipality?._id) {
      setMunicipalityId(user.municipality._id);
    } else if (user?._id) {
      setMunicipalityId(user._id);
    }
  }, [user]);

  // ─── Set Today's Date ───────────────────────────────────────────────────
  useEffect(() => {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    setTodayDate(dateStr);
  }, []);

  // ─── Fetch Municipality Overview Stats ──────────────────────────────────
  useEffect(() => {
    if (!municipalityId || !todayDate) return;

    const fetchStats = async () => {
      try {
        setLoading(true);

        // Get all schools
        const schoolsRes = await api.get('/schools');
        const schools = schoolsRes.data?.data || [];
        const activeSchools = schools.filter(s => s.isActive !== false);
        setSchoolsList(activeSchools.slice(0, 5)); // Get first 5 for display

        // Count total students
        let totalStudents = 0;
        for (const school of activeSchools) {
          try {
            const studentRes = await api.get(`/schools/${school._id}/students`);
            totalStudents += studentRes.data?.data?.length || 0;
          } catch (err) {
            console.error(`Error fetching students for ${school.name}:`, err);
          }
        }

        // Get today's attendance
        try {
          const attendanceRes = await api.get(
            `/reports/municipality/${municipalityId}/daily?date=${todayDate}`
          );
          const attendance = attendanceRes.data?.data?.totals || {};

          const present = attendance.present || 0;
          const total = attendance.total || 0;
          const rate = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

          setStats({
            totalSchools: activeSchools.length,
            totalStudents: totalStudents,
            todayPresent: present,
            attendanceRate: rate,
          });
        } catch (err) {
          console.error('Error fetching attendance:', err);
          setStats({
            totalSchools: activeSchools.length,
            totalStudents: totalStudents,
            todayPresent: 0,
            attendanceRate: 0,
          });
        }
      } catch (err) {
        console.error('Error fetching municipality stats:', err);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [municipalityId, todayDate]);

  // ─── Stat Card Component ───────────────────────────────────────────────
  const StatCard = ({ icon, label, value, color }) => (
    <div className={`${color} rounded-lg p-6 text-white shadow-lg`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm opacity-90">{label}</p>
          <p className="text-3xl font-bold mt-2">{value}</p>
        </div>
        <div className="text-5xl opacity-30">{icon}</div>
      </div>
    </div>
  );

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-6">

        {/* ── Page Header ──────────────────────────────────────────────────────── */}
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Municipality Dashboard</h1>
          <p className="text-gray-600 mt-1">{user?.municipality?.name || 'Municipality Administration'}</p>
        </div>

        {/* ── Today's Overview Stats ───────────────────────────────────────────── */}
        {loading ? (
          <div className="bg-white rounded-lg p-8 text-center">
            <div className="animate-spin inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
            <p className="mt-4 text-gray-600">Loading attendance data...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon="🏫"
              label="Total Schools"
              value={stats.totalSchools}
              color="bg-gradient-to-br from-blue-500 to-blue-600"
            />
            <StatCard
              icon="👥"
              label="Total Students"
              value={stats.totalStudents}
              color="bg-gradient-to-br from-green-500 to-green-600"
            />
            <StatCard
              icon="✅"
              label="Present Today"
              value={stats.todayPresent}
              color="bg-gradient-to-br from-purple-500 to-purple-600"
            />
            <StatCard
              icon="📊"
              label="Attendance Rate"
              value={`${stats.attendanceRate}%`}
              color="bg-gradient-to-br from-orange-500 to-orange-600"
            />
          </div>
        )}

        {/* ── Month/Year Selector ──────────────────────────────────────────────── */}
        <div className="bg-white rounded-lg p-4 shadow">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700">Select Month & Year:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                <option key={m} value={m}>
                  {new Date(2024, m - 1).toLocaleString('default', { month: 'long' })}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {[2024, 2025, 2026].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Quick Actions ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/municipality/schools')}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">🏫</p>
            <p className="font-semibold">All Schools</p>
          </button>
          <button
            onClick={() => navigate('/municipality/attendance')}
            className="bg-green-600 hover:bg-green-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">📋</p>
            <p className="font-semibold">Attendance</p>
          </button>
          <button
            onClick={() => navigate('/municipality/users')}
            className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">👥</p>
            <p className="font-semibold">Manage Users</p>
          </button>
          <button
            onClick={() => navigate('/municipality/reports')}
            className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">📊</p>
            <p className="font-semibold">Reports</p>
          </button>
        </div>

        {/* ── Recent Schools ───────────────────────────────────────────────────── */}
        <div className="bg-white rounded-lg p-6 shadow">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">🏫 Active Schools</h3>
          {schoolsList.length > 0 ? (
            <div className="space-y-2">
              {schoolsList.map(school => (
                <div
                  key={school._id}
                  onClick={() => navigate('/municipality/schools')}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <div>
                    <p className="font-semibold text-gray-800">{school.name}</p>
                    <p className="text-xs text-gray-500">{school.code}</p>
                  </div>
                  <span className="text-sm font-medium text-blue-600">→</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-sm">No schools found</p>
          )}
        </div>

        {/* ── System Overview ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Key Responsibilities */}
          <div className="bg-white rounded-lg p-6 shadow">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📋 Your Responsibilities</h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center gap-2">
                <span className="text-blue-500">→</span> Oversee all schools in municipality
              </li>
              <li className="flex items-center gap-2">
                <span className="text-blue-500">→</span> Monitor attendance rates
              </li>
              <li className="flex items-center gap-2">
                <span className="text-blue-500">→</span> Manage school holidays
              </li>
              <li className="flex items-center gap-2">
                <span className="text-blue-500">→</span> Approve leave requests
              </li>
              <li className="flex items-center gap-2">
                <span className="text-blue-500">→</span> View comprehensive reports
              </li>
              <li className="flex items-center gap-2">
                <span className="text-blue-500">→</span> Manage admin users
              </li>
            </ul>
          </div>

          {/* System Statistics */}
          <div className="bg-white rounded-lg p-6 shadow">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 System Overview</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-600">Schools</span>
                <span className="font-bold text-gray-800">{stats.totalSchools}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-600">Total Students</span>
                <span className="font-bold text-gray-800">{stats.totalStudents}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-600">Present Today</span>
                <span className="font-bold text-green-600">{stats.todayPresent}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Overall Attendance</span>
                <span className="font-bold text-blue-600">{stats.attendanceRate}%</span>
              </div>
            </div>
          </div>

        </div>

        {/* ── Getting Started ───────────────────────────────────────────────────── */}
        <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">🚀 Quick Start Guide</h3>
          <ol className="space-y-2 text-blue-800 text-sm">
            <li><strong>1.</strong> View all schools in "Schools" section</li>
            <li><strong>2.</strong> Monitor daily attendance in "Attendance"</li>
            <li><strong>3.</strong> Set municipality-wide holidays</li>
            <li><strong>4.</strong> Approve student leave requests</li>
            <li><strong>5.</strong> Review detailed reports and analytics</li>
            <li><strong>6.</strong> Manage admin users and permissions</li>
          </ol>
        </div>

      </div>
    </Layout>
  );
};

export default MunicipalityDashboard;