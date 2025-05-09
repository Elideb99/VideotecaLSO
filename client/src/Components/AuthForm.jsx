import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function AuthForm({ type, onPasswordReset }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [nome, setNome] = useState('');
    const [cognome, setCognome] = useState('');
    const navigate = useNavigate();
  

    const handleSubmit = async (e) => {
      e.preventDefault();
  
      if (type === 'register') {
        // Funzione SAVE
        try {
          await axios.put("http://localhost:8080/utente/add", {
            nome:nome,
            cognome:cognome,
            email:email,
            password:password,
          }, {
            headers: { 'Content-Type': 'application/json' }
          });

          alert("Utente registrato correttamente!");
          setNome('');
          setCognome('');
          setEmail('');
          setPassword('');

        } catch (err) {
          if (err.response) {
            if (err.response.status === 409) {
              alert("Utente già registrato. Prova con un'altra email.");
            } else if (err.response.status === 400) {
              alert("Email, password e username sono obbligatori!");
            } else {
              alert("Errore durante la registrazione. Riprova più tardi.");
            }
          } else {
            console.error(err);
            alert("Errore di connessione al server.");
          }
        }
      } else {
        // Funzione LOGIN
        try {
          const res = await axios.post("http://localhost:8080/utente/login", {
            email: email, 
            password:password,
          }, {
            headers: { 'Content-Type': 'application/json' }
          });
  
          console.log("Risposta del server:", res);
  
          if (res.data.status === "success" && res.data.message === "Login effettuato con successo!") {
            alert("Login effettuato con successo!");
            localStorage.setItem('userEmail', email);
            setEmail('');
            setPassword('');
            navigate('/home');
           
          }
        } catch (err) {
          console.error("Errore durante il login:", err);
          if (err.response) {
            if (err.response.status === 401) {
              alert("Username e Password non sono corretti!");
            } else if (err.response.status === 400) {
              alert("Inserisci Username o Password!");
            } else {
              alert(`Errore nel login: ${err.response.status}`);
            }
          } else {
            alert("Errore di connessione al server.");
          }
        }
      }
    };
    return (
      <form
  onSubmit={handleSubmit}
  style= {formStyle}
>
  {type === 'register' && (
    <>
      <input
        type="text"
        placeholder="Nome"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        required
        style={inputStyle}
      />
      <input
        type="text"
        placeholder="Cognome"
        value={cognome}
        onChange={(e) => setCognome(e.target.value)}
        required
        style={inputStyle}
      />
    </>
  )}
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
    placeholder="Password"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    required
    style={inputStyle}
  />

  {type === 'login' && (
    <a
      href="#"
      onClick={onPasswordReset}
      style={linkStyle}
    >
      Password dimenticata? Clicca qui.
    </a>
  )}

  <button
    type="submit"
    style={{
      //azzurro
      backgroundColor: '#2873ad',
      color: 'white',
      fontWeight: 'bold',
      padding: '0.6rem',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer'
    }}
  >
    {type === 'login' ? 'Accedi' : 'Registrati'}
  </button>
</form>

    );
  }
  
  const inputStyle = {
    padding: '0.5rem',
    marginBottom: '1rem',
    borderRadius: '6px',
    border: '1px solid #ccc',
    width: '100%'
  };

  // Stili separati per pulizia
const formStyle = {
  backgroundColor: '#D3DCFB',
  padding: '2rem',
  borderRadius: '12px',
  width: '300px',
  margin: '0 auto',
  boxShadow: '0 4px 10px rgba(0, 0, 0, 0.5)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  
};

const linkStyle = {
  fontSize: '0.9rem',
  color: '#0c2d6b',
  textDecoration: 'underline',
  marginBottom: '1rem',
  marginTop: '-0.1rem',
  cursor: 'pointer'
};
  
  export default AuthForm;