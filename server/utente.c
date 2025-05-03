#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "db.h"
#include "utente.h"

int reset_password(const char* email, const char* nuova_password) {
    if (!email || !nuova_password || strlen(email) == 0 || strlen(nuova_password) == 0) {
        fprintf(stderr, "Parametri non validi\n");
        return -1;
    }

    MYSQL* conn = connect_to_database();
    if (!conn) return -2;

    char email_escaped[256];
    char password_escaped[256];
    mysql_real_escape_string(conn, email_escaped, email, strlen(email));
    mysql_real_escape_string(conn, password_escaped, nuova_password, strlen(nuova_password));

    // Verifica se l'email esiste
    char query[512];
    snprintf(query, sizeof(query),
             "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);

    if (mysql_query(conn, query)) {
        fprintf(stderr, "Errore nella SELECT: %s\n", mysql_error(conn));
        mysql_close(conn);
        return -3;
    }

    MYSQL_RES* res = mysql_store_result(conn);
    if (!res || mysql_num_rows(res) == 0) {
        fprintf(stderr, "Email non trovata\n");
        mysql_free_result(res);
        mysql_close(conn);
        return -4;  // Email non registrata
    }
    mysql_free_result(res);

    // Aggiorna la password
    snprintf(query, sizeof(query),
             "UPDATE utente SET password = '%s' WHERE email = '%s'",
             password_escaped, email_escaped);

    if (mysql_query(conn, query)) {
        fprintf(stderr, "Errore aggiornamento password: %s\n", mysql_error(conn));
        mysql_close(conn);
        return -5;
    }

    mysql_close(conn);
    return 1;  // Successo
}

// Controlla se l'utente esiste già (per la registrazione)
int user_already_exists(const char* email) {
    MYSQL *conn = connect_to_database();
    if (conn == NULL) return 0;

    char query[256];
    snprintf(query, sizeof(query), "SELECT * FROM utente WHERE email='%s'", email);

    if (mysql_query(conn, query)) {
        fprintf(stderr, "Query fallita: %s\n", mysql_error(conn));
        mysql_close(conn);
        return 0;
    }

    MYSQL_RES *res = mysql_store_result(conn);
    int exists = mysql_num_rows(res) > 0;

    mysql_free_result(res);
    mysql_close(conn);
    return exists;
}

// Salva un nuovo utente nel database
void save_user(const char* nome,const char* cognome,const char* email, const char* password) {
    MYSQL *conn = connect_to_database();
    if (conn == NULL) return;

    char query[512];
    snprintf(query, sizeof(query),
             "INSERT INTO utente (nome,cognome,email, password) VALUES ('%s','%s', '%s', '%s')",
             nome,cognome,email, password);

    if (mysql_query(conn, query)) {
        fprintf(stderr, "Errore inserimento utente: %s\n", mysql_error(conn));
    }

    mysql_close(conn);
}

// Verifica credenziali utente per login
int user_exists(const char* email, const char* password) {

    MYSQL *conn = connect_to_database();
    if (conn == NULL) return 0;

    char query[256];
    snprintf(query, sizeof(query),
             "SELECT * FROM utente WHERE email='%s' AND password='%s'",
             email, password);

    if (mysql_query(conn, query)) {
        fprintf(stderr, "Query fallita: %s\n", mysql_error(conn));
        mysql_close(conn);
        return 0;
    }

    MYSQL_RES *res = mysql_store_result(conn);
    int valid = mysql_num_rows(res) > 0;

    mysql_free_result(res);
    mysql_close(conn);
    return valid;
}