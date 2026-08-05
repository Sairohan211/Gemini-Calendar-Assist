import { useEffect } from 'react';
import { useCalendarContext } from '../context/CalendarContext';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { useListCalendars, useGetUpcomingEvents, useGetTodayEvents, useCreateCalendar, useDeleteCalendar, useUpdateCalendar } from '@workspace/api-client-react';
import { format, isSameDay } from 'date-fns';
import { cn, formatTime } from '../lib/utils';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export default function Sidebar() {
  const queryClient = useQueryClient();
  const { currentDate, setCurrentDate, visibleCalendars, toggleCalendar } = useCalendarContext();
  const { data: calendars = [] } = useListCalendars();
  const { data: upcomingEvents = [] } = useGetUpcomingEvents();
  const { data: todayEvents = [] } = useGetTodayEvents();
  
  const createCalendar = useCreateCalendar();
  const deleteCalendar = useDeleteCalendar();
  const updateCalendar = useUpdateCalendar();
  const [isCreatingCal, setIsCreatingCal] = useState(false);
  const [newCalName, setNewCalName] = useState('');

  // Initialize all calendars as visible when loaded
  useEffect(() => {
    if (calendars.length > 0 && visibleCalendars.size === 0) {
      calendars.forEach(c => toggleCalendar(c.id));
    }
  }, [calendars.length]); // only run when calendars change and size is 0

  const handleCreateCalendar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCalName.trim()) return;
    
    // Generate a random pleasant color
    const colors = ['#f43f5e', '#ec4899', '#d946ef', '#8b5cf6', '#a855f7', '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6', '#10b981', '#22c55e', '#f59e0b', '#f97316', '#ef4444'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    createCalendar.mutate({ data: { name: newCalName, color: randomColor } }, {
      onSuccess: (newCal) => {
        setNewCalName('');
        setIsCreatingCal(false);
        queryClient.invalidateQueries({ queryKey: ["/api/calendars"] });
        toggleCalendar(newCal.id);
      }
    });
  };

  return (
    <aside className="w-72 flex flex-col h-full overflow-y-auto px-6 pb-6 gap-8 hide-scrollbar shrink-0">
      <div className="pt-2">
        <style>{`
          .rdp-root { --rdp-accent-color: hsl(var(--primary)); --rdp-background-color: hsl(var(--primary)); }
          .rdp-day_selected { font-weight: bold; }
          .rdp-months { justify-content: center; }
        `}</style>
        <DayPicker 
          mode="single" 
          selected={currentDate} 
          onSelect={(date) => date && setCurrentDate(date)} 
          month={currentDate}
          onMonthChange={setCurrentDate}
          className="bg-card shadow-sm border border-border rounded-xl p-3"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground font-serif">Calendars</h3>
          <button 
            onClick={() => setIsCreatingCal(!isCreatingCal)}
            className="p-1 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <Plus size={14} />
          </button>
        </div>
        <div className="space-y-1">
          {calendars.map(calendar => (
            <div key={calendar.id} className="flex items-center group w-full p-1.5 rounded-lg hover:bg-secondary/50 transition-colors">
              <button
                onClick={() => toggleCalendar(calendar.id)}
                onDoubleClick={() => {
                  const newName = prompt('Rename calendar:', calendar.name);
                  if (newName && newName !== calendar.name) {
                    updateCalendar.mutate({ id: calendar.id, data: { name: newName } }, {
                      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/calendars"] })
                    });
                  }
                }}
                className="flex items-center gap-3 flex-1 min-w-0 text-sm font-medium"
              >
                <div 
                  className={cn(
                    "w-4 h-4 rounded-[4px] flex items-center justify-center transition-colors shrink-0",
                    visibleCalendars.has(calendar.id) ? "" : "border-2"
                  )}
                  style={{
                    backgroundColor: visibleCalendars.has(calendar.id) ? calendar.color : 'transparent',
                    borderColor: calendar.color
                  }}
                >
                  {visibleCalendars.has(calendar.id) && <Check size={10} className="text-white" strokeWidth={3} />}
                </div>
                <span className="truncate">{calendar.name}</span>
              </button>
              
              {!calendar.isDefault && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if(confirm('Delete this calendar and all its events?')) {
                      deleteCalendar.mutate({ id: calendar.id }, {
                        onSuccess: () => {
                          queryClient.invalidateQueries({ queryKey: ["/api/calendars"] });
                          queryClient.invalidateQueries({ queryKey: ["/api/events"] });
                        }
                      });
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all shrink-0"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
          
          {isCreatingCal && (
            <form onSubmit={handleCreateCalendar} className="pt-2 px-1">
              <input
                autoFocus
                type="text"
                placeholder="Calendar name..."
                value={newCalName}
                onChange={e => setNewCalName(e.target.value)}
                onBlur={() => { if (!newCalName) setIsCreatingCal(false); }}
                className="w-full text-sm py-1.5 px-2 rounded-md bg-secondary border border-border focus:outline-none focus:ring-1 ring-primary/30"
              />
            </form>
          )}
        </div>
      </div>

      {todayEvents.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground font-serif">Today</h3>
          <div className="space-y-2">
            {todayEvents.slice(0, 3).map(event => (
              <div key={event.id} className="text-sm border-l-2 pl-3 py-1 bg-card rounded-r-lg" style={{ borderLeftColor: event.color || 'var(--primary)' }}>
                <div className="font-medium truncate">{event.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {event.allDay ? 'All Day' : `${formatTime(event.startTime)} - ${formatTime(event.endTime)}`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {upcomingEvents.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground font-serif">Upcoming</h3>
          <div className="space-y-3">
            {upcomingEvents.filter(e => !isSameDay(new Date(e.startTime), new Date())).slice(0, 4).map(event => (
              <div key={event.id} className="text-sm bg-card shadow-sm border border-border p-3 rounded-xl flex gap-3">
                <div className="flex flex-col items-center justify-center shrink-0 w-10 h-10 bg-secondary rounded-lg">
                  <span className="text-xs font-bold text-muted-foreground">{format(new Date(event.startTime), 'MMM')}</span>
                  <span className="text-sm font-bold text-foreground">{format(new Date(event.startTime), 'd')}</span>
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="font-medium truncate">{event.title}</div>
                  {!event.allDay && <div className="text-xs text-muted-foreground truncate">{formatTime(event.startTime)}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
