import { ExternalLink, Eye, Pencil, Trash2, Folder as FolderIcon, Globe } from "lucide-react";

const getDomain = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const IframeCard = ({ item, folder, onOpen, onRead, onEdit, onDelete }) => {
  const domain = getDomain(item.url);
  return (
    <article
      data-testid={`iframe-card-${item.id}`}
      className="group relative flex flex-col bg-card border border-primary/20 hover:border-primary/60 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_8px_24px_hsl(180_100%_50%/0.18)]"
    >
      {/* Decorative corner */}
      <div className="absolute top-0 right-0 h-2 w-2 bg-secondary/60 group-hover:bg-secondary transition-colors" />

      {/* Thumbnail / preview frame */}
      <button
        type="button"
        onClick={onOpen}
        data-testid={`iframe-card-preview-${item.id}`}
        className="relative aspect-video bg-black border-b border-primary/20 overflow-hidden flex items-center justify-center"
      >
        <div className="absolute inset-0 cyber-grid opacity-30" />
        <div className="absolute inset-0 scanlines opacity-50" />
        <div className="relative flex flex-col items-center gap-2 z-10">
          <div className="h-12 w-12 border border-primary/60 flex items-center justify-center bg-primary/10 group-hover:neon-pulse">
            <Globe className="h-5 w-5 text-primary" />
          </div>
          <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-primary/80">
            CLICK_TO_PREVIEW
          </span>
        </div>
        <div className="absolute bottom-2 left-2 right-2 font-mono text-[10px] truncate text-secondary/80 tracking-wider z-10">
          ◢ {domain}
        </div>
      </button>

      {/* Content */}
      <div className="flex flex-col p-4 gap-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-heading font-bold text-base text-foreground leading-tight line-clamp-2 uppercase tracking-tight">
            {item.title}
          </h3>
        </div>

        {item.description && (
          <p className="font-body text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-auto pt-2">
          {folder && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-secondary/50 text-secondary font-mono text-[10px] uppercase tracking-wider bg-secondary/10">
              <FolderIcon className="h-3 w-3" /> {folder.name}
            </span>
          )}
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70 truncate">
            {domain}
          </span>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-stretch border-t border-primary/15">
        <button
          type="button"
          onClick={onRead}
          data-testid={`iframe-card-read-${item.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-primary hover:bg-primary/10 transition-colors"
          title="Ouvrir dans le lecteur"
        >
          <Eye className="h-3.5 w-3.5" /> Lire
        </button>
        <button
          type="button"
          onClick={() => window.open(item.url, "_blank", "noopener,noreferrer")}
          data-testid={`iframe-card-open-${item.id}`}
          className="px-3 py-2.5 border-l border-primary/15 text-muted-foreground hover:text-primary hover:bg-primary/5 transition-colors"
          title="Ouvrir l'URL d'origine"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onEdit}
          data-testid={`iframe-card-edit-${item.id}`}
          className="px-3 py-2.5 border-l border-primary/15 text-muted-foreground hover:text-secondary hover:bg-secondary/5 transition-colors"
          title="Modifier"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          data-testid={`iframe-card-delete-${item.id}`}
          className="px-3 py-2.5 border-l border-primary/15 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
          title="Supprimer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
};

export default IframeCard;
