import { useState } from "react";
import { Frame, FolderPlus, Folder as FolderIcon, Inbox, Layers, Trash2, Check, X } from "lucide-react";

const Sidebar = ({ folders, counts, selected, onSelect, onCreateFolder, onDeleteFolder }) => {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const submit = (e) => {
    e?.preventDefault?.();
    const v = name.trim();
    if (!v) return;
    onCreateFolder(v);
    setName("");
    setCreating(false);
  };

  return (
    <aside
      className="w-72 border-r border-primary/20 bg-card/50 backdrop-blur-sm flex flex-col h-full relative"
      data-testid="sidebar"
    >
      {/* Brand */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-primary/20">
        <div className="h-8 w-8 border border-primary/60 flex items-center justify-center clip-cyber-sm bg-primary/10">
          <Frame className="h-4 w-4 text-primary" strokeWidth={2.5} />
        </div>
        <div>
          <div className="font-heading font-bold text-sm uppercase tracking-tight text-foreground leading-none">
            Iframe Vault
          </div>
          <div className="font-mono text-[9px] tracking-[0.3em] uppercase text-primary/60 mt-1">
            v1.0 // PRIVATE
          </div>
        </div>
      </div>

      {/* Quick views */}
      <div className="px-3 pt-4">
        <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-muted-foreground px-2 mb-2">
          // VIEWS
        </div>
        <SidebarItem
          icon={Layers}
          label="Tous"
          count={counts.all || 0}
          active={selected === "all"}
          onClick={() => onSelect("all")}
          testId="folder-item-all"
        />
        <SidebarItem
          icon={Inbox}
          label="Sans dossier"
          count={counts.none || 0}
          active={selected === "none"}
          onClick={() => onSelect("none")}
          testId="folder-item-none"
        />
      </div>

      {/* Folders */}
      <div className="px-3 pt-5 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-muted-foreground">
            // DOSSIERS
          </span>
          <button
            type="button"
            onClick={() => setCreating(true)}
            data-testid="add-folder-button"
            className="text-primary/70 hover:text-primary transition-colors"
            title="Nouveau dossier"
          >
            <FolderPlus className="h-4 w-4" />
          </button>
        </div>

        {creating && (
          <form onSubmit={submit} className="px-1 mb-2 flex items-center gap-1">
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="NOM_DU_DOSSIER"
              data-testid="new-folder-input"
              className="flex-1 bg-background border border-primary/40 px-2 py-1.5 font-mono text-xs uppercase tracking-wider text-primary placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
            <button type="submit" data-testid="confirm-folder-button" className="text-primary p-1.5 border border-primary/40 hover:bg-primary/10">
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => { setCreating(false); setName(""); }}
              className="text-destructive p-1.5 border border-destructive/40 hover:bg-destructive/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        {folders.length === 0 && !creating && (
          <div className="px-2 py-4 font-mono text-[10px] tracking-wider text-muted-foreground/60">
            [ NO_FOLDERS_YET ]
          </div>
        )}

        {folders.map((f) => (
          <SidebarItem
            key={f.id}
            icon={FolderIcon}
            label={f.name}
            count={counts[f.id] || 0}
            active={selected === f.id}
            onClick={() => onSelect(f.id)}
            onDelete={() => onDeleteFolder(f.id)}
            testId={`folder-item-${f.id}`}
          />
        ))}
      </div>

      {/* Footer ticker */}
      <div className="border-t border-primary/20 px-5 py-3 font-mono text-[9px] tracking-[0.3em] uppercase text-muted-foreground/70">
        ◢ STATUS: ENCRYPTED ◣
      </div>
    </aside>
  );
};

const SidebarItem = ({ icon: Icon, label, count, active, onClick, onDelete, testId }) => (
  <div className="group relative">
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`w-full flex items-center gap-2.5 px-3 py-2 transition-all duration-150 border-l-2 ${
        active
          ? "border-l-primary bg-primary/10 text-primary shadow-[inset_0_0_12px_hsl(180_100%_50%/0.15)]"
          : "border-l-transparent text-muted-foreground hover:text-primary hover:bg-primary/5 hover:border-l-primary/40"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1 text-left font-body text-sm truncate">{label}</span>
      <span
        className={`font-mono text-[10px] tracking-wider ${
          active ? "text-primary" : "text-muted-foreground/70"
        }`}
      >
        {String(count).padStart(2, "0")}
      </span>
    </button>
    {onDelete && (
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        data-testid={`${testId}-delete`}
        className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-destructive p-1 hover:bg-destructive/10 transition-opacity"
        title="Supprimer le dossier"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

export default Sidebar;
