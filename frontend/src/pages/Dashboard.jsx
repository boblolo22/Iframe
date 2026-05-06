import { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { API, useAuth } from "@/context/AuthContext";
import Sidebar from "@/components/Sidebar";
import IframeCard from "@/components/IframeCard";
import IframeFormDialog from "@/components/IframeFormDialog";
import IframePreviewDialog from "@/components/IframePreviewDialog";
import { Plus, Search, LogOut, Frame, Eye } from "lucide-react";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [folders, setFolders] = useState([]);
  const [iframes, setIframes] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState("all"); // 'all' | 'none' | folder.id
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchFolders = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/folders`, { withCredentials: true });
      setFolders(res.data);
    } catch (e) {
      toast.error("Échec du chargement des dossiers");
    }
  }, []);

  const fetchIframes = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedFolder === "none") params.folder_id = "none";
      else if (selectedFolder !== "all") params.folder_id = selectedFolder;
      const res = await axios.get(`${API}/iframes`, { params, withCredentials: true });
      setIframes(res.data);
    } catch (e) {
      toast.error("Échec du chargement des iframes");
    } finally {
      setLoading(false);
    }
  }, [selectedFolder]);

  useEffect(() => { fetchFolders(); }, [fetchFolders]);
  useEffect(() => { fetchIframes(); }, [fetchIframes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return iframes;
    return iframes.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.description || "").toLowerCase().includes(q) ||
        i.url.toLowerCase().includes(q)
    );
  }, [iframes, search]);

  const counts = useMemo(() => {
    const map = { all: 0, none: 0 };
    iframes.forEach((i) => {
      map.all += 1;
      if (!i.folder_id) map.none += 1;
      else map[i.folder_id] = (map[i.folder_id] || 0) + 1;
    });
    return map;
  }, [iframes]);

  const handleCreateFolder = async (name) => {
    try {
      const res = await axios.post(`${API}/folders`, { name }, { withCredentials: true });
      setFolders((f) => [...f, res.data]);
      toast.success("Dossier créé");
    } catch (e) {
      toast.error("Échec de la création du dossier");
    }
  };

  const handleDeleteFolder = async (id) => {
    if (!window.confirm("Supprimer ce dossier ? Les iframes ne seront pas supprimés.")) return;
    try {
      await axios.delete(`${API}/folders/${id}`, { withCredentials: true });
      setFolders((f) => f.filter((x) => x.id !== id));
      if (selectedFolder === id) setSelectedFolder("all");
      fetchIframes();
      toast.success("Dossier supprimé");
    } catch (e) {
      toast.error("Échec de la suppression");
    }
  };

  const handleSubmitIframe = async (payload) => {
    try {
      if (editingItem) {
        const res = await axios.patch(`${API}/iframes/${editingItem.id}`, payload, { withCredentials: true });
        setIframes((arr) => arr.map((i) => (i.id === res.data.id ? res.data : i)));
        toast.success("Iframe mis à jour");
      } else {
        const res = await axios.post(`${API}/iframes`, payload, { withCredentials: true });
        setIframes((arr) => [res.data, ...arr]);
        toast.success("Iframe ajouté");
      }
      setFormOpen(false);
      setEditingItem(null);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Échec de l'enregistrement");
    }
  };

  const handleDeleteIframe = async (id) => {
    if (!window.confirm("Supprimer cet iframe ?")) return;
    try {
      await axios.delete(`${API}/iframes/${id}`, { withCredentials: true });
      setIframes((arr) => arr.filter((i) => i.id !== id));
      toast.success("Iframe supprimé");
    } catch (e) {
      toast.error("Échec de la suppression");
    }
  };

  const folderName = useMemo(() => {
    if (selectedFolder === "all") return "Tous les iframes";
    if (selectedFolder === "none") return "Sans dossier";
    return folders.find((f) => f.id === selectedFolder)?.name || "Dossier";
  }, [selectedFolder, folders]);

  return (
    <div className="h-screen w-full flex bg-background overflow-hidden cyber-grid" data-testid="dashboard-page">
      <Sidebar
        folders={folders}
        counts={counts}
        selected={selectedFolder}
        onSelect={setSelectedFolder}
        onCreateFolder={handleCreateFolder}
        onDeleteFolder={handleDeleteFolder}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <header className="h-16 border-b border-primary/20 flex items-center justify-between px-6 bg-card/60 backdrop-blur-sm relative z-10">
          <div className="flex items-center gap-4 flex-1">
            <div className="font-mono text-[10px] tracking-[0.4em] uppercase text-muted-foreground">
              // VAULT &gt;
            </div>
            <h1 className="font-heading font-bold text-lg uppercase tracking-tight text-primary truncate max-w-[40ch]" data-testid="current-folder-title">
              {folderName}
            </h1>
            <span
              className="font-mono text-[10px] tracking-[0.2em] uppercase text-secondary border border-secondary/50 bg-secondary/10 px-2 py-0.5"
              data-testid="iframe-count"
            >
              {filtered.length} ITEM{filtered.length === 1 ? "" : "S"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-primary/60 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="RECHERCHER..."
                data-testid="search-input"
                className="bg-background border border-primary/30 px-9 py-2 w-64 font-mono text-xs uppercase tracking-wider text-primary placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:shadow-[0_0_12px_hsl(180_100%_50%/0.4)]"
              />
            </div>

            <button
              type="button"
              onClick={() => { setEditingItem(null); setFormOpen(true); }}
              data-testid="add-iframe-button"
              className="btn-cyber inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Ajouter
            </button>

            <div className="hidden md:flex items-center gap-2 border-l border-primary/20 pl-3 ml-1">
              {user?.picture ? (
                <img src={user.picture} alt={user.name} className="h-7 w-7 border border-primary/40" />
              ) : (
                <div className="h-7 w-7 bg-primary/20 border border-primary/40 flex items-center justify-center font-heading text-xs text-primary">
                  {user?.name?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground max-w-[16ch] truncate">
                {user?.name}
              </div>
              <button
                type="button"
                onClick={logout}
                data-testid="logout-button"
                title="Se déconnecter"
                className="btn-ghost-cyber inline-flex items-center gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto relative">
          {loading ? (
            <div className="h-full flex items-center justify-center font-mono text-xs uppercase tracking-[0.3em] text-primary animate-pulse" data-testid="loading-state">
              [ LOADING_VAULT ]
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState onAdd={() => { setEditingItem(null); setFormOpen(true); }} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 p-6" data-testid="iframe-grid">
              {filtered.map((item) => (
                <IframeCard
                  key={item.id}
                  item={item}
                  folder={folders.find((f) => f.id === item.folder_id)}
                  onOpen={() => setPreviewItem(item)}
                  onRead={() => navigate(`/reader/${item.id}`)}
                  onEdit={() => { setEditingItem(item); setFormOpen(true); }}
                  onDelete={() => handleDeleteIframe(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <IframeFormDialog
        open={formOpen}
        onOpenChange={(o) => { setFormOpen(o); if (!o) setEditingItem(null); }}
        folders={folders}
        initial={editingItem}
        onSubmit={handleSubmitIframe}
      />

      <IframePreviewDialog
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onOpenReader={(it) => { setPreviewItem(null); navigate(`/reader/${it.id}`); }}
      />
    </div>
  );
};

const EmptyState = ({ onAdd }) => (
  <div className="h-full flex flex-col items-center justify-center text-center p-10" data-testid="empty-state">
    <div className="h-20 w-20 border border-primary/40 flex items-center justify-center clip-cyber neon-pulse mb-6">
      <Frame className="h-9 w-9 text-primary" />
    </div>
    <h3 className="font-heading uppercase text-2xl tracking-tight text-foreground">
      Vault vide
    </h3>
    <p className="font-body text-sm text-muted-foreground mt-2 max-w-sm">
      Aucun iframe dans cette section. Capturez votre premier embed pour démarrer l'archive.
    </p>
    <button type="button" onClick={onAdd} data-testid="empty-add-button" className="btn-cyber mt-6 inline-flex items-center gap-2">
      <Plus className="h-4 w-4" /> Ajouter un iframe
    </button>
    <div className="mt-8 font-mono text-[10px] tracking-[0.3em] uppercase text-muted-foreground/60 inline-flex items-center gap-2">
      <Eye className="h-3 w-3" /> READY · WAITING_FOR_INPUT
    </div>
  </div>
);

export default Dashboard;
