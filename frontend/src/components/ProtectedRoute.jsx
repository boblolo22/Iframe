import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        className="h-screen w-full flex items-center justify-center bg-background relative scanlines crt-flicker"
        data-testid="auth-loading"
      >
        <div className="font-mono text-primary text-sm tracking-[0.3em] uppercase animate-pulse">
          [ ESTABLISHING_LINK ]
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
};

export default ProtectedRoute;
