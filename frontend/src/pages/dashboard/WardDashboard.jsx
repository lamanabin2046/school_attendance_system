import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import AttendanceBarChart from '../../components/AttendanceBarChart';
const menuItems = [
  { path: '/ward/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/ward/schools', icon: '🏫', label: 'Schools' },
  { path: '/ward/attendance', icon: '📋', label: 'Attendance' },
  { path: '/ward/reports', icon: '📊', label: 'Reports' },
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

const WardDashboard = () => {
  const { user } = useAuth();
  const [schools, setSchools] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const schoolsRes = await api.get('/schools');
      const schoolList = schoolsRes.data.data;
      setSchools(schoolList);

      // Fetch attendance for each school
      const attendancePromises = schoolList.map((school) =>
        api.get(`/attendance/school/${school._id}?date=${today}`)
          .then((res) => ({ schoolId: school._id, data: res.data.data }))
          .catch(() => ({ schoolId: school._id, data: null }))
      );

      const results = await Promise.all(attendancePromises);
      setAttendanceData(results);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const totalPresent = attendanceData.reduce(
    (acc, r) => acc + (r.data?.totals?.present || 0), 0
  );
  const totalAbsent = attendanceData.reduce(
    (acc, r) => acc + (r.data?.totals?.absent || 0), 0
  );
  const totalStudents = totalPresent + totalAbsent;
  const attendanceRate = totalStudents > 0
    ? ((totalPresent / totalStudents) * 100).toFixed(1)
    : 0;

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-6">

        {/* Header */}
        <AttendanceBarChart wardId={user.ward._id} />
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Ward {user?.ward?.wardNumber} Dashboard
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleDateString('en-US', {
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
            <StatCard title="Total Schools" value={schools.length} icon="🏫" color="bg-blue-100" />
            <StatCard title="Total Students" value={totalStudents} icon="👨‍🎓" color="bg-green-100" />
            <StatCard title="Present Today" value={totalPresent} icon="✅" color="bg-emerald-100" />
            <StatCard title="Attendance Rate" value={`${attendanceRate}%`} icon="📈" color="bg-purple-100" />
          </div>
        )}

        {/* Schools Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Schools in Ward {user?.ward?.wardNumber}</h2>
            <span className="text-sm text-gray-400">{today}</span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : schools.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <p className="text-4xl mb-2">🏫</p>
              <p>No schools found in this ward.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-6 py-3 text-gray-500 font-medium">School</th>
                    <th className="text-left px-6 py-3 text-gray-500 font-medium">Type</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Present</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Absent</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Rate</th>
                    <th className="text-center px-6 py-3 text-gray-500 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {schools.map((school) => {
                    const att = attendanceData.find(
                      (a) => a.schoolId === school._id
                    );
                    const present = att?.data?.totals?.present || 0;
                    const absent = att?.data?.totals?.absent || 0;
                    const total = present + absent;
                    const rate = total > 0
                      ? ((present / total) * 100).toFixed(1)
                      : 0;

                    return (
                      <tr key={school._id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-800">{school.name}</td>
                        <td className="px-6 py-4 text-gray-500 capitalize">
                          {school.type?.replace(/_/g, ' ')}
                        </td>
                        <td className="px-6 py-4 text-center text-green-600 font-medium">
                          {present || '—'}
                        </td>
                        <td className="px-6 py-4 text-center text-red-500 font-medium">
                          {absent || '—'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {total > 0 ? (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium
                              ${rate >= 90 ? 'bg-green-100 text-green-700' :
                                rate >= 75 ? 'bg-yellow-100 text-yellow-700' :
                                'bg-red-100 text-red-700'}`}>
                              {rate}%
                            </span>
                          ) : '—'}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {att?.data ? (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              Reported
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                              No Data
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

export default WardDashboard;