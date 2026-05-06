import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Frame, ArrowRight, Lock, Layers, Eye } from "lucide-react";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH

const Login = () => {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, loading, navigate]);

  const handleLogin = () => {
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div
      className="relative h-screen w-full flex items-center justify-center bg-background overflow-hidden crt-flicker"
      data-testid="login-page"
    >
      {/* Background grid */}
      <div className="absolute inset-0 cyber-grid opacity-60" />
      {/* Vignette + radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, hsl(180 100% 50% / 0.15), transparent 45%), radial-gradient(circle at 80% 80%, hsl(300 100% 50% / 0.12), transparent 45%)",
        }}
      />
      <div className="absolute inset-0 scanlines" />

      {/* Top-left brand mark */}
      <div className="absolute top-6 left-6 flex items-center gap-3 z-20">
        <div className="h-8 w-8 border border-primary/60 flex items-center justify-center clip-cyber-sm bg-primary/10">
          <Frame className="h-4 w-4 text-primary" strokeWidth={2.5} />
        </div>
        <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-primary/80">
          IFRAME_VAULT // v1.0
        </div>
      </div>

      {/* Top-right corner ticker */}
      <div className="absolute top-6 right-6 font-mono text-[10px] uppercase tracking-[0.3em] text-muted-foreground z-20">
        SECTOR_07 · NEON_DISTRICT
      </div>

      {/* Main panel */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-0 max-w-5xl w-[92%]">
        {/* Left side - hero */}
        <div className="hidden lg:flex flex-col justify-between p-10 border border-primary/30 bg-card/40 backdrop-blur-sm clip-cyber relative overflow-hidden">
          <div
            className="absolute -top-20 -left-20 w-72 h-72 rounded-full"
            style={{ background: "radial-gradient(circle, hsl(180 100% 50% / 0.18), transparent 70%)" }}
          />
          <div className="relative">
            <div className="font-mono text-xs tracking-[0.3em] uppercase text-primary mb-6">
              // PRIVATE.VAULT.ACCESS
            </div>
            <h1 className="font-heading font-black text-5xl xl:text-6xl uppercase tracking-tighter leading-[0.95] text-foreground">
              Stockez<br />
              <span className="text-primary">vos iframes</span><br />
              <span className="text-secondary">en clair-obscur</span>
            </h1>
            <p className="mt-6 text-muted-foreground max-w-md leading-relaxed">
              Une bibliothèque cryptée pour archiver, organiser et relire chacun de vos
              embeds. Dossiers, prévisualisation, accès solo.
            </p>
          </div>

          <div className="relative grid grid-cols-3 gap-3 mt-10">
            {[
              { icon: Layers, label: "DOSSIERS" },
              { icon: Eye, label: "LECTEUR" },
              { icon: Lock, label: "PRIVÉ" },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="border border-primary/30 p-3 flex flex-col items-start gap-2 bg-background/40"
              >
                <Icon className="h-4 w-4 text-primary" />
                <span className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right side - login card */}
        <div
          className="relative p-8 sm:p-10 border border-primary/30 bg-card/70 backdrop-blur-md clip-cyber"
          style={{ boxShadow: "0 0 40px hsl(180 100% 50% / 0.18)" }}
        >
          <div className="font-mono text-[10px] tracking-[0.4em] uppercase text-secondary mb-3">
            // ENTRY_POINT
          </div>
          <h2 className="font-heading font-bold text-3xl uppercase tracking-tight text-foreground mb-2">
            Connexion
          </h2>
          <p className="text-sm text-muted-foreground mb-8 font-body">
            Authentifiez-vous via Google pour déverrouiller votre archive personnelle.
          </p>

          <button
            type="button"
            onClick={handleLogin}
            data-testid="google-login-button"
            className="group relative w-full flex items-center justify-between gap-3 px-5 py-4 bg-primary text-black font-heading font-bold uppercase tracking-wider text-sm transition-all duration-200 hover:shadow-[0_0_24px_hsl(180_100%_50%/0.7)] hover:-translate-y-0.5"
          >
            <span className="flex items-center gap-3">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continuer avec Google
            </span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>

          <div className="mt-8 pt-6 border-t border-primary/15">
            <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-muted-foreground leading-relaxed">
              [ AUCUN MOT DE PASSE STOCKÉ ]<br />
              [ SESSION CHIFFRÉE · 7 JOURS ]
            </div>
          </div>

          {/* Decorative corner ticks */}
          <div className="absolute top-2 right-2 h-2 w-2 bg-secondary" />
          <div className="absolute bottom-2 left-2 h-2 w-2 bg-primary" />
        </div>
      </div>

      {/* Bottom mono ticker */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center font-mono text-[10px] tracking-[0.4em] uppercase text-muted-foreground z-20">
        ◢ SECURE_BY_EMERGENT // STATUS: ONLINE ◣
      </div>
    </div>
  );
};

export default Login;
