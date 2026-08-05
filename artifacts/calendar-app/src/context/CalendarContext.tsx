import React, { createContext, useContext, useState } from 'react';
import { addMonths, subMonths, addWeeks, subWeeks, addDays, subDays } from 'date-fns';

export type ViewType = 'month' | 'week' | 'day';

interface CalendarContextType {
  currentDate: Date;
  setCurrentDate: (date: Date) => void;
  view: ViewType;
  setView: (view: ViewType) => void;
  navigateNext: () => void;
  navigatePrev: () => void;
  navigateToday: () => void;
  
  // Dialog states
  isEventDialogOpen: boolean;
  setIsEventDialogOpen: (open: boolean) => void;
  editingEventId: number | null;
  setEditingEventId: (id: number | null) => void;
  createEventInitialData: { start: Date; end: Date; allDay?: boolean } | null;
  setCreateEventInitialData: (data: { start: Date; end: Date; allDay?: boolean } | null) => void;
  
  visibleCalendars: Set<number>;
  toggleCalendar: (id: number) => void;
  
  openCreateEvent: (start: Date, end: Date, allDay?: boolean) => void;
  openEditEvent: (id: number) => void;
}

const CalendarContext = createContext<CalendarContextType | undefined>(undefined);

export function CalendarProvider({ children }: { children: React.ReactNode }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<ViewType>('month');
  
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [createEventInitialData, setCreateEventInitialData] = useState<{ start: Date; end: Date; allDay?: boolean } | null>(null);
  
  const [visibleCalendars, setVisibleCalendars] = useState<Set<number>>(new Set());

  const toggleCalendar = (id: number) => {
    setVisibleCalendars(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const navigateNext = () => {
    if (view === 'month') setCurrentDate(addMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  const navigatePrev = () => {
    if (view === 'month') setCurrentDate(subMonths(currentDate, 1));
    else if (view === 'week') setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 1));
  };

  const navigateToday = () => {
    setCurrentDate(new Date());
  };

  const openCreateEvent = (start: Date, end: Date, allDay = false) => {
    setEditingEventId(null);
    setCreateEventInitialData({ start, end, allDay });
    setIsEventDialogOpen(true);
  };

  const openEditEvent = (id: number) => {
    setCreateEventInitialData(null);
    setEditingEventId(id);
    setIsEventDialogOpen(true);
  };

  return (
    <CalendarContext.Provider
      value={{
        currentDate,
        setCurrentDate,
        view,
        setView,
        navigateNext,
        navigatePrev,
        navigateToday,
        isEventDialogOpen,
        setIsEventDialogOpen,
        editingEventId,
        setEditingEventId,
        createEventInitialData,
        setCreateEventInitialData,
        visibleCalendars,
        toggleCalendar,
        openCreateEvent,
        openEditEvent
      }}
    >
      {children}
    </CalendarContext.Provider>
  );
}

export function useCalendarContext() {
  const ctx = useContext(CalendarContext);
  if (!ctx) throw new Error("useCalendarContext must be used within CalendarProvider");
  return ctx;
}
