import React from 'react';
import GameCard from './GameCard';
import { useNavigate, Link } from 'react-router-dom';
import '../styles/games.css';

const GamesDashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="games-dashboard">
      <header>
        <div className="breadcrumb">
          <Link to="/dashboard">Dashboard</Link> &nbsp;→&nbsp; <Link to="/child/games">Games</Link>
        </div>
        <h2>Play Therapy Games <span role="img" aria-label="game">🎮</span></h2>
      </header>

      <div>
        <section>
          <h3>😊 Emotional Regulation</h3>
          <div className="games-grid">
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

        <section>
          <h3>🧠 Cognitive Development</h3>
          <div className="games-grid">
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

        <section>
          <h3>🤝 Social Skills Games</h3>
          <div className="games-grid">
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
