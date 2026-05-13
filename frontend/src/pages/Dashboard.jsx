import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Upload, Target, Map, GraduationCap, FileCheck, CheckCircle2, ChevronRight } from "lucide-react";

const steps = [
  { id: 1, key: "upload", label: "Upload Resume & JD", to: "/upload", icon: Upload },
  { id: 2, key: "gap", label: "Analyze Skill Gap", to: "/analysis", icon: Target },
  { id: 3, key: "roadmap", label: "Get Roadmap", to: "/roadmap", icon: Map },
  { id: 4, key: "exam", label: "Verify Skills", to: "/exam", icon: GraduationCap },
  { id: 5, key: "resume", label: "Generate Resume", to: "/resume", icon: FileCheck },
];

export default function Dashboard() {
  const { user, refreshProfile } = useAuth();
  const [profile, setProfile] = useState(user);

  useEffect(() => {
    (async () => {
      const p = await refreshProfile();
      if (p) setProfile(p);
    })();
    // eslint-disable-next-line
  }, []);

  const progress = (() => {
    if (!profile) return {};
    return {
      upload: !!(profile.resume_text && profile.jd_text),
      gap: !!profile.skill_gap,
      roadmap: !!profile.roadmap,
      exam: (profile.verified_skills || []).length > 0,
      resume: !!profile.generated_resume,
    };
  })();
  const completed = Object.values(progress).filter(Boolean).length;
  const percent = Math.round((completed / steps.length) * 100);

  return (
    <div className="space-y-10" data-testid="dashboard">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Welcome back</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-semibold mt-2 tracking-tighter">
          Hello, {profile?.name?.split(" ")[0] || "Friend"}.
        </h1>
        <p className="text-muted-foreground mt-2 max-w-xl">
          Track your progress across the five-step verification journey. Every checked step gets you closer to a certified, recruiter-ready profile.
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Journey Progress</div>
              <div className="font-heading text-3xl font-semibold mt-1">{percent}%</div>
            </div>
            <div className="text-sm text-muted-foreground">{completed} / {steps.length} steps</div>
          </div>
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 1, ease: "easeOut" }} className="h-full bg-amber-500 rounded-full" />
          </div>
          <div className="mt-6 space-y-2" data-testid="progress-steps">
            {steps.map((s) => {
              const done = progress[s.key];
              return (
                <Link
                  key={s.id}
                  to={s.to}
                  data-testid={`step-${s.key}`}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl hover:bg-white/5 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center border ${done ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400" : "bg-white/[0.02] border-white/10 text-muted-foreground"}`}>
                      {done ? <CheckCircle2 className="w-4 h-4" /> : <s.icon className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{s.label}</div>
                      <div className="text-xs text-muted-foreground">{done ? "Completed" : "Pending"}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-amber-500 group-hover:translate-x-1 transition-all" />
                </Link>
              );
            })}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6 space-y-6">
          <div>
            <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Match Score</div>
            <div className="font-heading text-4xl font-semibold mt-1">
              {profile?.skill_gap?.match_score ?? "—"}
              <span className="text-base text-muted-foreground">/100</span>
            </div>
          </div>
          <div>
            <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Verified Skills</div>
            <div className="flex flex-wrap gap-2">
              {(profile?.verified_skills || []).length === 0 ? (
                <span className="text-sm text-muted-foreground">Pass an exam to earn badges.</span>
              ) : (
                (profile?.verified_skills || []).map((s) => (
                  <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-medium">
                    ✓ {s}
                  </span>
                ))
              )}
            </div>
          </div>
          <div>
            <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Missing Skills</div>
            <div className="flex flex-wrap gap-2">
              {(profile?.skill_gap?.missing_skills || []).slice(0, 6).map((s) => (
                <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10">{s}</span>
              ))}
              {!profile?.skill_gap && <span className="text-sm text-muted-foreground">Run analysis to see gaps.</span>}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
