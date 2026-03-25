import { AppLayout } from "@/components/layout/app-layout";
import { useGetCurrentUser, useGetUserEnrollments, useGetCourses } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Trophy, Flame, BookOpen, Star, PlayCircle, Clock } from "lucide-react";
import { Link } from "wouter";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export default function Dashboard() {
  const { data: user } = useGetCurrentUser();
  const { data: enrollments, isLoading: isLoadingEnrollments } = useGetUserEnrollments();
  const { data: courses, isLoading: isLoadingCourses } = useGetCourses();

  if (!user) return null;

  const stats = [
    { label: "Total Points", value: user.points, icon: Star, color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20" },
    { label: "Day Streak", value: user.streak, icon: Flame, color: "text-orange-500", bg: "bg-orange-500/10 border-orange-500/20" },
    { label: "Completed", value: user.coursesCompleted, icon: BookOpen, color: "text-primary", bg: "bg-primary/10 border-primary/20" },
    { label: "Global Rank", value: `#${user.rank}`, icon: Trophy, color: "text-accent", bg: "bg-accent/10 border-accent/20" },
  ];

  const recommendedCourses = courses?.slice(0, 4) || [];

  return (
    <AppLayout>
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-8"
      >
        {/* Header */}
        <motion.div variants={item} className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-display font-bold">
              Welcome back, <span className="text-gradient">{user.name.split(' ')[0]}</span>
            </h1>
            <p className="text-muted-foreground mt-1">Ready to continue your learning journey?</p>
          </div>
          <div className="flex items-center gap-3 glass-card px-4 py-2 rounded-full">
            <img 
              src={user.avatar || `${import.meta.env.BASE_URL}images/avatar-placeholder.png`} 
              alt={user.name} 
              className="w-8 h-8 rounded-full border border-white/10 object-cover"
            />
            <span className="font-medium text-sm">{user.email}</span>
          </div>
        </motion.div>

        {/* Stats Row */}
        <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="glass-card p-5 rounded-2xl relative overflow-hidden group">
              <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-3xl opacity-20 transition-opacity group-hover:opacity-40 ${stat.bg}`} />
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${stat.bg}`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <p className="text-muted-foreground text-sm font-medium">{stat.label}</p>
              <p className="text-2xl font-display font-bold mt-1">{stat.value}</p>
            </div>
          ))}
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Continue Learning */}
          <motion.div variants={item} className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold">Continue Learning</h2>
              <Link href="/courses" className="text-sm text-primary hover:text-primary/80 transition-colors">
                View all
              </Link>
            </div>
            
            {isLoadingEnrollments ? (
              <div className="h-48 glass-card rounded-2xl animate-pulse" />
            ) : enrollments?.length === 0 ? (
              <div className="glass-card p-8 rounded-2xl text-center border-dashed">
                <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <h3 className="font-medium text-lg">No active courses</h3>
                <p className="text-muted-foreground text-sm mt-1 mb-4">Start learning by enrolling in a new course.</p>
                <Link href="/courses" className="inline-flex px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
                  Explore Courses
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {enrollments?.slice(0, 3).map((enrollment) => (
                  <Link 
                    key={enrollment.course.id} 
                    href={`/courses/${enrollment.course.id}`}
                    className="block glass-card p-4 rounded-2xl hover:bg-white/10 transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      {/* Thumbnail fallback to unsplash landscape */}
                      <div className="w-24 h-16 rounded-lg overflow-hidden shrink-0 relative bg-black/50">
                        {/* dashboard course thumbnail coding tech */}
                        <img 
                          src={enrollment.course.thumbnail || "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=300&h=200&fit=crop"} 
                          alt={enrollment.course.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                          <PlayCircle className="w-8 h-8 text-white" />
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold truncate text-foreground group-hover:text-primary transition-colors">
                          {enrollment.course.title}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {enrollment.course.duration}
                        </p>
                        
                        <div className="mt-3 flex items-center gap-3">
                          <div className="flex-1 h-1.5 bg-black/30 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${enrollment.progress}%` }}
                              transition={{ duration: 1, ease: "easeOut" }}
                              className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                            />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground w-8 text-right">
                            {enrollment.progress}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>

          {/* Recommended sidebar */}
          <motion.div variants={item} className="space-y-4">
            <h2 className="text-xl font-display font-bold">Recommended</h2>
            <div className="glass-card rounded-2xl p-4 space-y-4">
              {isLoadingCourses ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
                ))
              ) : (
                recommendedCourses.map((course) => (
                  <Link 
                    key={course.id} 
                    href={`/courses/${course.id}`}
                    className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors group"
                  >
                    <div className="w-12 h-12 rounded-lg bg-primary/20 flex flex-col items-center justify-center shrink-0 border border-primary/20 group-hover:border-primary/50 transition-colors text-primary">
                      <Star className="w-4 h-4 mb-0.5" />
                      <span className="text-[10px] font-bold">{course.rating}</span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-medium text-sm truncate text-foreground group-hover:text-primary transition-colors">
                        {course.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">{course.level}</p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </AppLayout>
  );
}
