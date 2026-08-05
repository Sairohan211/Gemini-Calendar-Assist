import { ReactNode } from 'react';
import TopNav from './TopNav';
import Sidebar from './Sidebar';
import { useRoute } from 'wouter';
import EventDialog from './EventDialog';

export function Shell({ children }: { children: ReactNode }) {
  const [isHome] = useRoute('/');
  
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background text-foreground font-sans">
      <TopNav />
      <div className="flex flex-1 overflow-hidden relative">
        {isHome && <Sidebar />}
        <main className="flex-1 overflow-hidden relative flex flex-col bg-card rounded-tl-2xl border-t border-l border-border shadow-sm">
          {children}
        </main>
      </div>
      <EventDialog />
    </div>
  );
}
