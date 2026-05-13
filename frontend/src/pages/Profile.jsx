import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { Award, GraduationCap, Mail, Sparkles } from "lucide-react";

export default function Profile() {
  const { user, refreshProfile } = useAuth();
  const [p, setP] = useState(user);

  useEffect(() => {
    (async () => {
      const r = await refreshProfile();
      if (r) setP(r);
    })();
    // eslint-disable-next-line
  }, []);

  if (!p) return null;

  return (
    <div className="space-y-10" data-testid="profile-page">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
          <span className="font-heading text-3xl text-amber-500">{(p.name || "?").slice(0, 1).toUpperCase()}</span>
        </div>
        <div>
          <h1 className="font-heading text-4xl font-semibold tracking-tighter">{p.name}</h1>
          <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1"><Mail className="w-4 h-4" />{p.email}</div>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3"><Award className="w-4 h-4 text-amber-500" /><div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Verified Skills</div></div>
          {(p.verified_skills || []).length === 0 ? (
            <div className="text-sm text-muted-foreground">No verified skills yet.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(p.verified_skills || []).map((s) => (
                <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/40 text-amber-300">✓ {s}</span>
              ))}
            </div>
          )}
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3"><Sparkles className="w-4 h-4 text-amber-500" /><div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Match Score</div></div>
          <div className="font-heading text-4xl font-semibold">{p.skill_gap?.match_score ?? "—"}</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-3"><GraduationCap className="w-4 h-4 text-amber-500" /><div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Exams Taken</div></div>
          <div className="font-heading text-4xl font-semibold">{(p.exam_history || []).length}</div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-4">Exam History</div>
        {(p.exam_history || []).length === 0 ? (
          <div className="text-sm text-muted-foreground">Take an exam to see your history.</div>
        ) : (
          <div className="space-y-2">
            {(p.exam_history || []).slice().reverse().map((e, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/10">
                <div>
                  <div className="font-medium">{e.skill}</div>
                  <div className="text-xs text-muted-foreground">{new Date(e.taken_at).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${e.passed ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/15 text-rose-400 border border-rose-500/30"}`}>
                    {e.passed ? "VERIFIED" : "RETRY"}
                  </span>
                  <span className="font-heading text-lg font-semibold">{e.score}/{e.total}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
