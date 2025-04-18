import React from 'react';

const MovieCard = ({ movie, onRent }) => {
 /* return (
    <div style={{
      backgroundColor: 'white',
      color: 'var(--text-dark)',
      border: '1px solid var(--primary-color)',
      borderRadius: '12px',
      padding: '1rem',
      boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      transition: 'transform 0.3s ease'
    }}
      onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
    >
      <h3 style={{
        margin: '0 0 0.5rem 0',
        color: 'var(--primary-color)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        🎬 {movie.title}
      </h3>
      <p style={{ margin: '0.25rem 0' }}><strong>Genere:</strong> {movie.genre}</p>
      <p style={{ margin: '0.25rem 0' }}><strong>Anno:</strong> {movie.year}</p>
      <button
        onClick={() => onRent(movie)}
        style={{
          marginTop: '1rem',
          backgroundColor: 'red',
          color: 'white',
          border: 'none',
          padding: '0.5rem',
          borderRadius: '6px',
          cursor: 'pointer',
          fontWeight: 'bold'
        }}
      >
        Noleggia
      </button>
    </div>
  );*/
};

export default MovieCard;
