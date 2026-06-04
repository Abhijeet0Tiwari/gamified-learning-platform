'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import Link from 'next/link';
import { Award, Compass, Play, BookOpen, Star, Sparkles, CheckCircle2 } from 'lucide-react';

interface NodeProgress {
  id: string;
  title: string;
  category: string;
  status: 'locked' | 'unlocked' | 'completed';
  progressPercent: number;
  // Visual positions (grid percentages)
  x: number;
  y: number;
}

export default function SkillTree() {
  const { playSound } = useGameStore();
  const [nodes, setNodes] = useState<NodeProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<NodeProgress | null>(null);

  useEffect(() => {
    async function loadTreeProgress() {
      try {
        const res = await fetch('/api/me/progress');
        const data = await res.json();
        
        // Define our fixed branching nodes
        const webDevProgress = data.enrolledCourses?.find((c: any) => c.id === 'course_web_dev');
        const aiProgress = data.enrolledCourses?.find((c: any) => c.id === 'course_intro_ai');

        const webDevPercent = webDevProgress ? webDevProgress.progressPercent : 0;
        const aiPercent = aiProgress ? aiProgress.progressPercent : 0;

        // Deduce states
        const htmlStatus = webDevProgress ? (webDevPercent === 100 ? 'completed' : 'unlocked') : 'unlocked';
        
        // CSS is unlocked if HTML is completed
        const cssStatus = webDevPercent >= 33 ? (webDevPercent === 100 ? 'completed' : 'unlocked') : 'locked';

        // Javascript is unlocked if CSS is completed
        const jsStatus = webDevPercent >= 66 ? 'unlocked' : 'locked';

        // AI is unlocked if Web Dev is fully completed
        const aiStatus = webDevPercent === 100 ? (aiPercent === 100 ? 'completed' : 'unlocked') : 'locked';

        const treeNodes: NodeProgress[] = [
          {
            id: 'course_html',
            title: 'HTML Essentials',
            category: 'Fundamentals',
            status: htmlStatus,
            progressPercent: webDevProgress ? Math.min(webDevPercent * 3, 100) : 0,
            x: 50,
            y: 10,
          },
          {
            id: 'course_css',
            title: 'CSS Stylesheets',
            category: 'Basics',
            status: cssStatus,
            progressPercent: webDevProgress ? Math.max(0, Math.min((webDevPercent - 33) * 3, 100)) : 0,
            x: 30,
            y: 45,
          },
          {
            id: 'course_js',
            title: 'JS Scripts (Upcoming)',
            category: 'Intermediate',
            status: jsStatus,
            progressPercent: 0,
            x: 70,
            y: 45,
          },
          {
            id: 'course_intro_ai',
            title: 'Intro to AI',
            category: 'Advanced',
            status: aiStatus,
            progressPercent: aiPercent,
            x: 50,
            y: 80,
          },
        ];

        setNodes(treeNodes);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadTreeProgress();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Mapping skill tree coordinates...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 flex flex-col items-center">
      
      {/* Page Header */}
      <div className="text-center">
        <h2 className="text-3xl font-extrabold text-white flex items-center justify-center gap-2">
          <Award className="h-7 w-7 text-violet-400" />
          Skill Tree Mastery Map
        </h2>
        <p className="text-zinc-400 text-sm mt-1 max-w-md mx-auto">
          Unlocking earlier nodes lights up connection circuits to advanced subjects. Hover over nodes to examine details.
        </p>
      </div>

      {/* Outer Skill Tree container */}
      <div className="relative w-full max-w-xl aspect-[4/5] bg-zinc-950/60 border border-zinc-900 rounded-3xl overflow-hidden p-6 shadow-inner">
        
        {/* Connection SVG Circuits */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <linearGradient id="grad-active" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="grad-locked" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#27272a" />
              <stop offset="100%" stopColor="#18181b" />
            </linearGradient>
          </defs>

          {/* SVG Connection Lines */}
          {/* Node 1 (HTML) -> Node 2 (CSS) */}
          <line
            x1="50%" y1="10%"
            x2="30%" y2="45%"
            stroke={nodes[1].status !== 'locked' ? 'url(#grad-active)' : '#27272a'}
            strokeWidth={nodes[1].status !== 'locked' ? '3.5' : '2'}
            strokeDasharray={nodes[1].status !== 'locked' ? '' : '5,5'}
            className={nodes[1].status !== 'locked' ? 'drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]' : ''}
          />

          {/* Node 1 (HTML) -> Node 3 (JS) */}
          <line
            x1="50%" y1="10%"
            x2="70%" y2="45%"
            stroke={nodes[2].status !== 'locked' ? 'url(#grad-active)' : '#27272a'}
            strokeWidth={nodes[2].status !== 'locked' ? '3.5' : '2'}
            strokeDasharray={nodes[2].status !== 'locked' ? '' : '5,5'}
            className={nodes[2].status !== 'locked' ? 'drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]' : ''}
          />

          {/* Node 2 (CSS) -> Node 4 (AI) */}
          <line
            x1="30%" y1="45%"
            x2="50%" y2="80%"
            stroke={nodes[3].status !== 'locked' ? 'url(#grad-active)' : '#27272a'}
            strokeWidth={nodes[3].status !== 'locked' ? '3.5' : '2'}
            strokeDasharray={nodes[3].status !== 'locked' ? '' : '5,5'}
            className={nodes[3].status !== 'locked' ? 'drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]' : ''}
          />

          {/* Node 3 (JS) -> Node 4 (AI) */}
          <line
            x1="70%" y1="45%"
            x2="50%" y2="80%"
            stroke={nodes[3].status !== 'locked' ? 'url(#grad-active)' : '#27272a'}
            strokeWidth={nodes[3].status !== 'locked' ? '3.5' : '2'}
            strokeDasharray={nodes[3].status !== 'locked' ? '' : '5,5'}
            className={nodes[3].status !== 'locked' ? 'drop-shadow-[0_0_8px_rgba(139,92,246,0.5)]' : ''}
          />
        </svg>

        {/* Nodes layer */}
        {nodes.map(node => {
          const isLkd = node.status === 'locked';
          const isCmp = node.status === 'completed';

          let statusColorClass = 'bg-zinc-900 border-zinc-800 text-zinc-600';
          let ringGlow = '';

          if (isCmp) {
            statusColorClass = 'bg-zinc-950 border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]';
          } else if (!isLkd) {
            statusColorClass = 'bg-zinc-950 border-violet-500 text-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.4)]';
            ringGlow = 'animate-ping border-violet-500/30';
          }

          return (
            <div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              onMouseEnter={() => setHoveredNode(node)}
              onMouseLeave={() => setHoveredNode(null)}
              onClick={() => !isLkd && playSound('click')}
            >
              
              {/* Outer pulsing ring for unlocked nodes */}
              {ringGlow && (
                <div className={`absolute -inset-2.5 rounded-full border-2 ${ringGlow} pointer-events-none`} />
              )}

              {/* Node Body */}
              <div className={`h-16 w-16 rounded-full border-2 flex items-center justify-center font-black transition-all transform group-hover:scale-110 ${statusColorClass}`}>
                {isCmp ? (
                  <CheckCircle2 className="h-7 w-7" />
                ) : isLkd ? (
                  <span className="text-sm">🔒</span>
                ) : (
                  <Sparkles className="h-6 w-6" />
                )}
              </div>

              {/* Mini Label underneath */}
              <div className="absolute top-18 left-1/2 -translate-x-1/2 bg-zinc-950/80 border border-zinc-900/60 rounded px-1.5 py-0.5 whitespace-nowrap opacity-85 pointer-events-none">
                <span className="text-[9px] font-black text-zinc-400 tracking-wide">{node.category}</span>
              </div>
            </div>
          );
        })}

        {/* Hover card overlay */}
        <div className="absolute bottom-6 left-6 right-6 p-4 glass-panel border border-zinc-800 rounded-2xl min-h-[90px] flex items-center justify-between transition-all duration-300">
          {hoveredNode ? (
            <>
              <div>
                <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest block">
                  {hoveredNode.category} Node
                </span>
                <h4 className="text-sm font-bold text-zinc-100 mt-1">{hoveredNode.title}</h4>
                
                {hoveredNode.status === 'locked' ? (
                  <span className="text-[10px] text-zinc-500 font-semibold block mt-1.5">
                    Requires preceding node complete
                  </span>
                ) : (
                  <span className="text-[10px] text-zinc-400 font-semibold block mt-1.5">
                    Progress: {hoveredNode.progressPercent}% Mastery
                  </span>
                )}
              </div>

              <div>
                {hoveredNode.status !== 'locked' && (
                  <Link
                    href="/catalog"
                    className="py-2 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1"
                    onClick={() => playSound('click')}
                  >
                    <Play className="h-3 w-3 fill-white" />
                    Enter
                  </Link>
                )}
              </div>
            </>
          ) : (
            <div className="w-full text-center">
              <p className="text-zinc-500 text-xs font-semibold py-2">
                Hover over tree nodes to analyze subject requirements.
              </p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
