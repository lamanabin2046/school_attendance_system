import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const menuItems = [
  { path: '/school/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/school/holidays', icon: '🗓️', label: 'Holidays' },
  { path: '/school/leaves', icon: '📋', label: 'Leaves' },
  { path: '/school/attendance', icon: '📊', label: 'Attendance' },
];

const HolidayManagement = () => {
  const { user } = useAuth();
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
    type: 'holiday',
  });
  const [editingId, setEditingId] = useState(null);

  const schoolId = user?.schoolId;

  useEffect(() => {
    if (schoolId) {
      fetchHolidays();
    }
  }, [selectedYear, schoolId]);

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/holidays/school/${schoolId}?year=${selectedYear}`);
      setHolidays(res.data.data);
    } catch (err) {
      console.error('Error fetching holidays:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/holidays/${editingId}`, formData);
      } else {
        await api.post('/holidays', {
          ...formData,
          schoolId,
        });
      }
      setFormData({
        name: '',
        description: '',
        startDate: '',
        endDate: '',
        type: 'holiday',
      });
      setEditingId(null);
      setShowForm(false);
      fetchHolidays();
    } catch (err) {
      console.error('Error saving holiday:', err);
      alert('Error saving holiday');
    }
  };

  const handleEdit = (holiday) => {
    setFormData({
      name: holiday.name,
      description: holiday.description,
      startDate: new Date(holiday.startDate).toISOString().split('T')[0],
      endDate: new Date(holiday.endDate).toISOString().split('T')[0],
      type: holiday.type,
    });
    setEditingId(holiday._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this holiday?')) {
      try {
        await api.delete(`/holidays/${id}`);
        fetchHolidays();
      } catch (err) {
        console.error('Error deleting holiday:', err);
      }
    }
  };

  const typeColors = {
    holiday: 'bg-red-100 text-red-800',
    vacation: 'bg-blue-100 text-blue-800',
    exam: 'bg-yellow-100 text-yellow-800',
    other: 'bg-gray-100 text-gray-800',
  };

  const totalHolidayDays = holidays.reduce((total, h) => {
    const days = (new Date(h.endDate) - new Date(h.startDate)) / (1000 * 60 * 60 * 24) + 1;
    return total + days;
  }, 0);

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-8 pb-8">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">Holiday & Leave Management</h1>
            <p className="text-gray-500 text-sm mt-1">Manage school holidays and student leaves</p>
          </div>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setFormData({
                name: '',
                description: '',
                startDate: '',
                endDate: '',
                type: 'holiday',
              });
            }}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            {showForm ? '✕ Cancel' : '+ Add Holiday'}
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-600 mb-2">Total Holidays</p>
            <p className="text-4xl font-bold text-blue-600">{holidays.length}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-600 mb-2">Total Holiday Days</p>
            <p className="text-4xl font-bold text-green-600">{totalHolidayDays}</p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-600 mb-2">Year</p>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="text-2xl font-bold text-purple-600 border-none focus:outline-none"
            >
              {[2024, 2025, 2026].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Add Holiday Form */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              {editingId ? 'Edit Holiday' : 'Add New Holiday'}
            </h2>
            <form onSubmit={handleAddHoliday} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Holiday Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Dashain"
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="holiday">Holiday</option>
                    <option value="vacation">Vacation</option>
                    <option value="exam">Exam</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Add any additional notes"
                  rows="3"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date *
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  className="px-8 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  {editingId ? 'Update Holiday' : 'Add Holiday'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-8 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Holidays List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <h2 className="font-semibold text-gray-800">All Holidays - {selectedYear}</h2>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : holidays.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <p className="text-lg">📅 No holidays added yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {holidays.map((holiday) => {
                const days = (new Date(holiday.endDate) - new Date(holiday.startDate)) / (1000 * 60 * 60 * 24) + 1;
                return (
                  <div key={holiday._id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-800">{holiday.name}</h3>
                          <span className={`text-xs font-bold px-3 py-1 rounded-full ${typeColors[holiday.type]}`}>
                            {holiday.type.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{holiday.description}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                          <span>
                            📅 {new Date(holiday.startDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })} - {new Date(holiday.endDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          <span>⏱️ {days} day(s)</span>
                          <span>👤 By {holiday.createdBy?.firstName}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <button
                          onClick={() => handleEdit(holiday)}
                          className="px-4 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 font-medium"
                        >
                          ✎ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(holiday._id)}
                          className="px-4 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 font-medium"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Holiday Calendar View */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">📅 Holiday Calendar</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {holidays.map((holiday) => (
              <div
                key={holiday._id}
                className={`p-4 rounded-lg border-2 ${
                  holiday.type === 'holiday'
                    ? 'border-red-300 bg-red-50'
                    : holiday.type === 'vacation'
                    ? 'border-blue-300 bg-blue-50'
                    : holiday.type === 'exam'
                    ? 'border-yellow-300 bg-yellow-50'
                    : 'border-gray-300 bg-gray-50'
                }`}
              >
                <p className="font-bold text-gray-800">{holiday.name}</p>
                <p className="text-xs text-gray-600 mt-2">
                  {new Date(holiday.startDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })} - {new Date(holiday.endDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </p>
                <p className={`text-xs font-bold mt-2 px-2 py-1 rounded inline-block ${typeColors[holiday.type]}`}>
                  {holiday.type}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </Layout>
  );
};

export default HolidayManagement;