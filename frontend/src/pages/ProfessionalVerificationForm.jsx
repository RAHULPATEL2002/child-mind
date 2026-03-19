/**
 * ProfessionalVerificationForm Component
 * Form for professionals to submit credentials
 * Workflow: pending → verified (by admin) | rejected
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  getProfessionalStatus,
  submitProfessionalVerification,
  updateProfessionalProfile,
} from '../services/articleApi';
import '../styles/ProfessionalVerificationForm.css';

const QUALIFICATION_OPTIONS = [
  'Bachelor Degree',
  'Master Degree',
  'PhD',
  'MD/DO (Medical Doctor)',
  'Licensed Therapist (LCSW)',
  'Licensed Counselor (LPC)',
  'Psychologist (PhD/PsyD)',
  'Psychiatric Nurse',
  'Other Healthcare Professional',
  'Education Professional',
  'Other',
];

const VerificationStatusBadge = ({ status }) => {
  const statusConfig = {
    pending: { label: 'Pending Review', className: 'badge-pending', emoji: '⏳' },
    verified: { label: 'Verified', className: 'badge-verified', emoji: '✅' },
    rejected: { label: 'Not Verified', className: 'badge-rejected', emoji: '❌' },
    needs_update: { label: 'Update Required', className: 'badge-update', emoji: '⚠️' },
  };

  const normalizedStatus = status === 'approved' ? 'verified' : status;
  const config = statusConfig[normalizedStatus] || statusConfig.pending;
  return (
    <div className={`status-badge ${config.className}`}>
      <span className="badge-emoji">{config.emoji}</span>
      {config.label}
    </div>
  );
};

const ProfessionalVerificationForm = ({ currentUserRole: currentUserRoleProp }) => {
  const { user } = useAuth();
  const currentUserRole = (currentUserRoleProp || user?.role || '').toLowerCase();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    qualification: '',
    license_number: '',
    organization: '',
    years_of_experience: '',
  });

  useEffect(() => {
    if (currentUserRole === 'professional') {
      fetchProfile();
    }
  }, [currentUserRole]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getProfessionalStatus();
      if (data.results && data.results.length > 0) {
        const prof = data.results[0];
        setProfile(prof);
        setFormData({
          qualification: prof.qualification || '',
          license_number: prof.license_number || '',
          organization: prof.organization || '',
          years_of_experience: prof.years_of_experience || '',
        });
      } else if (data && data.id) {
        setProfile(data);
        setFormData({
          qualification: data.qualification || '',
          license_number: data.license_number || '',
          organization: data.organization || '',
          years_of_experience: data.years_of_experience || '',
        });
      }
      setError(null);
    } catch (err) {
      if (err.response?.status === 404) {
        // No profile yet - show form for creation
        setProfile(null);
      } else {
        console.error('Failed to load professional profile:', err);
        setError('Could not load your professional profile.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError(null);
  };

  const validateForm = () => {
    if (!formData.qualification) {
      setError('Please select your qualification.');
      return false;
    }
    if (!formData.license_number) {
      setError('Please enter your license/certification number.');
      return false;
    }
    if (!formData.organization) {
      setError('Please enter your organization or employer.');
      return false;
    }
    if (!formData.years_of_experience || formData.years_of_experience < 0) {
      setError('Please enter your years of experience.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (profile) {
        // Update existing profile
        await updateProfessionalProfile(profile.id, formData);
      } else {
        // Create new profile
        await submitProfessionalVerification(formData);
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
      fetchProfile();
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save profile:', err);
      if (err.response?.data) {
        const messages = Object.values(err.response.data)
          .flat()
          .join(', ');
        setError(messages || 'Failed to save profile.');
      } else {
        setError('Failed to save profile. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (currentUserRole !== 'professional') {
    return (
      <div className="verification-page">
        <div className="access-denied">
          <h2>Not Applicable</h2>
          <p>Professional verification is only available for professional users.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="verification-page">
        <div className="loading">Loading verification status...</div>
      </div>
    );
  }

  return (
    <div className="verification-page">
      <div className="page-header">
        <h1>🎓 Professional Verification</h1>
        <p className="page-subtitle">
          Verify your credentials to publish articles and have your comments instantly approved
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && (
        <div className="alert alert-success">
          {profile
            ? 'Profile updated successfully. Thank you!'
            : 'Verification submitted successfully. An admin will review your credentials shortly.'}
        </div>
      )}

      {profile && (
        <div className="verification-status-section">
          <h2>Your Status</h2>
          <div className="status-display">
            <VerificationStatusBadge status={profile.verification_status} />

            <div className="status-details">
              <div className="detail-row">
                <label>Qualification:</label>
                <span>{profile.qualification}</span>
              </div>
              <div className="detail-row">
                <label>License Number:</label>
                <span>{profile.license_number}</span>
              </div>
              <div className="detail-row">
                <label>Organization:</label>
                <span>{profile.organization}</span>
              </div>
              <div className="detail-row">
                <label>Years of Experience:</label>
                <span>{profile.years_of_experience}</span>
              </div>

              {profile.submitted_at && (
                <div className="detail-row">
                  <label>Submitted:</label>
                  <span>{new Date(profile.submitted_at).toLocaleDateString()}</span>
                </div>
              )}

              {profile.verified_at && (
                <div className="detail-row success">
                  <label>Verified:</label>
                  <span>✅ {new Date(profile.verified_at).toLocaleDateString()}</span>
                </div>
              )}

              {profile.rejection_reason && (
                <div className="detail-row error">
                  <label>Reason for Review:</label>
                  <span>{profile.rejection_reason}</span>
                </div>
              )}
            </div>

            {(profile.verification_status === 'verified' || profile.verification_status === 'approved') && (
              <div className="verification-benefits">
                <h3>✨ Your Benefits:</h3>
                <ul>
                  <li>Your comments appear immediately without moderation</li>
                  <li>Ability to publish articles on the platform</li>
                  <li>Professional badge on your comments</li>
                </ul>
              </div>
            )}

            {profile.verification_status === 'pending' && (
              <div className="verification-waiting">
                <h3>⏳ Pending Review</h3>
                <p>
                  Your verification is being reviewed by our team. This typically takes 2-3
                  business days. We'll notify you once the review is complete.
                </p>
              </div>
            )}

            {profile.verification_status === 'rejected' && (
              <div className="verification-rejected">
                <h3>❌ Credentials Not Verified</h3>
                <p>
                  Unfortunately, your credentials could not be verified. You can update your
                  information and resubmit.
                </p>
              </div>
            )}
          </div>

          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="edit-button"
            >
              Edit Profile
            </button>
          )}
        </div>
      )}

      {(isEditing || !profile) && (
        <form onSubmit={handleSubmit} className="verification-form">
          <div className="form-section">
            <h2>{profile ? 'Update Your Profile' : 'Submit for Verification'}</h2>

            <div className="form-group">
              <label htmlFor="qualification" className="required">
                Professional Qualification
              </label>
              <select
                id="qualification"
                name="qualification"
                value={formData.qualification}
                onChange={handleInputChange}
                disabled={submitting}
                required
              >
                <option value="">Select a qualification...</option>
                {QUALIFICATION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="license_number" className="required">
                License/Certification Number
              </label>
              <input
                type="text"
                id="license_number"
                name="license_number"
                value={formData.license_number}
                onChange={handleInputChange}
                placeholder="e.g., 123456-ABC"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="organization" className="required">
                Organization/Employer
              </label>
              <input
                type="text"
                id="organization"
                name="organization"
                value={formData.organization}
                onChange={handleInputChange}
                placeholder="e.g., Child Wellness Center"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="years_of_experience" className="required">
                Years of Experience
              </label>
              <input
                type="number"
                id="years_of_experience"
                name="years_of_experience"
                value={formData.years_of_experience}
                onChange={handleInputChange}
                placeholder="e.g., 5"
                min="0"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-info">
              <p>
                🔒 Your credentials are kept confidential and used only for verification purposes.
                Our team will review within 2-3 business days.
              </p>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                disabled={submitting}
                className="submit-button"
              >
                {submitting ? 'Submitting...' : 'Submit for Verification'}
              </button>
              {profile && (
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="cancel-button"
                  disabled={submitting}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default ProfessionalVerificationForm;
