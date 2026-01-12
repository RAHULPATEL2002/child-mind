import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';
import './LoginPage.css';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [verifyWarning, setVerifyWarning] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      toast.success('Login successful!');
      navigate('/dashboard');
    } else {
      const msg = String(result.error || '');
      if (String(msg).toLowerCase().includes('verified')) {
        setVerifyWarning(true);
        // store email for easy resend / prefill
        localStorage.setItem('otp_email', email);
        // store password temporarily to allow auto-login after verification
        localStorage.setItem('login_password', password);
      } else {
        setVerifyWarning(false);
      }
      toast.error(msg || 'Login failed');
    }
  };

  const handleResendOTP = async () => {
    const targetEmail = email || localStorage.getItem('otp_email');
    if (!targetEmail) return toast.error('Please enter your email address');
    setResending(true);
    try {
      await api.post('/api/send-otp/', { email: targetEmail });
      localStorage.setItem('otp_email', targetEmail);
      toast.info('OTP sent');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOTP = async () => {
    const targetEmail = email || localStorage.getItem('otp_email');
    if (!targetEmail) {
      toast.error('Please enter your email address');
      return;
    }
    if (!otpCode || otpCode.length !== 6) {
      toast.error('Please enter the 6-digit code');
      return;
    }
    setVerifying(true);
    try {
      const res = await api.post('/api/verify-otp/', { email: targetEmail, otp: otpCode });
      if (res.data && res.data.message) {
        toast.success('Email verified! Logging in...');
        // attempt login automatically
        const loginRes = await login(targetEmail, password);
        if (loginRes.success) {
          navigate('/dashboard');
        } else {
          toast.info('Verified. Please log in to continue.');
        }
      } else {
        toast.error(res.data.error || 'Verification failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.detail || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <h1>🧠 ChildMind</h1>
          <p>Nurturing Child Well-Being</p>
        </div>
        
        {verifyWarning && (
          <div className="verify-banner" role="alert">
            <p>Please verify your email using the OTP sent to your inbox</p>

            <div className="otp-actions">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="Enter 6-digit code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                aria-label="OTP code"
              />

              <button
                type="button"
                className="btn btn-primary"
                onClick={handleVerifyOTP}
                disabled={verifying}
              >
                {verifying ? 'Verifying...' : 'Verify'}
              </button>

              <button
                type="button"
                className="btn btn-link"
                onClick={handleResendOTP}
                disabled={resending}
              >
                {resending ? 'Sending...' : 'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              aria-required="true"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              aria-required="true"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="login-footer">
          <p>
            Don't have an account?{' '}
            <a href="/register" className="link">Sign up here</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;






