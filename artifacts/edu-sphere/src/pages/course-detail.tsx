import { AppLayout } from "@/components/layout/app-layout";
import { useGetCourse, useEnrollCourse, useUpdateProgress } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { PlayCircle, Clock, Star, Users, CheckCircle2, ChevronDown, Award, Loader2 } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

export default function CourseDetail() {
  const [, params] = useRoute("/courses/:id");
  const courseId = parseInt(params?.id || "0");
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useGetCourse(courseId, { query: { enabled: !!courseId } });
  const enrollMutation = useEnrollCourse();
  const progressMutation = useUpdateProgress();

  const [expandedSection, setExpandedSection] = useState<number>(0);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);

  if (isLoading || !course) {
    return (
      <AppLayout>
        <div className="h-96 flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  const handleEnroll = async () => {
    await enrollMutation.mutateAsync({ id: courseId });
    queryClient.invalidateQueries({ queryKey: [`/api/courses/${courseId}`] });
    queryClient.invalidateQueries({ queryKey: [`/api/user/enrollments`] });
  };

  const handleCompleteLesson = async (lessonId: number) => {
    if (!course.isEnrolled) return;
    // Mocking progress logic: add 10% per lesson
    const newProgress = Math.min(course.progress + 10, 100);
    await progressMutation.mutateAsync({ id: courseId, data: { progress: newProgress, lessonId } });
    queryClient.invalidateQueries({ queryKey: [`/api/courses/${courseId}`] });
  };

  const currentVideoId = activeVideo || course.youtubeId;

  return (
    <AppLayout>
      <div className="grid lg:grid-cols-3 gap-8 pb-12">
        {/* Left Col: Info & Syllabus */}
        <div className="lg:col-span-1 space-y-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6 rounded-2xl">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-bold px-2 py-1 rounded bg-primary/20 text-primary border border-primary/20">
                {course.category}
              </span>
              <span className="text-xs font-bold px-2 py-1 rounded bg-white/10 text-muted-foreground border border-white/10">
                {course.level}
              </span>
            </div>
            
            <h1 className="text-2xl font-display font-bold mb-2">{course.title}</h1>
            <p className="text-muted-foreground text-sm mb-6">{course.description}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Instructor</span>
                <span className="font-semibold text-sm">{course.instructor}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Rating</span>
                <span className="font-semibold text-sm flex items-center gap-1 text-yellow-400">
                  <Star className="w-4 h-4 fill-current" /> {course.rating}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Duration</span>
                <span className="font-semibold text-sm flex items-center gap-1">
                  <Clock className="w-4 h-4" /> {course.duration}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Students</span>
                <span className="font-semibold text-sm flex items-center gap-1">
                  <Users className="w-4 h-4" /> {course.enrolledCount}
                </span>
              </div>
            </div>

            {course.isEnrolled ? (
              <div className="space-y-2 p-4 bg-white/5 border border-white/10 rounded-xl">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium text-primary flex items-center gap-2">
                    <Award className="w-4 h-4" /> Enrolled
                  </span>
                  <span className="font-bold">{course.progress}%</span>
                </div>
                <div className="h-2 w-full bg-black/40 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }} 
                    animate={{ width: `${course.progress}%` }} 
                    className="h-full bg-gradient-to-r from-primary to-accent"
                  />
                </div>
              </div>
            ) : (
              <button 
                onClick={handleEnroll}
                disabled={enrollMutation.isPending}
                className="w-full py-3 bg-gradient-to-r from-primary to-accent rounded-xl font-bold text-white shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {enrollMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Enroll Now"}
              </button>
            )}
          </motion.div>

          {/* Syllabus */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h3 className="text-xl font-display font-bold mb-4">Course Syllabus</h3>
            <div className="space-y-3">
              {course.syllabus.map((section, idx) => (
                <div key={idx} className="glass-card rounded-xl overflow-hidden border border-white/5">
                  <button 
                    onClick={() => setExpandedSection(expandedSection === idx ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <span className="font-semibold text-left">{section.title}</span>
                    <ChevronDown className={cn("w-5 h-5 text-muted-foreground transition-transform", expandedSection === idx && "rotate-180")} />
                  </button>
                  
                  <AnimatePresence>
                    {expandedSection === idx && (
                      <motion.div 
                        initial={{ height: 0 }} 
                        animate={{ height: "auto" }} 
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-2 space-y-1 bg-black/20">
                          {section.lessons.map(lesson => (
                            <div 
                              key={lesson.id} 
                              className={cn(
                                "flex items-center justify-between p-3 rounded-lg transition-colors group cursor-pointer",
                                activeVideo === lesson.youtubeId ? "bg-primary/20 border border-primary/30" : "hover:bg-white/5 border border-transparent"
                              )}
                              onClick={() => {
                                if (lesson.youtubeId) setActiveVideo(lesson.youtubeId);
                              }}
                            >
                              <div className="flex items-center gap-3">
                                {lesson.completed ? (
                                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                                ) : (
                                  <PlayCircle className={cn("w-5 h-5 shrink-0", activeVideo === lesson.youtubeId ? "text-primary" : "text-muted-foreground group-hover:text-white")} />
                                )}
                                <span className={cn("text-sm font-medium", activeVideo === lesson.youtubeId ? "text-white" : "text-muted-foreground group-hover:text-white")}>
                                  {lesson.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-muted-foreground">{lesson.duration}</span>
                                {course.isEnrolled && !lesson.completed && (
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handleCompleteLesson(lesson.id); }}
                                    className="text-xs px-2 py-1 bg-primary text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    Done
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Col: Video Player */}
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="lg:col-span-2">
          <div className="glass-card rounded-2xl overflow-hidden border border-white/10 sticky top-24 shadow-2xl">
            <div className="aspect-video bg-black relative">
              {currentVideoId ? (
                <iframe 
                  className="absolute inset-0 w-full h-full"
                  src={`https://www.youtube.com/embed/${currentVideoId}?autoplay=0&rel=0`} 
                  title={course.title} 
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                  allowFullScreen
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                  No video available for this lesson.
                </div>
              )}
            </div>
            <div className="p-4 bg-black/40 backdrop-blur-md flex justify-between items-center border-t border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-sm font-medium text-muted-foreground">Video Content</span>
              </div>
              <div className="flex gap-2">
                {course.tags.map(tag => (
                  <span key={tag} className="text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded bg-white/10 text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
