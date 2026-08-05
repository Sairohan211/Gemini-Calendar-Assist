import { useCalendarContext } from '../context/CalendarContext';
import { useListEvents, useListCalendars } from '@workspace/api-client-react';
import { startOfWeek, endOfWeek, eachDayOfInterval, format, isSameDay } from 'date-fns';
import { useMemo } from 'react';
import { cn, formatTime } from '../lib/utils';

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function CalendarWeek() {
  const { currentDate, openCreateEvent, openEditEvent, visibleCalendars } = useCalendarContext();
  const { data: calendars = [] } = useListCalendars();

  const startDate = startOfWeek(currentDate);
  const endDate = endOfWeek(currentDate);
  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const { data: events = [] } = useListEvents({
    start: startDate.toISOString(),
    end: endDate.toISOString(),
  });

  const filteredEvents = useMemo(() => {
    return events.filter(e => visibleCalendars.has(e.calendarId));
  }, [events, visibleCalendars]);

  const getEventColor = (calendarId: number, eventColor?: string | null) => {
    if (eventColor) return eventColor;
    return calendars.find(c => c.id === calendarId)?.color || 'var(--primary)';
  };

  const getPositionStyles = (event: typeof events[0]) => {
    const s = new Date(event.startTime);
    const e = new Date(event.endTime);
    const startHour = s.getHours() + s.getMinutes() / 60;
    const endHour = e.getHours() + e.getMinutes() / 60;
    const top = `${startHour * 64}px`; // 4rem per hour
    const height = `${Math.max((endHour - startHour) * 64, 20)}px`;
    return { top, height };
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-card overflow-hidden">
      {/* Header */}
      <div className="flex border-b border-border bg-muted/20 shrink-0 pr-2">
        <div className="w-16 shrink-0 border-r border-border" />
        <div className="flex-1 grid grid-cols-7">
          {days.map((day) => {
            const isToday = isSameDay(day, new Date());
            return (
              <div key={day.toISOString()} className="py-3 text-center border-r border-border flex flex-col items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{format(day, 'EEE')}</span>
                <span className={cn(
                  "mt-1 w-8 h-8 flex items-center justify-center rounded-full text-lg font-medium",
                  isToday ? "bg-accent text-accent-foreground shadow-sm" : "text-foreground"
                )}>
                  {format(day, 'd')}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto relative flex">
        {/* Time labels */}
        <div className="w-16 shrink-0 border-r border-border relative bg-card z-10">
          {HOURS.map((hour) => (
            <div key={hour} className="h-16 relative">
              <span className="absolute -top-3 right-2 text-xs text-muted-foreground font-medium">
                {hour === 0 ? '' : format(new Date().setHours(hour, 0), 'h a')}
              </span>
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="flex-1 grid grid-cols-7 relative hour-grid bg-card">
          {days.map((day) => {
            const dayEvents = filteredEvents.filter(e => {
              const d = new Date(day); d.setHours(0,0,0,0);
              const s = new Date(e.startTime); s.setHours(0,0,0,0);
              return isSameDay(d, s) && !e.allDay;
            });
            const allDayEvents = filteredEvents.filter(e => {
              const d = new Date(day); d.setHours(0,0,0,0);
              const s = new Date(e.startTime); s.setHours(0,0,0,0);
              const ed = new Date(e.endTime); ed.setHours(0,0,0,0);
              return e.allDay && d >= s && d <= ed;
            });

            return (
              <div 
                key={day.toISOString()} 
                className="border-r border-border relative h-[1536px]"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const y = e.clientY - rect.top;
                  const hour = Math.floor(y / 64);
                  const start = new Date(day);
                  start.setHours(hour, 0, 0, 0);
                  const end = new Date(start);
                  end.setHours(hour + 1);
                  openCreateEvent(start, end);
                }}
              >
                {/* All day section at top (absolute inside relative, sticky to top) */}
                <div className="absolute top-0 left-0 right-0 z-20 px-1 pt-1 flex flex-col gap-1 pointer-events-none">
                  {allDayEvents.map(event => (
                    <div 
                      key={event.id}
                      onClick={(e) => { e.stopPropagation(); openEditEvent(event.id); }}
                      className="event-chip px-2 py-1 text-xs rounded truncate font-medium text-white shadow-sm pointer-events-auto"
                      style={{ backgroundColor: getEventColor(event.calendarId, event.color) }}
                    >
                      {event.title}
                    </div>
                  ))}
                </div>

                {/* Timed events */}
                {dayEvents.map(event => (
                  <div
                    key={event.id}
                    onClick={(e) => { e.stopPropagation(); openEditEvent(event.id); }}
                    className="event-chip absolute left-1 right-1 rounded-md px-2 py-1.5 overflow-hidden shadow-sm border border-black/5 hover:border-black/10 cursor-pointer pointer-events-auto"
                    style={{ 
                      ...getPositionStyles(event),
                      backgroundColor: getEventColor(event.calendarId, event.color),
                      color: '#fff'
                    }}
                  >
                    <div className="text-xs font-bold truncate">{event.title}</div>
                    <div className="text-[10px] opacity-90 truncate">{formatTime(event.startTime)} - {formatTime(event.endTime)}</div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
