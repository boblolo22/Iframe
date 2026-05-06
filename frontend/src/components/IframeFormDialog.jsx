import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { X, Save } from "lucide-react";

const empty = { title: "", url: "", description: "", folder_id: "" };

const IframeFormDialog = ({ open, onOpenChange, folders, initial, onSubmit }) => {
  const [data, setData] = useState(empty);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setData(
        initial
          ? {
              title: initial.title || "",
              url: initial.url || "",
              description: initial.description || "",
              folder_id: initial.folder_id || "",
            }
          : empty
      );
      setErrors({});
    }
  }, [open, initial]);

  const validate = () => {
    const e = {};
    if (!data.title.trim()) e.title = "Titre requis";
    if (!data.url.trim()) e.url = "URL requise";
    else {
      try {
        const u = new URL(data.url.trim());
        if (!["http:", "https:"].includes(u.protocol)) e.url = "URL http(s) uniquement";
      } catch {
        e.url = "URL invalide";
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: data.title.trim(),
      url: data.url.trim(),
      description: data.description.trim(),
      folder_id: data.folder_id || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="iframe-form-dialog"
        className="max-w-xl bg-card border-primary/40 p-0 sm:rounded-none clip-cyber"
        style={{ boxShadow: "0 0 40px hsl(180 100% 50% / 0.25)" }}
      >
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-primary/20">
          <div className="font-mono text-[10px] tracking-[0.4em] uppercase text-secondary mb-1">
            // {initial ? "EDIT_RECORD" : "NEW_RECORD"}
          </div>
          <DialogTitle className="font-heading font-bold text-2xl uppercase tracking-tight text-foreground">
            {initial ? "Modifier l'iframe" : "Nouvel iframe"}
          </DialogTitle>
          <DialogDescription className="font-body text-xs text-muted-foreground mt-1">
            Stockez l'URL embarquable. Elle sera lisible depuis le lecteur dédié.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="px-6 py-5 flex flex-col gap-4">
          <Field label="Titre" error={errors.title}>
            <input
              autoFocus
              value={data.title}
              onChange={(e) => setData({ ...data, title: e.target.value })}
              placeholder="Ex: Carte interactive"
              data-testid="form-title-input"
              className="bg-background border border-primary/30 px-3 py-2.5 font-body text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:shadow-[0_0_10px_hsl(180_100%_50%/0.3)]"
            />
          </Field>

          <Field label="URL de l'iframe" error={errors.url}>
            <input
              value={data.url}
              onChange={(e) => setData({ ...data, url: e.target.value })}
              placeholder="https://example.com/embed/..."
              data-testid="form-url-input"
              className="bg-background border border-primary/30 px-3 py-2.5 font-mono text-xs text-primary placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:shadow-[0_0_10px_hsl(180_100%_50%/0.3)]"
            />
          </Field>

          <Field label="Description (optionnel)">
            <textarea
              value={data.description}
              onChange={(e) => setData({ ...data, description: e.target.value })}
              rows={3}
              placeholder="Notes sur cet iframe..."
              data-testid="form-description-input"
              className="bg-background border border-primary/30 px-3 py-2.5 font-body text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:shadow-[0_0_10px_hsl(180_100%_50%/0.3)] resize-none"
            />
          </Field>

          <Field label="Dossier">
            <select
              value={data.folder_id}
              onChange={(e) => setData({ ...data, folder_id: e.target.value })}
              data-testid="form-folder-select"
              className="bg-background border border-primary/30 px-3 py-2.5 font-mono text-xs uppercase tracking-wider text-primary focus:outline-none focus:border-primary"
            >
              <option value="">— Aucun —</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </Field>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-primary/15">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              data-testid="form-cancel-button"
              className="btn-ghost-cyber inline-flex items-center gap-1.5"
            >
              <X className="h-3.5 w-3.5" /> Annuler
            </button>
            <button type="submit" data-testid="form-submit-button" className="btn-cyber inline-flex items-center gap-2">
              <Save className="h-3.5 w-3.5" />
              {initial ? "Mettre à jour" : "Enregistrer"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const Field = ({ label, error, children }) => (
  <label className="flex flex-col gap-1.5">
    <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-primary">
      {label}
    </span>
    {children}
    {error && (
      <span className="font-mono text-[10px] tracking-wider uppercase text-destructive">
        ! {error}
      </span>
    )}
  </label>
);

export default IframeFormDialog;
