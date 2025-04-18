import React, { createContext, useState } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [username, setUsername] = useState(() => {
        // Recupera lo username da localStorage al caricamento
        return localStorage.getItem('username') || null;
    });
    const [user, setUser] = useState(() => {
        // Recupera i dati utente da localStorage al caricamento
        const savedUser = localStorage.getItem('user');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const login = (username, password) => {
        const userData = { username, password };
        setUser(userData);
        setUsername(username);

        // Salva i dati in localStorage
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('username', username);
    };

    const logout = () => {
        setUser(null);
        setUsername(null);

        // Rimuovi i dati da localStorage
        localStorage.removeItem('user');
        localStorage.removeItem('username');
    };

    return (
        <AuthContext.Provider value={{ user, username, setUsername, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
