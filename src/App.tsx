import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Target, 
  TrendingUp, 
  MessageSquare, 
  CheckCircle2, 
  ChevronRight, 
  Loader2, 
  Sparkles,
  ArrowRight,
  User as UserIcon,
  Languages,
  Award,
  BarChart3
} from 'lucide-react';
import { generateLearningPath, askMentor, getTutorFeedback } from './services/geminiService';
import { User, LearningPath, LearningModule } from './types';

const LANGUAGES = ['English', 'Hindi', 'Bengali', 'Telugu', 'Marathi', 'Tamil', 'Gujarati', 'Kannada', 'Odia', 'Malayalam', 'Punjabi'];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: 'a42054064@gmail.com', // Pre-filled from context
    careerGoal: '',
    currentSkills: '',
    language: 'English'
  });
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [activeModule, setActiveModule] = useState<LearningModule | null>(null);
  const [mentorChat, setMentorChat] = useState<{ role: 'user' | 'mentor', text: string }[]>([]);
  const [userQuestion, setUserQuestion] = useState('');
  const [submission, setSubmission] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`/api/user/${formData.email}`);
        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
          const pathRes = await fetch(`/api/path/${userData.id}`);
          if (pathRes.ok) {
            const pathData = await pathRes.json();
            if (pathData) {
              setLearningPath({
                ...pathData,
                modules: JSON.parse(pathData.modules)
              });
            }
          }
        }
      } catch (e) {
        console.error("Failed to fetch user", e);
      }
    };
    fetchUser();
  }, [formData.email]);

  const handleOnboard = async () => {
    setLoading(true);
    try {
      // 1. Save user to DB
      const userRes = await fetch('/api/user/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const { userId } = await userRes.json();

      // 2. Generate path via Gemini
      const path = await generateLearningPath(formData.careerGoal, formData.currentSkills, formData.language);
      
      // 3. Save path to DB
      await fetch('/api/path/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          title: path.title,
          description: path.description,
          modules: path.modules
        })
      });

      setUser({ ...formData, id: userId });
      setLearningPath(path);
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleAskMentor = async () => {
    if (!userQuestion.trim()) return;
    const newChat = [...mentorChat, { role: 'user' as const, text: userQuestion }];
    setMentorChat(newChat);
    setUserQuestion('');
    
    const context = activeModule ? `Current Module: ${activeModule.title}. Description: ${activeModule.description}` : `User goal: ${user?.career_goal}`;
    const response = await askMentor(userQuestion, context, user?.language);
    setMentorChat([...newChat, { role: 'mentor' as const, text: response }]);
  };

  const handleSubmitTask = async () => {
    if (!submission.trim() || !activeModule) return;
    setLoading(true);
    const feedbackText = await getTutorFeedback(activeModule.title, activeModule.practicalTask, submission, user?.language);
    setFeedback(feedbackText);
    setLoading(false);
  };

  if (!user || !learningPath) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full glass-card p-8 rounded-3xl"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-600">
              <Sparkles size={24} />
            </div>
            <h1 className="text-2xl font-bold gradient-text">SkillPath AI</h1>
          </div>

          <AnimatePresence mode="wait">
            {onboardingStep === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-xl font-semibold mb-2">Welcome! What's your name?</h2>
                <p className="text-slate-500 text-sm mb-6">We'll use this to personalize your experience.</p>
                <input 
                  type="text" 
                  placeholder="Your Name"
                  className="w-full p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-hidden mb-6"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
                <button 
                  disabled={!formData.name}
                  onClick={() => setOnboardingStep(2)}
                  className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors disabled:opacity-50"
                >
                  Next <ChevronRight size={20} />
                </button>
              </motion.div>
            )}

            {onboardingStep === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-xl font-semibold mb-2">What's your career goal?</h2>
                <p className="text-slate-500 text-sm mb-6">e.g., Full Stack Developer, Data Scientist, Product Manager</p>
                <input 
                  type="text" 
                  placeholder="Dream Job"
                  className="w-full p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-hidden mb-6"
                  value={formData.careerGoal}
                  onChange={e => setFormData({...formData, careerGoal: e.target.value})}
                />
                <h2 className="text-xl font-semibold mb-2">What do you already know?</h2>
                <p className="text-slate-500 text-sm mb-6">List your current skills (e.g., HTML, Python, Excel)</p>
                <textarea 
                  placeholder="Current Skills"
                  className="w-full p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-hidden mb-6 h-32"
                  value={formData.currentSkills}
                  onChange={e => setFormData({...formData, currentSkills: e.target.value})}
                />
                <div className="flex gap-4">
                  <button 
                    onClick={() => setOnboardingStep(1)}
                    className="flex-1 border border-slate-200 p-4 rounded-2xl font-medium hover:bg-slate-50 transition-colors"
                  >
                    Back
                  </button>
                  <button 
                    disabled={!formData.careerGoal}
                    onClick={() => setOnboardingStep(3)}
                    className="flex-1 bg-emerald-600 text-white p-4 rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors disabled:opacity-50"
                  >
                    Next <ChevronRight size={20} />
                  </button>
                </div>
              </motion.div>
            )}

            {onboardingStep === 3 && (
              <motion.div 
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-xl font-semibold mb-2">Preferred Language?</h2>
                <p className="text-slate-500 text-sm mb-6">We support regional languages for better learning.</p>
                <div className="grid grid-cols-2 gap-2 mb-8 max-h-64 overflow-y-auto p-1">
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang}
                      onClick={() => setFormData({...formData, language: lang})}
                      className={`p-3 rounded-xl border text-sm transition-all ${
                        formData.language === lang 
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-medium' 
                          : 'border-slate-200 hover:border-emerald-200'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
                <button 
                  disabled={loading}
                  onClick={handleOnboard}
                  className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin" /> : 'Generate My Path'} 
                  {!loading && <Sparkles size={20} />}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-80 bg-white border-r border-slate-200 p-6 flex flex-col gap-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-xl text-emerald-600">
            <Sparkles size={20} />
          </div>
          <h1 className="text-xl font-bold gradient-text">SkillPath AI</h1>
        </div>

        <nav className="flex flex-col gap-2">
          <button 
            onClick={() => setActiveModule(null)}
            className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${!activeModule ? 'bg-emerald-50 text-emerald-700 font-medium' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <BarChart3 size={20} /> Dashboard
          </button>
          <div className="mt-4 mb-2 px-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Learning Path</div>
          {learningPath.modules.map((m, idx) => (
            <button 
              key={m.id}
              onClick={() => setActiveModule(m)}
              className={`flex items-center gap-3 p-3 rounded-xl text-sm transition-colors text-left ${activeModule?.id === m.id ? 'bg-emerald-50 text-emerald-700 font-medium' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${activeModule?.id === m.id ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {idx + 1}
              </div>
              <span className="truncate">{m.title}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold">
              {user.name[0]}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{user.name}</div>
              <div className="text-xs text-slate-500">{user.language}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 md:p-10">
        <AnimatePresence mode="wait">
          {!activeModule ? (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto"
            >
              <header className="mb-10">
                <h2 className="text-3xl font-bold mb-2">Hello, {user.name}! 👋</h2>
                <p className="text-slate-500">Here is your personalized roadmap to becoming a <span className="text-emerald-600 font-semibold">{user.career_goal}</span>.</p>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <div className="glass-card p-6 rounded-3xl border-l-4 border-l-emerald-500">
                  <div className="text-slate-400 mb-2"><Target size={20} /></div>
                  <div className="text-2xl font-bold">0%</div>
                  <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Overall Progress</div>
                </div>
                <div className="glass-card p-6 rounded-3xl border-l-4 border-l-amber-500">
                  <div className="text-slate-400 mb-2"><Award size={20} /></div>
                  <div className="text-2xl font-bold">0</div>
                  <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Skill Badges</div>
                </div>
                <div className="glass-card p-6 rounded-3xl border-l-4 border-l-blue-500">
                  <div className="text-slate-400 mb-2"><TrendingUp size={20} /></div>
                  <div className="text-2xl font-bold">{learningPath.modules.length}</div>
                  <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Modules</div>
                </div>
              </div>

              <section className="mb-10">
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <BarChart3 className="text-emerald-600" size={24} /> Skill-Gap Analysis
                </h3>
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm leading-relaxed text-slate-700">
                  {learningPath.skillGapAnalysis}
                </div>
              </section>

              <section>
                <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <BookOpen className="text-emerald-600" size={24} /> Your Learning Roadmap
                </h3>
                <div className="space-y-4">
                  {learningPath.modules.map((m, idx) => (
                    <div 
                      key={m.id}
                      onClick={() => setActiveModule(m)}
                      className="group bg-white p-6 rounded-3xl border border-slate-200 hover:border-emerald-200 hover:shadow-md transition-all cursor-pointer flex items-center gap-6"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-lg mb-1">{m.title}</h4>
                        <p className="text-slate-500 text-sm line-clamp-1">{m.description}</p>
                      </div>
                      <div className="text-slate-300 group-hover:text-emerald-500 transition-colors">
                        <ChevronRight size={24} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </motion.div>
          ) : (
            <motion.div 
              key="module"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              <div className="lg:col-span-2 space-y-8">
                <button 
                  onClick={() => setActiveModule(null)}
                  className="flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors font-medium"
                >
                  <ChevronRight className="rotate-180" size={20} /> Back to Dashboard
                </button>

                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full uppercase tracking-wider">
                      {activeModule.estimatedTime}
                    </span>
                  </div>
                  <h2 className="text-3xl font-bold mb-4">{activeModule.title}</h2>
                  <p className="text-slate-600 mb-8 text-lg leading-relaxed">{activeModule.description}</p>
                  
                  <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <CheckCircle2 className="text-emerald-500" size={20} /> Key Topics
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-10">
                    {activeModule.topics.map(topic => (
                      <div key={topic} className="flex items-center gap-2 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {topic}
                      </div>
                    ))}
                  </div>

                  <div className="p-8 bg-emerald-900 rounded-3xl text-white">
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Sparkles className="text-emerald-400" size={24} /> Practical Task
                    </h3>
                    <p className="text-emerald-100 mb-6 leading-relaxed">{activeModule.practicalTask}</p>
                    
                    <textarea 
                      placeholder="Paste your solution or notes here..."
                      className="w-full p-4 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:ring-2 focus:ring-emerald-400 outline-hidden mb-4 h-48"
                      value={submission}
                      onChange={e => setSubmission(e.target.value)}
                    />
                    
                    <button 
                      disabled={loading || !submission.trim()}
                      onClick={handleSubmitTask}
                      className="w-full bg-emerald-500 text-white p-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors disabled:opacity-50"
                    >
                      {loading ? <Loader2 className="animate-spin" /> : 'Submit for Feedback'}
                    </button>

                    {feedback && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 p-6 bg-white/10 rounded-2xl border border-white/20"
                      >
                        <h4 className="font-bold mb-2 flex items-center gap-2">
                          <MessageSquare size={18} /> Mentor Feedback:
                        </h4>
                        <p className="text-emerald-50 text-sm leading-relaxed">{feedback}</p>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>

              {/* Mentor Chat */}
              <div className="flex flex-col h-[calc(100vh-120px)] sticky top-6">
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-full">
                  <div className="p-6 border-bottom border-slate-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <Sparkles size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">AI Mentor</div>
                      <div className="text-xs text-emerald-600 flex items-center gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Online
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {mentorChat.length === 0 && (
                      <div className="text-center py-10">
                        <div className="text-slate-300 mb-4 flex justify-center"><MessageSquare size={48} /></div>
                        <p className="text-slate-500 text-sm">Ask me anything about this module or your career path!</p>
                      </div>
                    )}
                    {mentorChat.map((chat, i) => (
                      <div key={i} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${
                          chat.role === 'user' 
                            ? 'bg-emerald-600 text-white rounded-tr-none' 
                            : 'bg-slate-100 text-slate-700 rounded-tl-none'
                        }`}>
                          {chat.text}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 border-t border-slate-100">
                    <div className="relative">
                      <input 
                        type="text" 
                        placeholder="Ask a question..."
                        className="w-full p-4 pr-12 rounded-2xl bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-hidden text-sm"
                        value={userQuestion}
                        onChange={e => setUserQuestion(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && handleAskMentor()}
                      />
                      <button 
                        onClick={handleAskMentor}
                        className="absolute right-2 top-2 p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                      >
                        <ArrowRight size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
