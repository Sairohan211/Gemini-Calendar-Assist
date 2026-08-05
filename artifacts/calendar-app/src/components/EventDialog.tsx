import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCalendarContext } from "../context/CalendarContext";
import { useCreateEvent, useGetEvent, useUpdateEvent, useDeleteEvent, useListCalendars, getListEventsQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

const eventSchema = z.object({
  title: z.string().min(1, "Title is required"),
  calendarId: z.coerce.number().min(1, "Calendar is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  allDay: z.boolean().default(false),
  description: z.string().optional(),
  location: z.string().optional(),
  color: z.string().optional(),
});

type EventFormValues = z.infer<typeof eventSchema>;

export default function EventDialog() {
  const { 
    isEventDialogOpen, 
    setIsEventDialogOpen, 
    editingEventId, 
    createEventInitialData 
  } = useCalendarContext();
  
  const queryClient = useQueryClient();
  const { data: calendars = [] } = useListCalendars();
  const { data: eventData } = useGetEvent(editingEventId as number, { query: { enabled: !!editingEventId } });
  
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: "",
      calendarId: undefined,
      startTime: "",
      endTime: "",
      allDay: false,
      description: "",
      location: "",
      color: "",
    }
  });

  const initializedRef = useRef<number | string | null>(null);

  useEffect(() => {
    if (!isEventDialogOpen) {
      initializedRef.current = null;
      form.reset();
      return;
    }

    if (editingEventId && eventData && initializedRef.current !== `edit-${editingEventId}`) {
      initializedRef.current = `edit-${editingEventId}`;
      form.reset({
        title: eventData.title,
        calendarId: eventData.calendarId,
        startTime: format(new Date(eventData.startTime), "yyyy-MM-dd'T'HH:mm"),
        endTime: format(new Date(eventData.endTime), "yyyy-MM-dd'T'HH:mm"),
        allDay: eventData.allDay,
        description: eventData.description || "",
        location: eventData.location || "",
        color: eventData.color || "",
      });
    } else if (!editingEventId && createEventInitialData && initializedRef.current !== `create-${createEventInitialData.start.getTime()}`) {
      initializedRef.current = `create-${createEventInitialData.start.getTime()}`;
      
      const defaultCal = calendars.find(c => c.isDefault) || calendars[0];
      
      form.reset({
        title: "",
        calendarId: defaultCal?.id,
        startTime: format(createEventInitialData.start, "yyyy-MM-dd'T'HH:mm"),
        endTime: format(createEventInitialData.end, "yyyy-MM-dd'T'HH:mm"),
        allDay: createEventInitialData.allDay || false,
        description: "",
        location: "",
        color: "",
      });
    }
  }, [isEventDialogOpen, editingEventId, eventData, createEventInitialData, form, calendars]);

  const invalidateQueries = () => {
    // Basic invalidation. In a real app we'd target specific ranges.
    queryClient.invalidateQueries({ queryKey: getListEventsQueryKey() });
    queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
    queryClient.invalidateQueries({ queryKey: ["/api/events/today"] });
  };

  const onSubmit = (data: EventFormValues) => {
    // Fix dates based on allDay
    let start = new Date(data.startTime);
    let end = new Date(data.endTime);
    
    if (data.allDay) {
      // Ensure time part doesn't shift days across TZ bounds, or force them to start/end of day UTC?
      // Since it's ISO string, the API might expect valid dates anyway.
      start.setHours(0,0,0,0);
      end.setHours(23,59,59,999);
    }
    
    const payload = {
      ...data,
      startTime: start.toISOString(),
      endTime: end.toISOString()
    };

    if (editingEventId) {
      updateEvent.mutate(
        { id: editingEventId, data: payload },
        {
          onSuccess: () => {
            invalidateQueries();
            setIsEventDialogOpen(false);
          }
        }
      );
    } else {
      createEvent.mutate(
        { data: payload },
        {
          onSuccess: () => {
            invalidateQueries();
            setIsEventDialogOpen(false);
          }
        }
      );
    }
  };

  const handleDelete = () => {
    if (!editingEventId) return;
    deleteEvent.mutate({ id: editingEventId }, {
      onSuccess: () => {
        invalidateQueries();
        setIsEventDialogOpen(false);
      }
    });
  };

  return (
    <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
      <DialogContent className="sm:max-w-[500px] border-none shadow-xl bg-card rounded-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 bg-muted/30 border-b border-border">
          <DialogTitle className="font-serif text-xl text-foreground font-medium">
            {editingEventId ? "Edit Event" : "New Event"}
          </DialogTitle>
          <DialogDescription className="hidden" />
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 px-6 py-5">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Event title..." className="text-xl font-medium border-0 px-0 shadow-none focus-visible:ring-0 rounded-none border-b focus-visible:border-primary pb-2" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start</FormLabel>
                    <FormControl>
                      <Input type={form.watch("allDay") ? "date" : "datetime-local"} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End</FormLabel>
                    <FormControl>
                      <Input type={form.watch("allDay") ? "date" : "datetime-local"} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="allDay"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-3 bg-secondary/30 rounded-lg border border-border/50">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="text-sm font-medium">All day event</FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="calendarId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Calendar</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value?.toString()}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select calendar" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {calendars.map(cal => (
                        <SelectItem key={cal.id} value={cal.id.toString()}>
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cal.color }} />
                            {cal.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="Add location" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color (optional)</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Input type="color" className="w-12 h-10 p-1 cursor-pointer" {...field} value={field.value || "#000000"} />
                        <span className="text-sm text-muted-foreground">Override calendar color</span>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Add description or notes..." 
                      className="resize-none h-20"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4 border-t border-border mt-6 flex justify-between sm:justify-between items-center w-full">
              {editingEventId ? (
                <Button type="button" variant="outline" className="text-destructive hover:bg-destructive/10 border-transparent shadow-none" onClick={handleDelete}>
                  <Trash2 size={16} className="mr-2" />
                  Delete
                </Button>
              ) : (
                <div /> // placeholder for flex space-between
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setIsEventDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createEvent.isPending || updateEvent.isPending}>
                  {editingEventId ? "Save Changes" : "Create Event"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
