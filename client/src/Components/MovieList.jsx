import React from 'react';
import MovieCard from './MovieCard';


function MovieList({ movies, onRent, cart }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginTop: '2rem' }}>
      {movies.map((movie, index) => (
        <MovieCard
          key={index}
          movie={movie}
          onRent={onRent}
          inCart={cart.some(m => m.titolo === movie.titolo && m.regista === movie.regista )}
        />
      ))}
    </div>
  );
}


export default MovieList;

