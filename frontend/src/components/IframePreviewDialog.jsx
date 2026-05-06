import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Eye, ExternalLink, X } from "lucide-react";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";

const getDomain = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};

const IframePreviewDialog = ({ item, onClose, onOpenReader }) => {
  const open = Boolean(item);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        data-testid="iframe-preview-dialog"
        className="max-w-5xl w-[92vw] h-[82vh] bg-card border-primary/40 p-0 sm:rounded-none flex flex-col gap-0"
        style={{ boxShadow: "0 0 50px hsl(180 100% 50% / 0.25)" }}
      >
        {item && (
          <>
            <VisuallyHidden.Root>
              <DialogTitle>{item.title}</DialogTitle>
              <DialogDescription>Prévisualisation de l'iframe {item.url}</DialogDescription>
            </VisuallyHidden.Root>
            <div className="flex items-center gap-4 px-5 h-14 border-b border-primary/30 bg-background/60">
              <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-secondary">// PREVIEW</div>
              <div className="font-heading font-bold text-sm uppercase tracking-tight text-foreground truncate flex-1">
                {item.title}
              </div>
              <div className="hidden md:flex items-center gap-2 bg-black border border-primary/30 px-3 py-1 font-mono text-[11px] text-primary truncate max-w-[32ch]">
                <span className="text-primary/60">▸</span> {getDomain(item.url)}
              </div>
              <button
                type="button"
                onClick={() => onOpenReader(item)}
                data-testid="preview-open-reader-button"
                className="btn-ghost-cyber inline-flex items-center gap-1.5"
              >
                <Eye className="h-3.5 w-3.5" /> Lecteur
              </button>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="preview-open-external-button"
                className="btn-ghost-cyber inline-flex items-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="flex-1 bg-black relative">
              <iframe
                src={item.url}
                title={item.title}
                data-testid="preview-iframe"
                className="w-full h-full border-0"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-popups-to-escape-sandbox"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default IframePreviewDialog;
