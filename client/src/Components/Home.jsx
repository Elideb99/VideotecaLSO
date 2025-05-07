import React, { useState, useEffect , useRef } from 'react';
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
  const hasFetchedExpired=useRef(false);
  const [expiredRentals, setExpiredRentals] = useState([]);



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
      if (savedEmail && !hasFetchedExpired.current) {
        hasFetchedExpired.current = true;
         fetch('http://localhost:8080/film/scaduti', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: savedEmail })
          })
            .then(response => response.json())
            .then(data => {
              if (Array.isArray(data) && data.length > 0) {
                //const titoliScaduti = data.map(film => film.titolo).join(', ');
             // alert(`📢 Hai dei film scaduti: ${titoliScaduti}`);
             setExpiredRentals(data);
              }else {
                setExpiredRentals([]); // nessuno scaduto
              }
            })
            .catch(error => {
              console.error('Errore nel recupero dei prestiti scaduti:', error);
              setExpiredRentals([]);
            });
          }
  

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
    const updatedCart = cart.filter(m => !(m.titolo === movie.titolo && m.regista === movie.regista));
  setCart(updatedCart); // Aggiorna lo stato del carrello

  };

 
  const handleRent = (movie) => {
    const isAlreadyInCart = cart.some(m => m.titolo === movie.titolo && m.regista === movie.regista);
    if (isAlreadyInCart) {
      alert("🎬 Questo film è già nel carrello.");
      return;
    }
    setCart([...cart, movie]);
   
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
          }),
        });
  
        const data = await response.json();
  
        if (!data.success) {
          if (data.message === "Siamo spiacenti, il film è già stato noleggiato da un altro utente.") {
            // Se il film è già noleggiato, resetta il carrello
            setCart([]);
            alert('❌ Il film è già stato noleggiato da un altro utente. Il carrello è stato svuotato.');
          } else {
            alert(`Errore: ${data.message}`);
          }
        } else {
          alert(`🎬 ${movie.titolo} noleggiato con successo!`);
        }
  
        // Rimuovi il film dal carrello, indipendentemente dal successo del noleggio
        setCart(prevCart => prevCart.filter(m => m.idfilm !== movie.idfilm));
  
        // Aggiorna i film disponibili
        const filmsRes = await fetch('http://localhost:8080/film/all');
        const filmsData = await filmsRes.json();
        setAvailableMovies(filmsData);
  
      } catch (error) {
        alert('Errore nel processo di noleggio. Riprova più tardi.');
        console.error('Errore durante il noleggio:', error);
  
        // Rimuovi il film dal carrello in caso di errore
        setCart(prevCart => prevCart.filter(m => m.idfilm !== movie.idfilm));
        
        return;
      }
    }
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

  const removeOneInstance = (list, target) => {
    const index = list.findIndex(m => m.idfilm === target.idfilm);
    if (index !== -1) {
      const newList = [...list];
      newList.splice(index, 1); // rimuove solo 1 elemento
      return newList;
    }
    return list;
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
       // setRentedMovies(rentedMovies.filter(m => m.idfilm !== movie.idfilm));
       setRentedMovies(removeOneInstance(rentedMovies, movie));

       fetch('http://localhost:8080/film/all')
       .then(response => response.json())
       .then(data => {
         setAvailableMovies(data);
       })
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
        <h1 style={{ fontSize: '1.2rem', color: 'white', margin: 0 }}>
        Welcome to Videoteca{userEmail ? ` ${userEmail.split('@')[0]}!`: '!'}
        </h1>

        <div style={{ display: 'flex', gap: '0.5rem' }}>

        <button 
            onClick={handleShowProfile}
            style={{
              backgroundColor: ' #00bcd4',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem 1rem',
              cursor: 'pointer',
              fontWeight: 'bold',

              position: 'relative'
            }}>
           👤 Profilo
           {expiredRentals.length > 0 && (
    <span style={{
      position: 'absolute',
      top: '-5px',
      right: '-10px',
      backgroundColor: '#E61022',
      color: 'white',
      borderRadius: '50%',
      padding: '0.2rem 0.5rem',
      fontSize: '0.8rem',
      fontWeight: 'bold',
      lineHeight: 1
    }}>
      {expiredRentals.length}
    </span>
  )}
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
                {movie.titolo}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#555' }}>
                {movie.genere} | {movie.regista}
              </div>
            </div>
            <button onClick={() => handleRemoveFromCart(movie)}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1.4rem',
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
          backgroundColor:'#FFD700',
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
        border: movie.scaduto ? '1px solid #e61022' : 'none'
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
