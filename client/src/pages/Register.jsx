import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { GraduationCap, Mail, Lock, User, AlertCircle, ArrowRight, Settings } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [style, setStyle] = useState('Mixed');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await register(name, email, password, difficulty, style);
    setLoading(false);

    if (res.success) {
      navigate('/');
    } else {
      setError(res.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative overflow-hidden bg-darkBg">
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-primaryAccent/10 rounded-full blur-3xl animate-pulse-slow"></div>
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-secondaryAccent/10 rounded-full blur-3xl animate-pulse-slow"></div>

      <div className="w-full max-w-lg glass-card border border-darkBorder bg-darkCard/90 z-10">
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-primaryAccent/10 rounded-2xl mb-4">
            <GraduationCap className="h-10 w-10 text-primaryAccent" />
          </div>
          <h2 className="text-3xl font-extrabold text-white">Create Account</h2>
          <p className="text-slate-400 mt-2">Initialize your adaptive AI study profile</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 text-sm font-semibold mb-2">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <User className="h-5 w-5" />
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rohan Sharma"
                  className="w-full pl-10 pr-4 py-3 bg-darkBg border border-darkBorder rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-primaryAccent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 text-sm font-semibold mb-2">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Mail className="h-5 w-5" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rohan@university.edu"
                  className="w-full pl-10 pr-4 py-3 bg-darkBg border border-darkBorder rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-primaryAccent transition"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 text-sm font-semibold mb-2">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                <Lock className="h-5 w-5" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••• (Min 6 characters)"
                className="w-full pl-10 pr-4 py-3 bg-darkBg border border-darkBorder rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-primaryAccent transition"
              />
            </div>
          </div>

          {/* AI Profile Initializers */}
          <div className="p-5 bg-darkBg border border-darkBorder rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-slate-300 font-bold border-b border-darkBorder pb-2">
              <Settings className="h-5 w-5 text-primaryAccent" />
              <span>AI Learning Profile Setup</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1">Target Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full py-2.5 px-3 bg-darkCard border border-darkBorder rounded-lg text-slate-200 focus:outline-none focus:border-primaryAccent"
                >
                  <option value="Beginner">Beginner (Concept definitions)</option>
                  <option value="Intermediate">Intermediate (Logic, medium questions)</option>
                  <option value="Advanced">Advanced (Scenarios, math, analysis)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-semibold mb-1">Preferred Style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full py-2.5 px-3 bg-darkCard border border-darkBorder rounded-lg text-slate-200 focus:outline-none focus:border-primaryAccent"
                >
                  <option value="Definitions">Definitions & Details</option>
                  <option value="Scenario-based">Scenario-based Cases</option>
                  <option value="Numerical">Formulas & Numericals</option>
                  <option value="Mixed">Mixed Modes</option>
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-primaryAccent to-purple-600 hover:from-primaryAccent hover:to-purple-700 text-white font-bold rounded-xl shadow-lg transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Initializing Profile...' : 'Complete Registration'}
            <ArrowRight className="h-5 w-5" />
          </button>
        </form>

        <p className="text-center text-slate-400 text-sm mt-8">
          Already have an account?{' '}
          <Link to="/login" className="text-primaryAccent font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
