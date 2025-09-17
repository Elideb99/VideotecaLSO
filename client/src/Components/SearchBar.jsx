import React, { useState } from 'react';
import axios from 'axios';

function SearchBar({ onSearchResults }) {
  const [input, setInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleChange = async (e) => {
    const value = e.target.value;
    setInput(value);
    console.log('📝 Input cambiato:', value);

    if (value.trim() === '') {
      console.log('🧹 Input vuoto, pulisco risultati');
      onSearchResults([]);
      return;
    }

    setIsSearching(true);
    console.log('🔄 Inizio ricerca per:', value.trim());
    
    try {
     
      const response = await axios.post('http://localhost:8080/film/search', {
        search: value.trim()
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log('✅ Risposta API:', response.data);
      
      if (response.data && response.data.films) {
        console.log(`🎬 Trovati ${response.data.films.length} film`);
        onSearchResults(response.data.films);
      } else {
        console.log('❌ Nessun film trovato nella risposta');
        onSearchResults([]);
      }
    } catch (error) {
      console.error('❌ Errore completo:', error);
      console.error('📊 Dati errore:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      onSearchResults([]);
    } finally {
      console.log('⏹️ Fine ricerca');
      setIsSearching(false);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <input
        type="text"
        placeholder="Cerca per titolo, genere o regista..."
        value={input}
        onChange={handleChange}
        style={{
          flex: 1,
          padding: '0.6rem 1rem',
          borderRadius: '8px',
          border: '1px solid #ccc',
          fontSize: '1rem',
          width: '100%',
        }}
      />
      {isSearching && (
        <span
          style={{
            position: 'absolute',
            right: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '0.9rem',
            color: '#666',
          }}
        >
          🔍
        </span>
      )}
    </div>
  );
}

export default SearchBar;