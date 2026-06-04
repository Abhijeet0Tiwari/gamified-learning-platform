'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import Link from 'next/link';
import { Search, BookOpen, Compass, ChevronRight, PlayCircle, Award } from 'lucide-react';

interface Course {
  id: string;
  title: string;
  description: string;
  status: string;
  xpReward: number;
  enrollmentStatus: 'not_enrolled' | 'active' | 'completed';
  modulesCount: number;
  lessonsCount: number;
}

export default function Catalog() {
  const { playSound, showXPToast } = useGameStore();
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [enrollingMap, setEnrollingMap] = useState<Record<string, boolean>>({});

  const fetchCourses = async () => {
    try {
      const res = await fetch('/api/courses');
      const data = await res.json();
      if (data && data.courses) {
        setCourses(data.courses);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleEnroll = async (courseId: string, courseTitle: string) => {
    playSound('click');
    setEnrollingMap(prev => ({ ...prev, [courseId]: true }));
    try {
      const res = await fetch(`/api/courses/${courseId}`, { method: 'POST' });
      const data = await res.json();
      if (data && data.success) {
        // Show success alert
        showXPToast(0, `Enrolled in ${courseTitle}!`);
        // Refresh catalog lists
        await fetchCourses();
      }
    } catch (err) {
      console.error('Enrollment error:', err);
    } finally {
      setEnrollingMap(prev => ({ ...prev, [courseId]: false }));
    }
  };

  const filteredCourses = courses.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent"></div>
        <p className="mt-4 text-sm text-zinc-500">Loading course library...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      
      {/* Header and Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-white flex items-center gap-2">
            <Compass className="h-7 w-7 text-violet-400" />
            Learning Catalog
          </h2>
          <p className="text-zinc-400 text-sm mt-1">
            Choose a branching mastery course path and start unlocking skill nodes.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative max-w-sm w-full">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
            <Search className="h-4.5 w-4.5" />
          </div>
          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2.5 pl-9 pr-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500/60 transition-all"
          />
        </div>
      </div>

      {/* Course List Grid */}
      {filteredCourses.length === 0 ? (
        <div className="glass-panel border border-zinc-800 rounded-3xl p-12 text-center">
          <BookOpen className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
          <h4 className="text-zinc-300 font-bold">No courses match your search</h4>
          <p className="text-zinc-500 text-xs mt-1">Try resetting search keywords.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map(course => {
            const isEnrolled = course.enrollmentStatus === 'active' || course.enrollmentStatus === 'completed';
            const enrolling = enrollingMap[course.id];

            return (
              <div
                key={course.id}
                className="glass-panel border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between hover:border-violet-500/30 transition-all transform hover:-translate-y-1 duration-300 relative group"
              >
                {/* Subtle light bar at the top */}
                <div className="absolute top-0 left-0 right-0 h-1.5 rounded-t-3xl bg-gradient-to-r from-violet-500 to-indigo-500 opacity-60" />

                <div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest pl-0.5">
                      {course.id.includes('web') ? 'Engineering' : 'Artificial Intelligence'}
                    </span>
                    <span className="text-[10px] font-extrabold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded">
                      +{course.xpReward} XP
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-zinc-100 mt-4 group-hover:text-violet-400 transition-colors">
                    {course.title}
                  </h3>

                  <p className="text-zinc-400 text-xs mt-3 leading-relaxed">
                    {course.description}
                  </p>

                  <div className="flex items-center gap-4 text-xs font-semibold text-zinc-500 mt-6 pl-0.5">
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-4 w-4 text-zinc-600" />
                      {course.modulesCount} Modules
                    </span>
                    <span>•</span>
                    <span>{course.lessonsCount} Lessons</span>
                  </div>
                </div>

                <div className="mt-8">
                  {isEnrolled ? (
                    <Link
                      href={`/course/${course.id}`}
                      className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-[0_4px_12px_rgba(139,92,246,0.25)] transition-all cursor-pointer"
                      onClick={() => playSound('click')}
                    >
                      <PlayCircle className="h-4.5 w-4.5" />
                      {course.enrollmentStatus === 'completed' ? 'Review syllabus' : 'Enter Classroom'}
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <button
                      onClick={() => handleEnroll(course.id, course.title)}
                      disabled={enrolling}
                      className="w-full py-3 px-4 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 hover:border-zinc-700 disabled:opacity-50 text-zinc-300 font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      {enrolling ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-500 border-t-transparent"></div>
                      ) : (
                        <>
                          <Award className="h-4.5 w-4.5 text-zinc-500" />
                          Enroll in Course
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
