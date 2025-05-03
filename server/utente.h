#ifndef USER_H
#define USER_H
int user_already_exists(const char* email);
void save_user(const char* nome,const char* cognome,const char* email, const char* password);
int user_exists(const char* email, const char* password);
int reset_password(const char* email, const char* nuova_password);
int reset_password(const char* email, const char* nuova_password);

#endif