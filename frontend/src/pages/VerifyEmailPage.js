import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';
import './VerifyEmailPage.css';

const VerifyEmailPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // loading | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    let mounted = true;
    const verify = async () => {
      try {
        const res = await api.get(`/api/verify-email/${token}/`);
        if (!mounted) return;
        if (res.data && res.data.success) {
          setStatus('success');
          setMessage(res.data.message || 'Email verified successfully');
          toast.success('Email verified! Redirecting to login...');
          setTimeout(() => navigate('/login'), 2500);
        } else {
          setStatus('error');
          setMessage(res.data.message || 'Verification failed');
          toast.error(res.data.message || 'Verification failed');
          setTimeout(() => navigate('/login'), 3500);
        }
      } catch (err) {
        setStatus('error');
        const msg = err.response?.data?.message || err.response?.data?.error || 'Verification failed';
        setMessage(msg);
        toast.error(msg);
        setTimeout(() => navigate('/login'), 3500);
      }
    };

    verify();
    return () => { mounted = false; };
  }, [token, navigate]);

  return (
    <div className="verify-page">
      <div className="verify-card">
        {status === 'loading' && <p>Verifying your email...</p>}
        {status === 'success' && (
          <>
            <h2>Verified ✅</h2>
            <p>{message}</p>
            <p>Redirecting to <a href="/login">Login</a>...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <h2>Verification Failed</h2>
            <p>{message}</p>
            <p>
              Go to <a href="/login">Login</a> to try signing in or request a new verification email.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;
