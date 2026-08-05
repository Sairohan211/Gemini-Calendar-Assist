import { useCalendarContext } from '../context/CalendarContext';
import { useListEvents, useListCalendars } from '@workspace/api-client-react';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, format, parseISO } from 'date-fns';
import { cn } from '../lib/utils';
import { useMemo } from 'react';

export default function CalendarMonth() {
  const { currentDate, openCreateEvent, openEditEvent, visibleCalendars } = useCalendarContext();
  const { data: calendars = [] } = useListCalendars();
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  
  const { data: events = [] } = useListEvents({
    start: startDate.toISOString(),
    end: endDate.toISOString(),
  });
  
  const filteredEvents = useMemo(() => {
    return events.filter(e => visibleCalendars.has(e.calendarId));
  }, [events, visibleCalendars]);

  const getEventsForDay = (date: Date) => {
    return filteredEvents.filter(e => {
      const eStart = new Date(e.startTime);
      const eEnd = new Date(e.endTime);
      // For all day events or multi-day events, check if date falls between start/end (start of day basis)
      const d = new Date(date); d.setHours(0,0,0,0);
      const s = new Date(eStart); s.setHours(0,0,0,0);
      const ed = new Date(eEnd); ed.setHours(0,0,0,0);
      return d >= s && d <= ed;
    }).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  };

  const getEventColor = (calendarId: number, eventColor?: string | null) => {
    if (eventColor) return eventColor;
    return calendars.find(c => c.id === calendarId)?.color || 'var(--primary)';
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-card">
      <div className="grid grid-cols-7 border-b border-border bg-muted/20 shrink-0">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="py-2 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {day}
          </div>
        ))}
      </div>
      
      <div className="flex-1 grid grid-cols-7 grid-rows-5 overflow-y-auto">
        {days.map((day, i) => {
          const dayEvents = getEventsForDay(day);
          const isToday = isSameDay(day, new Date());
          const isCurrentMonth = isSameMonth(day, currentDate);
          
          return (
            <div 
              key={day.toISOString()} 
              className={cn(
                "border-b border-r border-border p-1.5 flex flex-col gap-1 min-h-[100px] group transition-colors hover:bg-secondary/20 cursor-pointer",
                !isCurrentMonth && "bg-muted/10 opacity-60"
              )}
              onClick={() => {
                const now = new Date();
                const start = new Date(day);
                start.setHours(now.getHours() + 1, 0, 0, 0);
                const end = new Date(start);
                end.setHours(start.getHours() + 1);
                openCreateEvent(start, end);
              }}
            >
              <div className="flex items-center justify-center pt-1">
                <span className={cn(
                  "w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium",
                  isToday ? "bg-accent text-accent-foreground shadow-sm" : "text-foreground",
                  !isCurrentMonth && !isToday && "text-muted-foreground"
                )}>
                  {format(day, 'd')}
                </span>
              </div>
              
              <div className="flex flex-col gap-1 mt-1 flex-1 overflow-y-auto hide-scrollbar">
                {dayEvents.map(event => (
                  <div
                    key={event.id}
                    onClick={(e) => { e.stopPropagation(); openEditEvent(event.id); }}
                    className="event-chip px-2 py-1 text-xs rounded truncate font-medium cursor-pointer shadow-sm border border-transparent hover:border-border/30"
                    style={{ 
                      backgroundColor: event.allDay ? getEventColor(event.calendarId, event.color) : 'transparent',
                      color: event.allDay ? '#fff' : 'inherit',
                    }}
                  >
                    {!event.allDay && (
                      <span 
                        className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" 
                        style={{ backgroundColor: getEventColor(event.calendarId, event.color) }}
                      />
                    )}
                    {event.title}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
