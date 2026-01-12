import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';
import './VerifyOtpPage.css';

const VerifyOtpPage = () => {
  const [email] = useState(() => localStorage.getItem('otp_email') || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      toast.error('Please enter the 6-digit code');
      return;
    }
    setLoading(true);
    try {
      const payload = { email, otp };
      const res = await api.post('/api/verify-otp/', payload);
      if (res.data && res.data.message) {
        toast.success('Email verified! Logging you in...');
        // attempt auto-login if password present in local storage (login flow)
        const loginPassword = localStorage.getItem('login_password');
        const savedEmail = email || localStorage.getItem('otp_email');
        if (savedEmail && loginPassword) {
          try {
            const tokenRes = await api.post('/api/token/', { email: savedEmail, password: loginPassword });
            // store tokens and set auth header
            localStorage.setItem('access', tokenRes.data.access);
            localStorage.setItem('refresh', tokenRes.data.refresh);
            api.defaults.headers.common.Authorization = `Bearer ${tokenRes.data.access}`;
            // cleanup stored password
            localStorage.removeItem('login_password');
            navigate('/dashboard');
            return;
          } catch (e) {
            // fall back to login page
            localStorage.removeItem('login_password');
          }
        }
        // If we couldn't auto-login, send user to login to proceed
        navigate('/login');
      } else {
        toast.error(res.data.error || 'Verification failed');
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || 'Verification failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!email) return toast.error('Please enter your email to resend code');
    try {
      await api.post('/api/send-otp/', { email });
      toast.info('OTP resent');
    } catch (err) {
      toast.error('Failed to resend OTP');
    }
  };

  return (
    <div className="verify-page">
      <div className="verify-container">
        <h2>Verify your account</h2>
        <p>Enter the 6-digit code sent to your email.</p>
        <div className="verify-email">
          <p>Verification code sent to <strong>{email || localStorage.getItem('otp_email')}</strong></p>
        </div>
        <form onSubmit={handleSubmit} className="verify-form">
          <div className="form-group">
            <label>OTP Code</label>
            <input value={otp} onChange={(e) => setOtp(e.target.value)} type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6} required placeholder="Enter 6-digit code" />
          </div>
          <button className="btn btn-primary" disabled={loading}>{loading ? 'Verifying...' : 'Verify'}</button>
        </form>
        <button className="btn btn-link" onClick={resend}>Resend code</button>
      </div>
    </div>
  );
};

export default VerifyOtpPage;
