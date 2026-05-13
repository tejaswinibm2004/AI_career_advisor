import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { toast } from "sonner";
import { Loader2, User, Mail, Lock } from "lucide-react";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await signup(name, email, password);
      toast.success("Account created");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Signup failed");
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
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500 mb-2">Get started</div>
        <h1 className="font-heading text-3xl font-semibold mb-1">Create account</h1>
        <p className="text-sm text-muted-foreground mb-6">Begin your AI-guided career journey.</p>

        <form onSubmit={submit} className="space-y-4" data-testid="signup-form">
          <div>
            <label className="text-xs tracking-wider uppercase text-muted-foreground">Name</label>
            <div className="mt-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3">
              <User className="w-4 h-4 text-muted-foreground" />
              <input
                data-testid="signup-name-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 bg-transparent py-3 outline-none text-sm"
                placeholder="Jane Doe"
              />
            </div>
          </div>
          <div>
            <label className="text-xs tracking-wider uppercase text-muted-foreground">Email</label>
            <div className="mt-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <input
                data-testid="signup-email-input"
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
                data-testid="signup-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 bg-transparent py-3 outline-none text-sm"
                placeholder="At least 6 characters"
              />
            </div>
          </div>
          <button
            data-testid="signup-submit-button"
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-colors flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />} Create account
          </button>
        </form>
        <div className="mt-6 text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" data-testid="login-link" className="text-amber-500 hover:underline">
            Sign in
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
