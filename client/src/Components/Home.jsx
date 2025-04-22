import React, { useState,useEffect } from 'react';
import SearchBar from './SearchBar';
import MovieList from './MovieList';


function Home() {

    const [search, setSearch] = useState('');
    const [cart, setCart] = useState([]);
    const [rentedMovies, setRentedMovies] = useState([]);
    const [availableMovies, setAvailableMovies] = useState([]);
    const [showCart, setShowCart] = useState(false);
    const [showProfile, setShowProfile] = useState(false);


    const [userEmail, setUserEmail] = useState('');


    /*useEffect(() => {
    const savedEmail = localStorage.getItem('userEmail');
    if (savedEmail) {
    setUserEmail(savedEmail);
    }
    }, []);

    useEffect(() => {
      const savedEmail = localStorage.getItem('userEmail');
      if (savedEmail) setUserEmail(savedEmail);
    
      fetch('http://localhost:8080/film/all')
        .then(response => response.json())
        .then(data => {
          // supponiamo che il tuo backend restituisca un array di oggetti con titolo, genere, regista, anno
          setAvailableMovies(data);
        })
        .catch(error => {
          console.error("Errore nel recupero dei film:", error);
        });
    }, []);
    
    //leggi il carrello 
    useEffect(() => {
      const savedCart = localStorage.getItem('cart');
      const savedEmail = localStorage.getItem('userEmail');
      const savedRented = localStorage.getItem('rentedMovies');

      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedEmail) setUserEmail(savedEmail);
      if (savedRented) setRentedMovies(JSON.parse(savedRented));

    }, []);*/

    useEffect(() => {
      const savedEmail = localStorage.getItem('userEmail');
      const savedCart = localStorage.getItem('cart');
      const savedRented = localStorage.getItem('rentedMovies');
    
      if (savedEmail) setUserEmail(savedEmail);
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedRented) setRentedMovies(JSON.parse(savedRented));
    
      fetch('http://localhost:8080/film/all')
        .then(response => response.json())
        .then(data => {
          setAvailableMovies(data);
        })
        .catch(error => {
          console.error("Errore nel recupero dei film:", error);
        });
    }, []);
    
    
    //salvi il carrello
    useEffect(() => {
      localStorage.setItem('cart', JSON.stringify(cart));
    }, [cart]);

    useEffect(() => {
      localStorage.setItem('rentedMovies', JSON.stringify(rentedMovies));
    }, [rentedMovies]);
    
    

    const handleLogout = () => {
    const conferma = window.confirm('Sei sicuro di voler effettuare il logout?');
    if (conferma) {
    localStorage.removeItem('userEmail');
    window.location.href = '/authpage'; 
  }
    };
    

    const handleRent = (movie) => {
      const isAlreadyInCart = cart.some(m => m.titolo === movie.titolo && m.regista === movie.regista);
      if (isAlreadyInCart) {
        alert("🎬 Questo film è già nel carrello.");
        return;
      }
      setCart([...cart, movie]);
      };
    
      const handleCheckout = () => {
        if (cart.length === 0) return;
        alert(`Hai noleggiato ${cart.length} film.`);
        setRentedMovies([...rentedMovies, ...cart]);
        setCart([]);
        setShowCart(false);
      };
    
      const handleReturn = (movie) => {
        setRentedMovies(rentedMovies.filter(m => m !== movie));
        setAvailableMovies([...availableMovies, movie]);
      };

      const filteredMovies = availableMovies.filter((movie) =>
    movie.titolo.toLowerCase().includes(search.toLowerCase())
  );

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
  Benvenuto su Videoteca{userEmail ? `, ${userEmail.split('@')[0]}!` : '!'}
</h1>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
         <button onClick={() => setShowProfile(!showProfile)}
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
          <button onClick={() => setShowCart(true)}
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
            backgroundColor: 'white', color: '#222', padding: '2rem', borderRadius: '12px',
            width: '90%', maxWidth: '400px', boxShadow: '0 0 12px rgba(0, 0, 0, 0.2)',
            position: 'relative'
          }}>
            <h3>🎥 Carrello</h3>
            <ul>
              {cart.map((movie, index) => (
                <li key={index}>
  <strong>{movie.titolo}</strong> - {movie.genere} | {movie.regista}
</li>

              ))}
            </ul>
            <button //onClick={handleCheckout}
              style={{
                marginTop: '1rem', backgroundColor: 'var(--primary-color)', color: 'white',
                border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer'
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

      {/* Area personale */}
      {/*{showProfile && (
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{ color: 'var(--primary-color)' }}>🎬 Film Noleggiati</h2>
          {rentedMovies.length === 0 ? (
            <p>Non hai film noleggiati.</p>
          ) : (
            <ul style={{ paddingLeft: '1rem' }}>
              {rentedMovies.map((movie, index) => (
                <li key={index} style={{ marginBottom: '0.5rem' }}>
                  <strong>{movie.title}</strong> ({movie.year}) - {movie.genre}
                  <button
                    onClick={() => handleReturn(movie)}
                    style={{
                      marginLeft: '1rem',
                      padding: '0.2rem 0.6rem',
                      backgroundColor: '#4CAF50',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}>
                    Restituisci
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}*/ }

      
    </div>
  );
    
    
  
}

export default Home;

