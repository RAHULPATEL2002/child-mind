import React from 'react';
import { Card, Button } from '../components/ui';
import GameCard from './GameCard';
import { useNavigate, Link } from 'react-router-dom';

const sectionStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: 12,
  marginTop: 12,
};

const GamesDashboard = () => {
  const navigate = useNavigate();

  return (
    <div>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ marginBottom: 6, fontSize: 13, color: '#64748b' }}>
            <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link>
          </div>
          <h2 style={{ margin: 0, fontSize: 22 }}>Play Therapy Games <span role="img" aria-label="game">🎮</span></h2>
        </div>
      </header>

      <div>
        <section aria-labelledby="emotional-heading" style={{ marginTop: 18 }}>
          <h3 id="emotional-heading" style={{ margin: 0, fontSize: 16 }}>Emotional Regulation</h3>
          <div style={sectionStyle}>
            <GameCard
              title="Emotion Match"
              emoji="😀"
              description="Match emoji with feelings to practice recognition."
              onClick={() => navigate('/games/emotion')}
            />

            <GameCard
              title="Breathing Game"
              emoji="🌬️"
              description="A gentle guided breathing activity."
              onClick={() => navigate('/games/breathing')}
            />
          </div>
        </section>

        <section aria-labelledby="cognitive-heading" style={{ marginTop: 18 }}>
          <h3 id="cognitive-heading" style={{ margin: 0, fontSize: 16 }}>Cognitive Development</h3>
          <div style={sectionStyle}>
            <GameCard
              title="Memory Match"
              emoji="🧠"
              description="Flip cards to find matching pairs."
              onClick={() => navigate('/games/memory')}
            />

            <GameCard
              title="Attention Booster"
              emoji="🔵"
              description="Tap all blue circles to train focus."
              onClick={() => navigate('/games/attention')}
            />
          </div>
        </section>

        <section aria-labelledby="social-heading" style={{ marginTop: 18 }}>
          <h3 id="social-heading" style={{ margin: 0, fontSize: 16 }}>Social Skills Games</h3>
          <div style={sectionStyle}>
            <GameCard
              title="Emotion Detective"
              emoji="🕵️‍♂️"
              description="Read short situations and pick kind responses."
              onClick={() => navigate('/games/social/emotion-detective')}
            />

            <GameCard
              title="Role Play Stories"
              emoji="📖"
              description="Step through stories and choose helpful actions."
              onClick={() => navigate('/games/social/role-play')}
            />

            <GameCard
              title="Conflict Resolver"
              emoji="🤝"
              description="Pick calm ways to solve small disagreements."
              onClick={() => navigate('/games/social/conflict')}
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default GamesDashboard;
