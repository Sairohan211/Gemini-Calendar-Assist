import { useCalendarContext } from '../context/CalendarContext';
import { useListEvents, useListCalendars } from '@workspace/api-client-react';
import { format, isSameDay } from 'date-fns';
import { useMemo } from 'react';
import { cn, formatTime } from '../lib/utils';

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export default function CalendarDay() {
  const { currentDate, openCreateEvent, openEditEvent, visibleCalendars } = useCalendarContext();
  const { data: calendars = [] } = useListCalendars();

  // Create start and end of day ISO strings safely
  const startOfDay = new Date(currentDate);
  startOfDay.setHours(0,0,0,0);
  const endOfDay = new Date(currentDate);
  endOfDay.setHours(23,59,59,999);

  const { data: events = [] } = useListEvents({
    start: startOfDay.toISOString(),
    end: endOfDay.toISOString(),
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

  const isToday = isSameDay(currentDate, new Date());

  const dayEvents = filteredEvents.filter(e => !e.allDay);
  const allDayEvents = filteredEvents.filter(e => e.allDay);

  return (
    <div className="flex-1 flex flex-col h-full bg-card overflow-hidden">
      {/* Header */}
      <div className="flex border-b border-border bg-muted/20 shrink-0 pr-2">
        <div className="w-16 shrink-0 border-r border-border" />
        <div className="flex-1 flex flex-col p-4">
          <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">{format(currentDate, 'EEEE')}</span>
          <span className={cn(
            "mt-1 text-3xl font-medium",
            isToday ? "text-accent" : "text-foreground"
          )}>
            {format(currentDate, 'MMMM d, yyyy')}
          </span>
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

        {/* Day grid */}
        <div className="flex-1 relative hour-grid bg-card">
          <div 
            className="absolute inset-0"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const y = e.clientY - rect.top;
              const hour = Math.floor(y / 64);
              const start = new Date(currentDate);
              start.setHours(hour, 0, 0, 0);
              const end = new Date(start);
              end.setHours(hour + 1);
              openCreateEvent(start, end);
            }}
          >
            {/* All day section at top (absolute inside relative) */}
            <div className="absolute top-0 left-0 right-0 z-20 px-4 pt-2 flex flex-col gap-2 pointer-events-none">
              {allDayEvents.map(event => (
                <div 
                  key={event.id}
                  onClick={(e) => { e.stopPropagation(); openEditEvent(event.id); }}
                  className="event-chip px-3 py-2 text-sm rounded-lg truncate font-medium text-white shadow-sm pointer-events-auto"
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
                className="event-chip absolute left-4 right-4 rounded-lg px-3 py-2 overflow-hidden shadow-sm border border-black/5 hover:border-black/10 cursor-pointer pointer-events-auto"
                style={{ 
                  ...getPositionStyles(event),
                  backgroundColor: getEventColor(event.calendarId, event.color),
                  color: '#fff'
                }}
              >
                <div className="text-sm font-bold truncate">{event.title}</div>
                <div className="text-xs opacity-90 truncate mt-0.5">{formatTime(event.startTime)} - {formatTime(event.endTime)}</div>
                {event.location && <div className="text-xs opacity-80 truncate mt-1">{event.location}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
