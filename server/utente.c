#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "db.h"
#include "utente.h"
#include <stdlib.h>   
#include <time.h>     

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
    char query[600];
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


// ---FUNZIONI PER GESTIONE SESSIONE ---
void genera_token_univoco(char *buffer, size_t length) {
    const char charset[] = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    size_t charset_size = sizeof(charset) - 1;

    srand(time(NULL) ^ getpid());
    for (size_t i = 0; i < length - 1; i++) {
        buffer[i] = charset[rand() % charset_size];
    }
    buffer[length - 1] = '\0';
}

char* login_utente(const char* email, const char* password) {
    if (!user_exists(email, password)) return NULL;

    // Genera token random
    char* token = malloc(65);
    genera_token_univoco(token, 65);

    MYSQL* conn = connect_to_database();
    if (!conn) return NULL;

    char query[512];
    snprintf(query, sizeof(query),
        "INSERT INTO sessione (email, token, data_login, attiva, scadenza) "
        "VALUES('%s','%s',NOW(),1,NOW()+INTERVAL 1 HOUR)",
        email, token);

    if (mysql_query(conn, query)) {
        free(token);
        mysql_close(conn);
        return NULL;
    }

    mysql_close(conn);
    return token;
}

char* get_email_from_token(const char* token) {
    if (!token) return NULL;

    MYSQL* conn = connect_to_database();
    if (!conn) return NULL;

    char query[256];
    snprintf(query, sizeof(query),
        "SELECT email FROM sessione WHERE token='%s' AND attiva=1 AND scadenza>NOW()",
        token);

    if (mysql_query(conn, query)) { mysql_close(conn); return NULL; }

    MYSQL_RES* res = mysql_store_result(conn);
    if (!res || mysql_num_rows(res) == 0) { if(res) mysql_free_result(res); mysql_close(conn); return NULL; }

    MYSQL_ROW row = mysql_fetch_row(res);
    char* email = strdup(row[0]);

    mysql_free_result(res);
    mysql_close(conn);
    return email;
}

void logout_utente(const char* token) {
    if (!token) return;

    MYSQL* conn = connect_to_database();
    if (!conn) return;

    char query[256];
    snprintf(query, sizeof(query),
        "UPDATE sessione SET attiva=0, data_logout=NOW() WHERE token='%s'", token);

    mysql_query(conn, query);
    mysql_close(conn);
}

// Endpoint /utente/me
void handle_utente_me(const char* auth_header) {
    // auth_header = "Bearer <token>"
    if (!auth_header || strncmp(auth_header, "Bearer ", 7) != 0) {
        printf("HTTP/1.1 401 Unauthorized\r\n\r\n");
        return;
    }

    const char* token = auth_header + 7; // skip "Bearer "
    char* email = get_email_from_token(token);

    if (!email) {
        printf("HTTP/1.1 401 Unauthorized\r\n\r\n");
        return;
    }

    // Se il token è valido, restituisci JSON
    printf("HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n");
    printf("{\"email\":\"%s\"}\n", email);

    free(email);
}

// Estrae il token dall'header Authorization
char* get_token_from_header(const char* request) {
    if (!request) return NULL;

    char* auth = strstr(request, "Authorization:");
    if (!auth) return NULL;

    char token[256] = {0};

    // Prova a leggere "Bearer <token>"
    if (sscanf(auth, "Authorization: Bearer %255s", token) != 1)
        return NULL;

    // Rimuove eventuali caratteri di newline o spazi
    char* clean_token = strtok(token, "\r\n ");
    if (!clean_token) return NULL;

    return strdup(clean_token);
}

