import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Loader2, GraduationCap, Sparkles, Clock, ArrowRight, ArrowLeft, CheckCircle2, XCircle, Award } from "lucide-react";

const TIME_LIMIT = 10 * 60; // 10 minutes

const difficultyColor = {
  easy: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  medium: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  hard: "text-rose-400 border-rose-500/30 bg-rose-500/10",
};

export default function Exam() {
  const [params] = useSearchParams();
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const presetSkill = params.get("skill") || "";
  const [skill, setSkill] = useState(presetSkill);
  const [generating, setGenerating] = useState(false);
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [idx, setIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);

  const suggestedSkills = useMemo(() => {
    return (user?.skill_gap?.missing_skills || []).slice(0, 6);
  }, [user]);

  useEffect(() => {
    if (!exam || result) return;
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [exam, result]);

  useEffect(() => {
    if (timeLeft === 0 && exam && !result) {
      submit();
    }
    // eslint-disable-next-line
  }, [timeLeft]);

  const start = async () => {
    if (!skill.trim()) {
      toast.error("Enter a skill to test");
      return;
    }
    setGenerating(true);
    try {
      const { data } = await api.post("/generate-exam", { skill: skill.trim() });
      setExam(data);
      setAnswers(new Array((data.questions || []).length).fill(-1));
      setIdx(0);
      setTimeLeft(TIME_LIMIT);
      setResult(null);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Could not generate exam");
    } finally {
      setGenerating(false);
    }
  };

  const submit = async () => {
    if (!exam) return;
    setSubmitting(true);
    try {
      const { data } = await api.post("/submit-exam", {
        skill: exam.skill,
        questions: exam.questions,
        answers,
      });
      setResult(data);
      refreshProfile();
      if (data.passed) toast.success(`Verified! ${data.score}/${data.total}`);
      else toast.error(`${data.score}/${data.total} — Practice and retry`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");
  const q = exam?.questions?.[idx];

  return (
    <div className="space-y-10" data-testid="exam-page">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500">Step 4</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-semibold mt-2 tracking-tighter">Verify your mastery</h1>
        <p className="text-muted-foreground mt-2 max-w-xl">10 AI-generated MCQs. Pass with 8/10 to earn a verified badge.</p>
      </motion.div>

      {!exam && !result && (
        <div className="glass rounded-2xl p-8 max-w-2xl">
          <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">Pick a skill</div>
          <div className="flex flex-wrap gap-2 mb-4">
            {suggestedSkills.map((s) => (
              <button key={s} data-testid={`suggest-skill-${s}`} onClick={() => setSkill(s)} className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${skill === s ? "bg-amber-500/20 border-amber-500/40 text-amber-300" : "bg-white/5 border-white/10 hover:bg-white/10"}`}>
                {s}
              </button>
            ))}
          </div>
          <input
            data-testid="skill-input"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="e.g. Kubernetes, GraphQL, System Design"
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-sm outline-none focus:border-amber-500/40"
          />
          <button
            data-testid="start-exam-button"
            onClick={start}
            disabled={generating}
            className="mt-4 inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating ? "Generating exam…" : "Start exam"}
          </button>
        </div>
      )}

      {exam && !result && q && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Question</span>
              <span className="font-heading text-2xl font-semibold">{idx + 1}<span className="text-muted-foreground">/{exam.questions.length}</span></span>
              <span className={`text-xs px-2 py-1 rounded-full border uppercase tracking-wider ${difficultyColor[q.difficulty] || ""}`}>{q.difficulty}</span>
            </div>
            <div data-testid="exam-timer" className="flex items-center gap-2 glass rounded-lg px-3 py-2 text-sm font-mono">
              <Clock className={`w-4 h-4 ${timeLeft < 60 ? "text-rose-400" : "text-amber-500"}`} />
              {mins}:{secs}
            </div>
          </div>

          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-amber-500 transition-all" style={{ width: `${((idx + 1) / exam.questions.length) * 100}%` }} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass rounded-2xl p-6 lg:p-8"
              data-testid={`question-${idx}`}
            >
              <div className="font-heading text-xl lg:text-2xl font-medium leading-snug mb-6">{q.question}</div>
              <div className="space-y-2">
                {q.options.map((opt, i) => {
                  const selected = answers[idx] === i;
                  return (
                    <button
                      key={i}
                      data-testid={`option-${idx}-${i}`}
                      onClick={() => {
                        const next = [...answers];
                        next[idx] = i;
                        setAnswers(next);
                      }}
                      className={`w-full text-left flex items-center gap-3 p-4 rounded-xl border transition-all ${
                        selected ? "bg-amber-500/10 border-amber-500/40" : "bg-white/[0.02] border-white/10 hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border ${selected ? "bg-amber-500 text-black border-amber-500" : "border-white/20 text-muted-foreground"}`}>
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="text-sm">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between">
            <button data-testid="prev-question" disabled={idx === 0} onClick={() => setIdx((i) => Math.max(0, i - 1))} className="inline-flex items-center gap-2 glass hover:bg-white/10 disabled:opacity-40 rounded-lg px-5 py-2.5 text-sm">
              <ArrowLeft className="w-4 h-4" /> Prev
            </button>
            {idx < exam.questions.length - 1 ? (
              <button data-testid="next-question" onClick={() => setIdx((i) => Math.min(exam.questions.length - 1, i + 1))} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-5 py-2.5 text-sm">
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button data-testid="submit-exam-button" disabled={submitting} onClick={submit} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-black font-semibold rounded-lg px-5 py-2.5 text-sm">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <GraduationCap className="w-4 h-4" />} Submit exam
              </button>
            )}
          </div>
        </div>
      )}

      {result && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6" data-testid="exam-result">
          <div className={`glass rounded-2xl p-8 text-center ${result.passed ? "border-emerald-500/30" : "border-rose-500/30"}`}>
            <div className={`mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${result.passed ? "bg-emerald-500/15" : "bg-rose-500/15"}`}>
              {result.passed ? <Award className="w-8 h-8 text-emerald-400" /> : <XCircle className="w-8 h-8 text-rose-400" />}
            </div>
            <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">{result.status.replace("_", " ")}</div>
            <div className="font-heading text-5xl font-semibold mt-2">{result.score}<span className="text-muted-foreground">/{result.total}</span></div>
            <p className="text-sm text-muted-foreground mt-3 max-w-md mx-auto">
              {result.passed
                ? `Mastery verified for ${result.skill}. The badge has been added to your profile and resume.`
                : `Below the 8/10 threshold. Review the weak areas below, brush up, and retry.`}
            </p>
          </div>

          <div className="glass rounded-2xl p-6">
            <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-3">Review</div>
            <div className="space-y-3">
              {result.details.map((d, i) => (
                <div key={i} className="border border-white/10 rounded-xl p-4 bg-white/[0.02]">
                  <div className="flex items-start gap-2">
                    {d.is_correct ? <CheckCircle2 className="w-4 h-4 mt-1 text-emerald-400" /> : <XCircle className="w-4 h-4 mt-1 text-rose-400" />}
                    <div className="flex-1 text-sm">
                      <div className="font-medium mb-1">{i + 1}. {d.question}</div>
                      <div className="text-xs text-muted-foreground">Your answer: <span className={d.is_correct ? "text-emerald-400" : "text-rose-400"}>{d.your_answer || "—"}</span></div>
                      {!d.is_correct && <div className="text-xs text-muted-foreground">Correct: <span className="text-emerald-400">{d.correct_answer}</span></div>}
                      {d.explanation && <div className="mt-2 text-xs text-muted-foreground italic">{d.explanation}</div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button data-testid="goto-resume" onClick={() => navigate("/resume")} className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
              Build certified resume <ArrowRight className="w-4 h-4" />
            </button>
            <button data-testid="retry-exam" onClick={() => { setExam(null); setResult(null); }} className="inline-flex items-center gap-2 glass hover:bg-white/10 rounded-lg px-6 py-3">Try another skill</button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
