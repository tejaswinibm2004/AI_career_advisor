import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import { Loader2, Mail, Lock } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md glass rounded-2xl p-8"
      >
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500 mb-2">Welcome back</div>
        <h1 className="font-heading text-3xl font-semibold mb-1">Sign in</h1>
        <p className="text-sm text-muted-foreground mb-6">Continue your career trajectory.</p>

        <form onSubmit={submit} className="space-y-4" data-testid="login-form">
          <div>
            <label className="text-xs tracking-wider uppercase text-muted-foreground">Email</label>
            <div className="mt-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <input
                data-testid="login-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 bg-transparent py-3 outline-none text-sm"
                placeholder="you@email.com"
              />
            </div>
          </div>
          <div>
            <label className="text-xs tracking-wider uppercase text-muted-foreground">Password</label>
            <div className="mt-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3">
              <Lock className="w-4 h-4 text-muted-foreground" />
              <input
                data-testid="login-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 bg-transparent py-3 outline-none text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>
          <button
            data-testid="login-submit-button"
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-colors flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />} Sign in
          </button>
        </form>
        <div className="mt-6 text-sm text-muted-foreground">
          New here?{" "}
          <Link to="/signup" data-testid="signup-link" className="text-amber-500 hover:underline">
            Create an account
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
