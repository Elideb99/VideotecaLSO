import React, { useState } from 'react';

const PasswordResetForm = ({ onBack }) => {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
  
    try {
      const response = await fetch("http://localhost:8080/utente/reset_password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          nuova_password: newPassword
        })
      });
  
      const data = await response.json();
  
      if (response.ok) {
        console.log("✅ Password aggiornata:", data.message);
        setSubmitted(true);
        setTimeout(() => {
          onBack(); // torna al login
        }, 3000);
      } else {
        console.error("❌ Errore:", data.message);
        alert("Errore: " + data.message);
      }
    } catch (error) {
      console.error("❌ Errore durante la richiesta:", error);
      alert("Errore di rete o server non disponibile");
    }
  };
  

  return (
    <form
      onSubmit={handleReset}
      style={{
        backgroundColor: '#D3DCFB',
        padding: '2rem',
        borderRadius: '12px',
        color: 'var(--text-light)',
        width: '300px',
        margin: '0 auto',
        boxShadow: '0 4px 10px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}
    >
      {submitted ? (
        <p style={{ textAlign: 'center' }}>
          La tua password è stata aggiornata con successo!
        </p>
      ) : (
        <>
          <h3 style={{ marginTop: '0rem' }}>Resetta la tua password</h3>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="Nuova password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            style={inputStyle}
          />

{<button
        type="button"
        onClick={onBack}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#2D4275',
          textDecoration: 'underline',
          cursor: 'pointer',
          fontSize: '0.9rem',
          marginTop: '0rem'
        }}
      >
        Password già modificata? Torna al login.
      </button>}
          <button
            type="submit"
            style={{
              backgroundColor: '#2873ad',
              color: 'white',
              fontWeight: 'bold',
              padding: '0.6rem',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              
              marginTop: '1.2rem',
             
            }}
          >
            Conferma
          </button>
        </>
      )}
     
    </form>
  );
};

const inputStyle = {
  padding: '0.5rem',
  marginBottom: '1rem',
  borderRadius: '6px',
  border: '1px solid #ccc',
  width: '100%'
};

export default PasswordResetForm;

