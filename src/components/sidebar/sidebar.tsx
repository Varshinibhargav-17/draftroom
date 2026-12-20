import { PanelLeftClose, Plus, Trash2 } from "lucide-react";
import type { Conversation } from "@/lib/agent/history";

type SidebarProps = {
  onClose: () => void;
  onNewChat: () => void;
  conversations: Conversation[];
  currentId: string | null;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  ready: boolean;
};

export function Sidebar({ onClose, onNewChat, conversations, currentId, onOpen, onDelete, ready }: SidebarProps) {
  return (
    <aside id="sidebar" className="flex h-full w-[260px] shrink-0 flex-col border-r border-[#deded7] bg-[#efeee9] px-4 py-5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5" aria-label="Draftroom home">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#243d35] text-[17px] font-semibold text-white">d<span className="text-[#a9bcae]">.</span></span>
          <span className="text-[17px] font-semibold tracking-[-0.05em]">draftroom</span>
        </div>
        <button type="button" onClick={onClose} aria-label="Close sidebar" className="rounded-md p-2 text-[#6c726b] transition hover:bg-[#e2e2db] hover:text-[#243d35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d35]">
          <PanelLeftClose size={19} strokeWidth={1.7} />
        </button>
      </div>

      <button type="button" onClick={onNewChat} className="mt-10 flex w-full items-center gap-3 rounded-lg border border-[#d4d8d0] bg-white px-3.5 py-3 text-left text-[13px] font-medium text-[#263e35] shadow-[0_1px_2px_rgba(30,40,30,0.03)] transition hover:border-[#aab8ac] hover:bg-[#fbfcfa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#243d35]">
        <Plus size={17} strokeWidth={1.8} /> New chat
      </button>

      <div className="mt-10 min-h-0 flex-1 overflow-y-auto px-1">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#858b82]">Your conversations</h2>
        {!ready ? <p className="mt-4 text-[12px] text-[#858b82]">Loading conversations?</p> : conversations.length === 0 ? <p className="mt-4 max-w-[190px] text-[12px] leading-5 text-[#858b82]">Your conversations will appear here.</p> : <ul className="mt-3 space-y-1">{conversations.map((conversation) => <li key={conversation.id} className={`group flex items-center rounded-lg ${currentId === conversation.id ? "bg-white/75" : "hover:bg-white/50"}`}><button type="button" aria-current={currentId === conversation.id ? "page" : undefined} onClick={() => onOpen(conversation.id)} className="min-w-0 flex-1 px-2.5 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#243d35]"><span className="block truncate text-[12px] font-medium text-[#4d5a4f]">{conversation.title}</span><span className="mt-0.5 block text-[10px] text-[#858b82]">{conversation.mode === "mock" ? "Simulated" : "Live"}</span></button><button type="button" aria-label={`Delete conversation: ${conversation.title}`} onClick={() => { if (window.confirm(`Delete ?${conversation.title}? from this browser? This does not delete provider-side resources.`)) onDelete(conversation.id); }} className="mr-1 rounded-md p-2 text-[#858b82] hover:bg-[#e2e2db] hover:text-[#7f4f40] focus-visible:outline-2 focus-visible:outline-[#243d35]"><Trash2 size={15} /></button></li>)}</ul>}
      </div>
      <div className="mt-auto border-t border-[#ddded6] px-1 pt-5">
        <p className="text-[12px] font-medium text-[#515b52]">A little space for big ideas.</p>
        <p className="mt-1 text-[11px] text-[#8a9087]">Made for the work in progress.</p>
      </div>
    </aside>
  );
}
