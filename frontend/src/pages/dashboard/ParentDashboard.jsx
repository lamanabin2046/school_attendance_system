import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import AttendanceBarChart from '../../components/AttendanceBarChart';

const menuItems = [
  { path: '/parent/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/parent/attendance', icon: '📋', label: 'Attendance' },
  { path: '/parent/notifications', icon: '🔔', label: 'Notifications' },
  { path: '/parent/requests', icon: '📝', label: 'Leave Requests' },   // ← NEW
];

const statusColor = (status) => {
  switch (status) {
    case 'present': return 'bg-green-100 text-green-700';
    case 'absent': return 'bg-red-100 text-red-700';
    case 'late': return 'bg-yellow-100 text-yellow-700';
    case 'excused': return 'bg-blue-100 text-blue-700';
    default: return 'bg-gray-100 text-gray-600';
  }
};

const ParentDashboard = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attLoading, setAttLoading] = useState(false);

  // Current month
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString().split('T')[0];
  const to = now.toISOString().split('T')[0];

  useEffect(() => {
    fetchChildren();
  }, []);

  useEffect(() => {
    if (selectedChild) fetchAttendance(selectedChild._id);
  }, [selectedChild]);

  const fetchChildren = async () => {
    try {
      const { data } = await api.get('/auth/me');
      const kids = data.user.children || [];
      setChildren(kids);
      if (kids.length > 0) setSelectedChild(kids[0]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendance = async (studentId) => {
    setAttLoading(true);
    try {
      const { data } = await api.get(
        `/attendance/student/${studentId}?from=${from}&to=${to}`
      );
      setAttendance(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setAttLoading(false);
    }
  };

  const attendanceRate = attendance?.summary?.total > 0
    ? ((attendance.summary.present / attendance.summary.total) * 100).toFixed(1)
    : 0;

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Parent Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            Monitor your children's attendance
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-20 bg-white rounded-xl animate-pulse" />
            ))}
          </div>
        ) : children.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-gray-400 shadow-sm">
            <p className="text-4xl mb-2">👶</p>
            <p>No children linked to your account.</p>
            <p className="text-sm mt-1">Please contact your school admin.</p>
          </div>
        ) : (
          <>
            {/* Child Selector */}
            {children.length > 1 && (
              <div className="flex gap-3">
                {children.map((child) => (
                  <button
                    key={child._id}
                    onClick={() => setSelectedChild(child)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                      ${selectedChild?._id === child._id
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                      }`}
                  >
                    {child.name}
                  </button>
                ))}
              </div>
            )}

            {/* Child Info Card */}
            {selectedChild && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
                    👦
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">{selectedChild.name}</h2>
                    <p className="text-sm text-gray-500">
                      Grade {selectedChild.class?.grade} - Section {selectedChild.class?.section}
                    </p>
                    <p className="text-sm text-gray-400">{selectedChild.school?.name}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Attendance Summary */}
            {attLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-24 bg-white rounded-xl animate-pulse" />
                ))}
              </div>
            ) : attendance && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                    <p className="text-2xl font-bold text-gray-800">{attendance.summary.total}</p>
                    <p className="text-sm text-gray-500 mt-1">School Days</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                    <p className="text-2xl font-bold text-green-600">{attendance.summary.present}</p>
                    <p className="text-sm text-gray-500 mt-1">Present</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                    <p className="text-2xl font-bold text-red-500">{attendance.summary.absent}</p>
                    <p className="text-sm text-gray-500 mt-1">Absent</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                    <p className="text-2xl font-bold text-blue-600">{attendanceRate}%</p>
                    <p className="text-sm text-gray-500 mt-1">Attendance Rate</p>
                  </div>
                </div>

                {/* Daily Records */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                  <div className="px-6 py-4 border-b border-gray-100">
                    <h2 className="font-semibold text-gray-800">
                      This Month's Record
                    </h2>
                  </div>

                  {attendance.records.length === 0 ? (
                    <div className="p-8 text-center text-gray-400">
                      <p className="text-4xl mb-2">📋</p>
                      <p>No attendance records this month.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50">
                      {attendance.records.map((record, index) => (
                        <div key={index} className="flex items-center justify-between px-6 py-3">
                          <div>
                            <p className="text-sm font-medium text-gray-800">
                              {new Date(record.date).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                            <p className="text-xs text-gray-400">
                              Grade {record.class?.grade} - {record.class?.section}
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${statusColor(record.status)}`}>
                            {record.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Layout>
  );
};

export default ParentDashboard;