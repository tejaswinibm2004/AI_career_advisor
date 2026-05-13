import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import api, { API } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Loader2, FileCheck, Sparkles, Download, Award } from "lucide-react";

export default function ResumePage() {
  const { user, refreshProfile } = useAuth();
  const [data, setData] = useState(user?.generated_resume || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const p = await refreshProfile();
      if (p?.generated_resume) setData(p.generated_resume);
    })();
    // eslint-disable-next-line
  }, []);

  const generate = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.post("/generate-resume");
      setData(res);
      refreshProfile();
      toast.success("AI resume ready");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    try {
      const token = localStorage.getItem("aca_token");
      const res = await fetch(`${API}/resume/download`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ai-career-resume.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error("Download failed");
    }
  };

  return (
    <div className="space-y-10" data-testid="resume-page">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500">Step 5</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-semibold mt-2 tracking-tighter">Your AI-certified resume</h1>
        <p className="text-muted-foreground mt-2 max-w-xl">A clean, ATS-friendly rewrite that surfaces your verified skills.</p>
      </motion.div>

      {!data && (
        <div className="glass rounded-2xl p-10 text-center">
          <FileCheck className="w-10 h-10 text-amber-500 mx-auto mb-4" />
          <div className="font-heading text-xl mb-2">Generate your resume</div>
          <p className="text-sm text-muted-foreground mb-6">We'll fold in your verified skills and the AI-certified badge.</p>
          <button data-testid="generate-resume-button" disabled={loading} onClick={generate} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? "Writing…" : "Generate AI resume"}
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-6" data-testid="resume-preview">
          <div className="flex flex-wrap gap-3">
            <button data-testid="download-resume-button" onClick={download} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button data-testid="regenerate-resume" onClick={generate} disabled={loading} className="inline-flex items-center gap-2 glass hover:bg-white/10 rounded-lg px-6 py-3">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} Regenerate
            </button>
          </div>

          <div className="glass rounded-2xl p-8 lg:p-10 bg-white/[0.02]">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
              <div>
                <div className="font-heading text-3xl font-semibold">{data.name}</div>
                <div className="text-amber-500 mt-1">{data.title}</div>
              </div>
              {(data.verified_skills || []).length > 0 && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-medium">
                  <Award className="w-3.5 h-3.5" /> AI-CERTIFIED MASTERY
                </div>
              )}
            </div>
            <div className="text-sm text-muted-foreground">
              {[data.contact?.email, data.contact?.phone, data.contact?.location, data.contact?.linkedin].filter(Boolean).join(" · ")}
            </div>

            {(data.verified_skills || []).length > 0 && (
              <div className="mt-6">
                <div className="text-xs tracking-[0.2em] uppercase text-amber-500 mb-2">Verified Skills</div>
                <div className="flex flex-wrap gap-2">
                  {data.verified_skills.map((s) => (
                    <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/40 text-amber-300">✓ {s}</span>
                  ))}
                </div>
              </div>
            )}

            {data.summary && (
              <div className="mt-6">
                <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Summary</div>
                <p className="text-sm leading-relaxed">{data.summary}</p>
              </div>
            )}

            {(data.skills || []).length > 0 && (
              <div className="mt-6">
                <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Skills</div>
                <div className="flex flex-wrap gap-2">{data.skills.map((s) => <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-white/5 border border-white/10">{s}</span>)}</div>
              </div>
            )}

            {(data.experience || []).length > 0 && (
              <div className="mt-6">
                <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Experience</div>
                <div className="space-y-4">
                  {data.experience.map((e, i) => (
                    <div key={i}>
                      <div className="font-medium">{e.role} — <span className="text-muted-foreground">{e.company}</span> <span className="text-xs text-muted-foreground">({e.duration})</span></div>
                      <ul className="mt-1 space-y-1 text-sm">
                        {(e.bullets || []).map((b, j) => <li key={j} className="flex gap-2"><span className="text-amber-500">▸</span>{b}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(data.projects || []).length > 0 && (
              <div className="mt-6">
                <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Projects</div>
                <div className="space-y-2">
                  {data.projects.map((p, i) => (
                    <div key={i}>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-sm">{p.description}</div>
                      {p.tech?.length > 0 && <div className="text-xs text-muted-foreground mt-1">Tech: {p.tech.join(", ")}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(data.education || []).length > 0 && (
              <div className="mt-6">
                <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Education</div>
                {data.education.map((ed, i) => (
                  <div key={i} className="text-sm"><span className="font-medium">{ed.degree}</span> — {ed.institution} <span className="text-muted-foreground">({ed.year})</span></div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
