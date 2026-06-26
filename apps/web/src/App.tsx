import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  Crosshair,
  Home,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  MessageSquarePlus,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { pixelRevealCount, type AnswerResult, type LeaderboardEntry, type PublicQuestion, type Question, type SuggestedAnswer } from "@anime-master/shared";
import homeBg1 from "./assets/home/bg-frame-1.png";
import homeBg2 from "./assets/home/bg-frame-2.png";
import homeBg3 from "./assets/home/bg-frame-3.png";
import homeBg4 from "./assets/home/bg-frame-4.png";

type Page = "home" | "quiz" | "result" | "leaderboard" | "admin";
type Stats = { questions: { fill: number; choice: number; pixel: number }; subjects: number; characters: number };
type QuizStartResponse = { sessionId: string; playerKey: string; questions: PublicQuestion[] };

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:3000";
const PLAYER_KEY = "anime-master.playerKey.v1";
const HOME_BACKGROUND_IMAGES = [homeBg1, homeBg2, homeBg3, homeBg4] as const;

function getPlayerKey() {
  const current = localStorage.getItem(PLAYER_KEY);
  if (current) return current;
  const next = `player-${crypto.randomUUID()}`;
  localStorage.setItem(PLAYER_KEY, next);
  return next;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText);
  }
  return response.json() as Promise<T>;
}

function App() {
  const [page, setPage] = useState<Page>("home");
  const [stats, setStats] = useState<Stats | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [quiz, setQuiz] = useState<QuizStartResponse | null>(null);
  const [latestResult, setLatestResult] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = async () => {
    const [nextStats, nextLeaderboard] = await Promise.all([
      api<Stats>("/api/stats"),
      api<LeaderboardEntry[]>("/api/leaderboard"),
    ]);
    setStats(nextStats);
    setLeaderboard(nextLeaderboard);
  };

  useEffect(() => {
    refresh().catch((reason) => setError(`无法连接 API：${String(reason.message ?? reason)}`));
  }, []);

  const navigate = (next: Page) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startQuiz = async () => {
    setLoading(true);
    setError("");
    try {
      const next = await api<QuizStartResponse>("/api/quiz/start", {
        method: "POST",
        body: JSON.stringify({ playerKey: getPlayerKey() }),
      });
      setQuiz(next);
      setLatestResult(null);
      navigate("quiz");
    } catch (reason) {
      setError(`开始测试失败：${String((reason as Error).message)}`);
    } finally {
      setLoading(false);
    }
  };

  const finishQuiz = (entry: LeaderboardEntry) => {
    setLatestResult(entry);
    setLeaderboard((current) => [entry, ...current].sort((a, b) => b.totalScore - a.totalScore));
    navigate("result");
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => navigate("home")} aria-label="返回首页">
          <Sparkles size={24} />
          <span>动漫高手</span>
        </button>
        <nav className="nav-actions" aria-label="主导航">
          <button className={page === "home" ? "active" : ""} onClick={() => navigate("home")}>
            <Home size={18} />
            首页
          </button>
          <button className={page === "leaderboard" ? "active" : ""} onClick={() => navigate("leaderboard")}>
            <Trophy size={18} />
            排行榜
          </button>
          <button className={page === "admin" ? "active" : ""} onClick={() => navigate("admin")}>
            <LayoutDashboard size={18} />
            管理
          </button>
        </nav>
      </header>

      <main>
        {error && <div className="error-banner">{error}</div>}
        {page === "home" && <HomePage stats={stats} leaderboard={leaderboard} loading={loading} onStart={startQuiz} onLeaderboard={() => navigate("leaderboard")} onAdmin={() => navigate("admin")} />}
        {page === "quiz" && <QuizPage quiz={quiz} onFinish={finishQuiz} onRetry={startQuiz} />}
        {page === "result" && latestResult && <ResultPage entry={latestResult} onRetry={startQuiz} onLeaderboard={() => navigate("leaderboard")} />}
        {page === "leaderboard" && <LeaderboardPage leaderboard={leaderboard} />}
        {page === "admin" && <AdminPage onRefresh={refresh} />}
      </main>
    </div>
  );
}

function HomePage({
  stats,
  leaderboard,
  loading,
  onStart,
  onLeaderboard,
  onAdmin,
}: {
  stats: Stats | null;
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  onStart: () => void;
  onLeaderboard: () => void;
  onAdmin: () => void;
}) {
  const total = stats ? stats.questions.fill + stats.questions.choice + stats.questions.pixel : 0;
  const topRanks = leaderboard.slice(0, 5);
  return (
    <section className="home-command">
      <HomeBackground />
      <div className="home-visual" aria-hidden="true">
        <div className="home-rail">
          <strong>01</strong>
          <span>READY</span>
        </div>
      </div>

      <div className="hero-panel">
        <div className="panel-label">
          <span>进入挑战</span>
          <small>RANDOM RUN</small>
        </div>
        <div className="hero-mark">
          <Sparkles size={70} strokeWidth={1.4} />
        </div>
        <h1>随机挑战</h1>
        <p className="lead">从题库中随机抽题，完成填空、多图多选与色块猜图。提交昵称后，成绩会进入排行榜。</p>
        <div className="hero-signal" aria-label="题库状态">
          <span>SUBJECTS {stats?.subjects ?? "--"}</span>
          <span>CHARACTERS {stats?.characters ?? "--"}</span>
          <span>QUESTIONS {stats ? total : "--"}</span>
        </div>
        <div className="hero-actions">
          <button className="primary-btn" onClick={onStart} disabled={loading}>
            {loading ? <Loader2 className="spin" size={18} /> : <ListChecks size={18} />}
            开始挑战
          </button>
          <button className="ghost-btn" onClick={onLeaderboard}>
            <Trophy size={18} />
            查看排行榜
          </button>
        </div>
      </div>

      <aside className="side-stack">
        <div className="stat-panel">
          <div className="panel-label">
            <span>题库概况</span>
            <small>POOL STATUS</small>
          </div>
          <div className="pool-total">
            <strong>{stats ? total.toLocaleString("zh-CN") : "--"}</strong>
            <span>道已启用题目</span>
          </div>
          <div className="difficulty-bars" aria-label="题型分布">
            <i style={{ width: stats && total ? `${(stats.questions.fill / total) * 100}%` : "33%" }} />
            <i style={{ width: stats && total ? `${(stats.questions.choice / total) * 100}%` : "33%" }} />
            <i style={{ width: stats && total ? `${(stats.questions.pixel / total) * 100}%` : "34%" }} />
          </div>
          <div className="stat-row">
            <span>填空 {stats?.questions.fill ?? "--"}</span>
            <span>选择 {stats?.questions.choice ?? "--"}</span>
            <span>色块 {stats?.questions.pixel ?? "--"}</span>
          </div>
        </div>

        <div className="rank-preview">
          <div className="section-title">
            <Crosshair size={20} />
            <h2>排行榜</h2>
          </div>
          {topRanks.map((entry, index) => (
            <div className="mini-rank" key={entry.id}>
              <span>#{index + 1}</span>
              <strong>{entry.nickname}</strong>
              <em>{entry.totalScore} 分</em>
            </div>
          ))}
          {leaderboard.length === 0 && <p className="muted">还没有成绩记录。</p>}
          <button className="ghost-btn panel-action" onClick={onLeaderboard}>
            查看完整排行榜
          </button>
        </div>
      </aside>

      <div className="home-card-row">
        <button className="home-action-card" onClick={onStart} disabled={loading}>
          <ListChecks size={26} />
          <span>随机测试</span>
          <small>填空 / 选择 / 色块</small>
        </button>
        <button className="home-action-card" onClick={onLeaderboard}>
          <Trophy size={26} />
          <span>成绩排行</span>
          <small>查看最高分记录</small>
        </button>
        <button className="home-action-card" onClick={onAdmin}>
          <LayoutDashboard size={26} />
          <span>管理后台</span>
          <small>题目与答案审议</small>
        </button>
      </div>
    </section>
  );
}

function HomeBackground() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const frameInterval = 1000 / 24;
    const startedAt = performance.now();
    let lastFrameAt = 0;
    let raf = 0;

    const render = (now: number) => {
      if (now - lastFrameAt >= frameInterval) {
        const seconds = (now - startedAt) / 1000;
        const activeFrame = Math.floor(seconds * 0.8) % HOME_BACKGROUND_IMAGES.length;
        root.dataset.frame = String(activeFrame);
        root.style.setProperty("--bg-x", `${Math.sin(seconds * 0.42) * 16}px`);
        root.style.setProperty("--bg-y", `${Math.cos(seconds * 0.31) * 8}px`);
        root.style.setProperty("--bg-scale", String(1.035 + Math.sin(seconds * 0.22) * 0.012));
        root.style.setProperty("--scan-x", `${(seconds * 14) % 120}%`);
        lastFrameAt = now;
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="home-bg-carousel" ref={rootRef} data-frame="0" aria-hidden="true">
      {HOME_BACKGROUND_IMAGES.map((image, index) => (
        <span key={image} className={`home-bg-frame frame-${index}`} style={{ backgroundImage: `url(${image})` }} />
      ))}
      <i className="home-bg-scan" />
    </div>
  );
}

function QuizPage({ quiz, onFinish, onRetry }: { quiz: QuizStartResponse | null; onFinish: (entry: LeaderboardEntry) => void; onRetry: () => void }) {
  const questions = quiz?.questions ?? [];
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [selectedChoiceIds, setSelectedChoiceIds] = useState<string[]>([]);
  const [scores, setScores] = useState({ fill: 0, choice: 0, pixel: 0 });
  const [feedback, setFeedback] = useState("");
  const [currentResult, setCurrentResult] = useState<AnswerResult | null>(null);
  const [suggestionStatus, setSuggestionStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [nickname, setNickname] = useState("");
  const [pixelAttempts, setPixelAttempts] = useState<Record<string, number>>({});
  const [tileOrders, setTileOrders] = useState<Record<string, number[]>>({});

  useEffect(() => {
    setIndex(0);
    setAnswer("");
    setSelectedChoiceIds([]);
    setScores({ fill: 0, choice: 0, pixel: 0 });
    setFeedback("");
    setCurrentResult(null);
    setSuggestionStatus("");
    setNickname("");
    setPixelAttempts({});
    setTileOrders({});
  }, [quiz?.sessionId]);

  const question = questions[index];
  const done = index >= questions.length;
  const totalScore = scores.fill + scores.choice + scores.pixel;

  const tileOrder = useMemo(() => {
    if (!question || question.type !== "pixel") return [];
    if (tileOrders[question.id]) return tileOrders[question.id];
    const next = Array.from({ length: 24 }, (_, tile) => tile).sort(() => Math.random() - 0.5);
    setTileOrders((current) => ({ ...current, [question.id]: next }));
    return next;
  }, [question, tileOrders]);

  if (!quiz || questions.length === 0) {
    return (
      <section className="center-panel">
        <h1>还没有可用测试</h1>
        <p className="muted">请确认 API 已启动，或先进入管理后台检查题库。</p>
        <button className="primary-btn" onClick={onRetry}>重新开始</button>
      </section>
    );
  }

  const resetForNext = () => {
    setAnswer("");
    setSelectedChoiceIds([]);
    setFeedback("");
    setCurrentResult(null);
    setSuggestionStatus("");
    setIndex((current) => current + 1);
  };

  const submitAnswer = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!question) return;
    setSubmitting(true);
    try {
      const result = await api<AnswerResult>(`/api/quiz/${quiz.sessionId}/questions/${question.id}/answer`, {
        method: "POST",
        body: JSON.stringify(question.type === "choice" ? { selectedChoiceIds } : { answer }),
      });
      setScores(result.sectionScores);
      setFeedback(formatFeedback(question, result));
      if (question.type === "pixel" && !result.finishedQuestion) {
        setPixelAttempts((current) => ({ ...current, [question.id]: (current[question.id] ?? 1) + 1 }));
        setAnswer("");
        return;
      }
      setCurrentResult(result);
    } catch (reason) {
      setFeedback(`提交失败：${String((reason as Error).message)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const submitSuggestion = async () => {
    if (!question || question.type !== "fill" || !answer.trim()) return;
    setSuggestionStatus("");
    try {
      await api<SuggestedAnswer>(`/api/quiz/${quiz.sessionId}/questions/${question.id}/suggestions`, {
        method: "POST",
        body: JSON.stringify({ answer }),
      });
      setSuggestionStatus("已提交给管理员审核。");
    } catch (reason) {
      setSuggestionStatus(`提交失败：${String((reason as Error).message)}`);
    }
  };

  const finish = async (event: FormEvent) => {
    event.preventDefault();
    if (!nickname.trim()) return;
    const entry = await api<LeaderboardEntry>(`/api/quiz/${quiz.sessionId}/finish`, {
      method: "POST",
      body: JSON.stringify({ nickname }),
    });
    onFinish(entry);
  };

  if (done) {
    return (
      <section className="center-panel result-card">
        <Award size={44} />
        <p className="eyebrow">本轮完成</p>
        <h1>{totalScore} 分</h1>
        <div className="score-breakdown">
          <span>填空 {scores.fill}</span>
          <span>选择 {scores.choice}</span>
          <span>色块 {scores.pixel}</span>
        </div>
        <form className="nickname-form" onSubmit={finish}>
          <input value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="留下昵称进入排行榜" maxLength={18} />
          <button className="primary-btn" type="submit">提交成绩</button>
        </form>
      </section>
    );
  }

  const currentAttempt = pixelAttempts[question.id] ?? 1;
  const maxSelections = question.requiredCount;
  const progress = Math.max(5, (index / Math.max(1, questions.length)) * 100);

  return (
    <section className="quiz-page">
      <div className="quiz-header">
        <div>
          <p className="eyebrow">{labelForType(question.type)} {index + 1} / {questions.length}</p>
          <h1>{question.prompt}</h1>
        </div>
        <div className="score-box">
          <span>{totalScore}</span>
          <small>当前分数</small>
        </div>
      </div>
      <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>

      {question.type === "fill" && (
        <form className="question-panel" onSubmit={submitAnswer}>
          <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="用逗号、顿号、空格或换行分隔多个答案" autoFocus disabled={Boolean(currentResult)} />
          <button className="primary-btn" type="submit" disabled={submitting || !answer.trim() || Boolean(currentResult)}>
            提交答案
          </button>
        </form>
      )}

      {question.type === "choice" && (
        <div className="question-panel">
          <div className="choice-grid">
            {question.choices.map((choice) => (
              <button key={choice.id} className={choiceClassName(choice.id, selectedChoiceIds, currentResult)} disabled={Boolean(currentResult)} onClick={() => {
                setSelectedChoiceIds((current) => {
                  if (current.includes(choice.id)) return current.filter((id) => id !== choice.id);
                  if (current.length >= maxSelections) return [...current.slice(1), choice.id];
                  return [...current, choice.id];
                });
              }}>
                <img src={choice.imageUrl} alt="" />
              </button>
            ))}
          </div>
          <button className="primary-btn" onClick={() => submitAnswer()} disabled={submitting || selectedChoiceIds.length !== maxSelections || Boolean(currentResult)}>
            提交选择
          </button>
        </div>
      )}

      {question.type === "pixel" && (
        <form className="question-panel" onSubmit={submitAnswer}>
          <PixelReveal imageUrl={question.imageUrl ?? ""} visible={currentResult?.revealAll ? 24 : pixelRevealCount(currentAttempt)} tileOrder={tileOrder} />
          <input value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="猜一个作品名或常见简称" disabled={Boolean(currentResult)} />
          <button className="primary-btn" type="submit" disabled={submitting || !answer.trim() || Boolean(currentResult)}>
            提交猜测
          </button>
        </form>
      )}

      {feedback && !currentResult && <div className="toast">{feedback}</div>}
      {currentResult && (
        <div className="answer-modal" role="dialog" aria-modal="true" aria-label="作答结果">
          <AnswerReviewPanel
            question={question}
            result={currentResult}
            feedback={feedback}
            rawAnswer={answer}
            suggestionStatus={suggestionStatus}
            onSuggest={submitSuggestion}
            onNext={resetForNext}
            isLast={index === questions.length - 1}
          />
        </div>
      )}
    </section>
  );
}

function choiceClassName(choiceId: string, selectedChoiceIds: string[], result: AnswerResult | null) {
  const names = ["image-choice"];
  if (selectedChoiceIds.includes(choiceId)) names.push("selected");
  if (result?.correctChoiceIds?.includes(choiceId)) names.push("correct");
  if (result?.correctChoiceIds && selectedChoiceIds.includes(choiceId) && !result.correctChoiceIds.includes(choiceId)) names.push("wrong");
  return names.join(" ");
}

function AnswerReviewPanel({
  question,
  result,
  feedback,
  rawAnswer,
  suggestionStatus,
  onSuggest,
  onNext,
  isLast,
}: {
  question: PublicQuestion;
  result: AnswerResult;
  feedback: string;
  rawAnswer: string;
  suggestionStatus: string;
  onSuggest: () => void;
  onNext: () => void;
  isLast: boolean;
}) {
  return (
    <div className="answer-review">
      <div>
        <p className="eyebrow">作答结果</p>
        <h2>{result.correct ? "本题完成" : "本题未完全命中"}</h2>
      </div>
      {feedback && <div className="modal-feedback">{feedback}</div>}
      {question.type === "fill" && (
        <>
          <AnswerChips title="你答对的答案" items={result.matchedAnswers ?? []} empty="这次没有命中已有答案。" />
          <AnswerChips title="当前答案库示例" items={(result.correctAnswers ?? []).slice(0, 12)} empty="暂无可展示答案。" />
          <div className="suggestion-box">
            <p>如果你认为自己的答案也应该算对，可以提交给管理员审核。</p>
            <button className="ghost-btn" type="button" onClick={onSuggest} disabled={!rawAnswer.trim() || suggestionStatus.startsWith("已提交")}>
              <MessageSquarePlus size={18} />
              提交我的答案
            </button>
            {suggestionStatus && <small>{suggestionStatus}</small>}
          </div>
        </>
      )}
      {question.type === "choice" && (
        <>
          <p className="muted">绿色边框是正确选项；红色边框是本次误选项。选对的每一项都会计分。</p>
          <AnswerChips title="正确答案" items={result.correctChoiceLabels ?? []} empty="暂无可展示答案。" />
        </>
      )}
      {question.type === "pixel" && <AnswerChips title="正确答案" items={result.correctAnswers ?? []} empty="暂无可展示答案。" />}
      <button className="primary-btn" type="button" onClick={onNext}>
        {isLast ? "查看成绩" : "下一题"}
      </button>
    </div>
  );
}

function AnswerChips({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="answer-chip-group">
      <strong>{title}</strong>
      <div>
        {items.length === 0 && <span className="muted">{empty}</span>}
        {items.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </div>
  );
}

function PixelReveal({ imageUrl, visible, tileOrder }: { imageUrl: string; visible: number; tileOrder: number[] }) {
  const revealed = new Set(tileOrder.slice(0, visible));
  return (
    <div className="pixel-board">
      <img src={imageUrl} alt="" />
      {Array.from({ length: 24 }, (_, index) => (
        <span key={index} className={revealed.has(index) ? "tile revealed" : "tile"} />
      ))}
    </div>
  );
}

function formatFeedback(question: PublicQuestion, result: AnswerResult) {
  if (question.type === "fill") return result.correct ? `命中 ${result.matchedCount} 个，+${result.scoreAwarded} 分` : `命中 ${result.matchedCount} 个，需要 ${result.requiredCount} 个`;
  if (question.type === "choice") return `命中 ${result.matchedCount}/${result.requiredCount} 个，+${result.scoreAwarded} 分`;
  if (result.correct) return `猜中了，+${result.scoreAwarded} 分`;
  if (result.finishedQuestion) return `未猜中，答案是：${result.correctAnswer}`;
  return "继续揭开更多色块";
}

function labelForType(type: PublicQuestion["type"]) {
  return type === "fill" ? "填空题" : type === "choice" ? "选择题" : "色块题";
}

function ResultPage({ entry, onRetry, onLeaderboard }: { entry: LeaderboardEntry; onRetry: () => void; onLeaderboard: () => void }) {
  return (
    <section className="center-panel result-card">
      <CheckCircle2 size={44} />
      <p className="eyebrow">成绩已记录</p>
      <h1>{entry.nickname} · {entry.totalScore} 分</h1>
      <div className="score-breakdown">
        <span>填空 {entry.sectionScores.fill}</span>
        <span>选择 {entry.sectionScores.choice}</span>
        <span>色块 {entry.sectionScores.pixel}</span>
      </div>
      <div className="hero-actions">
        <button className="primary-btn" onClick={onRetry}><RotateCcw size={18} />再答一次</button>
        <button className="ghost-btn" onClick={onLeaderboard}><Trophy size={18} />排行榜</button>
      </div>
    </section>
  );
}

function LeaderboardPage({ leaderboard }: { leaderboard: LeaderboardEntry[] }) {
  return (
    <section className="wide-panel page-panel">
      <div className="section-title">
        <Trophy size={22} />
        <h1>动漫高手排行榜</h1>
      </div>
      <div className="leaderboard-table">
        {leaderboard.length === 0 && <p className="muted">暂无成绩记录。</p>}
        {leaderboard.map((entry, index) => (
          <div className="leaderboard-row" key={entry.id}>
            <span className="rank">#{index + 1}</span>
            <strong>{entry.nickname}</strong>
            <span>{entry.totalScore} 分</span>
            <span>填 {entry.sectionScores.fill} / 选 {entry.sectionScores.choice} / 色 {entry.sectionScores.pixel}</span>
            <small>{new Date(entry.completedAt).toLocaleString("zh-CN")}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function adminAnswerItems(question: Question) {
  if (question.type === "choice") {
    return question.choices.filter((choice) => choice.isCorrect).map((choice) => choice.label ?? choice.id);
  }
  return question.answers.map((answer) => {
    const aliases = answer.aliases.length > 0 ? `（${answer.aliases.slice(0, 3).join(" / ")}）` : "";
    return `${answer.text}${aliases}`;
  });
}

function AdminPage({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedAnswer[]>([]);
  const [filter, setFilter] = useState<"all" | PublicQuestion["type"]>("all");
  const [message, setMessage] = useState("");

  const loadQuestions = async () => {
    const next = await api<Question[]>("/api/admin/questions");
    setQuestions(next);
  };

  const loadSuggestions = async () => {
    const next = await api<SuggestedAnswer[]>("/api/admin/answer-suggestions");
    setSuggestions(next);
  };

  const login = async (event: FormEvent) => {
    event.preventDefault();
    await api("/api/admin/login", { method: "POST", body: JSON.stringify({ username, password }) });
    setLoggedIn(true);
    await Promise.all([loadQuestions(), loadSuggestions()]);
  };

  const toggleQuestion = async (question: Question) => {
    const next = await api<Question>(`/api/admin/questions/${question.id}`, {
      method: "PATCH",
      body: JSON.stringify({ enabled: !question.enabled }),
    });
    setQuestions((current) => current.map((item) => (item.id === next.id ? next : item)));
    await onRefresh();
  };

  const runImport = async () => {
    const result = await api<{ message: string }>("/api/admin/imports/bangumi", { method: "POST", body: "{}" });
    setMessage(result.message);
    await loadQuestions();
    await loadSuggestions();
    await onRefresh();
  };

  const reviewSuggestion = async (suggestion: SuggestedAnswer, action: "approve" | "reject") => {
    await api(`/api/admin/answer-suggestions/${suggestion.id}/${action}`, { method: "POST", body: "{}" });
    await Promise.all([loadQuestions(), loadSuggestions()]);
    setMessage(action === "approve" ? "已把用户答案加入答案库。" : "已驳回用户答案。");
  };

  const logout = async () => {
    await api("/api/admin/logout", { method: "POST", body: "{}" });
    setLoggedIn(false);
    setQuestions([]);
    setSuggestions([]);
  };

  if (!loggedIn) {
    return (
      <section className="center-panel login-panel">
        <KeyRound size={38} />
        <h1>管理员入口</h1>
        <p className="muted">本地演示账号：admin，密码：anime-admin</p>
        <form onSubmit={login}>
          <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="用户名" />
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="密码" />
          <button className="primary-btn" type="submit">进入后台</button>
        </form>
      </section>
    );
  }

  const visible = questions.filter((question) => filter === "all" || question.type === filter);
  const counts = {
    fill: questions.filter((question) => question.type === "fill" && question.enabled).length,
    choice: questions.filter((question) => question.type === "choice" && question.enabled).length,
    pixel: questions.filter((question) => question.type === "pixel" && question.enabled).length,
  };

  return (
    <section className="admin-page">
      <div className="admin-head">
        <div>
          <p className="eyebrow">题库后台</p>
          <h1>统一题库管理</h1>
          <p className="muted">启用题：填空 {counts.fill} / 选择 {counts.choice} / 色块 {counts.pixel}</p>
        </div>
        <div className="hero-actions">
          <button className="ghost-btn" onClick={runImport}>重建 seed 题库</button>
          <button className="ghost-btn" onClick={logout}><LogOut size={18} />退出</button>
        </div>
      </div>
      {message && <div className="notice">{message}</div>}
      <section className="suggestion-review">
        <div className="section-title">
          <MessageSquarePlus size={20} />
          <h2>用户补充答案</h2>
        </div>
        {suggestions.filter((item) => item.status === "pending").length === 0 && <p className="muted">暂无待审核答案。</p>}
        {suggestions.filter((item) => item.status === "pending").map((suggestion) => (
          <article className="suggestion-row" key={suggestion.id}>
            <div>
              <strong>{suggestion.rawAnswer}</strong>
              <small>{suggestion.questionPrompt}</small>
              <div className="admin-answer-list">
                {suggestion.normalizedAnswers.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>
            <div className="suggestion-actions">
              <button className="toggle-on" onClick={() => reviewSuggestion(suggestion, "approve")}>通过</button>
              <button className="toggle-off" onClick={() => reviewSuggestion(suggestion, "reject")}>驳回</button>
            </div>
          </article>
        ))}
      </section>
      <div className="segmented">
        {(["all", "fill", "choice", "pixel"] as const).map((item) => (
          <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
            {item === "all" ? "全部" : labelForType(item)}
          </button>
        ))}
      </div>
      <div className="question-list">
        {visible.slice(0, 120).map((question) => (
          <article className="question-row" key={question.id}>
            <div>
              <span className="pill">{labelForType(question.type)}</span>
              <strong>{question.prompt}</strong>
              <small>{question.tags.join(" / ")} · {question.requiredCount} 个正确项</small>
              <div className="admin-answer-list" aria-label="题目答案">
                {adminAnswerItems(question).slice(0, 12).map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>
            <button className={question.enabled ? "toggle-on" : "toggle-off"} onClick={() => toggleQuestion(question)}>
              {question.enabled ? "启用" : "停用"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export default App;
