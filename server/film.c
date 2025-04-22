#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "db.h"
#include "cJSON.h"
#include "film.h"

char* list_all_films() {
    MYSQL* conn = connect_to_database();
    if (!conn) return strdup("{\"error\":\"DB connection failed\"}");

    MYSQL_RES* result;
    MYSQL_ROW row;

    if (mysql_query(conn, "SELECT idfilm, titolo, genere,regista, copie_totali, copie_disponibili FROM film")) {
        return strdup("{\"error\":\"Query fallita\"}");
    }

    result = mysql_store_result(conn);
    if (!result) return strdup("{\"error\":\"Nessun risultato\"}");

    cJSON* filmArray = cJSON_CreateArray();

    while ((row = mysql_fetch_row(result))) {
        cJSON* film = cJSON_CreateObject();
        cJSON_AddNumberToObject(film, "idfilm", atoi(row[0]));
        cJSON_AddStringToObject(film, "titolo", row[1]);
        cJSON_AddStringToObject(film, "genere", row[2]);
        cJSON_AddStringToObject(film, "regista", row[3]);
        cJSON_AddNumberToObject(film, "copie_totali", atoi(row[4]));
        cJSON_AddNumberToObject(film, "copie_disponibili", atoi(row[5]));
        cJSON_AddItemToArray(filmArray, film);
    }

    char* jsonString = cJSON_PrintUnformatted(filmArray);

    cJSON_Delete(filmArray);
    mysql_free_result(result);
    mysql_close(conn);

    return jsonString;
}

int save_movie(const char* titolo, const char* genere, const char* regista, int copie_totali) {
    MYSQL* conn = connect_to_database();
    if (!conn) return 0;

    char query[512];
    snprintf(query, sizeof(query),
             "INSERT INTO film (titolo, genere, regista, copie_totali, copie_disponibili) "
             "VALUES ('%s', '%s', '%s', %d, %d)",
             titolo, genere, regista, copie_totali, copie_totali);

    int result = mysql_query(conn, query);
    mysql_close(conn);
    return result == 0; // ritorna 1 se successo, 0 se fallito
}

int noleggia_film(const char* email, int idfilm, int max_per_film) {
    if (!email || strlen(email) == 0 || idfilm <= 0 || max_per_film <= 0)
        return -10;

    MYSQL* conn = connect_to_database();
    if (!conn) return -1;

    MYSQL_RES* res;
    MYSQL_ROW row;
    char query[512];
    char email_escaped[256];
    mysql_real_escape_string(conn, email_escaped, email, strlen(email));

    // 1. Recupera idutente
    snprintf(query, sizeof(query),
        "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        mysql_free_result(res);
        mysql_close(conn);
        return -3;
    }
    int idutente = atoi(row[0]);
    mysql_free_result(res);

    // 2. Verifica copie disponibili
    snprintf(query, sizeof(query),
        "SELECT copie_disponibili FROM film WHERE idfilm = %d", idfilm);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res)) || atoi(row[0]) <= 0) {
        mysql_free_result(res);
        mysql_close(conn);
        return -5;
    }
    mysql_free_result(res);

    // 3. Verifica prestiti attivi per lo stesso film
    snprintf(query, sizeof(query),
        "SELECT COUNT(*) FROM prestito WHERE utente_id = %d AND film_id = %d AND restituito = 0", idutente, idfilm);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        mysql_free_result(res);
        mysql_close(conn);
        return -6;
    }
    int copie_in_prestito = atoi(row[0]);
    mysql_free_result(res);

    if (copie_in_prestito >= max_per_film) {
        mysql_close(conn);
        return -7;
    }

    // 4. Inserisci prestito (restituzione verrà calcolata dal trigger)
    snprintf(query, sizeof(query),
        "INSERT INTO prestito (utente_id, film_id, data_prestito, restituito) VALUES (%d, %d, CURDATE(), 0)", idutente, idfilm);
    if (mysql_query(conn, query)) {
        mysql_close(conn);
        return -8;
    }

    // 5. Aggiorna disponibilità e numero prestiti
    snprintf(query, sizeof(query),
        "UPDATE film SET copie_disponibili = copie_disponibili - 1, copie_prestito = copie_prestito + 1 WHERE idfilm = %d", idfilm);
    if (mysql_query(conn, query)) {
        mysql_close(conn);
        return -9;
    }

    mysql_close(conn);
    return 1; // Successo
}

int restituisci_film(const char* email, int idfilm){
    if (!email || strlen(email) == 0 || idfilm <= 0) {
        printf("[ERRORE] Parametri non validi.\n");
        return -10;
    }

    MYSQL* conn = connect_to_database();
    if (!conn) return -1;

    MYSQL_RES* res;
    MYSQL_ROW row;
    char query[512];
    char email_escaped[256];

    mysql_real_escape_string(conn, email_escaped, email, strlen(email));

    // 1. Ottieni ID utente
    snprintf(query, sizeof(query),
        "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -2;
    }

    res = mysql_store_result(conn);
    if (!res || (row = mysql_fetch_row(res)) == NULL) {
        mysql_free_result(res);
        mysql_close(conn);
        return -3; // Utente non trovato
    }

    int idutente = atoi(row[0]);
    mysql_free_result(res);

    // 2. Verifica se esiste un prestito attivo
    snprintf(query, sizeof(query),
        "SELECT idprestito FROM prestito WHERE utente_id = %d AND film_id = %d AND restituito = 0 LIMIT 1",
        idutente, idfilm);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -4;
    }

    res = mysql_store_result(conn);
    if (!res || (row = mysql_fetch_row(res)) == NULL) {
        mysql_free_result(res);
        mysql_close(conn);
        return -5; // Nessun prestito attivo trovato
    }

    int idprestito = atoi(row[0]);
    mysql_free_result(res);

    // 3. Aggiorna il prestito: restituito = 1 e data_restituzione = oggi
    snprintf(query, sizeof(query),
        "UPDATE prestito SET restituito = 1, data_restituzione = CURDATE() WHERE idprestito = %d",
        idprestito);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -6;
    }

    // 4. Aumenta le copie disponibili e riduci le copie in prestito
    snprintf(query, sizeof(query),
        "UPDATE film SET copie_disponibili = copie_disponibili + 1, copie_prestito = copie_prestito - 1 WHERE idfilm = %d",
        idfilm);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -7;
    }

    mysql_close(conn);
    return 1; // Successo
}

/*int noleggia_film(const char* email, int idfilm, int max_per_film) {
    if (!email || strlen(email) == 0 || idfilm <= 0 || max_per_film <= 0) {
        printf("[ERRORE] Parametri non validi.\n");
        return -10;
    }

    MYSQL* conn = connect_to_database();
    if (!conn) return -1;

    MYSQL_RES* res;
    MYSQL_ROW row;
    char query[512];
    char email_escaped[256];

    mysql_real_escape_string(conn, email_escaped, email, strlen(email));

    // 1. Ottieni ID utente
    snprintf(query, sizeof(query),
        "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -2;
    }

    res = mysql_store_result(conn);
    if (!res || (row = mysql_fetch_row(res)) == NULL) {
        mysql_free_result(res);
        mysql_close(conn);
        return -3; // Utente non trovato
    }

    int idutente = atoi(row[0]);
    mysql_free_result(res);

    // 2. Controlla copie disponibili
    snprintf(query, sizeof(query),
        "SELECT copie_disponibili FROM film WHERE idfilm = %d", idfilm);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -4;
    }

    res = mysql_store_result(conn);
    if (!res || (row = mysql_fetch_row(res)) == NULL || atoi(row[0]) <= 0) {
        mysql_free_result(res);
        mysql_close(conn);
        return -5; // Nessuna copia disponibile
    }

    int copie_disponibili = atoi(row[0]);
    mysql_free_result(res);

    // 3. Verifica quanti prestiti attivi ha l’utente per quel film
    snprintf(query, sizeof(query),
        "SELECT COUNT(*) FROM prestito WHERE utente_id = %d AND film_id = %d AND restituito = 0",
        idutente, idfilm);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -6;
    }

    res = mysql_store_result(conn);
    row = mysql_fetch_row(res);
    int copie_in_prestito = atoi(row[0]);
    mysql_free_result(res);

    if (copie_in_prestito >= max_per_film) {
        mysql_close(conn);
        return -7; // Massimo numero di copie raggiunto
    }

    // 4. Registra il prestito
    snprintf(query, sizeof(query),
        "INSERT INTO prestito (utente_id, film_id, data_prestito, restituito) "
        "VALUES (%d, %d, CURDATE(), 0)", idutente, idfilm);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -8;
    }

    // 5. Riduci copie disponibili
    snprintf(query, sizeof(query),
        "UPDATE film SET copie_disponibili = copie_disponibili - 1 WHERE idfilm = %d", idfilm);
    printf("[QUERY] %s\n", query);

    if (mysql_query(conn, query)) {
        printf("[MYSQL ERROR] %s\n", mysql_error(conn));
        mysql_close(conn);
        return -9;
    }

    mysql_close(conn);
    return 1; // Successo
}*/