import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Layout = ({ children, menuItems }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedMenu, setExpandedMenu] = useState(null);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  // Separate regular items and grouped items
  const regularItems = menuItems.filter(item => !item.submenu);
  const groupedItems = menuItems.filter(item => item.submenu);

  return (
    <div className="flex h-screen bg-gray-100">

      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-blue-800 text-white transition-all duration-300 flex flex-col`}>

        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-blue-700">
          {sidebarOpen && (
            <div>
              <h1 className="font-bold text-sm">School Attendance</h1>
              <p className="text-blue-300 text-xs">Municipality System</p>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 rounded hover:bg-blue-700"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 py-4">
          {/* Regular Menu Items */}
          {regularItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-blue-700 transition-colors
                ${location.pathname === item.path ? 'bg-blue-700 border-r-4 border-white' : ''}`}
              title={!sidebarOpen ? item.label : ''}
            >
              <span className="text-xl">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}

          {/* Grouped Menu Items */}
          {groupedItems.map((group) => (
            <div key={group.label}>
              {/* Parent Menu Item */}
              <button
                onClick={() => setExpandedMenu(expandedMenu === group.label ? null : group.label)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-blue-700 transition-colors
                  ${location.pathname.startsWith(group.basePath) ? 'bg-blue-700 border-r-4 border-white' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{group.icon}</span>
                  {sidebarOpen && <span>{group.label}</span>}
                </div>
                {sidebarOpen && (
                  <span className={`transform transition-transform ${expandedMenu === group.label ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                )}
              </button>

              {/* Sub Menu Items */}
              {sidebarOpen && expandedMenu === group.label && (
                <div className="bg-blue-900">
                  {group.submenu.map((subitem) => (
                    <button
                      key={subitem.path}
                      onClick={() => navigate(subitem.path)}
                      className={`w-full flex items-center gap-3 px-8 py-2 text-sm hover:bg-blue-800 transition-colors
                        ${location.pathname === subitem.path ? 'bg-blue-800 border-r-4 border-white' : ''}`}
                    >
                      <span className="text-lg">{subitem.icon}</span>
                      <span>{subitem.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* User Info */}
        <div className="p-4 border-t border-blue-700">
          {sidebarOpen && (
            <div className="mb-3">
              <p className="font-medium text-sm truncate">{user?.name}</p>
              <p className="text-blue-300 text-xs truncate">{user?.email}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm bg-blue-700 hover:bg-blue-600 rounded-lg transition-colors"
            title={!sidebarOpen ? 'Logout' : ''}
          >
            <span>🚪</span>
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-800">{user?.municipality?.name || user?.school?.name || 'Dashboard'}</h2>
            <p className="text-xs text-gray-500 capitalize">{user?.role?.replace(/_/g, ' ')}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;