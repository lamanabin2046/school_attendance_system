import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import AttendanceBarChart from '../../components/AttendanceBarChart';

const menuItems = [
  { path: '/smc/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/smc/attendance', icon: '📋', label: 'Attendance' },
  { path: '/smc/students', icon: '👨‍🎓', label: 'Students' },
  { path: '/smc/reports', icon: '📊', label: 'Reports' },
];

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-3xl font-bold text-gray-800 mt-1">{value ?? '—'}</p>
      </div>
      <div className={`w-12 h-12 ${color} rounded-full flex items-center justify-center text-2xl`}>
        {icon}
      </div>
    </div>
  </div>
);

const SmcDashboard = () => {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState(null);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [attendanceRes, classesRes] = await Promise.all([
        api.get(`/attendance/school/${user.school._id}?date=${today}`),
        api.get(`/schools/${user.school._id}/classes`),
      ]);
      setAttendance(attendanceRes.data.data);
      setClasses(classesRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const attendanceRate = attendance?.totals?.total > 0
    ? ((attendance.totals.present / attendance.totals.total) * 100).toFixed(1)
    : 0;

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-6">

        {/* Header */}
        <AttendanceBarChart schoolId={user.school._id} />
        <div>
          <h1 className="text-2xl font-bold text-gray-800">SMC Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {user?.school?.name} — {new Date().toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })}
          </p>
        </div>

        {/* Stat Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-6 shadow-sm animate-pulse h-28" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard title="Total Classes" value={classes.length} icon="📚" color="bg-blue-100" />
            <StatCard title="Total Students" value={attendance?.totals?.total} icon="👨‍🎓" color="bg-indigo-100" />
            <StatCard title="Present Today" value={attendance?.totals?.present} icon="✅" color="bg-green-100" />
            <StatCard title="Attendance Rate" value={`${attendanceRate}%`} icon="📈" color="bg-purple-100" />
          </div>
        )}

        {/* Attendance Rate Bar */}
        {!loading && attendance?.totals?.total > 0 && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-gray-800">Overall Attendance Rate Today</h2>
              <span className={`text-lg font-bold
                ${attendanceRate >= 90 ? 'text-green-600' :
                  attendanceRate >= 75 ? 'text-yellow-600' :
                  'text-red-600'}`}>
                {attendanceRate}%
              </span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-4">
              <div
                className={`h-4 rounded-full transition-all
                  ${attendanceRate >= 90 ? 'bg-green-500' :
                    attendanceRate >= 75 ? 'bg-yellow-500' :
                    'bg-red-500'}`}
                style={{ width: `${attendanceRate}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-2">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        )}

        {/* Class Breakdown Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Class-wise Attendance</h2>
            <span className="text-sm text-gray-400">{today}</span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : classes.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <p className="text-4xl mb-2">📚</p>
              <p>No classes found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-6 py-3 text-gray-500 font-medium">Class</th>
                    <th className="text-left px-6 py-3 text-gray-500 font-medium">Teacher</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Total</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Present</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Absent</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Late</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {classes.map((cls) => {
                    const att = attendance?.classes?.find(
                      (a) => a.class?._id === cls._id
                    );
                    const rate = att?.summary?.total > 0
                      ? ((att.summary.present / att.summary.total) * 100).toFixed(1)
                      : 0;
                    return (
                      <tr key={cls._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-800">
                          Grade {cls.grade} - {cls.section}
                        </td>
                        <td className="px-6 py-4 text-gray-500">
                          {cls.classTeacher?.name || '—'}
                        </td>
                        <td className="px-6 py-4 text-center">{att?.summary?.total ?? '—'}</td>
                        <td className="px-6 py-4 text-center text-green-600 font-medium">
                          {att?.summary?.present ?? '—'}
                        </td>
                        <td className="px-6 py-4 text-center text-red-500 font-medium">
                          {att?.summary?.absent ?? '—'}
                        </td>
                        <td className="px-6 py-4 text-center text-yellow-500 font-medium">
                          {att?.summary?.late ?? '—'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {att ? (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              Submitted
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                              Pending
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
};

export default SmcDashboard;