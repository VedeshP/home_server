import { Link, useLocation } from 'react-router-dom';
import { Library, Film, Tv, PenTool } from 'lucide-react';
import { cn } from '../lib/utils';

export function Sidebar() {
  const location = useLocation();

  const links = [
    { name: 'Library', path: '/', icon: Library },
    { name: 'Add Movie', path: '/add-movie', icon: Film },
    { name: 'Add Series', path: '/add-series', icon: Tv },
    { name: 'Manual Ingest', path: '/manual-ingest', icon: PenTool },
  ];

  return (
    <div className="w-64 bg-zinc-900 border-r border-zinc-800 h-screen flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
          <Tv className="w-6 h-6 text-indigo-500" />
          Admin Panel
        </h1>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.path;
          return (
            <Link
              key={link.path}
              to={link.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                isActive 
                  ? "bg-indigo-500/10 text-indigo-400" 
                  : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              )}
            >
              <Icon className="w-5 h-5" />
              {link.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
