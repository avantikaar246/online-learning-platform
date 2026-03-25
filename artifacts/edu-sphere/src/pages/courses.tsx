import { AppLayout } from "@/components/layout/app-layout";
import { useGetCourses } from "@workspace/api-client-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Filter, Clock, Star, Users, ArrowRight } from "lucide-react";
import { Link } from "wouter";

const CATEGORIES = ["All", "Programming", "Design", "Data Science", "Business"];

export default function CoursesPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const { data: courses, isLoading } = useGetCourses({
    search: search || undefined,
    category: activeCategory === "All" ? undefined : activeCategory,
  });

  return (
    <AppLayout>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-display font-bold">Explore Courses</h1>
            <p className="text-muted-foreground mt-2">Level up your skills with our premium content.</p>
          </div>
          
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-muted-foreground"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <Filter className="w-5 h-5 text-muted-foreground mr-2 shrink-0" />
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                  : "bg-white/5 text-muted-foreground hover:bg-white/10 border border-white/5"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Course Grid */}
        {isLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="glass-card h-[380px] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : courses?.length === 0 ? (
          <div className="py-20 text-center glass-card rounded-2xl border-dashed">
            <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-xl font-bold">No courses found</h3>
            <p className="text-muted-foreground mt-2">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <motion.div 
            layout
            className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            <AnimatePresence>
              {courses?.map((course) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  key={course.id}
                  className="glass-card rounded-2xl overflow-hidden group flex flex-col"
                >
                  <div className="relative h-44 overflow-hidden bg-black/40">
                    {/* courses placeholder cover abstract design */}
                    <img 
                      src={course.thumbnail || "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&h=400&fit=crop"} 
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-md rounded-md text-xs font-bold text-white border border-white/10">
                      {course.category}
                    </div>
                    <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/80 backdrop-blur-md rounded-md text-xs font-medium text-white flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {course.duration}
                    </div>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/20 text-primary border border-primary/20">
                        {course.level}
                      </span>
                      <div className="flex items-center gap-1 text-yellow-400 text-sm font-bold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {course.rating}
                      </div>
                    </div>
                    
                    <h3 className="font-bold text-lg leading-tight mb-1 group-hover:text-primary transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {course.description}
                    </p>
                    
                    <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground mb-4">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        <span>{course.enrolledCount.toLocaleString()} enrolled</span>
                      </div>
                      <span>{course.lessons} lessons</span>
                    </div>

                    <Link 
                      href={`/courses/${course.id}`}
                      className="w-full py-2.5 bg-white/5 hover:bg-primary text-foreground hover:text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors border border-white/10 hover:border-primary"
                    >
                      View Course <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
