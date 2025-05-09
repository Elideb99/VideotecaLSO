import React from 'react';

function UserMenu({ onShowProfile, onLogout, onShowCart, cartCount, expiredCount }) {
  const iconButtonStyle = {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    position: 'relative',
    padding: '0.3rem',
    borderRadius: '8px',
  };

  const badgeStyle = {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#E61022',
    color: 'white',
    borderRadius: '50%',
    padding: '0.15rem 0.5rem',
    fontSize: '0.65rem',
    fontWeight: 'bold',
    transform: 'translate(50%, -50%)',
    lineHeight: '1',
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#f4f4f4',
      borderRadius: '12px',
      padding: '0.6rem 0.8rem',
      boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
      maxWidth: '190px',
    }}>
      {/* Icona Profilo */}
      <button onClick={onShowProfile} style={iconButtonStyle} title="Profilo">
        <img 
          src="Images/user2.png" 
          alt="Profilo" 
          style={{ width: '28px', height: '28px' }}
        />
        {expiredCount > 0 && <span style={badgeStyle}>{expiredCount}</span>}
      </button>

      {/* Icona Logout */}
      <button onClick={onLogout} style={iconButtonStyle} title="Logout">
        <img 
          src="Images/unlock.png" 
          alt="Logout" 
          style={{ width: '28px', height: '28px' }}
        />
      </button>

      {/* Icona Carrello */}
      <button onClick={onShowCart} style={iconButtonStyle} title="Carrello">
        <img 
          src="Images/carts.png" 
          alt="Carrello" 
          style={{ width: '28px', height: '28px' }}
        />
        {cartCount > 0 && <span style={badgeStyle}>{cartCount}</span>}
      </button>
    </div>
  );
}

export default UserMenu;
