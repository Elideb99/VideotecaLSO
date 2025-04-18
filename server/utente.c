#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "db.h"
#include "utente.h"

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