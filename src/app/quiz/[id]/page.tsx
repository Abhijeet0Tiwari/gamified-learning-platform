'use client';

import { useEffect, useState, use } from 'react';
import { useGameStore } from '@/lib/store';
import Link from 'next/link';
import ProgressBar from '@/components/shared/ProgressBar';
import { ChevronLeft, Timer, Shield, Sword, Heart, AlertCircle, HelpCircle, Check, X, ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Question {
  id: string;
  questionText: string;
  options: string[];
}

interface QuizFeedback {
  id: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  userAnswerIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface SubmitResult {
  score: number;
  totalQuestions: number;
  passed: boolean;
  xpEarned: number;
  levelUp: boolean;
  newLevel: number;
  questionsFeedback: QuizFeedback[];
}

export default function QuizScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { playSound, showXPToast, showLevelUp, setUser } = useGameStore();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [isBossBattle, setIsBossBattle] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Game state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  // Grading result
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [grading, setGrading] = useState(false);

  // Boss Battle Stats
  const [bossHP, setBossHP] = useState(100);
  const [playerHP, setPlayerHP] = useState(100);
  const [timeLeft, setTimeLeft] = useState(25); // seconds per question
  const [battleMessage, setBattleMessage] = useState('');
  const [shakeClass, setShakeClass] = useState('');

  // Boss descriptions
  const getBossName = () => {
    if (id.includes('html')) return 'HTML Golem 🛡️';
    if (id.includes('css')) return 'Grid Dragon 🐉';
    return 'Neural Hivemind 🧠';
  };

  useEffect(() => {
    async function loadQuiz() {
      try {
        const res = await fetch(`/api/quizzes/${id}`);
        if (!res.ok) {
          router.push('/dashboard');
          return;
        }
        const data = await res.json();
        setQuestions(data.questions);
        setIsBossBattle(data.isBossBattle);
        
        if (data.isBossBattle) {
          setBattleMessage(`The ${getBossName()} appears! Defeat it by answering correctly.`);
        }
      } catch (e) {
        console.error(e);
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    }
    loadQuiz();
  }, [id]);

  // Timer logic for Boss Battle Mode
  useEffect(() => {
    if (!isBossBattle || isSubmitted || loading || questions.length === 0) return;

    if (timeLeft <= 0) {
      // Time out triggers player damage
      playSound('incorrect');
      setPlayerHP(prev => Math.max(0, prev - 25));
      setShakeClass('animate-bounce border-rose-500/80');
      setBattleMessage('Time expired! You took 25 damage from the Boss.');
      setTimeout(() => setShakeClass(''), 1000);

      // Record a -1 (wrong answer) and go to next question
      const updatedAnswers = [...userAnswers, -1];
      setUserAnswers(updatedAnswers);

      if (currentIdx + 1 < questions.length) {
        setCurrentIdx(prev => prev + 1);
        setSelectedOption(null);
        setTimeLeft(25);
      } else {
        // Submit quiz automatically
        handleGrading(updatedAnswers);
      }
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, isBossBattle, isSubmitted, loading, currentIdx]);

  const handleNextQuestion = () => {
    if (selectedOption === null) return;
    playSound('click');

    const updatedAnswers = [...userAnswers, selectedOption];
    setUserAnswers(updatedAnswers);

    // Apply immediate damage feedback in Boss Battle
    if (isBossBattle) {
      // Fetch the actual correct answer from client-side or just wait until backend grades.
      // To keep visual game loop satisfying, let's assume we submit each answer,
      // or check it locally if we want. To prevent double requests, let's just make
      // the boss take damage on options select, or just wait for grading at the end.
      // Let's deduce if correct. Wait! In standard game loop, showing damage after EACH question is awesome.
      // Since we don't have the correct answers list in the sanitized question payload,
      // let's fetch grading for each, or we can just compile and grade at the end.
      // Let's grade at the end, but simulate damage based on submission.
      // Wait, let's look: when the user hits "Grade Exam", we submit all answers.
      // Let's just store responses, and transition to next.
    }

    if (currentIdx + 1 < questions.length) {
      setCurrentIdx(prev => prev + 1);
      setSelectedOption(null);
      setTimeLeft(25);
    } else {
      handleGrading(updatedAnswers);
    }
  };

  const handleGrading = async (finalAnswers: number[]) => {
    setGrading(true);
    try {
      const res = await fetch(`/api/quizzes/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: finalAnswers }),
      });
      const data: SubmitResult = await res.json();
      setResult(data);
      setIsSubmitted(true);

      // Calculate end-game HP settings based on score
      if (isBossBattle) {
        if (data.passed) {
          setBossHP(0);
          setPlayerHP(Math.max(10, Math.round(data.score)));
          setBattleMessage(`VICTORY! You defeated the ${getBossName()} and secured the module loot!`);
          playSound('level-up');
        } else {
          setPlayerHP(0);
          setBossHP(Math.max(20, 100 - Math.round(data.score)));
          setBattleMessage(`DEFEAT! The ${getBossName()} overpowered you. Revise the lessons and try again.`);
          playSound('incorrect');
        }
      } else {
        if (data.passed) {
          playSound('correct');
        } else {
          playSound('incorrect');
        }
      }

      // Award XP
      if (data.xpEarned > 0) {
        showXPToast(data.xpEarned, `Quiz Completed!`);
      }

      if (data.levelUp) {
        showLevelUp(data.newLevel);
      }

      // Sync user profile state
      const authRes = await fetch('/api/auth/me');
      const authData = await authRes.json();
      if (authData && authData.user) {
        setUser(authData.user);
      }

    } catch (e) {
      console.error(e);
    } finally {
      setGrading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Generating assessment questions...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
        <h4 className="text-zinc-300 font-bold">No questions found</h4>
        <Link href="/dashboard" className="text-xs text-violet-400 mt-2 block underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];

  return (
    <div className={`max-w-3xl mx-auto space-y-6 transition-all duration-300 ${shakeClass}`}>
      
      {/* Quiz Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            playSound('click');
            router.back();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition-all cursor-pointer"
        >
          <ChevronLeft className="h-4.5 w-4.5" />
          Flee Challenge
        </button>

        {/* Quest/Quiz Status info */}
        {!isSubmitted && (
          <span className="text-xs font-semibold text-zinc-500">
            Question {currentIdx + 1} of {questions.length}
          </span>
        )}
      </div>

      {/* BOSS BATTLE GUI HUD */}
      {isBossBattle && (
        <div className="glass-panel border-2 border-rose-500/25 rounded-3xl p-5 relative overflow-hidden bg-rose-950/5">
          <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-rose-600/5 blur-[50px]" />
          
          <span className="text-[9px] font-black text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded tracking-widest uppercase">
            Boss Battle Arena
          </span>
          <p className="text-zinc-400 text-xs mt-2 font-medium">{battleMessage}</p>

          {/* Health Bars Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 pt-3 border-t border-rose-500/10">
            
            {/* Player HP */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                <span className="flex items-center gap-1">
                  <Heart className="h-4.5 w-4.5 text-rose-500 fill-rose-500/20" />
                  Your Health
                </span>
                <span>{playerHP} HP</span>
              </div>
              <ProgressBar value={playerHP} color="rose" size="sm" />
            </div>

            {/* Boss HP */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                <span className="flex items-center gap-1">
                  <Sword className="h-4.5 w-4.5 text-rose-400 animate-pulse" />
                  {getBossName()}
                </span>
                <span>{bossHP} HP</span>
              </div>
              <ProgressBar value={bossHP} color="amber" size="sm" />
            </div>

          </div>

          {/* Countdown timer (Only active during live quiz) */}
          {!isSubmitted && (
            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs font-black text-amber-500 animate-pulse">
              <Timer className="h-4 w-4" />
              <span>TIME LEFT: {timeLeft}s</span>
            </div>
          )}
        </div>
      )}

      {/* QUIZ INTERACTIVE VIEW (Not yet submitted) */}
      {!isSubmitted ? (
        <div className="glass-panel border border-zinc-800 rounded-3xl p-6 md:p-8 space-y-6">
          
          {/* Question Text */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-violet-400 flex items-center gap-1">
              <HelpCircle className="h-4 w-4 text-zinc-500" />
              SELECT ONE RESPONSE
            </span>
            <h3 className="text-xl font-bold text-zinc-100 pl-0.5 leading-snug">
              {currentQuestion.questionText}
            </h3>
          </div>

          {/* Options grid */}
          <div className="grid grid-cols-1 gap-3">
            {currentQuestion.options.map((opt, oIdx) => (
              <button
                key={oIdx}
                onClick={() => {
                  playSound('click');
                  setSelectedOption(oIdx);
                }}
                className={`w-full p-4 rounded-xl border text-left text-sm font-semibold transition-all cursor-pointer ${
                  selectedOption === oIdx
                    ? 'bg-violet-500/10 border-violet-500 text-violet-300 shadow-[0_0_12px_rgba(139,92,246,0.15)]'
                    : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:text-zinc-100 hover:border-zinc-700/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`h-5 w-5 rounded-full border flex items-center justify-center text-[10px] shrink-0 ${
                    selectedOption === oIdx
                      ? 'border-violet-500 bg-violet-600 text-white'
                      : 'border-zinc-750 bg-zinc-950 text-zinc-500'
                  }`}>
                    {String.fromCharCode(65 + oIdx)}
                  </div>
                  <span>{opt}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Footer Submit Button */}
          <div className="pt-4 flex justify-end">
            <button
              onClick={handleNextQuestion}
              disabled={selectedOption === null || grading}
              className="py-3 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all cursor-pointer flex items-center gap-1.5"
            >
              {grading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  {currentIdx + 1 === questions.length ? 'Finalize Quiz' : 'Next Question'}
                  <Sword className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

        </div>
      ) : (
        /* QUIZ SCORE REPORT & FEEDBACK VIEW (Submitted) */
        <div className="space-y-6">
          
          {/* Summary results card */}
          {result && (
            <div className={`glass-panel border rounded-3xl p-6 md:p-8 text-center relative overflow-hidden ${
              result.passed
                ? 'border-emerald-500/20 bg-emerald-950/5'
                : 'border-rose-500/20 bg-rose-950/5'
            }`}>
              
              <span className={`text-xs font-bold uppercase tracking-widest ${result.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                {result.passed ? 'CHALLENGE CLEARED' : 'CHALLENGE FAILED'}
              </span>

              <h2 className="text-4xl font-extrabold text-white mt-3">
                {result.score}% Accuracy
              </h2>

              <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">
                {result.passed
                  ? `Excellent work! You successfully unlocked ${result.xpEarned} XP and finalized this node.`
                  : 'You scored below the 60% passing mark. Review the explanations below to retry!'
                }
              </p>

              <div className="flex gap-4 justify-center mt-6">
                <Link
                  href="/dashboard"
                  className="py-2.5 px-5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-850 transition-all font-bold text-xs cursor-pointer"
                  onClick={() => playSound('click')}
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => {
                    playSound('click');
                    // Reset Quiz State
                    setCurrentIdx(0);
                    setSelectedOption(null);
                    setUserAnswers([]);
                    setIsSubmitted(false);
                    setResult(null);
                    setBossHP(100);
                    setPlayerHP(100);
                    setTimeLeft(25);
                    setBattleMessage(isBossBattle ? `The ${getBossName()} appears! Defeat it by answering correctly.` : '');
                  }}
                  className="py-2.5 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all cursor-pointer"
                >
                  Retry Challenge
                </button>
              </div>
            </div>
          )}

          {/* Explanation detailed reports */}
          {result && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-widest pl-0.5">
                EXPLANATION FEEDBACK
              </h4>

              {result.questionsFeedback.map((feedback, idx) => (
                <div
                  key={feedback.id}
                  className={`glass-panel border rounded-2xl p-5 text-left space-y-3.5 ${
                    feedback.isCorrect
                      ? 'border-emerald-500/15 bg-emerald-500/5'
                      : 'border-rose-500/15 bg-rose-500/5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
                        QUESTION {idx + 1}
                      </span>
                      <h5 className="font-bold text-sm text-zinc-200 mt-1 leading-normal">
                        {feedback.questionText}
                      </h5>
                    </div>

                    <div className="shrink-0">
                      {feedback.isCorrect ? (
                        <div className="h-6 w-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                          <Check className="h-3.5 w-3.5" />
                        </div>
                      ) : (
                        <div className="h-6 w-6 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                          <X className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Options status sheet */}
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    {feedback.options.map((opt, oIdx) => {
                      const isUserSelected = feedback.userAnswerIndex === oIdx;
                      const isCorrectAnswer = feedback.correctOptionIndex === oIdx;

                      let optClass = 'bg-zinc-950/40 border-zinc-900 text-zinc-400';
                      if (isCorrectAnswer) {
                        optClass = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
                      } else if (isUserSelected && !isCorrectAnswer) {
                        optClass = 'bg-rose-500/10 border-rose-500/30 text-rose-300';
                      }

                      return (
                        <div
                          key={oIdx}
                          className={`p-3 rounded-lg border text-xs font-semibold ${optClass} flex items-center gap-2`}
                        >
                          <div className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center text-[8px] ${
                            isCorrectAnswer
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : isUserSelected
                              ? 'border-rose-500 bg-rose-500 text-white'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-600'
                          }`}>
                            {String.fromCharCode(65 + oIdx)}
                          </div>
                          <span>{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation card */}
                  <div className="p-3 bg-zinc-950/80 border border-zinc-900 rounded-xl text-xs leading-normal">
                    <span className="font-bold text-violet-400 block mb-1">Concept Explanation:</span>
                    <p className="text-zinc-400 font-medium">{feedback.explanation}</p>
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>
      )}

    </div>
  );
}
