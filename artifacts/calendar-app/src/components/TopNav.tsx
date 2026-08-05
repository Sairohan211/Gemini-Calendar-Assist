import { format } from 'date-fns';
import { ChevronLeft, ChevronRight, Search, Sparkles, CalendarDays } from 'lucide-react';
import { useCalendarContext } from '../context/CalendarContext';
import { Link } from 'wouter';

export default function TopNav() {
  const { currentDate, navigatePrev, navigateNext, navigateToday, view, setView } = useCalendarContext();

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-background shrink-0">
      <div className="flex items-center gap-6 w-1/3">
        <Link href="/" className="flex items-center gap-2 text-primary font-serif font-bold text-xl hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <CalendarDays size={20} strokeWidth={2.5} />
          </div>
          <span>Time</span>
        </Link>
        <div className="flex items-center bg-card shadow-sm border border-border rounded-full p-1">
          <button 
            onClick={navigateToday}
            className="px-4 py-1.5 text-sm font-medium rounded-full hover:bg-secondary transition-colors"
          >
            Today
          </button>
          <div className="flex items-center gap-1 border-l border-border pl-1">
            <button onClick={navigatePrev} className="p-1.5 rounded-full hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
              <ChevronLeft size={18} />
            </button>
            <button onClick={navigateNext} className="p-1.5 rounded-full hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 text-center font-serif text-2xl tracking-tight font-medium text-foreground">
        {format(currentDate, 'MMMM yyyy')}
      </div>

      <div className="flex items-center justify-end w-1/3 gap-4">
        <div className="flex bg-card p-1 rounded-full shadow-sm border border-border">
          {(['month', 'week', 'day'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-1.5 text-sm font-medium rounded-full capitalize transition-all ${
                view === v 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        
        <Link 
          href="/search" 
          className="p-2.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <Search size={20} />
        </Link>
        
        <Link 
          href="/ai" 
          className="p-2.5 rounded-full text-accent hover:text-accent-foreground hover:bg-accent transition-colors bg-accent/10"
        >
          <Sparkles size={20} />
        </Link>
      </div>
    </header>
  );
}
