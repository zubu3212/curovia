import React, { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import BanglaAssistantModal from '../BanglaAssistantModal';

export default function AppLayout({ children, activePlanId }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const hideSidebar = () => {
    const desktop = window.matchMedia('(min-width: 1024px)').matches;
    if (desktop) setDesktopSidebarOpen(false);
    else setSidebarOpen(false);
    document.getElementById(desktop ? 'care-sidebar-toggle-desktop' : 'care-sidebar-toggle-mobile')?.focus();
  };

  return (
    <div className="care-workspace min-h-screen flex flex-col"
      data-desktop-sidebar={desktopSidebarOpen ? 'open' : 'closed'}>
      <Navbar
        sidebarOpen={sidebarOpen}
        desktopSidebarOpen={desktopSidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onToggleDesktopSidebar={() => setDesktopSidebarOpen((prev) => !prev)}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <div className="flex-1 flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} onHide={hideSidebar} />

        <main className="care-workspace-main flex-1 flex flex-col min-w-0 pb-12">
          <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>

      {/* Floating Bangla Assistant Modal */}
      <BanglaAssistantModal
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        activePlanId={activePlanId}
      />
    </div>
  );
}
