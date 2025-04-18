
import './App.css';
import React from 'react';
import PasswordResetForm from './Components/PasswordResetForm';
import Home from './Components/Home';
import AuthForm from './Components/AuthForm';
import AuthPage from './Components/AuthPage';
import { BrowserRouter,Routes,Route } from "react-router-dom";
import { AuthProvider } from './AuthContext';


function App() {
  return (
    <AuthProvider>
    <BrowserRouter>
          <Routes>
          <Route path="/passreset" element={ <PasswordResetForm/>} />
           <Route path="/home" element={ <Home/>} />
           <Route path="/authform" element= { <AuthForm/>} />
           <Route path="/authpage" element= { <AuthPage/>} />
           <Route path="/" element= { <AuthPage/>} />
          </Routes>
      </BrowserRouter>
    
  </AuthProvider>
  );
}

export default App;
