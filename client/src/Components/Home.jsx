import React, { useState, useEffect, useRef } from 'react';
import SearchBar from './SearchBar';
import MovieList from './MovieList';
import UserMenu from './UserMenu';
import { useNavigate } from 'react-router-dom';

function Home() {
  const [cart, setCart] = useState([]);
  const [rentedMovies, setRentedMovies] = useState([]);
  const [availableMovies, setAvailableMovies] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [expiredRentals, setExpiredRentals] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching] = useState(false);
  const hasFetchedExpired = useRef(false);

  const navigate = useNavigate();

  // Effetto per la ricerca con debounce
  const handleSearchResults = (results) => {
    setSearchResults(results);
  };

  useEffect(() => {
    const token = sessionStorage.getItem("authToken");
    if (!token) {
      navigate('/authpage');
      return;
    }

    fetch("http://localhost:8080/utente/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => {
        if (!res.ok) throw new Error("Sessione non valida");
        return res.json();
      })
      .then(data => {
        setUserEmail(data.email);
        // Recupera carrello e noleggiati dalla sessionStorage
        const savedCart = sessionStorage.getItem(`cart_${data.email}`);
        const savedRented = sessionStorage.getItem(`rented_${data.email}`);
        setCart(savedCart ? JSON.parse(savedCart) : []);
        setRentedMovies(savedRented ? JSON.parse(savedRented) : []);
      })
      .catch(() => navigate('/authpage'));

    fetch('http://localhost:8080/film/all')
      .then(response => response.json())
      .then(data => setAvailableMovies(data))
      .catch(error => console.error("Errore nel recupero dei film:", error));
  }, [navigate]);

  // Recupera i film scaduti solo quando l'email è disponibile
  useEffect(() => {
    if (userEmail && !hasFetchedExpired.current) {
      hasFetchedExpired.current = true;

      fetch("http://localhost:8080/film/scaduti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail }),
      })
        .then((response) => response.json())
        .then((data) => {
          setExpiredRentals(Array.isArray(data) && data.length > 0 ? data : []);
        })
        .catch((error) => {
          console.error("Errore nel recupero dei prestiti scaduti:", error);
          setExpiredRentals([]);
        });
    }
  }, [userEmail]);

  const filteredMovies = searchResults.length > 0 ?
    searchResults :
    (Array.isArray(availableMovies) ? availableMovies : []);

  // Salvataggio dello stato del carrello
  useEffect(() => {
    if (userEmail) {
      sessionStorage.setItem(`cart_${userEmail}`, JSON.stringify(cart));
    }
  }, [cart, userEmail]);

  useEffect(() => {
    if (userEmail) {
      sessionStorage.setItem(`rented_${userEmail}`, JSON.stringify(rentedMovies));
    }
  }, [rentedMovies, userEmail]);

  const handleLogout = async () => {
    const conferma = window.confirm('Sei sicuro di voler effettuare il logout?');
    if (!conferma) return;

    await fetch("http://localhost:8080/utente/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${sessionStorage.getItem("authToken")}` },
    });

    sessionStorage.removeItem("authToken");
    window.location.href = '/authpage';
  };

  // Rimozione dal carrello
  const handleRemoveFromCart = (movie) => {
    const updatedCart = cart.filter(m => !(m.titolo === movie.titolo && m.regista === movie.regista));
    setCart(updatedCart);
  };

  const handleRent = (movie) => {
    const existing = cart.find(m => m.idfilm === movie.idfilm);

    if (existing) {
      if (existing.quantita >= 2) {
        alert("⚠️ Hai già aggiunto 2 copie di questo film al carrello.");
        return;
      }

      setCart(cart.map(m => m.idfilm === movie.idfilm ? { ...m, quantita: m.quantita + 1 } : m));
    } else {
      setCart([...cart, { ...movie, quantita: 1 }]);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert('Il carrello è vuoto.');
      return;
    }

    const conferma = window.confirm('Sei sicuro di voler noleggiare questi film?');
    if (!conferma) return;

    for (const movie of cart) {
      try {
        const response = await fetch('http://localhost:8080/film/noleggia', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: userEmail,
            film_id: movie.idfilm,
            quantita: movie.quantita
          }),
        });

        const data = await response.json();

        if (!data.success) {
          alert(`❌ Errore: ${data.message || 'Noleggio fallito'}`);
        } else {
          alert(`🎬 ${movie.titolo} noleggiato con successo! (${movie.quantita} copie)`);
        }

        setCart(prevCart => prevCart.filter(m => m.idfilm !== movie.idfilm));

        const filmsRes = await fetch('http://localhost:8080/film/all');
        const filmsData = await filmsRes.json();
        setAvailableMovies(filmsData);

      } catch (error) {
        console.error('Errore durante il noleggio:', error);
        alert('Errore nel processo di noleggio. Riprova più tardi.');
      }
    }
  };

  const handleShowProfile = async () => {
  setLoadingProfile(true);
  try {
    const [rentedRes, expiredRes] = await Promise.all([
      fetch('http://localhost:8080/film/noleggiati', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail }),
      }),
      fetch('http://localhost:8080/film/scaduti', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail }),
      }),
    ]);

    const rentedData = await rentedRes.json();
    const expiredData = await expiredRes.json();

    // Combina dati con scaduto
    const enrichedRented = rentedData.map(movie => ({
      ...movie,
      scaduto: expiredData.some(exp => Number(exp.film_id) === Number(movie.idfilm))
    }));

    setRentedMovies(enrichedRented);
    setExpiredRentals(expiredData); // serve anche per il carrello
    setShowProfile(true);

  } catch (error) {
    console.error('Errore nel caricamento del profilo:', error);
    alert('Errore nel caricamento dei film noleggiati.');
  } finally {
    setLoadingProfile(false);
  }
};


  const handleReturn = async (movie) => {
    try {
      const response = await fetch('http://localhost:8080/film/restituisci', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          film_id: movie.idfilm,
        }),
      });

      const data = await response.json();

      if (data.message === "Film restituito con successo.") {
        alert(`✅ Film "${movie.titolo}" restituito con successo!`);

        await handleShowProfile();
        // Aggiorna film disponibili
        const filmsRes = await fetch('http://localhost:8080/film/all');
        const filmsData = await filmsRes.json();
        setAvailableMovies(filmsData);

      } else {
        alert(`❌ Errore: ${data.message}`);
      }
    } catch (error) {
      console.error('Errore durante la restituzione:', error);
      alert('Errore nella restituzione del film. Riprova più tardi.');
    }
  };

const isMovieExpired = (movie) => {
  return expiredRentals.some(expired => Number(expired.film_id) === Number(movie.idfilm));
};

  return (
    <div style={{
      backgroundColor: '#053d69',
      minHeight: '100vh',
      color: 'var(--text-light)',
      padding: '2rem',
      fontFamily: 'Arial, sans-serif'
    }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontStyle: 'italic' }}>
        <h1 style={{ fontSize: '1.4rem', color: 'white' }}>
          Welcome{userEmail ? `,${userEmail.split('@')[0]}!` : '!'}
        </h1>
        <UserMenu
          onShowProfile={handleShowProfile}
          onLogout={handleLogout}
          onShowCart={() => setShowCart(true)}
          cartCount={cart.length}
          expiredCount={expiredRentals.length}
          hasExpiredMovies={expiredRentals.length > 0}
        />
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginTop: '1.5rem',
        marginBottom: '1rem',
        gap: '1rem',
        flexWrap: 'nowrap'
      }}>

        <SearchBar onSearchResults={handleSearchResults} />

        {isSearching && (
          <span style={{ color: 'white' }}>Ricerca in corso...</span>
        )}
      </div>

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
            backgroundColor: ' #fefefe',
            color: '#222',
            padding: '2rem',
            borderRadius: '16px',
            width: '90%',
            maxWidth: '650px',
            maxHeight: '85vh',
            overflowY: 'auto',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.3)',
            position: 'relative',
            fontFamily: 'Arial, sans-serif'
          }}>
            <h2 style={{
              marginBottom: '1.2rem',
              fontSize: '1.5rem',
              color: '#2D4275',
              borderBottom: '2px solid #2D4275',
              paddingBottom: '0.5rem'
            }}>🛒 Carrello</h2>

             <ul style={{ padding: 0, margin: 0, listStyleType: 'none' }}>
        {cart.map((movie, index) => (
          <li key={index} style={{
  backgroundColor: '#f0f4ff',
  padding: '1rem',
  borderRadius: '10px',
  marginBottom: '1rem',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.39)'
}}>
  <div>
    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
      {movie.titolo} ({movie.quantita} copie)
       {movie.scaduto && (
    <span style={{
      color: '#e61022',
      fontSize: '0.85rem',
      fontWeight: 'bold',
      marginLeft: '0.5rem'
    }}>
      ⏰ Scaduto
    </span>
  )}
    </div>
    <div style={{ fontSize: '0.9rem', color: '#555' }}>
      {movie.genere} | {movie.regista}
    </div>
  </div>

  <div style={{ display: 'flex', alignItems: 'center' }}>
    <button onClick={() => {
      if (movie.quantita > 1) {
        setCart(cart.map(m =>
          m.idfilm === movie.idfilm
            ? { ...m, quantita: m.quantita - 1 }
            : m
        ));
      }
    }} style={{
      fontSize: '1.2rem',
      backgroundColor: '#ccc',
      border: 'none',
      borderRadius: '50%',
      width: '28px',
      height: '28px',
      marginRight: '0.4rem',
      cursor: 'pointer'
    }}>−</button>

    <span style={{ fontSize: '1rem', marginRight: '0.4rem' }}>
      {movie.quantita}
    </span>

    <button onClick={() => {
      setCart(cart.map(m =>
        m.idfilm === movie.idfilm
          ? { ...m, quantita: m.quantita + 1 }
          : m
      ));
    }}  disabled={movie.quantita >= 2}
    style={{
      fontSize: '1.2rem',
      backgroundColor: movie.quantita >= 2 ? '#ccc' : '#ccc',
      border: 'none',
      borderRadius: '50%',
      width: '28px',
      height: '28px',
      cursor: movie.quantita >= 2 ? 'not-allowed' : 'pointer',
      opacity: movie.quantita >= 2 ? 0.5 : 1
    }}>+</button>

    <button onClick={() => handleRemoveFromCart(movie)}
      style={{
        backgroundColor: 'transparent',
        border: 'none',
        cursor: 'pointer',
        fontSize: '1.4rem',
        color: '#E61022',
        marginLeft: '0.5rem'
      }}>
      🗑
    </button>
  </div>
</li>


        ))}
      </ul>


            <button
              onClick={handleCheckout}
              style={{
                marginTop: '1rem',
                backgroundColor: '#FFD700',
                color: 'black',
                border: 'none',
                padding: '0.8rem 1.5rem',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '1rem',
                display: 'block',
                marginLeft: 'auto',
                marginRight: 'auto',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)'
              }}>
              Checkout
            </button>

            <button onClick={() => setShowCart(false)}
              style={{
                position: 'absolute', top: '0.5rem', right: '0.5rem',
                background: 'transparent', border: 'none',
                fontSize: '1.8rem', cursor: 'pointer', color: '#888'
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
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#fefefe',
            color: '#222',
            padding: '2rem',
            borderRadius: '16px',
            width: '90%',
            maxWidth: '650px',
            maxHeight: '85vh',
            overflowY: 'auto',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.3)',
            position: 'relative',
            fontFamily: 'Arial, sans-serif'
          }}>
            <h2 style={{
              marginBottom: '1.2rem',
              fontSize: '1.5rem',
              color: '#2D4275',
              borderBottom: '2px solid #2D4275',
              paddingBottom: '0.5rem'
            }}>
              👤 Profilo utente: <span style={{ color: '#444' }}>{userEmail}</span>
            </h2>

            <h3 style={{ marginBottom: '1rem', color: '#444' }}>🎬 Film Noleggiati</h3>
            <ul style={{ padding: 0, margin: 0, listStyleType: 'none' }}>
              {Array.isArray(rentedMovies) && rentedMovies.length > 0 ? (
                rentedMovies.map((movie, index) => (
                  <li key={index} style={{
                    backgroundColor: movie.scaduto ? '#ffe6e6' : '#f0f4ff',
                    padding: '1rem',
                    borderRadius: '10px',
                    marginBottom: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.62)',
                    border: movie.scaduto ? '2px solid #e61022' : 'none'
                  }}>
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                        {movie.titolo}
                        {movie.scaduto && (
                          <span style={{
                            color: '#e61022',
                            fontSize: '0.85rem',
                            fontWeight: 'bold',
                            marginLeft: '0.5rem'
                          }}>
                            ⏰ Scaduto
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.9rem', color: '#555' }}>
                        {movie.genere} | {movie.regista}
                      </div>
                      <p style={{ fontSize: '0.9rem', color: '#333', marginTop: '0.3rem' }}>
                        Copie noleggiate: {movie.copie_noleggiate_utente}
                      </p>
                    </div>
                    <button
                      onClick={() => handleReturn(movie)}
                      style={{
                        backgroundColor: 'rgba(43, 54, 175, 0.9)',
                        color: 'white',
                        border: 'none',
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold'
                      }}
                    >
                      Restituisci
                    </button>
                  </li>
                ))
              ) : (
                <p style={{ color: '#777' }}>Non hai film noleggiati.</p>
              )}
            </ul>
            <button onClick={() => setShowProfile(false)}
              style={{
                position: 'absolute', top: '0.5rem', right: '0.8rem',
                background: 'transparent', border: 'none', fontSize: '1.8rem',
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