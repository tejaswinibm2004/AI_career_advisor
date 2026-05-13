import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Target, Map, GraduationCap, FileCheck, ArrowRight, Shield, Zap } from "lucide-react";

const features = [
  { icon: Target, title: "Skill Gap Analysis", desc: "AI compares your resume against any job description and pinpoints exact missing skills." },
  { icon: Map, title: "Personalized Roadmap", desc: "A three-stage learning plan — Beginner, Intermediate, Advanced — with real resources." },
  { icon: GraduationCap, title: "Adaptive Exam", desc: "10 AI-generated MCQs verify your mastery. Pass with 8/10 to earn a verified badge." },
  { icon: FileCheck, title: "AI Resume Builder", desc: "Generate an ATS-friendly resume embedding your AI-certified skills. Download as PDF." },
];

const stats = [
  { k: "10K+", v: "skills tracked" },
  { k: "98%", v: "resume parse accuracy" },
  { k: "3 mins", v: "to your roadmap" },
];

export default function Landing() {
  return (
    <div className="space-y-24">
      <section className="relative pt-12 pb-8 lg:pt-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass text-xs tracking-[0.2em] uppercase mb-6" data-testid="hero-badge">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              AI Career Advisor
            </div>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl tracking-tighter font-semibold leading-[1.05]">
              Close the gap between
              <br />
              <span className="text-amber-500">where you are</span> and
              <br />
              where you want to <span className="italic font-light">work</span>.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
              Upload your resume and a job description. We extract skills, expose gaps, build a personalized
              roadmap, verify mastery through AI-graded exams, and rewrite your resume with certified skills.
            </p>
            <div className="mt-8 flex flex-wrap gap-3" data-testid="hero-cta">
              <Link
                to="/signup"
                data-testid="cta-get-started"
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_25px_rgba(245,158,11,0.4)] hover:shadow-[0_0_35px_rgba(245,158,11,0.6)] transition-all"
              >
                Start free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                data-testid="cta-login"
                className="inline-flex items-center gap-2 glass hover:bg-white/10 rounded-lg px-6 py-3 transition-colors"
              >
                I already have an account
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
              {stats.map((s) => (
                <div key={s.v} className="flex items-baseline gap-2">
                  <span className="font-heading text-2xl font-semibold text-amber-500">{s.k}</span>
                  <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{s.v}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative">
              <div className="absolute -inset-4 bg-amber-500/20 blur-3xl rounded-full" />
              <div className="relative glass rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground">Skill Match</div>
                  <Shield className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="space-y-3">
                  {[
                    { name: "React", match: 92, ok: true },
                    { name: "TypeScript", match: 78, ok: true },
                    { name: "Kubernetes", match: 12, ok: false },
                    { name: "GraphQL", match: 38, ok: false },
                  ].map((s, i) => (
                    <div key={s.name}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-medium">{s.name}</span>
                        <span className={s.ok ? "text-emerald-400" : "text-amber-500"}>{s.match}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${s.match}%` }}
                          transition={{ duration: 1, delay: 0.3 + i * 0.1, ease: "easeOut" }}
                          className={`h-full rounded-full ${s.ok ? "bg-emerald-400" : "bg-amber-500"}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    AI-generated in 12s
                  </div>
                  <div className="text-xs text-amber-500 font-medium">View roadmap →</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section data-testid="features-section">
        <div className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">How it works</div>
        <h2 className="font-heading text-3xl lg:text-4xl tracking-tight font-medium mb-10 max-w-2xl">
          Four moves from resume to verified hire-ready.
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="glass rounded-2xl p-6 hover:-translate-y-1 transition-transform"
              data-testid={`feature-${i}`}
            >
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-amber-500" strokeWidth={1.5} />
              </div>
              <div className="font-heading text-lg font-medium mb-2">{f.title}</div>
              <div className="text-sm text-muted-foreground leading-relaxed">{f.desc}</div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="pb-20">
        <div className="glass rounded-3xl p-10 lg:p-14 flex flex-col lg:flex-row gap-8 lg:items-center lg:justify-between">
          <div>
            <h3 className="font-heading text-2xl lg:text-3xl font-medium max-w-xl tracking-tight">
              Stop guessing what recruiters want. Let AI map your exact path.
            </h3>
            <p className="text-muted-foreground mt-3">Free to start. No credit card. PDF in, certified resume out.</p>
          </div>
          <Link
            to="/signup"
            data-testid="cta-bottom"
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black font-semibold rounded-lg px-6 py-3 self-start lg:self-auto shadow-[0_0_25px_rgba(245,158,11,0.4)]"
          >
            Create your account <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
