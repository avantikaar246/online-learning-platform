import { AppLayout } from "@/components/layout/app-layout";
import { useGetLeaderboard, useGetCurrentUser } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Trophy, Star, Medal, BookOpen, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LeaderboardPage() {
  const { data: leaderboard, isLoading } = useGetLeaderboard();
  const { data: user } = useGetCurrentUser();

  const topThree = leaderboard?.slice(0, 3) || [];
  const restList = leaderboard?.slice(3) || [];

  const getPodiumOrder = () => {
    if (topThree.length === 0) return [];
    // Visual order: 2nd, 1st, 3rd
    const order = [];
    if (topThree[1]) order.push(topThree[1]);
    if (topThree[0]) order.push(topThree[0]);
    if (topThree[2]) order.push(topThree[2]);
    return order;
  };

  return (
    <AppLayout>
      <div className="space-y-10 pb-12">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-primary/20 rounded-full mb-2 border border-primary/30">
            <Trophy className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold">Global <span className="text-gradient">Leaderboard</span></h1>
          <p className="text-muted-foreground text-lg">Compete with learners worldwide. Earn points by completing lessons and maintaining your daily streak.</p>
        </div>

        {isLoading ? (
          <div className="h-64 glass-card rounded-3xl animate-pulse" />
        ) : (
          <>
            {/* Podium for Top 3 */}
            <div className="flex justify-center items-end gap-2 md:gap-6 mt-16 mb-12 h-64">
              {getPodiumOrder().map((entry) => {
                const isFirst = entry.rank === 1;
                const isSecond = entry.rank === 2;
                
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: entry.rank * 0.1, type: "spring" }}
                    key={entry.userId}
                    className={cn(
                      "relative flex flex-col items-center",
                      isFirst ? "w-32 md:w-40 z-10" : "w-28 md:w-32 mb-8 opacity-90"
                    )}
                  >
                    {isFirst && (
                      <div className="absolute -top-12 animate-bounce">
                        <Medal className="w-10 h-10 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]" />
                      </div>
                    )}
                    
                    <div className={cn(
                      "rounded-full p-1 mb-4 shadow-xl z-20 bg-background",
                      isFirst ? "w-24 h-24 bg-gradient-to-tr from-yellow-400 to-yellow-600" :
                      isSecond ? "w-20 h-20 bg-gradient-to-tr from-slate-300 to-slate-500" :
                      "w-16 h-16 bg-gradient-to-tr from-amber-600 to-amber-800"
                    )}>
                      <img 
                        src={entry.avatar || `${import.meta.env.BASE_URL}images/avatar-placeholder.png`}
                        alt={entry.name}
                        className="w-full h-full rounded-full object-cover border-4 border-background"
                      />
                    </div>
                    
                    <div className={cn(
                      "w-full glass-card border-t-0 rounded-t-xl rounded-b-none flex flex-col items-center p-4",
                      isFirst ? "h-48 bg-primary/20 border-primary/30" : 
                      isSecond ? "h-40" : "h-32"
                    )}>
                      <span className="font-display font-bold text-lg text-center truncate w-full">{entry.name.split(' ')[0]}</span>
                      <span className="text-primary font-bold mt-1 flex items-center gap-1 text-sm">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {entry.points.toLocaleString()}
                      </span>
                      <span className="text-[10px] md:text-xs text-muted-foreground mt-2 font-mono bg-black/30 px-2 py-1 rounded">Rank #{entry.rank}</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Current User Highlights if not in top 3 */}
            {user && (user.rank > 3) && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-4 rounded-2xl flex items-center justify-between border-primary/30 bg-primary/5 mx-auto max-w-4xl mb-8 shadow-[0_0_30px_rgba(109,40,217,0.15)]">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary border border-primary/30">
                    {user.rank}
                  </div>
                  <div className="flex items-center gap-3">
                    <img src={user.avatar || `${import.meta.env.BASE_URL}images/avatar-placeholder.png`} className="w-10 h-10 rounded-full" alt="You" />
                    <div>
                      <p className="font-bold">You</p>
                      <p className="text-xs text-muted-foreground flex gap-3">
                        <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-orange-500" /> {user.streak} day streak</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary flex items-center gap-1">
                    <Star className="w-4 h-4 fill-current" /> {user.points.toLocaleString()} pts
                  </p>
                </div>
              </motion.div>
            )}

            {/* Leaderboard Table */}
            <div className="glass-card rounded-3xl overflow-hidden max-w-4xl mx-auto">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-black/20 border-b border-white/10 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      <th className="p-4 w-16 text-center">Rank</th>
                      <th className="p-4">Learner</th>
                      <th className="p-4 text-center">Points</th>
                      <th className="p-4 text-center hidden md:table-cell">Streak</th>
                      <th className="p-4 text-center hidden sm:table-cell">Courses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {restList.map((entry) => (
                      <tr 
                        key={entry.userId}
                        className={cn(
                          "transition-colors hover:bg-white/5",
                          entry.userId === user?.id ? "bg-primary/10 hover:bg-primary/15" : ""
                        )}
                      >
                        <td className="p-4 text-center font-mono font-medium text-muted-foreground">
                          {entry.rank}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img 
                              src={entry.avatar || `${import.meta.env.BASE_URL}images/avatar-placeholder.png`}
                              alt={entry.name}
                              className="w-8 h-8 rounded-full border border-white/10"
                            />
                            <div>
                              <p className="font-semibold text-sm">{entry.name} {entry.userId === user?.id && <span className="text-xs ml-2 text-primary">(You)</span>}</p>
                              <div className="flex gap-1 mt-1">
                                {entry.badges.slice(0,3).map((badge, i) => (
                                  <span key={i} className="text-xs" title={badge}>{badge}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <span className="inline-flex items-center gap-1 font-bold text-sm bg-white/5 px-3 py-1 rounded-full border border-white/10">
                            <Star className="w-3.5 h-3.5 text-yellow-400 fill-current" />
                            {entry.points.toLocaleString()}
                          </span>
                        </td>
                        <td className="p-4 text-center hidden md:table-cell">
                          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                            <Flame className={cn("w-4 h-4", entry.streak > 0 ? "text-orange-500" : "")} />
                            {entry.streak}
                          </span>
                        </td>
                        <td className="p-4 text-center hidden sm:table-cell">
                          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                            <BookOpen className="w-4 h-4" />
                            {entry.coursesCompleted}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
