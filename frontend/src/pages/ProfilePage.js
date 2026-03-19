import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import './ProfilePage.css';

const API_ORIGIN = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const stripHtml = (value = '') => value.replace(/<[^>]*>/g, '');

const toAbsoluteMediaUrl = (value) => {
  if (!value) return '';
  if (String(value).startsWith('http')) return value;
  if (String(value).startsWith('/')) return `${API_ORIGIN}${value}`;
  return `${API_ORIGIN}/${value}`;
};

const emojiOptions = ['🙂', '😄', '🌟', '🐻', '🚀', '🧠', '🌈', '🎨'];

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  language_preference: 'en',
  timezone: 'UTC',
  about_me: '',
  gender: '',
  date_of_birth: '',
  school_name: '',
  favorite_color: '',
  favorite_game: '',
  emoji_avatar: '',
  notification_preference: 'email',
  emergency_contact: '',
  occupation: '',
  relationship_to_child: '',
  child_count: 0,
  qualification: '',
  specialization: '',
  years_of_experience: '',
  license_number: '',
  email_notifications: true,
  ai_recommendations: true,
  dark_mode: false,
  consent_given: false,
};

const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const avatarInputRef = useRef(null);
  const originalRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [childProfile, setChildProfile] = useState(null);
  const [professionalProfile, setProfessionalProfile] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);

  useEffect(() => {
    if (form.dark_mode) document.body.classList.add('dark-mode');
    else document.body.classList.remove('dark-mode');
  }, [form.dark_mode]);

  useEffect(() => {
    if (!user) return;
    let mounted = true;

    const userBase = {
      ...emptyForm,
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      email: user.email || '',
      phone: user.phone || '',
      language_preference: user.language_preference || 'en',
      timezone: user.timezone || 'UTC',
      about_me: user.bio || '',
      qualification: user.qualification || '',
      specialization: user.specialization || '',
      license_number: user.license_number || '',
      favorite_color: user.favorite_color || '',
      favorite_game: user.favorite_game || '',
      emoji_avatar: user.avatar || '',
      email_notifications: Boolean(user.email_notifications),
      dark_mode: Boolean(user.dark_mode),
      consent_given: Boolean(user.consent_given),
    };

    setForm(userBase);
    setAvatarPreview(toAbsoluteMediaUrl(user.profile_picture));
    setAvatarFile(null);
    setRemoveAvatar(false);

    const requests = [
      api.get('/api/user-profiles/me/'),
      user.role === 'child' ? api.get('/api/children/') : Promise.resolve({ data: [] }),
      user.role === 'professional' ? api.get('/api/verification/') : Promise.resolve({ data: [] }),
    ];

    Promise.allSettled(requests).then((results) => {
      if (!mounted) return;

      const profileResult = results[0].status === 'fulfilled' ? results[0].value.data : null;
      const childrenResult = results[1].status === 'fulfilled' ? results[1].value.data : [];
      const verificationResult = results[2].status === 'fulfilled' ? results[2].value.data : [];

      if (profileResult) {
        setUserProfile(profileResult);
      }

      const prefs = profileResult?.notification_preferences || {};

      const children = Array.isArray(childrenResult) ? childrenResult : childrenResult?.results || [];
      const child = children[0] || null;
      setChildProfile(child);

      const verificationRows = Array.isArray(verificationResult)
        ? verificationResult
        : verificationResult?.results || [];
      const professional = verificationRows[0] || null;
      setProfessionalProfile(professional);

      setForm((prev) => ({
        ...prev,
        about_me: profileResult?.bio || userBase.about_me,
        emergency_contact: profileResult?.emergency_contact || '',
        notification_preference: prefs.notification_preference || 'email',
        occupation: prefs.occupation || '',
        relationship_to_child: prefs.relationship_to_child || '',
        child_count: Number(prefs.child_count || 0),
        ai_recommendations: prefs.ai_recommendations === undefined ? true : Boolean(prefs.ai_recommendations),
        emoji_avatar: prefs.emoji_avatar || userBase.emoji_avatar,
        gender: child?.gender || '',
        date_of_birth: child?.date_of_birth || '',
        school_name: child?.school_name || '',
        years_of_experience: professional?.years_of_experience ?? '',
      }));
    });

    return () => {
      mounted = false;
    };
  }, [user]);

  const computeAge = (dob) => {
    if (!dob) return '';
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return '';
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const monthDiff = now.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
    return age >= 0 ? age : '';
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setDirty(true);
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please upload an image under 2MB.');
      event.target.value = '';
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreview(objectUrl);
    setAvatarFile(file);
    setRemoveAvatar(false);
    setDirty(true);
    event.target.value = '';
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview('');
    setAvatarFile(null);
    setRemoveAvatar(true);
    setDirty(true);
  };

  const validate = () => {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      toast.error('First and last name are required.');
      return false;
    }
    if (form.phone && !/^[-+()\s0-9]{7,20}$/.test(form.phone)) {
      toast.error('Please enter a valid phone number.');
      return false;
    }
    if (form.about_me && form.about_me.length > 500) {
      toast.error('Bio must be 500 characters or fewer.');
      return false;
    }
    if (form.years_of_experience && Number(form.years_of_experience) < 0) {
      toast.error('Years of experience cannot be negative.');
      return false;
    }
    return true;
  };

  const refreshCurrentUser = async () => {
    const response = await api.get('/api/me/');
    const nextUser = response?.data?.user || response?.data;
    if (nextUser) updateUser(nextUser);
    return nextUser;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setLoading(true);

    try {
      if (avatarFile) {
        const formData = new FormData();
        formData.append('profile_picture', avatarFile);
        await api.post('/api/profile/upload/', formData);
      }

      const userPayload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        language_preference: form.language_preference,
        timezone: form.timezone,
        email_notifications: Boolean(form.email_notifications),
        consent_given: Boolean(form.consent_given),
        dark_mode: Boolean(form.dark_mode),
        bio: stripHtml(form.about_me).slice(0, 500),
        qualification: form.qualification || '',
        specialization: form.specialization || '',
        license_number: form.license_number || '',
        favorite_color: form.favorite_color || '',
        favorite_game: form.favorite_game || '',
        avatar: form.emoji_avatar || '',
      };

      if (removeAvatar && !avatarFile) {
        userPayload.profile_picture = null;
      }

      await api.put('/api/profile/update/', userPayload);

      if (user?.role === 'child' && childProfile) {
        await api.patch(`/api/children/${childProfile.id}/`, {
          gender: form.gender || '',
          date_of_birth: form.date_of_birth || null,
          school_name: form.school_name || '',
        });
      }

      if (user?.role === 'professional' && professionalProfile) {
        await api.patch(`/api/verification/${professionalProfile.id}/`, {
          qualification: form.qualification || '',
          specialization: form.specialization || '',
          license_number: form.license_number || '',
          years_of_experience: form.years_of_experience === '' ? null : Number(form.years_of_experience),
        });
      }

      const nextPreferences = {
        ...(userProfile?.notification_preferences || {}),
        notification_preference: form.notification_preference,
        occupation: form.occupation,
        relationship_to_child: form.relationship_to_child,
        child_count: Number(form.child_count || 0),
        ai_recommendations: Boolean(form.ai_recommendations),
        emoji_avatar: form.emoji_avatar || '',
      };

      const profileResponse = await api.patch('/api/user-profiles/me/', {
        bio: stripHtml(form.about_me).slice(0, 500),
        emergency_contact: form.emergency_contact || '',
        notification_preferences: nextPreferences,
      });
      setUserProfile(profileResponse.data);

      const latestUser = await refreshCurrentUser();
      setAvatarPreview(toAbsoluteMediaUrl(latestUser?.profile_picture || ''));
      setAvatarFile(null);
      setRemoveAvatar(false);
      setEditing(false);
      setDirty(false);
      toast.success('Profile updated successfully.');
    } catch (error) {
      toast.error(error?.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const startEditing = () => {
    originalRef.current = {
      form: { ...form },
      avatarPreview,
      avatarFile,
      removeAvatar,
    };
    setEditing(true);
    setDirty(false);
  };

  const handleCancel = () => {
    if (originalRef.current) {
      setForm(originalRef.current.form);
      setAvatarPreview(originalRef.current.avatarPreview);
      setAvatarFile(originalRef.current.avatarFile);
      setRemoveAvatar(originalRef.current.removeAvatar);
    }
    setEditing(false);
    setDirty(false);
  };

  if (!user) return null;

  return (
    <div className="profile-page">
      <div className="container">
        <h1 className="page-title">My Profile</h1>

        <div className="profile-card profile-form-card">
          <div className="profile-header">
            <div className="avatar-wrapper">
              <div
                className="profile-avatar"
                onClick={() => editing && avatarInputRef.current?.click()}
                role="button"
                tabIndex={editing ? 0 : -1}
                aria-label="Upload avatar"
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Profile avatar" className="profile-avatar-img" />
                ) : (
                  <>{user.first_name?.[0]}{user.last_name?.[0]}</>
                )}
              </div>

              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />

              {editing && (
                <div className="avatar-controls">
                  <button type="button" className="btn" onClick={() => avatarInputRef.current?.click()}>
                    Upload
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={handleRemoveAvatar}>
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="profile-meta">
              <h2>
                {user.first_name} {user.last_name}{' '}
                {user.is_verified && <span className="badge badge-verified">Verified</span>}
              </h2>
              <p className="profile-role">{user.role}</p>
            </div>

            <div className="profile-actions">
              {!editing ? (
                <button type="button" className="btn" onClick={startEditing}>Edit</button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={loading || !dirty}
                  >
                    {loading ? 'Saving...' : 'Save'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={loading}>
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          <form className="profile-details-form" onSubmit={(e) => e.preventDefault()}>
            <div className="form-grid">
              <label className="form-field">
                <span>First Name</span>
                <input name="first_name" value={form.first_name} onChange={handleChange} readOnly={!editing} />
              </label>

              <label className="form-field">
                <span>Last Name</span>
                <input name="last_name" value={form.last_name} onChange={handleChange} readOnly={!editing} />
              </label>

              <label className="form-field">
                <span>Email</span>
                <input name="email" value={form.email} readOnly />
              </label>

              <label className="form-field">
                <span>Phone</span>
                <input name="phone" value={form.phone} onChange={handleChange} readOnly={!editing} />
              </label>

              <label className="form-field">
                <span>Language Preference</span>
                <select
                  name="language_preference"
                  value={form.language_preference}
                  onChange={handleChange}
                  disabled={!editing}
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="fr">French</option>
                </select>
              </label>

              <label className="form-field">
                <span>Timezone</span>
                <input name="timezone" value={form.timezone} onChange={handleChange} readOnly={!editing} />
              </label>

              {user.role === 'child' && (
                <>
                  <div className="form-field form-field-full section-header">
                    <h3>Child Profile</h3>
                  </div>

                  <label className="form-field">
                    <span>Gender</span>
                    <select name="gender" value={form.gender} onChange={handleChange} disabled={!editing}>
                      <option value="">Select</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="nonbinary">Non-binary</option>
                      <option value="other">Other</option>
                    </select>
                  </label>

                  <label className="form-field">
                    <span>Date of Birth</span>
                    <input
                      type="date"
                      name="date_of_birth"
                      value={form.date_of_birth || ''}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                  </label>

                  <label className="form-field">
                    <span>Age</span>
                    <input readOnly value={computeAge(form.date_of_birth)} />
                  </label>

                  <label className="form-field">
                    <span>School (optional)</span>
                    <input name="school_name" value={form.school_name} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <label className="form-field">
                    <span>Favorite Color</span>
                    <input name="favorite_color" value={form.favorite_color} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <label className="form-field">
                    <span>Favorite Game</span>
                    <input name="favorite_game" value={form.favorite_game} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <div className="form-field form-field-full role-section">
                    <small>Avatar selection</small>
                    <div className="emoji-grid">
                      {emojiOptions.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          className={`emoji-btn ${form.emoji_avatar === emoji ? 'selected' : ''}`}
                          onClick={() => {
                            if (!editing) return;
                            setForm((prev) => ({ ...prev, emoji_avatar: emoji }));
                            setDirty(true);
                          }}
                          disabled={!editing}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {user.role === 'parent' && (
                <>
                  <div className="form-field form-field-full section-header">
                    <h3>Parent Profile</h3>
                  </div>

                  <label className="form-field">
                    <span>Occupation</span>
                    <input name="occupation" value={form.occupation} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <label className="form-field">
                    <span>Relationship to Child</span>
                    <input
                      name="relationship_to_child"
                      value={form.relationship_to_child}
                      onChange={handleChange}
                      readOnly={!editing}
                    />
                  </label>

                  <label className="form-field">
                    <span>Child Count</span>
                    <input
                      type="number"
                      min={0}
                      name="child_count"
                      value={form.child_count}
                      onChange={handleChange}
                      readOnly={!editing}
                    />
                  </label>

                  <label className="form-field">
                    <span>Emergency Contact</span>
                    <input
                      name="emergency_contact"
                      value={form.emergency_contact}
                      onChange={handleChange}
                      readOnly={!editing}
                    />
                  </label>

                  <label className="form-field">
                    <span>Notification Preference</span>
                    <select
                      name="notification_preference"
                      value={form.notification_preference}
                      onChange={handleChange}
                      disabled={!editing}
                    >
                      <option value="email">Email</option>
                      <option value="sms">SMS</option>
                      <option value="none">None</option>
                    </select>
                  </label>
                </>
              )}

              {user.role === 'professional' && (
                <>
                  <div className="form-field form-field-full section-header">
                    <h3>Professional Profile</h3>
                  </div>

                  <label className="form-field">
                    <span>Qualification</span>
                    <input name="qualification" value={form.qualification} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <label className="form-field">
                    <span>Specialization</span>
                    <input name="specialization" value={form.specialization} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <label className="form-field">
                    <span>License Number</span>
                    <input name="license_number" value={form.license_number} onChange={handleChange} readOnly={!editing} />
                  </label>

                  <label className="form-field">
                    <span>Years of Experience</span>
                    <input
                      type="number"
                      min={0}
                      name="years_of_experience"
                      value={form.years_of_experience}
                      onChange={handleChange}
                      readOnly={!editing}
                    />
                  </label>
                </>
              )}

              <label className="form-field form-field-full">
                <span>Bio</span>
                <textarea
                  name="about_me"
                  value={form.about_me}
                  onChange={handleChange}
                  readOnly={!editing}
                  maxLength={500}
                  placeholder="A short supportive bio."
                />
                <small>{form.about_me.length}/500</small>
              </label>

              <div className="form-field form-field-full preferences-section">
                <div className="section-header"><h3>Preferences</h3></div>

                <div className="pref-row">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      name="dark_mode"
                      checked={Boolean(form.dark_mode)}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                    <span>Dark Mode</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      name="email_notifications"
                      checked={Boolean(form.email_notifications)}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                    <span>Email Notifications</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      name="ai_recommendations"
                      checked={Boolean(form.ai_recommendations)}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                    <span>AI Recommendations</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      name="consent_given"
                      checked={Boolean(form.consent_given)}
                      onChange={handleChange}
                      disabled={!editing}
                    />
                    <span>Consent Given</span>
                  </label>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
