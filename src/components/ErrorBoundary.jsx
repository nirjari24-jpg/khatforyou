import React from 'react';
import { RotateCcw, Home, AlertCircle, Heart } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Khat For You ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (typeof window !== 'undefined') {
      window.location.hash = '#tab=home';
      window.location.reload();
    }
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (typeof window !== 'undefined') {
      window.location.hash = '#tab=landing';
      window.location.reload();
    }
  };

  handleClearAndReset = () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('khat_current_draft');
        localStorage.removeItem('khat_animated_draft');
      } catch (e) {}
      window.location.hash = '';
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#faf4ec] text-[#3b0914] p-4 font-body">
          <div className="max-w-md w-full bg-[#fffdf9] rounded-3xl p-6 sm:p-8 border-2 border-[#f2c4cb] shadow-2xl text-center relative overflow-hidden">
            {/* Ribbon Decoration */}
            <div className="text-3xl mb-2 filter drop-shadow-xs animate-bounce">
              🎀
            </div>

            <div className="w-12 h-12 rounded-full bg-[#fdeaea] border border-[#f8c8ce] flex items-center justify-center mx-auto mb-4 text-[#9a0002]">
              <Heart className="w-6 h-6 fill-[#9a0002]/20" />
            </div>

            <h2 className="font-display font-bold text-xl sm:text-2xl text-[#8f0f23] mb-2">
              Something Paused for a Moment
            </h2>

            <p className="text-xs sm:text-sm text-[#7e2a3c] mb-6 leading-relaxed">
              Don't worry, your drafts and creations are safely saved in local storage. Let's get you right back to creating!
            </p>

            {this.state.error && (
              <div className="p-3 mb-6 rounded-xl bg-[#fcedef] border border-[#f8c8ce] text-left text-[11px] text-[#6b1426] font-mono overflow-x-auto max-h-24">
                {this.state.error.toString()}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-3 px-5 rounded-full bg-[#8f0f23] hover:bg-[#a6132b] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#8f0f23]/25 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center space-x-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Resume & Continue Creating</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full py-2.5 px-5 rounded-full bg-[#fffaf3] hover:bg-[#fdeaea] border border-[#e8c4c8] text-[#883144] font-semibold text-xs sm:text-sm transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Return to Landing Page</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
