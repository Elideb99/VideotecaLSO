import React from 'react';

function SearchBar({ search, setSearch }) {
  return (
    <input
      type="text"
      placeholder=" Cerca film per titolo..."
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      style={{
        padding: '1rem',
        width: '100%',
        margin: '1rem auto',
        minWidth: '180px',
        display: 'block',
        borderRadius: '12px',
        border: '2px solid var(--primary-color)',
        fontSize: '1.2rem',
        flex: 1,
        boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
      }}
    />

    
  );
}

export default SearchBar;