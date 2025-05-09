import React from 'react';

const MovieCard = ({ movie, onRent , inCart }) => {
  return (
    <div
    style={{
      backgroundColor: 'white',
      color: 'var(--text-dark)',
      border: '1px solid var(--primary-color)',
      borderRadius: '10px',
      padding: '1rem',
      boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      transition: 'transform 0.3s ease',
      minHeight: '190px',
      width: '180px',
      fontSize: '1rem', 
    }}
    
    
      onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.02)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
    >
      <h3 style={{
  margin: '0 0 0.3rem 0',
  fontSize: '1rem',
  color: 'var(--primary-color)',
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem'
}}>

        🎬 {movie.titolo}
      </h3>
      <p style={{ margin: '0.25rem 0' }}><strong>Genere:</strong> {movie.genere}</p>
      <p style={{ margin: '0.25rem 0' }}><strong>Regista:</strong> {movie.regista}</p>
      <p style={{ margin: '0.25rem 0' }}><strong>Copie disponibili:</strong> {movie.copie_disponibili}</p>

      <button
        onClick={() => onRent(movie)}
        disabled={inCart}
        style={{
          marginTop: '0.6rem',
          backgroundColor: inCart ? 'lightgrey' : '#F4D35E',
          cursor: inCart ? 'not-allowed' : 'pointer',
          color: 'black',
          border: 'none',
          padding: '0.4rem 0.6rem',
          borderRadius: '6px',
          fontWeight: 'bold',
          fontSize: '0.85rem'
        }}
        
      >
         {inCart ? '🎥 Già nel carrello' : 'Noleggia'}
      </button>
    </div>
  );
};

export default MovieCard;
