import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { toast } from 'react-toastify';
import './ProfilePage.css';

const stripHtml = (s = '') => s.replace(/<[^>]*>/g, '');

const ProfilePage = () => {
  const { user, updateUser } = useAuth();

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    gender: '',
    date_of_birth: '',
    language_preference: '',
    timezone: '',
    about_me: '',

    // Child-specific
    favorite_color: '',
    favorite_game: '',
    emoji_avatar: '',

    // Parent-specific
    notification_preference: 'email',
    emergency_contact: '',
    occupation: '',
    relationship_to_child: '',
    child_count: 0,

    // Professional-specific
    qualification: '',
    specialization: '',
    years_of_experience: '',
    license_number: '',

    // Preferences
    email_notifications: true,
    ai_recommendations: true,
    dark_mode: false,
    consent_given: !!user?.consent_given
  });

  // Related profiles (child / professional)
  const [childProfile, setChildProfile] = useState(null);
  const [professionalProfile, setProfessionalProfile] = useState(null);

  // Avatar state (preview before save)
  const [avatar, setAvatar] = useState(null); // preview URL
  const [avatarFile, setAvatarFile] = useState(null); // actual File to upload on save
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef();

  // Keep original state snapshot for cancel
  const originalRef = useRef(null);

  useEffect(() => {
    if (!user) return;

    // Load stored avatar for this user (preview only, file upload deferred until save)
    try {
      const avatarKey = `profile_avatar_${user.id}`;
      const storedAvatar = localStorage.getItem(avatarKey);
      if (storedAvatar) setAvatar(storedAvatar);
    } catch (err) {
      // ignore localStorage errors
    }

    // Capture original snapshot for cancel
    originalRef.current = {
      form: {
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        language_preference: user.language_preference || 'en',
        timezone: user.timezone || 'UTC',
        gender: childProfile?.gender || '',
        date_of_birth: childProfile?.date_of_birth || '',
        about_me: professionalProfile?.bio || '',
        favorite_color: '',
        favorite_game: '',
        emoji_avatar: '',
        qualification: '',
        specialization: '',
        years_of_experience: '',
        license_number: '',
        notification_preference: 'email',
        emergency_contact: ''
      },
      avatar: null
    };

    // Load preferences (persisted locally)
    try {
      const prefKey = `preferences_${user.id}`;
      const raw = localStorage.getItem(prefKey);
      if (raw) {
        const prefs = JSON.parse(raw);
        setForm((f) => ({
          ...f,
          email_notifications: typeof prefs.email_notifications === 'boolean' ? prefs.email_notifications : f.email_notifications,
          ai_recommendations: typeof prefs.ai_recommendations === 'boolean' ? prefs.ai_recommendations : f.ai_recommendations,
          dark_mode: typeof prefs.dark_mode === 'boolean' ? prefs.dark_mode : f.dark_mode,
          consent_given: typeof prefs.consent_given === 'boolean' ? prefs.consent_given : f.consent_given,
        }));

        // Apply dark mode immediately to body
        if (prefs.dark_mode) document.body.classList.add('dark-mode');
        else document.body.classList.remove('dark-mode');
      } else {
        // Apply default dark mode from initial form state
        if (user && user.dark_mode) document.body.classList.add('dark-mode');
      }
    } catch (err) {
      // ignore
    }

    setForm((f) => ({
      ...f,
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      email: user.email || '',
      phone: user.phone || '',
      language_preference: user.language_preference || 'en',
      timezone: user.timezone || 'UTC'
    }));

    // If backend provides a profile picture URL, use it as a default preview
    try {
      if (user.profile_picture) setAvatar(user.profile_picture);
    } catch (e) {}

    // If child user, fetch child profile (contains gender, date_of_birth)
    const fetchChild = async () => {
      try {
        const res = await api.get('/children/');
        // For child role, the endpoint returns the child's profile
        if (res.data && res.data.length) {
          const child = res.data[0];
          setChildProfile(child);
          setForm((f) => ({
            ...f,
            gender: child.gender || '',
            date_of_birth: child.date_of_birth || '',
            // fallback: if backend contains favorites, map them
            favorite_color: child.favorite_color || f.favorite_color,
            favorite_game: child.favorite_game || f.favorite_game
          }));
        }
      } catch (err) {
        // ignore silently
      }

      // Load child extras from localStorage
      try {
        const key = `child_extras_${user.id}`;
        const raw = localStorage.getItem(key);
        if (raw) {
          const extras = JSON.parse(raw);
          setForm((f) => ({ ...f, favorite_color: extras.favorite_color || '', favorite_game: extras.favorite_game || '', emoji_avatar: extras.emoji_avatar || '' }));
        }
      } catch (err) {
        // ignore
      }
    };

    // If professional user, fetch professional profile (contains bio)
    const fetchProfessional = async () => {
      try {
        const res = await api.get('/professionals/');
        if (res.data && res.data.length) {
          const prof = res.data[0];
          setProfessionalProfile(prof);
          setForm((f) => ({
            ...f,
            about_me: prof.bio || '',
            qualification: prof.credential_type || f.qualification,
            specialization: prof.specialization || f.specialization,
            years_of_experience: prof.years_of_experience || f.years_of_experience,
            license_number: prof.license_number || f.license_number
          }));
        }
      } catch (err) {
        // ignore silently
      }

      // Load professional extras from localStorage (fallback)
      try {
        const key = `prof_extras_${user.id}`;
        const raw = localStorage.getItem(key);
        if (raw) {
          const extras = JSON.parse(raw);
          setForm((f) => ({ ...f, qualification: extras.qualification || f.qualification, specialization: extras.specialization || f.specialization, years_of_experience: extras.years_of_experience || f.years_of_experience, license_number: extras.license_number || f.license_number }));
        }
      } catch (err) {
        // ignore
      }
    };

    // If parent user, fetch child count and load prefs
    const fetchParentChildren = async () => {
      try {
        const res = await api.get('/children/');
        if (res.data) setChildCount(res.data.length || 0);
      } catch (err) {
        // ignore
      }

      try {
        const key = `parent_extras_${user.id}`;
        const raw = localStorage.getItem(key);
        if (raw) {
          const extras = JSON.parse(raw);
          setForm((f) => ({ ...f, notification_preference: extras.notification_preference || f.notification_preference, emergency_contact: extras.emergency_contact || f.emergency_contact }));
        }
      } catch (err) {
        // ignore
      }
    };

    if (user.role === 'child') fetchChild();
    if (user.role === 'professional') fetchProfessional();
    if (user.role === 'parent') fetchParentChildren();
  }, [user, childProfile, professionalProfile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Enforce max lengths for child-safe fields
    if (name === 'about_me' && value.length > 500) return;

    // coerce numeric fields
    if (name === 'child_count' || name === 'years_of_experience') {
      setForm((f) => ({ ...f, [name]: value === '' ? '' : Number(value) }));
      setDirty(true);
      return;
    }

    setForm((f) => ({ ...f, [name]: value }));
    setDirty(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Accept only images up to 2MB
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please use an image smaller than 2MB.');
      e.target.value = '';
      return;
    }

    // Show preview immediately, but defer upload until user clicks Save
    setUploadingAvatar(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      setAvatar(dataUrl);
      setAvatarFile(file);
      setDirty(true);

      toast.info('Preview ready. Click Save to upload your profile image.');
    } catch (err) {
      toast.error('Failed to read image file.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleRemoveAvatar = () => {
    // Remove preview and staged file; removal from server occurs on Save if implemented there
    setAvatar(null);
    setAvatarFile(null);
    setDirty(true);
    try {
      const avatarKey = `profile_avatar_${user.id}`;
      localStorage.removeItem(avatarKey);
    } catch (err) {
      // ignore
    }
    toast.info('Avatar removed. Click Save to persist changes.');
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

    // Even though email is read-only, validate format if changed programmatically
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      toast.error('Please enter a valid email address.');
      return false;
    }

    if (form.date_of_birth) {
      const d = new Date(form.date_of_birth);
      if (Number.isNaN(d.getTime()) || d > new Date()) {
        toast.error('Please enter a valid date of birth.');
        return false;
      }
    }

    if (form.about_me && form.about_me.length > 500) {
      toast.error('About me must be 500 characters or fewer.');
      return false;
    }

    if (!form.language_preference) {
      toast.error('Please choose a language preference.');
      return false;
    }

    if (!form.timezone) {
      toast.error('Please choose a timezone.');
      return false;
    }

    // Additional validations for preferences
    if (form.years_of_experience && Number(form.years_of_experience) < 0) {
      toast.error('Years of experience must be 0 or greater.');
      return false;
    }

    return true;
  };

  const toggleDarkMode = (value) => {
    const isDark = typeof value === 'boolean' ? value : !form.dark_mode;
    setForm((f) => ({ ...f, dark_mode: isDark }));
    setDirty(true);
    if (isDark) document.body.classList.add('dark-mode');
    else document.body.classList.remove('dark-mode');

    // persist immediately
    try {
      const prefKey = `preferences_${user.id}`;
      const raw = localStorage.getItem(prefKey);
      const prefs = raw ? JSON.parse(raw) : {};
      prefs.dark_mode = isDark;
      localStorage.setItem(prefKey, JSON.stringify(prefs));
    } catch (err) {}
  };

  const handlePrefToggle = (name, checked) => {
    setForm((f) => ({ ...f, [name]: checked }));
    setDirty(true);
    try {
      const prefKey = `preferences_${user.id}`;
      const raw = localStorage.getItem(prefKey);
      const prefs = raw ? JSON.parse(raw) : {};
      prefs[name] = checked;
      localStorage.setItem(prefKey, JSON.stringify(prefs));
    } catch (err) {}
  };

  // Role helpers
  const [childCount, setChildCount] = useState(0);
  const emojiOptions = ['😀','😄','😊','😎','🤩','😇','🧸','🐻','🌟','🚀'];

  const selectEmoji = (emoji) => {
    if (!editing) return;
    setForm((f) => ({ ...f, emoji_avatar: emoji }));
    setDirty(true);
    try {
      const key = `child_extras_${user.id}`;
      const raw = localStorage.getItem(key);
      const extras = raw ? JSON.parse(raw) : {};
      extras.emoji_avatar = emoji;
      localStorage.setItem(key, JSON.stringify(extras));
    } catch (err) {
      // ignore
    }
  };

  const handleNotificationPrefChange = (e) => {
    const val = e.target.value;
    setForm((f) => ({ ...f, notification_preference: val }));
    setDirty(true);
  };

  // Security handlers (placeholders for API hooks)
  // const handleChangePassword = () => {
  //   toast.info('Change password flow not implemented yet.');
  //   // Placeholder for future: api.post('/auth/change-password/', { ... })
  // };

  // const handleLogoutAllDevices = async () => {
  //   toast.info('Logging out all devices (not yet implemented).');
  //   // Placeholder for future API call: await api.post('/auth/logout-all/')
  // };

  // const getSessionInfo = () => {
  //   // Minimal session info from user object (expand when API available)
  //   return {
  //     last_login: user?.last_login,
  //     current: 'This session'
  //   };
  // };

  const handleSave = async () => {
    if (!validate()) return;
    setLoading(true);

    try {
      // If there's a staged avatar file, upload it first
      if (avatarFile) {
        setUploadingAvatar(true);
        try {
          const fd = new FormData();
          fd.append('profile_picture', avatarFile);
          const up = await api.post('/api/profile/upload/', fd);
          // server returns serialized user object (or at least profile_picture)
          const profilePicture = up?.data?.profile_picture || (up?.data && up.data.user && up.data.user.profile_picture);
          if (profilePicture) {
            const fullUrl = profilePicture.startsWith('http') ? profilePicture : `http://127.0.0.1:8000${profilePicture}`;
            try {
              const avatarKey = `profile_avatar_${user.id}`;
              localStorage.setItem(avatarKey, fullUrl);
              setAvatar(fullUrl);
            } catch (e) {}
            setForm((f) => ({ ...f, profile_picture: profilePicture }));

            // Update global authenticated user state if server returned it
            try {
              const updatedUser = up?.data?.user || up?.data;
              if (updatedUser && typeof updateUser === 'function') updateUser(updatedUser);
            } catch (err) {}
          }
        } catch (err) {
          toast.warning('Avatar upload failed, continuing with other updates.');
        } finally {
          setUploadingAvatar(false);
        }
      }

      // Update user fields via PUT to /api/me/
      const payload = {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        language_preference: form.language_preference,
        timezone: form.timezone,
        email_notifications: !!form.email_notifications,
        consent_given: !!form.consent_given,
        dark_mode: !!form.dark_mode,
        bio: stripHtml(form.about_me).slice(0, 500)
      };

      await api.put('/api/profile/update/', payload);

      // Update child profile if applicable
      if (user.role === 'child' && childProfile) {
        const childPayload = {
          gender: form.gender,
          date_of_birth: form.date_of_birth || null
        };
        await api.patch(`/children/${childProfile.id}/`, childPayload);

        // Save child extras locally until backend supports dedicated fields
        try {
          const key = `child_extras_${user.id}`;
          const payloadLocal = { favorite_color: form.favorite_color, favorite_game: form.favorite_game, emoji_avatar: form.emoji_avatar };
          localStorage.setItem(key, JSON.stringify(payloadLocal));
        } catch (err) {
          // ignore
        }
      }

      // Update professional profile if applicable
      if (user.role === 'professional' && professionalProfile) {
        const bio = stripHtml(form.about_me).slice(0, 500);
        const profPayload = {
          bio,
          specialization: form.specialization,
          license_number: form.license_number,
          years_of_experience: form.years_of_experience,
          credential_type: form.qualification
        };
        await api.patch(`/professionals/${professionalProfile.id}/`, profPayload);

        // fallback: also save small extras locally
        try {
          const key = `prof_extras_${user.id}`;
          localStorage.setItem(key, JSON.stringify({ qualification: form.qualification, specialization: form.specialization, years_of_experience: form.years_of_experience, license_number: form.license_number }));
        } catch (err) {}
      }

      // Parent extras saved locally
      if (user.role === 'parent') {
        try {
          const key = `parent_extras_${user.id}`;
          localStorage.setItem(key, JSON.stringify({ occupation: form.occupation, relationship_to_child: form.relationship_to_child, child_count: form.child_count }));
        } catch (err) {}
      }

      // Preferences saved locally
      try {
        const prefKey = `preferences_${user.id}`;
        const prefsPayload = {
          email_notifications: !!form.email_notifications,
          ai_recommendations: !!form.ai_recommendations,
          dark_mode: !!form.dark_mode,
          consent_given: !!form.consent_given,
          language_preference: form.language_preference
        };
        localStorage.setItem(prefKey, JSON.stringify(prefsPayload));
      } catch (err) {}

      toast.success('Profile updated successfully!');
      setEditing(false);
      setDirty(false);

      // Refresh page data by fetching current user and applying it (avoids full reload)
      try {
        const meRes = await api.get('/api/me/');
        const userData = meRes?.data?.user || meRes?.data;
        if (userData) {
          setForm((f) => ({ ...f, ...userData }));
          if (userData.profile_picture) {
            const full = userData.profile_picture.startsWith('http') ? userData.profile_picture : `http://127.0.0.1:8000${userData.profile_picture}`;
            setAvatar(full);
            try { localStorage.setItem(`profile_avatar_${user.id}`, full); } catch (e) {}
          }

          // also update global user object so app-wide state reflects the latest
          try { if (typeof updateUser === 'function') updateUser(userData); } catch (err) {}
        }
      } catch (err) {
        // ignore — reload fallback not used
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    // reset form to original snapshot
    if (originalRef.current) {
      setForm((f) => ({ ...f, ...originalRef.current.form }));
      setAvatar(originalRef.current.avatar || null);
      setAvatarFile(null);
    } else {
      setForm((f) => ({
        ...f,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        language_preference: user.language_preference || 'en',
        timezone: user.timezone || 'UTC',
        gender: childProfile?.gender || '',
        date_of_birth: childProfile?.date_of_birth || '',
        about_me: professionalProfile?.bio || ''
      }));
    }

    setEditing(false);
    setDirty(false);
  };

  const startEditing = () => {
    // capture snapshot for cancel
    originalRef.current = { form: { ...form }, avatar };
    setEditing(true);
    setDirty(false);
  };

  return (
    <div className="profile-page">
      <div className="container">
        <h1 className="page-title">My Profile</h1>

        {user && (
          <div className="profile-card profile-form-card">
            <div className="profile-header">
              <div className="avatar-wrapper">
                <div className="profile-avatar" onClick={() => avatarInputRef.current?.click()} role="button" aria-label="Upload avatar">
                  {avatar ? (
                    <img src={avatar} alt="Profile avatar" className="profile-avatar-img" />
                  ) : form.profile_picture ? (
                    <img src={`http://127.0.0.1:8000${form.profile_picture}`} alt="Profile avatar" className="profile-avatar-img" />
                  ) : (
                    <>{user.first_name?.[0]}{user.last_name?.[0]}</>
                  )}
                </div>

                {uploadingAvatar && <div className="avatar-loader" aria-hidden="true"></div>}

                <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileChange} />

                {editing && (
                  <div className="avatar-controls">
                    <button type="button" className="btn" onClick={() => avatarInputRef.current?.click()}>Upload</button>
                    <button type="button" className="btn btn-secondary" onClick={handleRemoveAvatar}>Remove</button>
                  </div>
                )}
              </div>

              <div className="profile-meta">
                <h2>{user.first_name} {user.last_name} {user.is_verified && <span className="badge badge-verified">✓ Verified</span>}</h2>
                <p className="profile-role">{user.role}</p>
              </div>

              <div className="profile-actions">
                {!editing ? (
                  <button className="btn" onClick={startEditing}>Edit</button>
                ) : (
                  <>
                    <button className="btn btn-primary" onClick={handleSave} disabled={loading || !dirty}>Save</button>
                    <button className="btn btn-secondary" onClick={handleCancel} disabled={loading}>Cancel</button>
                  </>
                )}
              </div>
            </div>

            <form className="profile-details-form" onSubmit={(e) => { e.preventDefault(); if (editing && dirty && !loading) handleSave(); }}>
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
                  <input name="language_preference" value={form.language_preference} onChange={handleChange} readOnly={!editing} />
                </label>

                <label className="form-field">
                  <span>Timezone</span>
                  <input name="timezone" value={form.timezone} onChange={handleChange} readOnly={!editing} />
                </label>

                {/* Child fields: only editable for child users */}
                {user.role === 'child' && (
                  <>
                    <div className="form-field form-field-full section-header">
                      <h3>Child — Personal Info</h3>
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
                      <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Favorite Color</span>
                      <input name="favorite_color" value={form.favorite_color} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Favorite Game</span>
                      <input name="favorite_game" value={form.favorite_game} onChange={handleChange} disabled={!editing} />
                    </label>

                    <div className="form-field form-field-full role-section">
                      <small>Pick an emoji avatar</small>
                      <div className="emoji-grid">
                        {emojiOptions.map((e) => (
                          <button key={e} type="button" className={`emoji-btn ${form.emoji_avatar===e? 'selected':''}`} onClick={() => selectEmoji(e)} disabled={!editing}>{e}</button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Parent fields */}
                {user.role === 'parent' && (
                  <>
                    <div className="form-field form-field-full section-header">
                      <h3>Parent — Household</h3>
                    </div>

                    <label className="form-field">
                      <span>Occupation</span>
                      <input name="occupation" value={form.occupation || ''} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Relationship to Child</span>
                      <input name="relationship_to_child" value={form.relationship_to_child || ''} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Child Count</span>
                      <input type="number" name="child_count" value={form.child_count || childCount} onChange={handleChange} disabled={!editing} min={0} />
                    </label>

                    <label className="form-field">
                      <span>Emergency Contact</span>
                      <input name="emergency_contact" value={form.emergency_contact || ''} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Notification Preference</span>
                      <select name="notification_preference" value={form.notification_preference} onChange={handleNotificationPrefChange} disabled={!editing}>
                        <option value="email">Email</option>
                        <option value="sms">SMS</option>
                        <option value="none">None</option>
                      </select>
                    </label>
                  </>
                )}

                {/* Professional / Therapist fields */}
                {user.role === 'professional' && (
                  <>
                    <div className="form-field form-field-full section-header">
                      <h3>Professional — Credentials</h3>
                    </div>

                    <label className="form-field">
                      <span>Qualification</span>
                      <input name="qualification" value={form.qualification} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Specialization</span>
                      <input name="specialization" value={form.specialization} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>License Number</span>
                      <input name="license_number" value={form.license_number} onChange={handleChange} disabled={!editing} />
                    </label>

                    <label className="form-field">
                      <span>Years of Experience</span>
                      <input type="number" name="years_of_experience" value={form.years_of_experience} onChange={handleChange} disabled={!editing} min={0} />
                    </label>
                  </>
                )}

                <label className="form-field form-field-full">
                  <span>About Me</span>
                  <textarea name="about_me" value={form.about_me} onChange={handleChange} readOnly={!editing} maxLength={500} placeholder="A short, child-safe bio (max 500 chars)." />
                  <small>{form.about_me.length}/500</small>
                </label>

                {/* Preferences Section */}
                <div className="form-field form-field-full preferences-section">
                  <div className="section-header"><h3>Preferences</h3></div>

                  <div className="pref-row">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input type="checkbox" checked={form.dark_mode} onChange={(e) => { toggleDarkMode(e.target.checked); }} disabled={!editing} />
                      <span>Dark Mode</span>
                    </label>

                    <label>
                      <span>Language</span>
                      <select name="language_preference" value={form.language_preference} onChange={handleChange} disabled={!editing}>
                        <option value="en">English</option>
                        <option value="hi">Hindi</option>
                        <option value="fr">French</option>
                      </select>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input type="checkbox" checked={form.email_notifications} onChange={(e) => handlePrefToggle('email_notifications', e.target.checked)} disabled={!editing} />
                      <span>Email Notifications</span>
                    </label>
                  </div>
                </div>
              </div>
            </form>

          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;






