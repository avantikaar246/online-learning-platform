import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useLogin, useRegister, useGetCurrentUser } from "@workspace/api-client-react";
import { Mail, Lock, User, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const [isLogin, setIsLogin] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  
  // Forms state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  // If already logged in, redirect
  const { data: user, isLoading: isCheckingUser } = useGetCurrentUser({
    query: { retry: false }
  });

  useEffect(() => {
    if (user && !isCheckingUser) {
      setLocation("/dashboard");
    }
  }, [user, isCheckingUser, setLocation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      if (isLogin) {
        const res = await loginMutation.mutateAsync({ data: { email, password } });
        localStorage.setItem("edu_token", res.token);
        window.location.href = "/dashboard"; // hard reload to reset QueryClient and context easily
      } else {
        const res = await registerMutation.mutateAsync({ data: { name, email, password } });
        localStorage.setItem("edu_token", res.token);
        window.location.href = "/dashboard";
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred during authentication.");
    }
  };

  const isPending = loginMutation.isPending || registerMutation.isPending;

  if (isCheckingUser) return null;

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center overflow-hidden bg-background">
      {/* Immersive Background */}
      <img 
        src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
        alt="Space Background"
        className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-screen"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/50 via-background/80 to-background" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md px-4"
      >
        <div className="glass-card p-8 rounded-3xl backdrop-blur-2xl border-t border-white/20">
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-accent p-0.5 mb-4 shadow-lg shadow-primary/20">
              <div className="w-full h-full bg-background rounded-[14px] flex items-center justify-center">
                <img src={`${import.meta.env.BASE_URL}images/logo.png`} alt="Logo" className="w-8 h-8" />
              </div>
            </div>
            <h1 className="text-3xl font-display font-bold text-foreground mb-2">
              Welcome to Edu<span className="text-primary">Sphere</span>
            </h1>
            <p className="text-muted-foreground text-sm">
              Your premium educational dashboard
            </p>
          </div>

          <div className="flex p-1 bg-black/20 rounded-xl mb-8">
            <button
              type="button"
              onClick={() => { setIsLogin(true); setErrorMsg(""); }}
              className={cn(
                "flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-300",
                isLogin ? "bg-white/10 text-white shadow-sm" : "text-muted-foreground hover:text-white"
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setErrorMsg(""); }}
              className={cn(
                "flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-300",
                !isLogin ? "bg-white/10 text-white shadow-sm" : "text-muted-foreground hover:text-white"
              )}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-1.5 overflow-hidden"
                >
                  <label className="text-xs font-medium text-muted-foreground pl-1">Full Name</label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <input
                      type="text"
                      required={!isLogin}
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full pl-11 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground pl-1">Email Address</label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-11 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground pl-1">Password</label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <input
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 bg-black/20 border border-white/10 rounded-xl text-white placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>
            </div>

            {errorMsg && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-destructive text-sm font-medium bg-destructive/10 p-3 rounded-lg border border-destructive/20">
                {errorMsg}
              </motion.div>
            )}

            <button
              type="submit"
              disabled={isPending}
              className="w-full mt-6 group relative flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-accent py-3.5 px-4 rounded-xl text-white font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span>{isLogin ? "Sign In" : "Create Account"}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
