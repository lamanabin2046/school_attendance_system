import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

// ✅ MENU ITEMS WITH SUB-MENU
const menuItems = [
  { path: '/school/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/school/classes', icon: '📚', label: 'Classes' },
  { path: '/school/students', icon: '👥', label: 'Students' },
  { path: '/school/attendance', icon: '📋', label: 'Attendance' },
  { path: '/school/reports', icon: '📊', label: 'Reports' },
  
  // ✅ Management group with sub-menu
  {
    label: 'Management',
    icon: '⚙️',
    basePath: '/school/manage',
    submenu: [
      { path: '/school/holidays', icon: '🗓️', label: 'Holidays' },
      { path: '/school/leaves', icon: '📝', label: 'Leaves' },
    ]
  },
];

const SchoolDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [schoolId, setSchoolId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalClasses: 0,
    totalStudents: 0,
    todayPresent: 0,
    attendanceRate: 0,
  });
  const [todayDate, setTodayDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // ─── Fetch School ID ─────────────────────────────────────────────────────
  useEffect(() => {
    if (user?.schoolId) {
      setSchoolId(user.schoolId);
    } else if (user?.school?._id) {
      setSchoolId(user.school._id);
    }
  }, [user]);

  // ─── Set Today's Date ───────────────────────────────────────────────────
  useEffect(() => {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    setTodayDate(dateStr);
  }, []);

  // ─── Fetch Today's Attendance Stats ────────────────────────────────────
  useEffect(() => {
    if (!schoolId || !todayDate) return;

    const fetchTodayStats = async () => {
      try {
        setLoading(true);

        // Get classes
        const classesRes = await api.get(`/schools/${schoolId}/classes`);
        const classes = classesRes.data?.data || [];

        // Get students
        const studentsRes = await api.get(`/schools/${schoolId}/students`);
        const students = studentsRes.data?.data || [];

        // Get today's attendance
        const attendanceRes = await api.get(
          `/attendance/school/${schoolId}?date=${todayDate}`
        );
        const attendance = attendanceRes.data?.data || {};

        const present = attendance.totalPresent || 0;
        const total = attendance.totalStudents || 0;
        const rate = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

        setStats({
          totalClasses: classes.length,
          totalStudents: students.length,
          todayPresent: present,
          attendanceRate: rate,
        });
      } catch (err) {
        console.error('Error fetching today stats:', err);
        toast.error('Failed to load attendance data');
      } finally {
        setLoading(false);
      }
    };

    fetchTodayStats();
  }, [schoolId, todayDate]);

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
          <h1 className="text-3xl font-bold text-gray-800">School Dashboard</h1>
          <p className="text-gray-600 mt-1">{user?.school?.name || 'School Administration'}</p>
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
              icon="📚"
              label="Total Classes"
              value={stats.totalClasses}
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
            onClick={() => navigate('/school/attendance')}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">📋</p>
            <p className="font-semibold">Mark Attendance</p>
          </button>
          <button
            onClick={() => navigate('/school/students')}
            className="bg-green-600 hover:bg-green-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">👥</p>
            <p className="font-semibold">Manage Students</p>
          </button>
          <button
            onClick={() => navigate('/school/classes')}
            className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">📚</p>
            <p className="font-semibold">Manage Classes</p>
          </button>
          <button
            onClick={() => navigate('/school/reports')}
            className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg p-4 text-center transition-colors"
          >
            <p className="text-2xl mb-2">📊</p>
            <p className="font-semibold">View Reports</p>
          </button>
        </div>

        {/* ── Info Cards ───────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* System Features */}
          <div className="bg-white rounded-lg p-6 shadow">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📌 Features</h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span> Real-time attendance tracking
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span> Class and student management
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span> Monthly attendance reports
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span> Holiday management
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span> Leave request processing
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span> Gender-wise attendance breakdown
              </li>
            </ul>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-lg p-6 shadow">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 Today's Overview</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-600">Total Students</span>
                <span className="font-bold text-gray-800">{stats.totalStudents}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-600">Present</span>
                <span className="font-bold text-green-600">{stats.todayPresent}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-gray-600">Absent</span>
                <span className="font-bold text-red-600">{stats.totalStudents - stats.todayPresent}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Attendance Rate</span>
                <span className="font-bold text-blue-600">{stats.attendanceRate}%</span>
              </div>
            </div>
          </div>

        </div>

        {/* ── Get Started Guide ────────────────────────────────────────────────── */}
        <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">🚀 Getting Started</h3>
          <ol className="space-y-2 text-blue-800 text-sm">
            <li><strong>1.</strong> Go to "Classes" to manage your school's classes</li>
            <li><strong>2.</strong> Go to "Students" to add students to classes</li>
            <li><strong>3.</strong> Go to "Attendance" to mark daily attendance</li>
            <li><strong>4.</strong> Go to "Holidays" to set school holidays</li>
            <li><strong>5.</strong> Go to "Leaves" to approve student leave requests</li>
            <li><strong>6.</strong> Check "Reports" for attendance analysis</li>
          </ol>
        </div>

      </div>
    </Layout>
  );
};

export default SchoolDashboard;