import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Lock, Mail, AlertCircle, ArrowRight, ShieldCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await login(email, password);
      toast.success('Welcome back to Glider Admin');
      navigate('/');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Invalid credentials';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row font-sans bg-white">
      {/* Left 60%: Black Editorial Command & Fleet Control Panel */}
      <div className="hidden lg:flex lg:w-[60%] bg-[#0f0f11] text-white relative overflow-hidden flex-col justify-between p-10 xl:p-14">
        {/* Subtle ambient glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-400/5 rounded-full blur-3xl pointer-events-none" />

        <div />

        {/* Center Minimalist Fleet Command & Dispatch Illustration */}
        <div className="relative z-10 flex flex-col items-center justify-center my-auto py-8">
          <svg
            viewBox="0 0 540 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full max-w-xl text-neutral-200"
            aria-hidden="true"
          >
            {/* Outer command radar rings */}
            <circle cx="270" cy="175" r="142" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="270" cy="175" r="98" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />

            {/* Stylized city & dispatch grid panel */}
            <rect x="70" y="75" width="400" height="205" rx="14" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" fill="#141418" />
            <line x1="70" y1="108" x2="470" y2="108" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />

            {/* Top window control dots */}
            <circle cx="92" cy="91.5" r="3.5" fill="#22c55e" fillOpacity="0.85" />
            <circle cx="105" cy="91.5" r="3.5" fill="currentColor" fillOpacity="0.25" />
            <circle cx="118" cy="91.5" r="3.5" fill="currentColor" fillOpacity="0.25" />

            {/* Subtle map grid lines inside command frame */}
            <line x1="155" y1="108" x2="155" y2="280" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
            <line x1="255" y1="108" x2="255" y2="280" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
            <line x1="355" y1="108" x2="355" y2="280" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
            <line x1="70" y1="165" x2="470" y2="165" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
            <line x1="70" y1="222" x2="470" y2="222" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />

            {/* Live dispatch route arcs */}
            <path
              d="M115 235 C 165 150, 235 140, 285 185 C 330 225, 385 190, 425 140"
              stroke="#22c55e"
              strokeOpacity="0.75"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            <path
              d="M125 150 C 190 195, 275 235, 390 230"
              stroke="currentColor"
              strokeOpacity="0.32"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />

            {/* Dispatch origin & destination pins */}
            <circle cx="115" cy="235" r="7" stroke="#22c55e" strokeWidth="2" fill="#0f0f11" />
            <circle cx="115" cy="235" r="2.8" fill="#22c55e" />

            <circle cx="285" cy="185" r="6" stroke="currentColor" strokeWidth="1.75" fill="#0f0f11" />
            <circle cx="285" cy="185" r="2.2" fill="currentColor" />

            <path
              d="M425 110 C417 110 411 116 411 124 C411 134 425 147 425 147 C425 147 439 134 439 124 C439 116 433 110 425 110 Z"
              stroke="#22c55e"
              strokeWidth="1.8"
              fill="#0f0f11"
            />
            <circle cx="425" cy="124" r="4" stroke="#22c55e" strokeWidth="1.5" />

            {/* Telemetry mini-cards inside bottom-left & top-right of grid */}
            <rect x="90" y="124" width="84" height="34" rx="7" fill="#1b1b20" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
            <circle cx="104" cy="141" r="4" fill="#22c55e" />
            <line x1="115" y1="136" x2="160" y2="136" stroke="currentColor" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
            <line x1="115" y1="145" x2="146" y2="145" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />

            <rect x="352" y="226" width="96" height="36" rx="7" fill="#1b1b20" stroke="#22c55e" strokeOpacity="0.35" strokeWidth="1" />
            <path d="M366 248 L374 240 L381 245 L392 234" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="402" y1="240" x2="436" y2="240" stroke="currentColor" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
            <line x1="402" y1="249" x2="424" y2="249" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" strokeLinecap="round" />

            {/* Clean Monochrome Fleet Vehicle Silhouette */}
            <g transform="translate(178, 196)">
              <path
                d="M18 52 L36 26 C40 20 46 17 53 17 L112 17 C121 17 129 21 134 28 L151 44 L170 47 C176 49 180 54 180 60 L180 71 C180 74 177 76 174 76 L158 76 M127 76 L67 76 M36 76 L16 76 C12 76 10 74 10 70 L10 60 C10 56 13 53 18 52 Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="#0f0f11"
              />
              <circle cx="52" cy="76" r="12" stroke="currentColor" strokeWidth="2" fill="#0f0f11" />
              <circle cx="52" cy="76" r="4" stroke="#22c55e" strokeWidth="1.5" />
              <circle cx="142" cy="76" r="12" stroke="currentColor" strokeWidth="2" fill="#0f0f11" />
              <circle cx="142" cy="76" r="4" stroke="#22c55e" strokeWidth="1.5" />
              <path d="M44 43 L56 26 L88 26 L88 43 Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" />
              <path d="M96 26 L114 26 L130 43 L96 43 Z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" />
            </g>
          </svg>
        </div>

        <div className="relative z-10 text-xs text-neutral-400 tracking-wide">
          Designed And Developed By Xternal
        </div>
      </div>

      {/* Right 40%: Clean White Admin Login Panel with Green Buttons */}
      <div className="w-full lg:w-[40%] min-h-screen bg-white flex flex-col justify-center px-6 py-10 sm:px-10 xl:px-14">
        <div className="w-full max-w-sm mx-auto">
          <div className="flex items-center gap-3.5 mb-8">
            <img src="/logo.png" alt="Glider Logo" className="w-12 h-12 rounded-xl object-contain shadow-sm" />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none">
                Glider Admin
              </h1>
              <p className="text-xs font-semibold text-emerald-600 mt-1 uppercase tracking-wider">
                Glider Operations Control Portal
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-7">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Sign In to Portal</h2>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-sm">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5" htmlFor="email">
                  Email Address
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pr-2.5 border-r border-slate-300 text-slate-500">
                    <Mail size={16} />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="admin@glider.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-12 pr-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pr-2.5 border-r border-slate-300 text-slate-500">
                    <Lock size={16} />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-12 pr-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 accent-emerald-600 focus:ring-emerald-500 h-4 w-4"
                  />
                  <span className="text-xs text-slate-600 font-medium">Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold cursor-pointer transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-60 text-white py-3.5 px-5 rounded-xl font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      Sign In to Portal
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-100 flex justify-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Restricted Access: Authorized Personnel Only
            </div>
          </div>
        </div>
      </div>

      {/* Contact Administrator Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-100 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center border border-emerald-100">
              <ShieldCheck size={26} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Reset Credentials</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                For security reasons, password resets are restricted to authorized personnel.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
              <p className="font-semibold text-slate-900">Contact Administrator</p>
              <p className="text-slate-500">Please reach out to the platform owner at:</p>
              <a
                href="mailto:admin@glider.com"
                className="text-emerald-600 font-bold hover:underline block pt-0.5"
              >
                admin@glider.com
              </a>
            </div>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="w-full inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
