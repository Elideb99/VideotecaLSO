#ifndef USER_H
#define USER_H
int user_already_exists(const char* email);
void save_user(const char* nome,const char* cognome,const char* email, const char* password);
int user_exists(const char* email, const char* password);
int reset_password(const char* email, const char* nuova_password);

// ---FUNZIONI PER GESTIONE SESSIONE ---
char* login_utente(const char* email, const char* password); // restituisce token o NULL
char* get_email_from_token(const char* token);               // restituisce email o NULL
void logout_utente(const char* token);
char* generate_random_token(char* buffer, size_t length);
char* get_token_from_header(const char* header);

#endif