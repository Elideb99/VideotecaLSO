import React from 'react';
import MovieCard from './MovieCard';

function MovieList({ movies, onRent, cart }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '0.5rem', // spazio minimo tra le card
        padding: '1rem',
        justifyItems: 'center',
      }}
    >
      {movies.map((movie, index) => (
        <MovieCard
          key={index}
          movie={movie}
          onRent={onRent}
          inCart={cart.some(
            (m) =>
              m.titolo === movie.titolo && m.regista === movie.regista
          )}
        />
      ))}
    </div>
  );
}

export default MovieList;
