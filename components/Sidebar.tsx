
import React from 'react';
import { LayoutDashboard, History, Settings, BrainCircuit } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isCreatorMode: boolean;
  onToggleMode: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, isCreatorMode }) => {
  return (
    <div className={`w-24 flex flex-col items-center py-8 z-30 transition-colors duration-500 bg-slate-900`}>
      <div className="mb-12">
        <div className="bg-white p-3 rounded-[18px] shadow-2xl rotate-[-8deg] transform hover:rotate-0 transition-transform cursor-pointer">
          <BrainCircuit className="text-indigo-600" size={28} />
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-8">
        {[
          { id: 'materials', icon: LayoutDashboard, label: 'בית' },
          { id: 'history', icon: History, label: 'היסטוריה' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all ${
              activeTab === item.id || (item.id === 'materials' && ['chat', 'exam'].includes(activeTab))
                ? 'bg-white/20 text-white shadow-inner' 
                : 'text-white/40 hover:text-white hover:bg-white/10'
            }`}
          >
            <item.icon size={24} />
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-6 items-center w-full px-2">
        <button className="text-white/20 hover:text-white p-2 transition-all">
          <Settings size={22} />
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
