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

const LeaveManagement = () => {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('pending');
  const [showRejectForm, setShowRejectForm] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const schoolId = user?.schoolId;

  useEffect(() => {
    if (schoolId) {
      fetchLeaves();
    }
  }, [filterStatus, schoolId]);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const endpoint = filterStatus === 'pending'
        ? `/leaves/pending/${schoolId}`
        : `/leaves/student/${schoolId}?status=${filterStatus}`;
      
      const res = await api.get(endpoint);
      setLeaves(res.data.data);
    } catch (err) {
      console.error('Error fetching leaves:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await api.put(`/leaves/${id}/approve`);
      fetchLeaves();
    } catch (err) {
      console.error('Error approving leave:', err);
      alert('Error approving leave');
    }
  };

  const handleReject = async (id) => {
    try {
      await api.put(`/leaves/${id}/reject`, {
        rejectionReason: rejectReason,
      });
      setShowRejectForm(null);
      setRejectReason('');
      fetchLeaves();
    } catch (err) {
      console.error('Error rejecting leave:', err);
      alert('Error rejecting leave');
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  const stats = {
    pending: leaves.filter(l => l.status === 'pending').length,
    approved: leaves.filter(l => l.status === 'approved').length,
    rejected: leaves.filter(l => l.status === 'rejected').length,
  };

  return (
    <Layout menuItems={menuItems}>
      <div className="space-y-8 pb-8">

        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-800">Leave Management</h1>
          <p className="text-gray-500 text-sm mt-1">Manage student leave requests</p>
        </div>

        {/* Status Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            onClick={() => setFilterStatus('pending')}
            className={`p-6 rounded-xl border-2 transition-all ${
              filterStatus === 'pending'
                ? 'border-yellow-500 bg-yellow-50'
                : 'border-yellow-200 bg-white hover:border-yellow-300'
            }`}
          >
            <p className="text-sm text-gray-600">Pending Requests</p>
            <p className="text-4xl font-bold text-yellow-600 mt-2">{stats.pending}</p>
          </button>
          <button
            onClick={() => setFilterStatus('approved')}
            className={`p-6 rounded-xl border-2 transition-all ${
              filterStatus === 'approved'
                ? 'border-green-500 bg-green-50'
                : 'border-green-200 bg-white hover:border-green-300'
            }`}
          >
            <p className="text-sm text-gray-600">Approved</p>
            <p className="text-4xl font-bold text-green-600 mt-2">{stats.approved}</p>
          </button>
          <button
            onClick={() => setFilterStatus('rejected')}
            className={`p-6 rounded-xl border-2 transition-all ${
              filterStatus === 'rejected'
                ? 'border-red-500 bg-red-50'
                : 'border-red-200 bg-white hover:border-red-300'
            }`}
          >
            <p className="text-sm text-gray-600">Rejected</p>
            <p className="text-4xl font-bold text-red-600 mt-2">{stats.rejected}</p>
          </button>
        </div>

        {/* Leaves List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <h2 className="font-semibold text-gray-800">
              {filterStatus === 'pending' ? '⏳ Pending Leave Requests' : 
               filterStatus === 'approved' ? '✅ Approved Leaves' : 
               '❌ Rejected Leaves'}
            </h2>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : leaves.length === 0 ? (
            <div className="p-8 text-center text-gray-400">
              <p className="text-lg">📋 No {filterStatus} leave requests</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {leaves.map((leave) => {
                const days = (new Date(leave.endDate) - new Date(leave.startDate)) / (1000 * 60 * 60 * 24) + 1;
                return (
                  <div key={leave._id} className="p-6 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between gap-6">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-gray-800">
                            {leave.student?.firstName} {leave.student?.lastName}
                          </h3>
                          <span className={`text-xs font-bold px-3 py-1 rounded-full ${statusColors[leave.status]}`}>
                            {leave.status.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">
                          <strong>Reason:</strong> {leave.reason}
                        </p>
                        <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                          <span>
                            📅 {new Date(leave.startDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })} - {new Date(leave.endDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                          <span>⏱️ {days} day(s)</span>
                        </div>

                        {leave.rejectionReason && (
                          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-xs text-red-700">
                              <strong>Rejection Reason:</strong> {leave.rejectionReason}
                            </p>
                          </div>
                        )}
                      </div>

                      {filterStatus === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(leave._id)}
                            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                          >
                            ✓ Approve
                          </button>
                          <button
                            onClick={() => setShowRejectForm(leave._id)}
                            className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                          >
                            ✕ Reject
                          </button>
                        </div>
                      )}
                    </div>

                    {showRejectForm === leave._id && (
                      <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Rejection Reason
                        </label>
                        <textarea
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Explain why you're rejecting this leave request"
                          rows="3"
                          className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => handleReject(leave._id)}
                            disabled={!rejectReason.trim()}
                            className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50"
                          >
                            Confirm Reject
                          </button>
                          <button
                            onClick={() => setShowRejectForm(null)}
                            className="px-4 py-2 text-sm bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
};

export default LeaveManagement;