import { useState } from 'react';
import { useSearchEvents } from '@workspace/api-client-react';
import { Search as SearchIcon, Calendar, Clock, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { formatTime } from '../lib/utils';
import { useCalendarContext } from '../context/CalendarContext';

export default function Search() {
  const [query, setQuery] = useState('');
  const { data: results = [], isLoading } = useSearchEvents({ q: query }, { query: { enabled: query.length > 1 } });
  const { openEditEvent } = useCalendarContext();

  return (
    <div className="flex flex-col h-full bg-background p-8 max-w-5xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-foreground mb-6">Search Events</h1>
        <div className="relative">
          <SearchIcon size={24} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by title or description..."
            className="w-full text-lg pl-12 pr-4 py-4 rounded-2xl bg-card border border-border shadow-sm focus:outline-none focus:ring-2 ring-primary/20 transition-all placeholder:text-muted-foreground"
            autoFocus
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-8">
        {query.length <= 1 ? (
          <div className="text-center text-muted-foreground py-20">
            <SearchIcon size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-lg">Type at least 2 characters to search</p>
          </div>
        ) : isLoading ? (
          <div className="text-center text-muted-foreground py-20">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4" />
            <p>Searching...</p>
          </div>
        ) : results.length === 0 ? (
          <div className="text-center text-muted-foreground py-20">
            <p className="text-lg">No events found matching "{query}"</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {results.map(event => {
              const start = new Date(event.startTime);
              const end = new Date(event.endTime);
              return (
                <div 
                  key={event.id}
                  onClick={() => openEditEvent(event.id)}
                  className="bg-card border border-border shadow-sm rounded-2xl p-5 hover:border-primary/30 transition-colors cursor-pointer group flex items-start gap-5"
                >
                  <div className="w-16 h-16 rounded-xl flex flex-col items-center justify-center bg-secondary shrink-0 group-hover:bg-primary/10 transition-colors">
                    <span className="text-xs font-bold text-primary">{format(start, 'MMM')}</span>
                    <span className="text-xl font-bold text-foreground">{format(start, 'd')}</span>
                  </div>
                  
                  <div className="flex-1 min-w-0 pt-0.5">
                    <h3 className="text-lg font-bold text-foreground mb-1 truncate">{event.title}</h3>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-primary/70" />
                        <span>{format(start, 'EEEE, yyyy')}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} className="text-primary/70" />
                        <span>
                          {event.allDay ? 'All day' : `${formatTime(event.startTime)} - ${formatTime(event.endTime)}`}
                        </span>
                      </div>
                      {event.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin size={14} className="text-primary/70" />
                          <span className="truncate max-w-[200px]">{event.location}</span>
                        </div>
                      )}
                    </div>
                    {event.description && (
                      <p className="mt-3 text-sm text-muted-foreground/80 line-clamp-2 leading-relaxed">
                        {event.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
