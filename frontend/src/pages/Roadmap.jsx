import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Loader2, Map, ExternalLink, Sparkles, ArrowRight, BookOpen, GraduationCap } from "lucide-react";

const levelColors = {
  Beginner: "from-emerald-500/20 to-emerald-500/0 border-emerald-500/30 text-emerald-400",
  Intermediate: "from-amber-500/20 to-amber-500/0 border-amber-500/30 text-amber-400",
  Advanced: "from-rose-500/20 to-rose-500/0 border-rose-500/30 text-rose-400",
};

export default function Roadmap() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(user?.roadmap || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const p = await refreshProfile();
      if (p?.roadmap) setData(p.roadmap);
    })();
    // eslint-disable-next-line
  }, []);

  const build = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.post("/generate-roadmap");
      setData(res);
      refreshProfile();
      toast.success("Roadmap generated");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Could not generate roadmap");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10" data-testid="roadmap-page">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500">Step 3</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-semibold mt-2 tracking-tighter">Your learning roadmap</h1>
        <p className="text-muted-foreground mt-2 max-w-xl">A 3-stage plan calibrated to the exact skills you're missing.</p>
      </motion.div>

      {!data && (
        <div className="glass rounded-2xl p-10 text-center">
          <Map className="w-10 h-10 text-amber-500 mx-auto mb-4" />
          <div className="font-heading text-xl mb-2">Generate your roadmap</div>
          <p className="text-sm text-muted-foreground mb-6">Make sure you've completed the skill gap analysis first.</p>
          <button data-testid="generate-roadmap-button" disabled={loading} onClick={build} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Building…" : "Generate roadmap"}
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-8" data-testid="roadmap-results">
          {(data.stages || []).map((stage, i) => (
            <motion.div
              key={stage.level + i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl p-6"
              data-testid={`stage-${stage.level?.toLowerCase()}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <div className={`inline-block text-xs tracking-[0.2em] uppercase px-3 py-1 rounded-full border bg-gradient-to-r ${levelColors[stage.level] || levelColors.Intermediate}`}>
                    Stage {i + 1} · {stage.level}
                  </div>
                  <div className="font-heading text-2xl font-medium mt-3">{stage.milestone}</div>
                  <div className="text-sm text-muted-foreground mt-1">{stage.duration}</div>
                </div>
                <button
                  data-testid={`take-exam-${stage.level?.toLowerCase()}`}
                  onClick={() => navigate(`/exam?skill=${encodeURIComponent((stage.skills || [])[0] || stage.milestone || "")}`)}
                  className="inline-flex items-center gap-2 glass hover:bg-white/10 rounded-lg px-4 py-2 text-sm"
                >
                  <GraduationCap className="w-4 h-4 text-amber-500" /> Take exam on this stage
                </button>
              </div>

              <div className="grid lg:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Goals</div>
                  <ul className="space-y-1.5 text-sm">{(stage.goals || []).map((g) => <li key={g} className="flex gap-2"><span className="text-amber-500">▸</span>{g}</li>)}</ul>
                </div>
                <div>
                  <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Skills</div>
                  <div className="flex flex-wrap gap-2">{(stage.skills || []).map((s) => <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10">{s}</span>)}</div>
                </div>
                <div>
                  <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Resources</div>
                  <ul className="space-y-2 text-sm">
                    {(stage.resources || []).map((r, idx) => (
                      <li key={idx}>
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-amber-500 transition-colors group">
                          <BookOpen className="w-3.5 h-3.5 mt-0.5 text-amber-500" />
                          <div>
                            <div className="font-medium flex items-center gap-1 group-hover:underline">{r.title} <ExternalLink className="w-3 h-3 opacity-50" /></div>
                            <div className="text-xs text-muted-foreground">{r.provider} · {r.type}</div>
                          </div>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          ))}

          <div className="flex flex-wrap gap-3">
            <button data-testid="goto-exam" onClick={() => navigate("/exam")} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
              Verify a skill <ArrowRight className="w-4 h-4" />
            </button>
            <button data-testid="regenerate-roadmap" onClick={build} disabled={loading} className="inline-flex items-center gap-2 glass hover:bg-white/10 rounded-lg px-6 py-3">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
