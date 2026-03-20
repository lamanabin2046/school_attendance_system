import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import AttendanceBarChart from '../../components/AttendanceBarChart';

const menuItems = [
  { path: '/teacher/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/teacher/attendance', icon: '📋', label: 'Mark Attendance' },
  { path: '/teacher/students', icon: '👨‍🎓', label: 'My Students' },
  { path: '/teacher/reports', icon: '📊', label: 'Reports' },
  { path: '/teacher/leaves', icon: '📝', label: 'Leave Requests' },    // ← NEW
];

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [teacher, setTeacher] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const meRes = await api.get('/auth/me');
      const teacherData = meRes.data.user.teacher;
      setTeacher(teacherData);

      if (teacherData?.assignedClasses?.length > 0) {
        const classId = teacherData.assignedClasses[0]._id;

        const [studentsRes, attendanceRes] = await Promise.all([
          api.get(`/classes/${classId}/students`),
          api.get(`/attendance/class/${classId}?date=${today}`),
        ]);

        setStudents(studentsRes.data.data);

        if (attendanceRes.data.data) {
          // Attendance already marked
          setAttendance(attendanceRes.data.data);
          setAlreadyMarked(true);
          const map = {};
          attendanceRes.data.data.records.forEach((r) => {
            map[r.student._id] = r.status;
          });
          setAttendanceMap(map);
        } else {
          // Not marked yet — default everyone to present
          const map = {};
          studentsRes.data.data.forEach((s) => {
            map[s._id] = 'present';
          });
          setAttendanceMap(map);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSubmit = async () => {
    if (!teacher?.assignedClasses?.length) return;
    setSubmitting(true);
    try {
      const classId = teacher.assignedClasses[0]._id;
      const records = students.map((s) => ({
        studentId: s._id,
        status: attendanceMap[s._id] || 'present',
      }));

      await api.post('/attendance', { classId, date: today, records });
      toast.success('Attendance submitted successfully!');
      setAlreadyMarked(true);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit attendance.');
    } finally {
      setSubmitting(false);
    }
  };

  const presentCount = Object.values(attendanceMap).filter((s) => s === 'present').length;
  const absentCount = Object.values(attendanceMap).filter((s) => s === 'absent').length;
  const lateCount = Object.values(attendanceMap).filter((s) => s === 'late').length;

  const assignedClass = teacher?.assignedClasses?.[0];

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-6">
        {assignedClass && (
  <AttendanceBarChart classId={assignedClass._id} />
)}

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Teacher Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })}
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-14 bg-white rounded-xl animate-pulse" />
            ))}
          </div>
        ) : !assignedClass ? (
          <div className="bg-white rounded-xl p-8 text-center text-gray-400 shadow-sm">
            <p className="text-4xl mb-2">📋</p>
            <p>You have not been assigned to any class yet.</p>
            <p className="text-sm mt-1">Please contact your school admin.</p>
          </div>
        ) : (
          <>
            {/* Class Info */}
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-4">
              <span className="text-3xl">📚</span>
              <div>
                <p className="font-semibold text-blue-800">
                  Grade {assignedClass.grade} - Section {assignedClass.section}
                </p>
                <p className="text-sm text-blue-600">{students.length} students enrolled</p>
              </div>
              {alreadyMarked && (
                <span className="ml-auto bg-green-100 text-green-700 text-xs font-medium px-3 py-1 rounded-full">
                  ✅ Attendance Submitted
                </span>
              )}
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <p className="text-2xl font-bold text-green-600">{presentCount}</p>
                <p className="text-sm text-gray-500 mt-1">Present</p>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <p className="text-2xl font-bold text-red-500">{absentCount}</p>
                <p className="text-sm text-gray-500 mt-1">Absent</p>
              </div>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                <p className="text-2xl font-bold text-yellow-500">{lateCount}</p>
                <p className="text-sm text-gray-500 mt-1">Late</p>
              </div>
            </div>

            {/* Student List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="px-6 py-4 border-b border-gray-100">
                <h2 className="font-semibold text-gray-800">
                  {alreadyMarked ? 'Attendance Record' : 'Mark Attendance'}
                </h2>
              </div>

              <div className="divide-y divide-gray-50">
                {students.map((student, index) => (
                  <div key={student._id} className="flex items-center px-6 py-3 hover:bg-gray-50">
                    {/* Roll & Name */}
                    <div className="flex items-center gap-3 flex-1">
                      <span className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-xs font-medium text-gray-600">
                        {student.rollNumber}
                      </span>
                      <span className="text-sm font-medium text-gray-800">{student.name}</span>
                      <span className="text-xs text-gray-400 capitalize">{student.gender}</span>
                    </div>

                    {/* Status Buttons */}
                    <div className="flex gap-2">
                      {['present', 'absent', 'late', 'excused'].map((status) => (
                        <button
                          key={status}
                          disabled={alreadyMarked}
                          onClick={() => handleStatusChange(student._id, status)}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors
                            ${attendanceMap[student._id] === status
                              ? status === 'present' ? 'bg-green-500 text-white'
                                : status === 'absent' ? 'bg-red-500 text-white'
                                : status === 'late' ? 'bg-yellow-500 text-white'
                                : 'bg-blue-500 text-white'
                              : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                            }
                            disabled:cursor-not-allowed`}
                        >
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Submit Button */}
              {!alreadyMarked && (
                <div className="px-6 py-4 border-t border-gray-100">
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || students.length === 0}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Submitting...' : `Submit Attendance (${students.length} students)`}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};

export default TeacherDashboard;