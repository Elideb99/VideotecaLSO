import React, { useState } from 'react';
import AuthForm from './AuthForm';
import PasswordResetForm from './PasswordResetForm';


function AuthPage() {
  const [mode, setMode] = useState('login');
  const [showResetForm, setShowResetForm] = useState(false);


  return (
    <div
      style={{
        backgroundColor: ' #053d69',
        minHeight: '100vh',
        paddingTop: '4rem',
        fontFamily: 'Arial',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}
    >
      {/* Logo */}
      <img 
        src="/Images/logo.png" 
        alt="Logo Videoteca" 
        style={{ width: '180px', marginBottom: '2rem' }} 
      />

      {/* Pulsanti login/registrazione */}
      {!showResetForm && (

      <div style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={() => setMode('login')}
          style={mode === 'login' ? loginBtnActive : btn}
        >
          Login
        </button>
        <button
          onClick={() => setMode('register')}
          style={mode === 'register' ? registerBtnActive : btn}
        >
          Registrati
        </button>
      </div>
         )}

      {/* Form */}
      {!showResetForm ? (
      <AuthForm type={mode} 
      onPasswordReset={() => setShowResetForm(true)}
/>
 ):(
  <PasswordResetForm onBack={() => setShowResetForm(false)} /> 
)}
      
    </div>
  );
}

// Stile base pulsanti
const btn = {
  backgroundColor: ' #D3DCFB', //azzurrino
  color: ' #0c2d6b', // ✅ sempre nero
  border: 'none',
  padding: '0.5rem 1rem',
  margin: '0 0.5rem',
  cursor: 'pointer',
  borderRadius: '6px',
  
};

// Stile pulsante LOGIN attivo (rosso)
const loginBtnActive = {
  ...btn,
  backgroundColor: '#e61022', // rosso per login attivo
  color: 'white', // testo bianco sul rosso
  fontWeight: 'bold'
};

// Stile pulsante REGISTRATI attivo (blu)
const registerBtnActive = {
  ...btn,
  backgroundColor: '#e61022', // blu per registrati attivo
  color: 'white', // ✅ testo sempre nero anche quando attivo
  fontWeight: 'bold',

};

export default AuthPage;