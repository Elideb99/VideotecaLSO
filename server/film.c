#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include "db.h" //contiene la connessione al database(mysql)
#include "cJSON.h" //gestisce la creazione di oggetti json
#include "film.h"
#include <time.h>
#include <stdlib.h>


char* list_film_noleggiati_non_restituiti(const char* email) {
    if (!email || strlen(email) == 0)
        return strdup("{\"error\":\"Email non valida\"}");

    MYSQL* conn = connect_to_database();
    if (!conn) return strdup("{\"error\":\"Connessione al database fallita\"}");

    MYSQL_RES* res;
    MYSQL_ROW row;
    char query[1024];
    char email_escaped[256];
    mysql_real_escape_string(conn, email_escaped, email, strlen(email)); //converte l'email per maggiore sicurezza con mysql_real_escape_string()

    // Trova l'idutente nella tabella utente
    snprintf(query, sizeof(query),
             "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        if(res) mysql_free_result(res);
        mysql_close(conn);
        return strdup("{\"error\":\"Utente non trovato\"}");
    }
    int idutente = atoi(row[0]);
    mysql_free_result(res);

    // Recupera film noleggiati non restituiti con il numero di copie per film
    snprintf(query, sizeof(query),
             "SELECT f.idfilm, f.titolo, f.genere, f.regista, COUNT(p.idprestito) AS copie_noleggiate_utente , f.copie_totali "
             "FROM film f "
             "JOIN prestito p ON f.idfilm = p.film_id "
             "WHERE p.utente_id = %d AND p.restituito = 0 "
             "GROUP BY f.idfilm, f.titolo, f.genere, f.regista, f.copie_totali", idutente);

    if (mysql_query(conn, query)) {
    
        mysql_close(conn);
        return strdup("{\"error\":\"Query fallita\"}");
    }

    res = mysql_store_result(conn);
    if (!res) {
        mysql_close(conn);
        return strdup("{\"error\":\"Nessun risultato\"}");
    }

    cJSON* array = cJSON_CreateArray();
    while ((row = mysql_fetch_row(res))) {
        cJSON* item = cJSON_CreateObject();
        cJSON_AddNumberToObject(item, "idfilm", atoi(row[0]));
        cJSON_AddStringToObject(item, "titolo", row[1]);
        cJSON_AddStringToObject(item, "genere", row[2]);
        cJSON_AddStringToObject(item, "regista", row[3]);
        cJSON_AddNumberToObject(item, "copie_noleggiate_utente", atoi(row[4]));
        cJSON_AddNumberToObject(item, "copie_prestito", atoi(row[5]));
        cJSON_AddItemToArray(array, item);
    }
//crea e restituisce un array JSON con i dettagli
    char* result_json = cJSON_PrintUnformatted(array);
    cJSON_Delete(array);
    mysql_free_result(res);
    mysql_close(conn);

    return result_json;
}

int noleggia_film(const char* email, int idfilm, int max_per_film, int quantita) {
    if (!email || strlen(email) == 0 || idfilm <= 0 || max_per_film <= 0 || quantita <= 0)
        return -10;

    MYSQL* conn = connect_to_database();
    if (!conn) return -1;

    MYSQL_RES* res;
    MYSQL_ROW row;
    char query[512];
    char email_escaped[256];
    mysql_real_escape_string(conn, email_escaped, email, strlen(email));

    // 1. Recupera idutente usando l'email
    snprintf(query, sizeof(query),
        "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        if (res) mysql_free_result(res);
        mysql_close(conn);
        return -3;
    }
    int idutente = atoi(row[0]);
    mysql_free_result(res);

    // 2. Verifica se ci sono abbastanza copie disponibili
    snprintf(query, sizeof(query),
        "SELECT copie_disponibili FROM film WHERE idfilm = %d", idfilm);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        if (res) mysql_free_result(res);
        mysql_close(conn);
        return -5;
    }
    int copie_disponibili = atoi(row[0]);
    mysql_free_result(res);

    if (copie_disponibili < quantita) {
        mysql_close(conn);
        return -5; // Non abbastanza copie disponibili
    }

    // 2.1 Verifica numero totale di film diversi in prestito (non restituiti)
    snprintf(query, sizeof(query),
        "SELECT COUNT(DISTINCT film_id) FROM prestito WHERE utente_id = %d AND restituito = 0", idutente);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        if (res) mysql_free_result(res);
        mysql_close(conn);
        return -11; // Errore conteggio film diversi
    }
    int film_totali_noleggiati = atoi(row[0]);
    mysql_free_result(res);

    int max_film_diversi = 3; // limite film diversi
    if (film_totali_noleggiati >= max_film_diversi) { //verifica se l'utente ha troppi film diversi già noleggiati
        mysql_close(conn);
        return -12; // Troppi film diversi già noleggiati
    }

    // 3. Verifica quante copie dello stesso film ha già preso
    snprintf(query, sizeof(query),
        "SELECT COUNT(*) FROM prestito WHERE utente_id = %d AND film_id = %d AND restituito = 0", idutente, idfilm);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        if (res) mysql_free_result(res);
        mysql_close(conn);
        return -6;
    }
    int copie_in_prestito = atoi(row[0]);
    mysql_free_result(res);

    if (copie_in_prestito + quantita > max_per_film) {
        mysql_close(conn);
        return -7; // Superato limite copie per film
    }

    // 4. Inserisci prestiti multipli (quantita) se è tutto ok
    for (int i = 0; i < quantita; ++i) {
        snprintf(query, sizeof(query),
            "INSERT INTO prestito (utente_id, film_id, data_prestito, restituito) VALUES (%d, %d, CURDATE(), 0)",
            idutente, idfilm);
        if (mysql_query(conn, query)) {
            mysql_close(conn);
            return -8;
        }
    }


    // 5. Aggiorna le copie disponibili e totali nel catalogo film
    snprintf(query, sizeof(query),
        "UPDATE film SET copie_disponibili = copie_disponibili - %d, copie_totali = copie_totali + %d WHERE idfilm = %d",
        quantita, quantita, idfilm);
    if (mysql_query(conn, query)) {
        mysql_close(conn);
        return -9;
    }

    mysql_close(conn);
    return 1; // Successo
}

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

int save_movie(const char* titolo, const char* genere, const char* regista, int copie_totali,int copie_disponibili) {
    MYSQL* conn = connect_to_database();
    if (!conn) return 0;

    char query[512];
    snprintf(query, sizeof(query),
             "INSERT INTO film (titolo, genere, regista, copie_totali, copie_disponibili) "
             "VALUES ('%s', '%s', '%s', %d, %d)",
             titolo, genere, regista, copie_totali, copie_disponibili);

    int result = mysql_query(conn, query);
    mysql_close(conn);
    return result == 0; // ritorna 1 se successo, 0 se fallito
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

    // 1. Ottieni ID utente tramite l'email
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

    // 2. Verifica se esiste un prestito attivo in base all'utente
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
        "UPDATE film SET copie_disponibili = copie_disponibili + 1, copie_totali = copie_totali - 1 WHERE idfilm = %d",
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

char* controlla_prestiti_scaduti_utente(const char* email) {
    if (!email || strlen(email) == 0)
        return strdup("{\"error\":\"Email non valida\"}");

    MYSQL* conn = connect_to_database();
    if (!conn) return strdup("{\"error\":\"Connessione fallita\"}");

    MYSQL_RES* res;
    MYSQL_ROW row;
    char query[1024];
    char email_escaped[256];
    mysql_real_escape_string(conn, email_escaped, email, strlen(email));

    // 1. Ottieni ID utente tramite l'email
    snprintf(query, sizeof(query),
             "SELECT idutente FROM utente WHERE email = '%s'", email_escaped);
    if (mysql_query(conn, query) || !(res = mysql_store_result(conn)) || !(row = mysql_fetch_row(res))) {
        mysql_free_result(res);
        mysql_close(conn);
        return strdup("{\"error\":\"Utente non trovato\"}");
    }
    int idutente = atoi(row[0]);
    mysql_free_result(res);

    // 2. Cerca prestiti scaduti e non restituiti
    snprintf(query, sizeof(query),
             "SELECT f.idfilm, f.titolo, p.data_restituzione,p.idprestito "
             "FROM prestito p "
             "JOIN film f ON f.idfilm = p.film_id "
             "WHERE p.utente_id = %d AND p.restituito = 0 AND p.data_restituzione < CURDATE()", idutente);

    if (mysql_query(conn, query)) {
        mysql_close(conn);
        return strdup("{\"error\":\"Query fallita\"}");
    }

    res = mysql_store_result(conn);
    if (!res) {
        mysql_close(conn);
        return strdup("{\"error\":\"Nessun risultato\"}");
    }
//crea json con:idprestito,film_id,titolo e data_restituzione
    cJSON* array = cJSON_CreateArray();
    while ((row = mysql_fetch_row(res))) {
        cJSON* item = cJSON_CreateObject();
        cJSON_AddNumberToObject(item, "idprestito", atoi(row[0]));
        cJSON_AddNumberToObject(item, "film_id", atoi(row[1]));
        cJSON_AddStringToObject(item, "titolo", row[2]);
        cJSON_AddStringToObject(item, "data_restituzione", row[3]);
        cJSON_AddItemToArray(array, item);
    }

    char* result_json = cJSON_PrintUnformatted(array);
    cJSON_Delete(array);
    mysql_free_result(res);
    mysql_close(conn);
    return result_json;
}