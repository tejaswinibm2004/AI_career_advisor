import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Loader2, Target, ArrowRight, CheckCircle2, XCircle, Sparkles } from "lucide-react";

export default function Analysis() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(user?.skill_gap || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const p = await refreshProfile();
      if (p?.skill_gap) setData(p.skill_gap);
    })();
    // eslint-disable-next-line
  }, []);

  const analyze = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.post("/analyze-gap");
      setData(res);
      refreshProfile();
      toast.success("Analysis complete");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10" data-testid="analysis-page">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500">Step 2</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-semibold mt-2 tracking-tighter">Skill gap analysis</h1>
        <p className="text-muted-foreground mt-2 max-w-xl">AI compares your resume against the target job description and surfaces the missing edge.</p>
      </motion.div>

      {!data && (
        <div className="glass rounded-2xl p-10 text-center">
          <Target className="w-10 h-10 text-amber-500 mx-auto mb-4" />
          <div className="font-heading text-xl mb-2">Ready to analyze</div>
          <p className="text-sm text-muted-foreground mb-6">Make sure you uploaded both PDFs.</p>
          <button
            data-testid="run-analysis-button"
            disabled={loading}
            onClick={analyze}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Analyzing…" : "Run AI analysis"}
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-6" data-testid="analysis-results">
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="glass rounded-2xl p-6 lg:col-span-1">
              <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Match Score</div>
              <div className="font-heading text-6xl font-semibold text-amber-500 mt-2">{data.match_score}</div>
              <div className="text-sm text-muted-foreground">out of 100</div>
              <div className="mt-4 h-2 bg-white/5 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${data.match_score}%` }} transition={{ duration: 1.2 }} className="h-full bg-amber-500" />
              </div>
            </div>
            <div className="glass rounded-2xl p-6 lg:col-span-2">
              <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Summary</div>
              <p className="text-base leading-relaxed">{data.summary}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <div className="font-heading text-lg font-medium">Matched skills</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(data.matched_skills || []).map((s) => (
                  <span key={s} className="text-xs px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <XCircle className="w-5 h-5 text-amber-500" />
                <div className="font-heading text-lg font-medium">Missing skills</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(data.missing_skills || []).map((s) => (
                  <span key={s} className="text-xs px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-6">
              <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Strengths</div>
              <ul className="space-y-2 text-sm">
                {(data.strengths || []).map((s) => <li key={s} className="flex items-start gap-2"><span className="text-emerald-400 mt-0.5">▸</span>{s}</li>)}
              </ul>
            </div>
            <div className="glass rounded-2xl p-6">
              <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Focus areas</div>
              <ul className="space-y-2 text-sm">
                {(data.focus_areas || []).map((s) => <li key={s} className="flex items-start gap-2"><span className="text-amber-500 mt-0.5">▸</span>{s}</li>)}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              data-testid="goto-roadmap"
              onClick={() => navigate("/roadmap")}
              className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
            >
              Build my roadmap <ArrowRight className="w-4 h-4" />
            </button>
            <button data-testid="rerun-analysis" onClick={analyze} disabled={loading} className="inline-flex items-center gap-2 glass hover:bg-white/10 rounded-lg px-6 py-3">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Re-run analysis
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
