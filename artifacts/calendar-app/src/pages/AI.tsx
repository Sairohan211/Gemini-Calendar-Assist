import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { 
  useListGeminiConversations, 
  useCreateGeminiConversation, 
  useGetGeminiConversation, 
  useDeleteGeminiConversation,
  getGetGeminiConversationQueryKey
} from '@workspace/api-client-react';
import { format } from 'date-fns';
import { MessageSquare, Plus, Trash2, Send, Bot, User, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { useQueryClient } from '@tanstack/react-query';

export default function AI() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedContent, setStreamedContent] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations = [], isLoading: isLoadingConvos } = useListGeminiConversations();
  const createConvo = useCreateGeminiConversation();
  const deleteConvo = useDeleteGeminiConversation();

  const { data: currentConvo, isLoading: isLoadingMessages } = useGetGeminiConversation(
    activeId as number, 
    { query: { enabled: !!activeId } }
  );

  useEffect(() => {
    if (conversations.length > 0 && !activeId) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentConvo?.messages, streamedContent]);

  const handleCreate = () => {
    createConvo.mutate({ data: { title: "New Conversation" } }, {
      onSuccess: (newConvo) => {
        queryClient.invalidateQueries({ queryKey: ["/api/gemini/conversations"] });
        setActiveId(newConvo.id);
      }
    });
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    deleteConvo.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/gemini/conversations"] });
        if (activeId === id) setActiveId(null);
      }
    });
  };

  const handleSend = async () => {
    if (!input.trim() || !activeId || isStreaming) return;

    const userMessage = input;
    setInput('');
    setIsStreaming(true);
    setStreamedContent('');

    // Optimistically add user message to cache? We can just invalidate after, 
    // but right now it will only show up after stream finishes unless we patch cache.
    // Let's patch cache.
    queryClient.setQueryData(getGetGeminiConversationQueryKey(activeId), (old: any) => {
      if (!old) return old;
      return {
        ...old,
        messages: [
          ...old.messages,
          { id: Date.now(), role: 'user', content: userMessage, createdAt: new Date().toISOString() }
        ]
      };
    });

    try {
      const BASE = (import.meta.env.BASE_URL || '').replace(/\/$/, '');
      const resp = await fetch(`${BASE}/api/gemini/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: userMessage }),
      });

      if (!resp.ok) throw new Error("Failed to send message");
      
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let fullResponse = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        if (readerDone) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6));
            if (data.done) {
              done = true;
            } else if (data.content) {
              fullResponse += data.content;
              setStreamedContent(fullResponse);
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsStreaming(false);
      setStreamedContent('');
      queryClient.invalidateQueries({ queryKey: getGetGeminiConversationQueryKey(activeId) });
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex w-full h-full bg-background rounded-tl-2xl border-t border-l border-border shadow-sm overflow-hidden">
      {/* Sidebar */}
      <div className="w-80 border-r border-border bg-card flex flex-col shrink-0">
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
          <h2 className="font-serif font-bold text-lg text-foreground flex items-center gap-2">
            <Sparkles size={18} className="text-accent" />
            AI Assistant
          </h2>
          <button 
            onClick={handleCreate}
            className="p-1.5 rounded-md hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
          >
            <Plus size={20} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {isLoadingConvos ? (
            <div className="text-center text-sm text-muted-foreground p-4">Loading...</div>
          ) : conversations.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground p-4">No conversations</div>
          ) : (
            conversations.map(convo => (
              <div 
                key={convo.id}
                onClick={() => setActiveId(convo.id)}
                className={cn(
                  "flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors group",
                  activeId === convo.id 
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-sm" 
                    : "hover:bg-secondary text-foreground border border-transparent"
                )}
              >
                <div className="flex items-center gap-3 truncate">
                  <MessageSquare size={16} className={activeId === convo.id ? "text-primary" : "text-muted-foreground"} />
                  <span className="text-sm font-medium truncate">{convo.title}</span>
                </div>
                <button
                  onClick={(e) => handleDelete(e, convo.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 text-destructive transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-background/50">
        {activeId ? (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {currentConvo?.messages.map((msg) => (
                <div key={msg.id} className={cn("flex w-full", msg.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={cn(
                    "max-w-[80%] rounded-2xl px-5 py-4 flex gap-4 text-[15px] leading-relaxed",
                    msg.role === 'user' 
                      ? "bg-primary text-primary-foreground rounded-tr-sm shadow-sm" 
                      : "bg-card border border-border rounded-tl-sm shadow-sm"
                  )}>
                    {msg.role !== 'user' && <div className="mt-1"><Bot size={20} className="text-accent" /></div>}
                    <div className="whitespace-pre-wrap flex-1">{msg.content}</div>
                    {msg.role === 'user' && <div className="mt-1"><User size={20} className="opacity-80" /></div>}
                  </div>
                </div>
              ))}
              
              {isStreaming && streamedContent && (
                <div className="flex w-full justify-start">
                  <div className="max-w-[80%] rounded-2xl px-5 py-4 flex gap-4 text-[15px] leading-relaxed bg-card border border-border rounded-tl-sm shadow-sm">
                    <div className="mt-1"><Bot size={20} className="text-accent" /></div>
                    <div className="whitespace-pre-wrap flex-1">{streamedContent}</div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 bg-card border-t border-border mt-auto">
              <div className="max-w-4xl mx-auto relative flex items-end shadow-sm border border-border rounded-2xl bg-background overflow-hidden focus-within:ring-2 ring-primary/20 transition-all">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Ask the AI to schedule a meeting, summarize your week..."
                  className="w-full max-h-48 min-h-[60px] resize-none bg-transparent border-0 py-4 pl-4 pr-14 focus:ring-0 text-[15px]"
                  rows={1}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isStreaming}
                  className="absolute right-2 bottom-2 p-2.5 rounded-xl bg-primary text-primary-foreground disabled:opacity-50 transition-colors hover:bg-primary/90"
                >
                  <Send size={18} />
                </button>
              </div>
              <div className="text-center mt-2 text-xs text-muted-foreground">
                AI can help you manage your calendar and find optimal times.
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
            <Sparkles size={48} className="mb-4 text-muted/50" />
            <p>Select or create a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}
