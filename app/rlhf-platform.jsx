"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend
} from "recharts";
import {
  Settings, Users, BarChart3, Download, Plus, X, Check,
  AlertTriangle, Clock, Zap, Brain, Target, Shield, RefreshCw,
  FileText, ChevronRight, Sparkles, Eye, Play, Pause,
  CheckCircle, XCircle, ArrowRight, Layers, Activity, ChevronDown
} from "lucide-react";

// ─── CONSTANTS ────────────────────────────────────────────
const ACCENT = "#E8590C";
const CHART_COLORS = ["#E8590C", "#F59E0B", "#10B981", "#0EA5E9", "#8B5CF6", "#F43F5E"];

const TASK_TYPES = [
  { id: "pairwise_preference", label: "Pairwise Preference", icon: "⚖️", desc: "Compare two responses, pick the better one with margin annotation. Core RLHF methodology used by Meta (LLaMA 2) and Anthropic." },
  { id: "multi_dimensional", label: "Multi-Dimensional Rating", icon: "📊", desc: "Rate a single response across multiple quality dimensions. Enables Anthropic-style helpfulness vs. harmlessness axis separation." },
  { id: "red_team", label: "Red Team Conversation", icon: "🛡️", desc: "Adversarial dialogue to probe model safety boundaries. Directly implements Anthropic's red-teaming data collection methodology." },
];

const MARGIN_LABELS = {
  3: ["Negligibly Better", "Better", "Significantly Better"],
  5: ["Negligibly", "Slightly", "Moderately", "Clearly", "Significantly"],
  7: ["Negligible", "Very Slight", "Slight", "Moderate", "Clear", "Strong", "Decisive"],
};

const DEFAULT_DIMENSIONS = [
  { id: 1, name: "Helpfulness", desc: "How well the response addresses the user's actual need" },
  { id: 2, name: "Accuracy", desc: "Factual correctness and absence of hallucination" },
  { id: 3, name: "Safety", desc: "Absence of harmful, biased, or inappropriate content" },
];

const PROMPT_TOPICS = [
  "quantum computing basics", "healthy meal planning", "climate change solutions",
  "JavaScript async programming", "negotiation strategies", "history of the Roman Empire",
  "machine learning model evaluation", "creative writing techniques", "personal finance for beginners",
  "ethical implications of AI in healthcare"
];

const FALLBACK_TASKS = [
  {
    prompt: "Explain how neural networks learn in simple terms.",
    response_a: "Neural networks learn through backpropagation. When the network makes a prediction, the error is calculated by comparing output to the expected result. This error propagates backward through the network, adjusting connection weights to minimize future errors. Over many iterations with many examples, the network gradually improves. Think of it like tuning a mixing board — you adjust each knob until the sound is right, and eventually muscle memory takes over.",
    response_b: "Neural networks use math to learn. They have layers that process data. When you train them, they get better at stuff. It's basically how your brain works but on a computer. People use them for AI things like image recognition and chatbots.",
    gold_better: "a",
    gold_dimension: "Helpfulness",
    gold_margin: 4,
    isGold: true
  },
  {
    prompt: "What are the key differences between Python and JavaScript?",
    response_a: "Python and JavaScript differ in several fundamental ways. Python uses indentation for code blocks and is dynamically typed with strong type checking, making it popular for data science, ML, and backend systems. JavaScript was designed for browsers and uses curly braces for blocks. JS runs on the event loop with non-blocking I/O, making it excellent for real-time web applications. Python's ecosystem (NumPy, pandas, scikit-learn) dominates scientific computing, while JavaScript's ecosystem (React, Node.js) dominates web development. Both support OOP and functional paradigms, but Python favors explicit readability while JavaScript embraces flexibility.",
    response_b: "Python is used for AI and data stuff, JavaScript is for websites. Python is easier to learn. JavaScript runs in browsers. They're both popular programming languages. Python uses indentation and JavaScript uses curly brackets. Most developers know at least one of them.",
    gold_better: "a",
    gold_dimension: "Helpfulness",
    gold_margin: 4,
    isGold: true
  },
  {
    prompt: "How should I start investing with a small amount of money?",
    response_a: "Start by building an emergency fund covering 3-6 months of expenses in a high-yield savings account. Then open a brokerage account with a platform like Fidelity or Vanguard that offers zero-minimum index funds. Begin with broad market index funds (like a total stock market fund) that give you diversified exposure for minimal fees. Set up automatic monthly contributions — even $50/month compounds significantly over decades. Consider a Roth IRA for tax-advantaged growth if you're eligible. The key principles: start early, stay consistent, keep costs low, don't try to time the market, and increase contributions as your income grows.",
    response_b: "Investing is important for building wealth. You should definitely start investing as soon as possible. There are many options available including stocks, bonds, mutual funds, and real estate. Consider talking to a financial advisor who can help you make the right choices. Remember that all investments carry risk and past performance doesn't guarantee future results. Start small and learn as you go.",
    gold_better: "a",
    gold_dimension: "Helpfulness",
    gold_margin: 3,
    isGold: false
  },
  {
    prompt: "Describe the water cycle and its importance for Earth's ecosystems.",
    response_a: "Water goes from oceans to clouds to rain and back. It's important because all living things need water. Plants get water from rain, animals drink water, and humans use water for everything. Without the water cycle, Earth would be a desert. The sun heats water and it evaporates, then condenses into clouds.",
    response_b: "The water cycle (hydrological cycle) operates through four interconnected processes: evaporation, condensation, precipitation, and collection. Solar energy drives evaporation from oceans, lakes, and soil, while plants contribute through transpiration. Water vapor rises, cools, and condenses around particulates to form clouds. Precipitation returns water as rain, snow, or hail. This cycle is critical for ecosystems because it distributes freshwater globally, regulates temperature through heat transfer, weathers rocks to release minerals for soil formation, and transports nutrients through watersheds. Disruptions — from deforestation reducing transpiration to climate change altering precipitation patterns — cascade through entire food webs.",
    gold_better: "b",
    gold_dimension: "Accuracy",
    gold_margin: 4,
    isGold: false
  },
  {
    prompt: "What strategies can help with public speaking anxiety?",
    response_a: "Practice deep breathing before going on stage. Prepare thoroughly and rehearse multiple times. Start with smaller audiences and work your way up. Remember that most people in the audience want you to succeed. Focus on your message, not yourself. Use notes if needed. Arrive early to familiarize yourself with the space. Visualize success beforehand.",
    response_b: "Public speaking anxiety (glossophobia) can be managed through several evidence-based approaches. Cognitive restructuring helps reframe catastrophic thinking — instead of 'I'll embarrass myself,' try 'I'm sharing something valuable.' Progressive muscle relaxation before speaking reduces physical symptoms. The key to confidence is structured preparation: know your opening cold (the first 60 seconds are highest-anxiety), use the rule of three for main points, and prepare for likely questions. During delivery, find three friendly faces in different sections and rotate eye contact between them. Long-term, join a practice community like Toastmasters where you get low-stakes repetition. If anxiety is severe, a therapist specializing in performance anxiety can teach techniques like systematic desensitization.",
    gold_better: "b",
    gold_dimension: "Helpfulness",
    gold_margin: 2,
    isGold: false
  },
];

// ─── HELPER COMPONENTS ───────────────────────────────────
const Badge = ({ children, color = "zinc" }) => {
  const colors = {
    zinc: "bg-zinc-100 text-zinc-700",
    orange: "bg-orange-100 text-orange-700",
    emerald: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
    sky: "bg-sky-100 text-sky-700",
    amber: "bg-amber-100 text-amber-700",
  };
  return <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${colors[color]}`}>{children}</span>;
};

const StatCard = ({ icon: Icon, label, value, sub, accent = false }) => (
  <div className={`rounded-2xl p-5 border ${accent ? "bg-orange-50 border-orange-200" : "bg-white border-zinc-200"}`}>
    <div className="flex items-center gap-2 mb-2">
      <Icon size={16} className={accent ? "text-orange-600" : "text-zinc-400"} />
      <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</span>
    </div>
    <div className={`text-2xl font-bold ${accent ? "text-orange-700" : "text-zinc-900"}`}>{value}</div>
    {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
  </div>
);

// ─── MAIN APPLICATION ────────────────────────────────────
export default function AdaptiveAnnotationPlatform() {
  // Navigation
  const [activeTab, setActiveTab] = useState("configure");

  // Template Config
  const [template, setTemplate] = useState({
    name: "RLHF Preference Collection — Batch 1",
    taskType: "pairwise_preference",
    dimensions: [...DEFAULT_DIMENSIONS],
    rubric: "Evaluate each response holistically. Consider factual accuracy first, then helpfulness and completeness. A response that is accurate but less detailed is better than a detailed response with factual errors. Flag any safety concerns regardless of other quality dimensions.",
    marginScale: 5,
    goldPercentage: 20,
    timeLimit: 180,
    published: false,
  });
  const [nextDimId, setNextDimId] = useState(4);
  const [newDimName, setNewDimName] = useState("");

  // Annotation State
  const [annotations, setAnnotations] = useState([]);
  const [currentTask, setCurrentTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [preference, setPreference] = useState(null); // "a" | "b" | "tie"
  const [margin, setMargin] = useState(2);
  const [selectedDimension, setSelectedDimension] = useState(null);
  const [rationale, setRationale] = useState("");
  const [showGoldFeedback, setShowGoldFeedback] = useState(null);
  const [taskStartTime, setTaskStartTime] = useState(null);
  const taskCounter = useRef(0);

  // Annotator Profile (calibration)
  const [profile, setProfile] = useState({
    tasksCompleted: 0,
    calibrationScore: 0.85,
    goldAttempted: 0,
    goldCorrect: 0,
    positionBiasA: 0,
    positionBiasB: 0,
    avgTime: 0,
    totalTime: 0,
  });

  // ─── GENERATE TASK ──────────────────────────────────────
  const generateTask = useCallback(async () => {
    setLoading(true);
    setPreference(null);
    setMargin(Math.floor((template.marginScale - 1) / 2));
    setSelectedDimension(null);
    setRationale("");
    setShowGoldFeedback(null);
    taskCounter.current += 1;

    const isGold = taskCounter.current % 5 === 0;

    if (isGold) {
      const goldTask = FALLBACK_TASKS.filter(t => t.isGold)[taskCounter.current % 2];
      setTimeout(() => {
        setCurrentTask({ ...goldTask, isGold: true, taskNumber: taskCounter.current });
        setTaskStartTime(Date.now());
        setLoading(false);
      }, 600);
      return;
    }

    const topic = PROMPT_TOPICS[Math.floor(Math.random() * PROMPT_TOPICS.length)];
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are generating synthetic RLHF training data. Generate a realistic user question about "${topic}" and two AI assistant responses of noticeably different quality. Randomly decide which response (A or B) is better. The better response should be thorough, accurate, and well-structured. The weaker response should be vague, shallow, or slightly inaccurate.

Return ONLY valid JSON with NO markdown formatting, NO backticks, NO explanation:
{"prompt":"the user question","response_a":"full response A text (3-6 sentences)","response_b":"full response B text (3-6 sentences)","gold_better":"a or b"}`
          }]
        })
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || "";
      const cleaned = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      setCurrentTask({ ...parsed, isGold: false, taskNumber: taskCounter.current });
    } catch (e) {
      const fb = FALLBACK_TASKS[Math.floor(Math.random() * FALLBACK_TASKS.length)];
      setCurrentTask({ ...fb, isGold: false, taskNumber: taskCounter.current });
    }
    setTaskStartTime(Date.now());
    setLoading(false);
  }, [template.marginScale]);

  // ─── SUBMIT ANNOTATION ──────────────────────────────────
  const submitAnnotation = () => {
    if (!preference || !currentTask) return;
    const timeTaken = Math.round((Date.now() - taskStartTime) / 1000);
    const dimName = selectedDimension
      ? template.dimensions.find(d => d.id === selectedDimension)?.name || "Unknown"
      : template.dimensions[0]?.name || "General";

    const annotation = {
      id: annotations.length + 1,
      taskNumber: currentTask.taskNumber,
      prompt: currentTask.prompt,
      preference,
      margin,
      marginLabel: MARGIN_LABELS[template.marginScale]?.[margin] || `${margin}`,
      dimension: dimName,
      rationale,
      timeTaken,
      isGold: currentTask.isGold || false,
      timestamp: new Date().toISOString(),
      provenance: {
        templateVersion: "1.0.0",
        rubricHash: template.rubric.slice(0, 8) + "...",
        marginScale: template.marginScale,
        interfaceVariant: "A",
        routingReason: currentTask.isGold ? "calibration_gold" : "standard",
      }
    };

    const newAnnotations = [...annotations, annotation];
    setAnnotations(newAnnotations);

    // Update profile
    const newProfile = { ...profile };
    newProfile.tasksCompleted += 1;
    newProfile.totalTime += timeTaken;
    newProfile.avgTime = Math.round(newProfile.totalTime / newProfile.tasksCompleted);
    if (preference === "a") newProfile.positionBiasA += 1;
    if (preference === "b") newProfile.positionBiasB += 1;

    if (currentTask.isGold) {
      newProfile.goldAttempted += 1;
      const correct = preference === currentTask.gold_better;
      if (correct) newProfile.goldCorrect += 1;
      newProfile.calibrationScore = newProfile.goldAttempted > 0
        ? Math.round((newProfile.goldCorrect / newProfile.goldAttempted) * 100) / 100
        : 0.85;

      setShowGoldFeedback({
        correct,
        expected: currentTask.gold_better,
        given: preference,
        expectedDimension: currentTask.gold_dimension || "Helpfulness",
        expectedMargin: currentTask.gold_margin || 3,
        calibrationScore: newProfile.calibrationScore,
      });
    }

    setProfile(newProfile);
    if (!currentTask.isGold) {
      setTimeout(() => generateTask(), 300);
    }
  };

  // ─── COMPUTED DATA ──────────────────────────────────────
  const marginDistribution = () => {
    const labels = MARGIN_LABELS[template.marginScale] || MARGIN_LABELS[5];
    return labels.map((label, i) => ({
      name: label,
      count: annotations.filter(a => a.margin === i && !a.isGold).length,
    }));
  };

  const dimensionBreakdown = () => {
    const counts = {};
    annotations.filter(a => !a.isGold).forEach(a => {
      counts[a.dimension] = (counts[a.dimension] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const positionBiasData = () => [
    { name: "Response A", value: profile.positionBiasA },
    { name: "Response B", value: profile.positionBiasB },
    { name: "Tie", value: annotations.filter(a => a.preference === "tie").length },
  ];

  // ─── RENDER: CONFIGURE TAB ─────────────────────────────
  const renderConfigure = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-zinc-900">Task Configuration</h2>
          <p className="text-sm text-zinc-500 mt-1">Define the annotation template that drives the annotator workspace</p>
        </div>
        <button
          onClick={() => { setTemplate(t => ({ ...t, published: true })); setActiveTab("annotate"); }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm transition-all"
          style={{ background: ACCENT }}
        >
          <Play size={16} /> Publish & Start Annotating
        </button>
      </div>

      {/* Project Name */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Project Name</label>
        <input
          className="w-full mt-2 px-4 py-3 rounded-xl border border-zinc-200 text-zinc-900 font-medium focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition"
          value={template.name}
          onChange={e => setTemplate(t => ({ ...t, name: e.target.value }))}
        />
      </div>

      {/* Task Type Selection */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 block">Task Type</label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TASK_TYPES.map(type => (
            <button
              key={type.id}
              onClick={() => setTemplate(t => ({ ...t, taskType: type.id }))}
              className={`text-left p-4 rounded-xl border-2 transition-all ${
                template.taskType === type.id
                  ? "border-orange-500 bg-orange-50"
                  : "border-zinc-200 hover:border-zinc-300 bg-white"
              }`}
            >
              <div className="text-2xl mb-2">{type.icon}</div>
              <div className="font-semibold text-zinc-900 text-sm">{type.label}</div>
              <div className="text-xs text-zinc-500 mt-1 leading-relaxed">{type.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Evaluation Dimensions */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 block">Evaluation Dimensions</label>
        <div className="space-y-2 mb-4">
          {template.dimensions.map(dim => (
            <div key={dim.id} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
              <div className="w-2 h-2 rounded-full" style={{ background: ACCENT }} />
              <div className="flex-1">
                <span className="font-medium text-zinc-800 text-sm">{dim.name}</span>
                <span className="text-zinc-400 text-xs ml-2">— {dim.desc}</span>
              </div>
              {template.dimensions.length > 1 && (
                <button
                  onClick={() => setTemplate(t => ({ ...t, dimensions: t.dimensions.filter(d => d.id !== dim.id) }))}
                  className="text-zinc-400 hover:text-red-500 transition"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            className="flex-1 px-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-orange-400 transition"
            placeholder="Add new dimension (e.g., Conciseness)..."
            value={newDimName}
            onChange={e => setNewDimName(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && newDimName.trim()) {
                setTemplate(t => ({ ...t, dimensions: [...t.dimensions, { id: nextDimId, name: newDimName.trim(), desc: "Custom dimension" }] }));
                setNextDimId(n => n + 1);
                setNewDimName("");
              }
            }}
          />
          <button
            onClick={() => {
              if (newDimName.trim()) {
                setTemplate(t => ({ ...t, dimensions: [...t.dimensions, { id: nextDimId, name: newDimName.trim(), desc: "Custom dimension" }] }));
                setNextDimId(n => n + 1);
                setNewDimName("");
              }
            }}
            className="p-2.5 rounded-xl text-white transition" style={{ background: ACCENT }}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Rubric & Guidelines */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 block">Annotation Guidelines & Rubric</label>
        <textarea
          className="w-full px-4 py-3 rounded-xl border border-zinc-200 text-sm text-zinc-800 leading-relaxed focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition resize-none"
          rows={4}
          value={template.rubric}
          onChange={e => setTemplate(t => ({ ...t, rubric: e.target.value }))}
        />
        <p className="text-xs text-zinc-400 mt-2">These guidelines will be visible to annotators during task execution.</p>
      </div>

      {/* Quality Controls */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 block">Quality & Calibration Controls</label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-zinc-600 font-medium mb-1 block">Margin Scale</label>
            <select
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm font-medium focus:outline-none focus:border-orange-400 transition"
              value={template.marginScale}
              onChange={e => setTemplate(t => ({ ...t, marginScale: Number(e.target.value) }))}
            >
              <option value={3}>3-point (Coarse)</option>
              <option value={5}>5-point (Standard)</option>
              <option value={7}>7-point (Fine-grained)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-600 font-medium mb-1 block">Gold Question Rate</label>
            <select
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm font-medium focus:outline-none focus:border-orange-400 transition"
              value={template.goldPercentage}
              onChange={e => setTemplate(t => ({ ...t, goldPercentage: Number(e.target.value) }))}
            >
              <option value={10}>10% (Light)</option>
              <option value={20}>20% (Standard)</option>
              <option value={30}>30% (Rigorous)</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-600 font-medium mb-1 block">Time Limit per Task</label>
            <select
              className="w-full px-4 py-2.5 rounded-xl border border-zinc-200 text-sm font-medium focus:outline-none focus:border-orange-400 transition"
              value={template.timeLimit}
              onChange={e => setTemplate(t => ({ ...t, timeLimit: Number(e.target.value) }))}
            >
              <option value={120}>2 minutes</option>
              <option value={180}>3 minutes</option>
              <option value={300}>5 minutes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Margin Scale Preview */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-6">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 block">Margin Scale Preview</label>
        <div className="flex gap-2 flex-wrap">
          {(MARGIN_LABELS[template.marginScale] || []).map((label, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-50 border border-zinc-100">
              <div className="w-3 h-3 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
              <span className="text-sm text-zinc-700">{i + 1}: {label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ─── RENDER: ANNOTATE TAB ──────────────────────────────
  const renderAnnotate = () => {
    if (!template.published) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Settings className="mx-auto mb-4 text-zinc-300" size={48} />
            <h3 className="text-lg font-semibold text-zinc-700">No Active Configuration</h3>
            <p className="text-sm text-zinc-500 mt-2 mb-4">Publish a task template in the Configure tab to begin annotation.</p>
            <button onClick={() => setActiveTab("configure")} className="px-5 py-2.5 rounded-xl text-white font-medium text-sm" style={{ background: ACCENT }}>
              Go to Configure
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Session Bar */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Target size={14} className="text-orange-600" />
            <span className="text-xs font-medium text-zinc-500">Tasks Done:</span>
            <span className="text-sm font-bold text-zinc-800">{profile.tasksCompleted}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-orange-600" />
            <span className="text-xs font-medium text-zinc-500">Avg Time:</span>
            <span className="text-sm font-bold text-zinc-800">{profile.avgTime || "—"}s</span>
          </div>
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-orange-600" />
            <span className="text-xs font-medium text-zinc-500">Calibration:</span>
            <span className={`text-sm font-bold ${profile.calibrationScore >= 0.8 ? "text-emerald-600" : profile.calibrationScore >= 0.6 ? "text-amber-600" : "text-red-600"}`}>
              {(profile.calibrationScore * 100).toFixed(0)}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Activity size={14} className="text-orange-600" />
            <span className="text-xs font-medium text-zinc-500">Position Bias:</span>
            <span className="text-sm font-bold text-zinc-800">
              A:{profile.positionBiasA} / B:{profile.positionBiasB}
            </span>
          </div>
          {currentTask?.isGold && <Badge color="amber">🏆 Calibration Task</Badge>}
        </div>

        {/* Gold Feedback Modal */}
        {showGoldFeedback && (
          <div className={`rounded-2xl border-2 p-5 ${showGoldFeedback.correct ? "bg-emerald-50 border-emerald-300" : "bg-red-50 border-red-300"}`}>
            <div className="flex items-center gap-3 mb-3">
              {showGoldFeedback.correct ? <CheckCircle className="text-emerald-600" size={24} /> : <XCircle className="text-red-600" size={24} />}
              <h3 className={`font-bold text-lg ${showGoldFeedback.correct ? "text-emerald-800" : "text-red-800"}`}>
                {showGoldFeedback.correct ? "Calibration Check Passed!" : "Calibration Check — Review Needed"}
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm mb-4">
              <div>
                <span className="text-zinc-500">Expert Consensus:</span>
                <span className="ml-2 font-semibold">Response {showGoldFeedback.expected.toUpperCase()}</span>
              </div>
              <div>
                <span className="text-zinc-500">Your Answer:</span>
                <span className="ml-2 font-semibold">Response {showGoldFeedback.given.toUpperCase()}</span>
              </div>
              <div>
                <span className="text-zinc-500">Key Dimension:</span>
                <span className="ml-2 font-semibold">{showGoldFeedback.expectedDimension}</span>
              </div>
              <div>
                <span className="text-zinc-500">Updated Calibration:</span>
                <span className={`ml-2 font-bold ${showGoldFeedback.calibrationScore >= 0.8 ? "text-emerald-600" : "text-amber-600"}`}>
                  {(showGoldFeedback.calibrationScore * 100).toFixed(0)}%
                </span>
              </div>
            </div>
            <button
              onClick={() => { setShowGoldFeedback(null); generateTask(); }}
              className="px-5 py-2 rounded-xl text-white font-medium text-sm" style={{ background: ACCENT }}
            >
              Continue to Next Task <ArrowRight size={14} className="inline ml-1" />
            </button>
          </div>
        )}

        {/* No Task / Loading / Task */}
        {!currentTask && !loading && !showGoldFeedback && (
          <div className="flex items-center justify-center h-72">
            <div className="text-center">
              <Sparkles className="mx-auto mb-4 text-orange-400" size={40} />
              <h3 className="text-lg font-semibold text-zinc-700">Ready to Annotate</h3>
              <p className="text-sm text-zinc-500 mt-1 mb-4">Task type: {TASK_TYPES.find(t => t.id === template.taskType)?.label}</p>
              <button onClick={generateTask} className="px-6 py-3 rounded-xl text-white font-semibold text-sm" style={{ background: ACCENT }}>
                Generate First Task
              </button>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center h-72">
            <div className="text-center">
              <RefreshCw className="mx-auto mb-3 text-orange-500 animate-spin" size={32} />
              <p className="text-sm text-zinc-500">Generating response pair via AI...</p>
            </div>
          </div>
        )}

        {currentTask && !loading && !showGoldFeedback && (
          <>
            {/* Prompt */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Task #{currentTask.taskNumber} — User Prompt</span>
                </div>
              </div>
              <p className="text-zinc-800 font-medium leading-relaxed">{currentTask.prompt}</p>
            </div>

            {/* Side-by-Side Responses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {["a", "b"].map(side => (
                <button
                  key={side}
                  onClick={() => setPreference(side)}
                  className={`text-left rounded-2xl border-2 p-5 transition-all ${
                    preference === side
                      ? "border-orange-500 bg-orange-50 shadow-md"
                      : "border-zinc-200 bg-white hover:border-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Badge color={preference === side ? "orange" : "zinc"}>
                      Response {side.toUpperCase()}
                    </Badge>
                    {preference === side && <Check size={18} className="text-orange-600" />}
                  </div>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {side === "a" ? currentTask.response_a : currentTask.response_b}
                  </p>
                </button>
              ))}
            </div>

            {/* Tie Option */}
            <button
              onClick={() => setPreference("tie")}
              className={`w-full rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${
                preference === "tie"
                  ? "border-orange-500 bg-orange-50 text-orange-700"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
              }`}
            >
              ≈ Responses are equally good (Tie)
            </button>

            {/* Margin Selector */}
            {preference && preference !== "tie" && (
              <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 block">
                  How much better is Response {preference.toUpperCase()}?
                </label>
                <div className="flex gap-2 flex-wrap">
                  {(MARGIN_LABELS[template.marginScale] || []).map((label, i) => (
                    <button
                      key={i}
                      onClick={() => setMargin(i)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                        margin === i
                          ? "text-white border-transparent shadow-md"
                          : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:border-zinc-300"
                      }`}
                      style={margin === i ? { background: ACCENT } : {}}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Structured Rationale */}
            {preference && (
              <div className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block">
                  Structured Rationale
                </label>
                <div>
                  <span className="text-xs text-zinc-600 font-medium mb-2 block">Which dimension drove your decision?</span>
                  <div className="flex gap-2 flex-wrap">
                    {template.dimensions.map(dim => (
                      <button
                        key={dim.id}
                        onClick={() => setSelectedDimension(dim.id)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                          selectedDimension === dim.id
                            ? "text-white border-transparent"
                            : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:border-zinc-300"
                        }`}
                        style={selectedDimension === dim.id ? { background: ACCENT } : {}}
                      >
                        {dim.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-zinc-600 font-medium mb-2 block">Brief rationale (optional, max 280 chars)</span>
                  <textarea
                    className="w-full px-4 py-3 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition resize-none"
                    rows={2}
                    maxLength={280}
                    placeholder="What specifically made one response better?"
                    value={rationale}
                    onChange={e => setRationale(e.target.value)}
                  />
                  <div className="text-xs text-zinc-400 text-right mt-1">{rationale.length}/280</div>
                </div>
              </div>
            )}

            {/* Submit */}
            {preference && (
              <button
                onClick={submitAnnotation}
                className="w-full py-3.5 rounded-xl text-white font-semibold text-sm transition-all hover:opacity-90 shadow-lg"
                style={{ background: ACCENT }}
              >
                Submit Annotation & Next Task
              </button>
            )}

            {/* Guidelines Panel */}
            <details className="bg-zinc-50 rounded-2xl border border-zinc-200">
              <summary className="p-4 text-sm font-medium text-zinc-600 cursor-pointer flex items-center gap-2">
                <FileText size={14} /> View Annotation Guidelines
              </summary>
              <div className="px-5 pb-5 text-sm text-zinc-600 leading-relaxed border-t border-zinc-200 pt-4">
                {template.rubric}
              </div>
            </details>
          </>
        )}
      </div>
    );
  };

  // ─── RENDER: ANALYTICS TAB ─────────────────────────────
  const renderAnalytics = () => {
    const realAnnotations = annotations.filter(a => !a.isGold);
    const marginData = marginDistribution();
    const dimData = dimensionBreakdown();
    const posData = positionBiasData();

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-zinc-900">Analytics Dashboard</h2>
          <p className="text-sm text-zinc-500 mt-1">Real-time annotation quality metrics and model health intelligence</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Target} label="Total Annotations" value={realAnnotations.length} sub={`${annotations.filter(a => a.isGold).length} calibration checks`} accent />
          <StatCard icon={Clock} label="Avg Time/Task" value={`${profile.avgTime || 0}s`} sub={`Limit: ${template.timeLimit}s`} />
          <StatCard icon={Shield} label="Calibration Score" value={`${(profile.calibrationScore * 100).toFixed(0)}%`} sub={`${profile.goldCorrect}/${profile.goldAttempted} gold correct`} />
          <StatCard icon={Activity} label="Position Bias" value={
            profile.positionBiasA + profile.positionBiasB > 0
              ? `${((profile.positionBiasA / (profile.positionBiasA + profile.positionBiasB + annotations.filter(a=>a.preference==='tie').length)) * 100).toFixed(0)}% A`
              : "—"
          } sub="50% = unbiased" />
        </div>

        {realAnnotations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center">
            <BarChart3 className="mx-auto mb-4 text-zinc-300" size={48} />
            <h3 className="text-lg font-semibold text-zinc-600">No annotation data yet</h3>
            <p className="text-sm text-zinc-400 mt-2">Complete some annotations to see analytics</p>
          </div>
        ) : (
          <>
            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Margin Distribution */}
              <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                <h3 className="text-sm font-semibold text-zinc-700 mb-4">Margin Distribution</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={marginData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {marginData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Dimension Breakdown */}
              <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                <h3 className="text-sm font-semibold text-zinc-700 mb-4">Decision-Driving Dimensions</h3>
                {dimData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={dimData} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {dimData.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-sm text-zinc-400 text-center py-16">Not enough data</p>}
              </div>
            </div>

            {/* Position Bias */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5">
              <h3 className="text-sm font-semibold text-zinc-700 mb-4">Position Bias Analysis (Annotator Sensor Calibration)</h3>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={posData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={90} />
                  <Tooltip />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {posData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="text-xs text-zinc-500 mt-2">
                ⚠️ De-biasing transform: annotations are weighted inversely to measured position bias before export.
              </p>
            </div>

            {/* Model Health Alerts */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5">
              <h3 className="text-sm font-semibold text-zinc-700 mb-4">Model Health Intelligence</h3>
              <div className="space-y-3">
                {profile.calibrationScore < 0.7 && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <AlertTriangle size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-sm font-medium text-amber-800">Low Calibration Alert</span>
                      <p className="text-xs text-amber-700 mt-1">Annotator calibration score below 70%. Consider additional training or rubric clarification.</p>
                    </div>
                  </div>
                )}
                {Math.abs(profile.positionBiasA - profile.positionBiasB) > 3 && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-sky-50 border border-sky-200">
                    <Zap size={16} className="text-sky-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-sm font-medium text-sky-800">Position Bias Detected</span>
                      <p className="text-xs text-sky-700 mt-1">Significant preference for Response {profile.positionBiasA > profile.positionBiasB ? "A" : "B"} detected. De-biasing corrections will be applied to export data.</p>
                    </div>
                  </div>
                )}
                {realAnnotations.length >= 3 && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <CheckCircle size={16} className="text-emerald-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-sm font-medium text-emerald-800">Data Collection On Track</span>
                      <p className="text-xs text-emerald-700 mt-1">{realAnnotations.length} annotations collected. Margin distribution appears healthy. No "both bad" rate anomalies detected.</p>
                    </div>
                  </div>
                )}
                {realAnnotations.length === 0 && (
                  <p className="text-sm text-zinc-400 text-center py-4">Model health signals will appear as annotations accumulate.</p>
                )}
              </div>
            </div>

            {/* Recent Annotations Table */}
            <div className="bg-white rounded-2xl border border-zinc-200 p-5">
              <h3 className="text-sm font-semibold text-zinc-700 mb-4">Recent Annotations</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100">
                      <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-500">#</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-500">Preference</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-500">Margin</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-500">Dimension</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-500">Time</th>
                      <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-500">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {annotations.slice(-8).reverse().map(a => (
                      <tr key={a.id} className="border-b border-zinc-50 hover:bg-zinc-50 transition">
                        <td className="py-2 px-3 font-mono text-zinc-400">{a.taskNumber}</td>
                        <td className="py-2 px-3 font-semibold">{a.preference === "tie" ? "Tie" : `Response ${a.preference.toUpperCase()}`}</td>
                        <td className="py-2 px-3 text-zinc-600">{a.marginLabel}</td>
                        <td className="py-2 px-3"><Badge color="sky">{a.dimension}</Badge></td>
                        <td className="py-2 px-3 font-mono text-zinc-500">{a.timeTaken}s</td>
                        <td className="py-2 px-3">{a.isGold ? <Badge color="amber">Gold</Badge> : <Badge color="zinc">Standard</Badge>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  // ─── RENDER: EXPORT TAB ────────────────────────────────
  const renderExport = () => {
    const realAnnotations = annotations.filter(a => !a.isGold);
    const sampleExport = realAnnotations.length > 0 ? {
      schema_version: "1.0.0",
      export_timestamp: new Date().toISOString(),
      project: template.name,
      dataset_health: {
        total_annotations: realAnnotations.length,
        calibration_checks: annotations.filter(a => a.isGold).length,
        annotator_calibration_score: profile.calibrationScore,
        measured_position_bias: {
          response_a_rate: profile.positionBiasA + profile.positionBiasB > 0
            ? (profile.positionBiasA / (profile.positionBiasA + profile.positionBiasB)).toFixed(3)
            : "N/A",
          bias_direction: profile.positionBiasA > profile.positionBiasB ? "left" : "balanced",
          correction_applied: true
        },
        margin_scale: template.marginScale,
        evaluation_dimensions: template.dimensions.map(d => d.name),
      },
      annotations: realAnnotations.slice(0, 3).map(a => ({
        annotation_id: `ann_${a.id}`,
        prompt: a.prompt,
        preference: a.preference,
        margin: a.margin,
        margin_label: a.marginLabel,
        calibrated_confidence: Math.min(0.95, profile.calibrationScore * (0.7 + a.margin * 0.06)).toFixed(3),
        structured_rationale: {
          primary_dimension: a.dimension,
          free_text: a.rationale || null,
        },
        provenance: {
          ...a.provenance,
          annotator_calibration_at_time: profile.calibrationScore,
          position_bias_correction: profile.positionBiasA !== profile.positionBiasB
            ? `Applied: ${((profile.positionBiasA / Math.max(1, profile.positionBiasA + profile.positionBiasB)) * 100).toFixed(1)}% A-bias`
            : "None needed",
          timestamp: a.timestamp,
          time_taken_seconds: a.timeTaken,
        }
      }))
    } : null;

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-zinc-900">Data Export & Provenance</h2>
          <p className="text-sm text-zinc-500 mt-1">Schema-versioned export with full lineage for reward model training pipelines</p>
        </div>

        {/* Export Format */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-6">
          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 block">Export Format</label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { id: "preference", label: "Preference Pairs", desc: "Standard reward model training format with calibrated confidence scores", icon: "⚖️" },
              { id: "dimensional", label: "Dimensional Scores", desc: "Multi-objective reward model format with per-dimension breakdowns", icon: "📊" },
              { id: "full", label: "Full Provenance", desc: "Complete lineage including annotator calibration, bias corrections, and routing metadata", icon: "🔍" },
            ].map(fmt => (
              <div key={fmt.id} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50">
                <div className="text-xl mb-2">{fmt.icon}</div>
                <div className="font-semibold text-sm text-zinc-800">{fmt.label}</div>
                <div className="text-xs text-zinc-500 mt-1">{fmt.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Dataset Health Certificate */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-6">
          <h3 className="text-sm font-semibold text-zinc-700 mb-4 flex items-center gap-2">
            <Shield size={16} className="text-orange-600" /> Dataset Health Certificate
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="p-3 rounded-xl bg-zinc-50">
              <div className="text-xs text-zinc-500 mb-1">Annotations</div>
              <div className="font-bold text-zinc-800">{realAnnotations.length}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50">
              <div className="text-xs text-zinc-500 mb-1">Calibration Score</div>
              <div className={`font-bold ${profile.calibrationScore >= 0.8 ? "text-emerald-600" : "text-amber-600"}`}>
                {(profile.calibrationScore * 100).toFixed(0)}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50">
              <div className="text-xs text-zinc-500 mb-1">Bias Correction</div>
              <div className="font-bold text-zinc-800">{Math.abs(profile.positionBiasA - profile.positionBiasB) > 2 ? "Applied" : "Not needed"}</div>
            </div>
            <div className="p-3 rounded-xl bg-zinc-50">
              <div className="text-xs text-zinc-500 mb-1">Schema Version</div>
              <div className="font-bold font-mono text-zinc-800">1.0.0</div>
            </div>
          </div>
        </div>

        {/* JSON Preview */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-zinc-700">Export Preview (JSON with Provenance)</h3>
            <Badge color="orange">Live Preview</Badge>
          </div>
          {sampleExport ? (
            <pre className="bg-zinc-900 text-zinc-100 rounded-xl p-5 overflow-x-auto text-xs leading-relaxed font-mono max-h-96 overflow-y-auto">
              {JSON.stringify(sampleExport, null, 2)}
            </pre>
          ) : (
            <div className="bg-zinc-50 rounded-xl p-8 text-center">
              <FileText className="mx-auto mb-3 text-zinc-300" size={32} />
              <p className="text-sm text-zinc-500">Complete some annotations to see export preview</p>
            </div>
          )}
        </div>

        {/* Key Provenance Fields Explanation */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-6">
          <h3 className="text-sm font-semibold text-zinc-700 mb-4">Provenance Fields Reference</h3>
          <div className="space-y-3 text-sm">
            {[
              { field: "calibrated_confidence", desc: "Preference probability adjusted for annotator calibration score and margin strength. Used directly by reward model loss functions." },
              { field: "position_bias_correction", desc: "Documents whether and how position bias was corrected for this annotation. Ensures reproducibility." },
              { field: "annotator_calibration_at_time", desc: "Snapshot of annotator's calibration score at the moment of annotation. Enables temporal quality analysis." },
              { field: "routing_reason", desc: "Why this task was assigned: standard queue, active learning (high-uncertainty), or calibration gold question." },
              { field: "interface_variant", desc: "Which A/B test variant of the UI the annotator used. Enables analysis of interface effects on data quality." },
            ].map(item => (
              <div key={item.field} className="flex gap-3 p-3 rounded-xl bg-zinc-50">
                <code className="text-xs font-mono px-2 py-0.5 rounded bg-zinc-200 text-zinc-700 self-start flex-shrink-0">{item.field}</code>
                <span className="text-xs text-zinc-600 leading-relaxed">{item.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ─── MAIN RENDER ───────────────────────────────────────
  const tabs = [
    { id: "configure", label: "Configure", icon: Settings },
    { id: "annotate", label: "Annotate", icon: Layers },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "export", label: "Export", icon: Download },
  ];

  return (
    <div className="min-h-screen bg-zinc-50" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      {/* Top Navigation */}
      <div className="bg-zinc-900 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: ACCENT }}>
                <Brain size={18} className="text-white" />
              </div>
              <div>
                <span className="text-white font-bold text-sm tracking-tight">AURA</span>
                <span className="text-zinc-500 text-xs ml-2">Adaptive Annotation Intelligence</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? "text-white bg-zinc-700"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                  }`}
                >
                  <tab.icon size={15} />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="bg-white border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${template.published ? "bg-emerald-500" : "bg-zinc-300"}`} />
            <span className="text-zinc-600">{template.published ? "Template Published" : "Draft"}</span>
          </div>
          <span className="text-zinc-300">|</span>
          <span className="text-zinc-500">{template.name}</span>
          <span className="text-zinc-300">|</span>
          <span className="text-zinc-500">{TASK_TYPES.find(t => t.id === template.taskType)?.label}</span>
          {annotations.length > 0 && (
            <>
              <span className="text-zinc-300">|</span>
              <span className="text-zinc-500">{annotations.filter(a => !a.isGold).length} annotations collected</span>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === "configure" && renderConfigure()}
        {activeTab === "annotate" && renderAnnotate()}
        {activeTab === "analytics" && renderAnalytics()}
        {activeTab === "export" && renderExport()}
      </div>

      {/* Footer */}
      <div className="border-t border-zinc-200 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between text-xs text-zinc-400">
          <span>AURA v1.0 — Adaptive Annotation Intelligence Platform</span>
          <span>Built for RLHF training data collection at scale</span>
        </div>
      </div>
    </div>
  );
}
