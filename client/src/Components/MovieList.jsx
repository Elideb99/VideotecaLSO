import React from 'react';
import MovieCard from './MovieCard';

/*function MovieList({ movies, onRent }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '1rem',
      marginTop: '2rem'
    }}>
      {movies.map((movie, index) => (
        <MovieCard key={index} movie={movie} onRent={onRent} />
      ))}
    </div>
  );
}*/
/*function MovieList({ movies, onRent }) {
  return (
    <div style={{ marginTop: '2rem' }}>
      <h2 style={{ color: 'white' }}>🎞️ Film Disponibili</h2>
      {movies.length === 0 ? (
        <p>Nessun film trovato.</p>
      ) : (
        <ul style={{ listStyle: 'none', paddingLeft: 0 }}>
          {movies.map((movie, index) => (
            <li key={index} style={{
              backgroundColor: '#415a94',
              color: 'white',
              padding: '1rem',
              marginBottom: '1rem',
              borderRadius: '8px'
            }}>
              <strong>{movie.titolo}</strong> ({movie.anno})<br />
              🎬 Genere: {movie.genere} <br />
              🎥 Regista: {movie.regista} <br />
              <button onClick={() => onRent(movie)} style={{
                marginTop: '0.5rem',
                backgroundColor: '#FFD700',
                border: 'none',
                padding: '0.4rem 1rem',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 'bold',
                color: '#2D4275'
              }}>
                Noleggia
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}*/

function MovieList({ movies, onRent }) {

  /*return (
    <div style={{ marginTop: '2rem' }}>
      <h2 style={{ color: 'white' }}>🎬 Film disponibili</h2>
      <ul style={{ paddingLeft: '1rem' }}>
        {movies.map((movie, index) => (
          <li key={index} style={{ marginBottom: '1rem' }}>
            <strong>{movie.title}</strong> ({movie.year}) - {movie.genre}<br />
            <em>Regista: {movie.director}</em><br />
            <button
              onClick={() => onRent(movie)}
              style={{
                marginTop: '0.5rem',
                padding: '0.4rem 0.8rem',
                backgroundColor: '#00bcd4',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              📼 Noleggia
            </button>
          </li>
        ))}
      </ul>
    </div>
  );*/
  /*return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '1rem',
      marginTop: '2rem'
    }}>
      {movies.map((movie, index) => (
        <MovieCard key={index} movie={movie} onRent={onRent} />
      ))}
    </div>
  );*/
}



export default MovieList;
