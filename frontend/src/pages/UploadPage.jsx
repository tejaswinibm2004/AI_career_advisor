import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Upload as UploadIcon, FileText, Loader2, CheckCircle2, ArrowRight, Briefcase } from "lucide-react";

const Dropzone = ({ label, onFile, status, accentIcon: Icon, testId }) => {
  const ref = useRef(null);
  const [drag, setDrag] = useState(false);
  return (
    <div
      data-testid={testId}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      onClick={() => ref.current?.click()}
      className={`cursor-pointer border-2 border-dashed rounded-2xl p-10 sm:p-12 flex flex-col items-center justify-center text-center transition-all
        ${drag ? "border-amber-500 bg-amber-500/5" : "border-white/15 bg-white/[0.02] hover:bg-white/[0.05] hover:border-amber-500/50"}`}
    >
      <input ref={ref} type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-amber-500" strokeWidth={1.5} />
      </div>
      <div className="font-heading text-lg font-medium mb-1">{label}</div>
      <div className="text-sm text-muted-foreground mb-3">Drag & drop a PDF, or click to browse</div>
      {status?.uploading && (
        <div className="flex items-center gap-2 text-amber-500 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Uploading…</div>
      )}
      {status?.done && (
        <div className="flex items-center gap-2 text-emerald-400 text-sm"><CheckCircle2 className="w-4 h-4" /> {status.chars} chars extracted</div>
      )}
    </div>
  );
};

export default function UploadPage() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [resumeStatus, setResumeStatus] = useState({});
  const [jdStatus, setJdStatus] = useState({});

  const upload = async (file, endpoint, setStatus) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only PDF files are supported");
      return;
    }
    setStatus({ uploading: true });
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post(endpoint, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setStatus({ done: true, chars: data.chars });
      toast.success("Uploaded");
      refreshProfile();
    } catch (err) {
      setStatus({});
      toast.error(err?.response?.data?.detail || "Upload failed");
    }
  };

  const ready = resumeStatus.done && jdStatus.done;

  return (
    <div className="space-y-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-xs tracking-[0.2em] uppercase text-amber-500">Step 1</div>
        <h1 className="font-heading text-4xl sm:text-5xl font-semibold mt-2 tracking-tighter">Upload your documents</h1>
        <p className="text-muted-foreground mt-2 max-w-xl">Both files stay private. We parse text only — no storage of original PDFs.</p>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-6">
        <Dropzone label="Your Resume (PDF)" testId="dropzone-resume" accentIcon={FileText} status={resumeStatus} onFile={(f) => upload(f, "/upload/resume", setResumeStatus)} />
        <Dropzone label="Job Description (PDF)" testId="dropzone-jd" accentIcon={Briefcase} status={jdStatus} onFile={(f) => upload(f, "/upload/jd", setJdStatus)} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          data-testid="continue-to-analysis"
          disabled={!ready}
          onClick={() => navigate("/analysis")}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold rounded-lg px-6 py-3 shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-colors"
        >
          Continue to analysis <ArrowRight className="w-4 h-4" />
        </button>
        <span className="text-sm text-muted-foreground">{ready ? "Both files ready." : "Upload both files to continue."}</span>
      </div>
    </div>
  );
}
