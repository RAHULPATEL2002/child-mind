import React from 'react';
import { useMutation, useQuery } from 'react-query';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import './ProfessionalsPage.css';

const ProfessionalsPage = () => {
  const { user } = useAuth();
  const isParent = (user?.role || '').toLowerCase() === 'parent';

  const [selectedChildId, setSelectedChildId] = React.useState('');
  const [requestedProfessionalIds, setRequestedProfessionalIds] = React.useState({});

  const { data: professionalsResponse, isLoading } = useQuery('professionals', () =>
    api.get('/api/professionals/').then((res) => res.data)
  );

  const { data: childrenResponse } = useQuery(
    ['children-for-connections'],
    () => api.get('/api/children/').then((res) => res.data),
    { enabled: isParent }
  );

  const professionalList = React.useMemo(
    () => (Array.isArray(professionalsResponse) ? professionalsResponse : professionalsResponse?.results || []),
    [professionalsResponse]
  );

  const children = React.useMemo(
    () => (Array.isArray(childrenResponse) ? childrenResponse : childrenResponse?.results || []),
    [childrenResponse]
  );

  React.useEffect(() => {
    if (isParent && children.length > 0 && !selectedChildId) {
      setSelectedChildId(children[0].id);
    }
  }, [children, isParent, selectedChildId]);

  const requestConnection = useMutation(
    ({ professionalId, childId }) =>
      api.post('/api/professional/connect/', {
        action: 'request',
        professional_id: professionalId,
        child_id: childId,
      }),
    {
      onSuccess: (_, vars) => {
        setRequestedProfessionalIds((prev) => ({ ...prev, [vars.professionalId]: true }));
        toast.success('Connection request sent.');
      },
      onError: (error) => {
        toast.error(error?.response?.data?.detail || 'Could not send connection request.');
      },
    }
  );

  const handleConnect = (professionalId) => {
    if (!isParent) return;
    if (!selectedChildId) {
      toast.error('Please add a child profile first.');
      return;
    }
    requestConnection.mutate({ professionalId, childId: selectedChildId });
  };

  if (isLoading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="professionals-page">
      <div className="container">
        <h1 className="page-title">Find a Professional 👩‍⚕️</h1>
        <p>Connect with approved professionals who can provide supportive guidance.</p>

        {isParent && (
          <div style={{ marginBottom: 16 }}>
            <label htmlFor="child-select" style={{ display: 'block', marginBottom: 8 }}>
              Choose child for connection request
            </label>
            <select
              id="child-select"
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              style={{ minWidth: 260 }}
            >
              {children.length === 0 && <option value="">No child profile found</option>}
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.user_name || child.user?.first_name || 'Child'}
                </option>
              ))}
            </select>
          </div>
        )}

        {professionalList.length > 0 ? (
          <div className="professionals-grid">
            {professionalList.map((prof) => {
              const isApproved =
                prof.verification_status === 'verified' || prof.verification_status === 'approved';
              const alreadyRequested = !!requestedProfessionalIds[prof.id];

              return (
                <div key={prof.id} className="professional-card">
                  <h3>{prof.user_name || 'Verified Professional'}</h3>
                  <p className="credential">{prof.qualification || 'Mental Health Professional'}</p>
                  <p className="specialization">{prof.organization || 'Independent Practice'}</p>
                  <p className="experience">{prof.years_of_experience || 0} years of experience</p>
                  {isApproved && <span className="verified-badge">✓ Approved</span>}

                  {isParent && (
                    <button
                      type="button"
                      onClick={() => handleConnect(prof.id)}
                      disabled={alreadyRequested || !selectedChildId || requestConnection.isLoading}
                      style={{ marginTop: 12 }}
                    >
                      {alreadyRequested ? 'Requested' : 'Connect'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="professionals-grid">
            <div className="professional-card">
              <h3>No approved professionals available yet</h3>
              <p className="bio">Approved professionals will appear here after verification.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfessionalsPage;
