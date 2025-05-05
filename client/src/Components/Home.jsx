import React, { useState, useEffect } from 'react';
import SearchBar from './SearchBar';
import MovieList from './MovieList';

function Home() {
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [rentedMovies, setRentedMovies] = useState([]);
  const [availableMovies, setAvailableMovies] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [selectedMovies, setSelectedMovies] = useState([]);


  const filteredMovies = availableMovies.filter((movie) =>
    movie.titolo.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const savedEmail = localStorage.getItem('userEmail');
    if (savedEmail) {
      setUserEmail(savedEmail);
  
      const savedCart = localStorage.getItem(`cart_${savedEmail}`);
      const savedRented = localStorage.getItem(`rented_${savedEmail}`);
      
      if (savedCart) setCart(JSON.parse(savedCart));
      else setCart([]);
  
      if (savedRented) setRentedMovies(JSON.parse(savedRented));
      else setRentedMovies([]);
    }
  
    const savedCartNoEmail = localStorage.getItem(`cart_${savedEmail}`);
    const savedRentedNoEmail = localStorage.getItem('rentedMovies');
    
    if (!savedEmail && savedCartNoEmail) setCart(JSON.parse(savedCartNoEmail));
    if (!savedEmail && savedRentedNoEmail) setRentedMovies(JSON.parse(savedRentedNoEmail));
  
    // Recupero dei film disponibili
    fetch('http://localhost:8080/film/all')
      .then(response => response.json())
      .then(data => {
        setAvailableMovies(data);
      })
      .catch(error => {
        console.error("Errore nel recupero dei film:", error);
      });
  }, []);

  // Salvataggio dello stato del carrello
  useEffect(() => {
    if (userEmail) {
      localStorage.setItem(`cart_${userEmail}`, JSON.stringify(cart));
    }
  }, [cart, userEmail]);
  
  useEffect(() => {
    localStorage.setItem('rentedMovies', JSON.stringify(rentedMovies));
  }, [rentedMovies]);


  // Logout
  const handleLogout = () => {
    const conferma = window.confirm('Sei sicuro di voler effettuare il logout?');
    if (conferma) {
      localStorage.removeItem('userEmail');
      window.location.href = '/authpage'; 
    }
  };

  // Rimozione dal carrello
  const handleRemoveFromCart = (movie) => {
    setCart(cart.filter(m => !(m.titolo === movie.titolo && m.regista === movie.regista)));
  };

  // Noleggio di un film
  const handleRent = (movie) => {
    const isAlreadyInCart = cart.some(m => m.titolo === movie.titolo && m.regista === movie.regista);
    if (isAlreadyInCart) {
      alert("🎬 Questo film è già nel carrello.");
      return;
    }
    setCart([...cart, movie]);
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Il carrello è vuoto.');
      return;
    }
  
    // Aggiungi una logica di conferma
    const conferma = window.confirm('Sei sicuro di voler noleggiare questi film?');
    if (!conferma) {
      return;
    }
  
    // Per ogni film nel carrello, invia una richiesta al backend per noleggiarlo
    cart.forEach((movie) => {
      fetch('http://localhost:8080/film/noleggia', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: userEmail,  // Usa l'email dell'utente che è loggato
          film_id: movie.idfilm,
        }),
      })
        .then(response => response.json())
        .then(data => {
          if (data.success) {
            alert(`🎬 ${movie.titolo} noleggiato con successo!`);
            // Rimuovi il film dal carrello dopo il noleggio
            setCart(cart.filter(m => m.idfilm !== movie.idfilm));
          } else {
            alert(`Errore: ${data.message}`);
          }
        })
        .catch(error => {
          alert('Errore nel processo di noleggio. Riprova più tardi.');
          console.error('Errore durante il noleggio:', error);
        });
    });
  };
  
  const handleShowProfile = () => {
    setLoadingProfile(true);
    
    fetch('http://localhost:8080/film/noleggiati', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: userEmail,  // Usa l'email dell'utente che è loggato
      }),
    })
      .then(response => response.json())
      .then(data => {
        setRentedMovies(data);
        setLoadingProfile(false);
        setShowProfile(true);
      })
      .catch(error => {
        console.error('Errore nel caricamento del profilo:', error);
        setLoadingProfile(false);
        alert('Errore nel caricamento dei film noleggiati.');
      });
  };
  
 
  // Restituzione di un film
  const handleReturn = (movie) => {
    fetch('http://localhost:8080/film/restituiscifilm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: userEmail,
        film_id: movie.idfilm,
      }),
    })
    .then(response => response.json())
    .then(data => {
      if (data.message === "Film restituito con successo.") {
        alert(`✅ Film "${movie.titolo}" restituito con successo!`);
        // Rimuovi dalla lista dei noleggiati e aggiorna le copie disponibili
        setRentedMovies(rentedMovies.filter(m => m.idfilm !== movie.idfilm));
        fetch('http://localhost:8080/film/all')
        .then(response => response.json())
        .then(data => {
          setAvailableMovies(data);
        });
      } else {
        alert(`❌ Errore: ${data.message}`);
      }
    })
    .catch(error => {
      console.error('Errore durante la restituzione:', error);
      alert('Errore nella restituzione del film. Riprova più tardi.');
    });
  };
  


  return (
    <div style={{
      backgroundColor: '#2D4275',
      minHeight: '100vh',
      color: 'var(--text-light)',
      padding: '2rem',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ fontSize: '1.4rem', color: 'white', margin: 0 }}>
        Benvenuto su Videoteca{userEmail ? `, ${userEmail}!`: '!'}
        </h1>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            onClick={handleShowProfile}
            style={{
              backgroundColor: '#00bcd4',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem 1rem',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}>
            📂 Profilo
          </button>
          <button onClick={handleLogout}
            style={{
              backgroundColor: '#E61022',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem 1rem',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}>
            🔓 Logout
          </button>
          <button
            onClick={() => setShowCart(true)}
            style={{
              backgroundColor: '#FFD700',
              color: '#2D4275',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem 1rem',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}>
            🛒 Carrello ({cart.length})
          </button>
        </div>
      </div>

      <SearchBar search={search} setSearch={setSearch} />
      <MovieList
        movies={filteredMovies}
        onRent={handleRent}
        cart={cart}
      />

      {/* Carrello */}
      {showCart && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            color: '#222',
            padding: '2rem',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '80vh',
            overflowY: 'auto',
            boxShadow: '0 0 12px rgba(0, 0, 0, 0.2)',
            position: 'relative'
          }}>
            <h3>🎥 Carrello</h3>
            <ul style={{ padding: 0, margin: 0, listStyleType: 'none' }}>
              {cart.map((movie, index) => (
                <li key={index} style={{ display: 'flex', alignItems: 'center', marginBottom: '0.9rem' }}>
                  <div style={{ flexGrow: 1 }}>
                  <strong>{movie.idfilm}</strong> - <strong>{movie.titolo}</strong> - {movie.genere} | {movie.regista}
                  </div>
                  <button onClick={() => handleRemoveFromCart(movie)}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '1.2rem',
                      color: '#E61022',
                      marginLeft: '0.5rem'
                    }}>
                    🗑️
                  </button>
                </li>
              ))}
            </ul>
            <button 
            onClick={handleCheckout}
              style={{
                marginTop: '1rem',
                backgroundColor: '#E61022',
                color: 'white',
                border: 'none',
                padding: '0.7rem 1.5rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '1rem',
                display: 'block',
                marginLeft: 'auto',
                marginRight: 'auto'
              }}>
              Checkout
            </button>

            <button onClick={() => setShowCart(false)}
              style={{
                position: 'absolute', top: '0.5rem', right: '0.5rem',
                background: 'transparent', border: 'none', fontSize: '1.5rem',
                cursor: 'pointer', color: '#888'
              }}>
              &times;
            </button>
          </div>
        </div>
      )}

      {/* Profilo con film noleggiati */}
      {loadingProfile && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 1000, color: 'white', fontSize: '1.5rem'
        }}>
          Caricamento...
        </div>
      )}

      {showProfile && !loadingProfile && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            color: '#222',
            padding: '2rem',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '80vh',
            overflowY: 'auto',
            boxShadow: '0 0 12px rgba(0, 0, 0, 0.2)',
            position: 'relative'
          }}>
            <h3>🎬 Film Noleggiati</h3>
            <ul style={{ padding: 0, margin: 0, listStyleType: 'none' }}>
              {Array.isArray(rentedMovies) && rentedMovies.length > 0 ? (
                rentedMovies.map((movie, index) => (
                  <li key={index} style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
                    <div style={{ flexGrow: 1 }}>
                      <strong>{movie.titolo}</strong> - {movie.genere} | {movie.regista}
                    </div>
                    <button
                      onClick={() => handleReturn(movie)}
                      style={{
                        backgroundColor: '#4CAF50',
                        color: 'white',
                        border: 'none',
                        padding: '0.3rem 0.8rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '1rem'
                      }}
                    >
                      Restituisci
                    </button>
                  </li>
                ))
              ) : (
                <p>Non hai film noleggiati.</p>
              )}
            </ul>
            <button onClick={() => setShowProfile(false)}
              style={{
                position: 'absolute', top: '0.5rem', right: '0.5rem',
                background: 'transparent', border: 'none', fontSize: '1.5rem',
                cursor: 'pointer', color: '#888'
              }}>
              &times;
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default Home;
