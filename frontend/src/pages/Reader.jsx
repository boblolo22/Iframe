import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import { API } from "@/context/AuthContext";
import { toast } from "sonner";

const getDomain = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
};

const Reader = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${API}/iframes/${id}`, { withCredentials: true });
        setItem(res.data);
      } catch (e) {
        toast.error("Iframe introuvable");
        navigate("/dashboard", { replace: true });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background scanlines crt-flicker" data-testid="reader-loading">
        <div className="font-mono text-primary text-sm tracking-[0.3em] uppercase animate-pulse">
          [ LOADING_FEED ]
        </div>
      </div>
    );
  }

  if (!item) return null;

  return (
    <div className="h-screen w-full flex flex-col bg-background" data-testid="reader-page">
      {/* Header / URL bar */}
      <header className="h-14 border-b border-primary/30 flex items-center justify-between px-4 md:px-6 bg-card shadow-[0_4px_24px_hsl(180_100%_50%/0.1)]">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            data-testid="reader-back-button"
            className="btn-ghost-cyber inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Retour
          </button>

          <div className="font-mono text-[10px] tracking-[0.4em] uppercase text-secondary hidden md:block">
            // READER
          </div>

          <div className="font-heading font-bold text-sm uppercase tracking-tight text-foreground truncate hidden lg:block max-w-[28ch]" data-testid="reader-title">
            {item.title}
          </div>
        </div>

        <div className="hidden md:flex flex-1 items-center justify-center mx-4 max-w-3xl">
          <div className="w-full bg-black border border-primary/30 px-4 py-1.5 flex items-center gap-2 font-mono text-[11px] text-primary truncate">
            <span className="text-primary/60">▸</span>
            <span className="truncate" data-testid="reader-url-display">{item.url}</span>
            <span className="ml-auto text-secondary/70 whitespace-nowrap">◢ {getDomain(item.url)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIframeKey((k) => k + 1)}
            data-testid="reader-reload-button"
            title="Recharger"
            className="btn-ghost-cyber inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="reader-external-button"
            className="btn-ghost-cyber inline-flex items-center gap-1.5"
            title="Ouvrir dans un nouvel onglet"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      {/* Iframe */}
      <div className="flex-1 bg-black relative">
        <iframe
          key={iframeKey}
          src={item.url}
          title={item.title}
          data-testid="reader-iframe"
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
};

export default Reader;
