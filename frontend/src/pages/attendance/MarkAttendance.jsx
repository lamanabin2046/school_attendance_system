import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const menuItems = [
  { path: '/teacher/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/teacher/attendance', icon: '📋', label: 'Mark Attendance' },
  { path: '/teacher/students', icon: '👨‍🎓', label: 'My Students' },
  { path: '/teacher/reports', icon: '📊', label: 'Reports' },
];

const statusOptions = [
  { value: 'present', label: 'Present', color: 'bg-green-500 text-white', light: 'bg-green-50 border-green-200' },
  { value: 'absent', label: 'Absent', color: 'bg-red-500 text-white', light: 'bg-red-50 border-red-200' },
  { value: 'late', label: 'Late', color: 'bg-yellow-500 text-white', light: 'bg-yellow-50 border-yellow-200' },
  { value: 'excused', label: 'Excused', color: 'bg-blue-500 text-white', light: 'bg-blue-50 border-blue-200' },
];

const MarkAttendance = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teacher, setTeacher] = useState(null);
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [noteMap, setNoteMap] = useState({});
  const [existingAttendance, setExistingAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    fetchTeacher();
  }, []);

  useEffect(() => {
    if (selectedClass) fetchClassData();
  }, [selectedClass, selectedDate]);

  const fetchTeacher = async () => {
    try {
      const { data } = await api.get('/auth/me');
      const teacherData = data.user.teacher;
      setTeacher(teacherData);
      setClasses(teacherData?.assignedClasses || []);
      if (teacherData?.assignedClasses?.length > 0) {
        setSelectedClass(teacherData.assignedClasses[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchClassData = async () => {
    setLoading(true);
    try {
      const [studentsRes, attendanceRes] = await Promise.all([
        api.get(`/classes/${selectedClass._id}/students`),
        api.get(`/attendance/class/${selectedClass._id}?date=${selectedDate}`),
      ]);

      const studentList = studentsRes.data.data;
      setStudents(studentList);

      if (attendanceRes.data.data) {
        setExistingAttendance(attendanceRes.data.data);
        const map = {};
        const notes = {};
        attendanceRes.data.data.records.forEach((r) => {
          map[r.student._id] = r.status;
          notes[r.student._id] = r.note || '';
        });
        setAttendanceMap(map);
        setNoteMap(notes);
      } else {
        setExistingAttendance(null);
        const map = {};
        studentList.forEach((s) => { map[s._id] = 'present'; });
        setAttendanceMap(map);
        setNoteMap({});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (studentId, status) => {
    if (existingAttendance) return;
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleNoteChange = (studentId, note) => {
    setNoteMap((prev) => ({ ...prev, [studentId]: note }));
  };

  const markAll = (status) => {
    if (existingAttendance) return;
    const map = {};
    students.forEach((s) => { map[s._id] = status; });
    setAttendanceMap(map);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const records = students.map((s) => ({
        studentId: s._id,
        status: attendanceMap[s._id] || 'present',
        note: noteMap[s._id] || '',
      }));

      await api.post('/attendance', {
        classId: selectedClass._id,
        date: selectedDate,
        records,
      });

      toast.success('Attendance submitted successfully!');
      fetchClassData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit.');
    } finally {
      setSubmitting(false);
    }
  };

  const presentCount = Object.values(attendanceMap).filter((s) => s === 'present').length;
  const absentCount = Object.values(attendanceMap).filter((s) => s === 'absent').length;
  const lateCount = Object.values(attendanceMap).filter((s) => s === 'late').length;
  const excusedCount = Object.values(attendanceMap).filter((s) => s === 'excused').length;

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Mark Attendance</h1>
            <p className="text-gray-500 text-sm mt-1">Record daily attendance for your class</p>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <div className="flex flex-wrap gap-4 items-center">

            {/* Class Selector */}
            {classes.length > 1 && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Class</label>
                <select
                  value={selectedClass?._id || ''}
                  onChange={(e) => {
                    const cls = classes.find((c) => c._id === e.target.value);
                    setSelectedClass(cls);
                  }}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {classes.map((cls) => (
                    <option key={cls._id} value={cls._id}>
                      Grade {cls.grade} - {cls.section}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Date Selector */}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Mark All Buttons */}
            {!existingAttendance && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Mark All As</label>
                <div className="flex gap-2">
                  {statusOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => markAll(opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium ${opt.color}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Already Marked Badge */}
            {existingAttendance && (
              <div className="ml-auto">
                <span className="bg-green-100 text-green-700 text-sm font-medium px-4 py-2 rounded-full">
                  ✅ Attendance already submitted
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Summary Bar */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Present', count: presentCount, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Absent', count: absentCount, color: 'text-red-500', bg: 'bg-red-50' },
            { label: 'Late', count: lateCount, color: 'text-yellow-600', bg: 'bg-yellow-50' },
            { label: 'Excused', count: excusedCount, color: 'text-blue-600', bg: 'bg-blue-50' },
          ].map((item) => (
            <div key={item.label} className={`${item.bg} rounded-xl p-4 text-center`}>
              <p className={`text-2xl font-bold ${item.color}`}>{item.count}</p>
              <p className="text-xs text-gray-500 mt-1">{item.label}</p>
            </div>
          ))}
        </div>

        {/* Student List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">
              {selectedClass
                ? `Grade ${selectedClass.grade} - Section ${selectedClass.section}`
                : 'Students'} ({students.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : students.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <p className="text-4xl mb-2">👨‍🎓</p>
              <p>No students found in this class.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {students.map((student) => {
                const status = attendanceMap[student._id] || 'present';
                const statusOpt = statusOptions.find((o) => o.value === status);
                return (
                  <div
                    key={student._id}
                    className={`px-6 py-4 border-l-4 ${statusOpt?.light || ''}`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center font-medium text-gray-600 text-sm flex-shrink-0">
                        {student.rollNumber}
                      </div>

                      {/* Name & Gender */}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 text-sm">{student.name}</p>
                        <p className="text-xs text-gray-400 capitalize">{student.gender}</p>
                      </div>

                      {/* Status Buttons */}
                      <div className="flex gap-2 flex-shrink-0">
                        {statusOptions.map((opt) => (
                          <button
                            key={opt.value}
                            disabled={!!existingAttendance}
                            onClick={() => handleStatusChange(student._id, opt.value)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                              ${status === opt.value
                                ? opt.color + ' shadow-sm'
                                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                              }
                              disabled:cursor-not-allowed`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Note field - show for absent/late/excused */}
                    {(status === 'absent' || status === 'late' || status === 'excused') && (
                      <div className="mt-2 ml-14">
                        <input
                          type="text"
                          disabled={!!existingAttendance}
                          value={noteMap[student._id] || ''}
                          onChange={(e) => handleNoteChange(student._id, e.target.value)}
                          placeholder="Add a note (optional)"
                          className="w-full max-w-sm text-xs border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:bg-gray-50"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Submit Button */}
          {!existingAttendance && students.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-xl">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  {presentCount} present · {absentCount} absent · {lateCount} late
                </p>
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Submit Attendance'}
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
};

export default MarkAttendance;