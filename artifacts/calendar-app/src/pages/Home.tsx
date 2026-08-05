import { useCalendarContext } from '../context/CalendarContext';
import CalendarMonth from '../components/CalendarMonth';
import CalendarWeek from '../components/CalendarWeek';
import CalendarDay from '../components/CalendarDay';

export default function Home() {
  const { view } = useCalendarContext();

  return (
    <div className="flex-1 w-full h-full overflow-hidden flex flex-col relative">
      {view === 'month' && <CalendarMonth />}
      {view === 'week' && <CalendarWeek />}
      {view === 'day' && <CalendarDay />}
    </div>
  );
}
