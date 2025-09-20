#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <errno.h>
#include <pthread.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <mysql.h>
#include "cJSON.h"
#include "db.h"
#include "utente.h"
#include "film.h"
 
#define SOCKET int
#define INVALID_SOCKET -1
#define closesocket close

pthread_mutex_t login_mutex = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t login_cond = PTHREAD_COND_INITIALIZER;
pthread_mutex_t film_mutex = PTHREAD_MUTEX_INITIALIZER;
pthread_cond_t film_cond = PTHREAD_COND_INITIALIZER;

int logged_in_users = 0;
int max_logged_in_users = 100; // massimo utenti simultanei

/* è un server http multithread in C che accetta richieste su diverse rotte e risponde in JSON*/
void send_json_response(SOCKET clientSocket, const char* status, const char* messageJson) {
    char response[1024];
    int contentLength = strlen(messageJson);
 
    sprintf(response,
        "HTTP/1.1 %s\r\n"
        "Content-Type: application/json\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: PUT, POST, GET, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type\r\n"
        "Content-Length: %d\r\n\r\n"
        "%s",
        status, contentLength, messageJson);
 
    send(clientSocket, response, strlen(response), 0);
}

void* handle_client(void* arg) {
    SOCKET clientSocket = *((SOCKET*)arg);
    free(arg);
    char buffer[8192];

    int received = recv(clientSocket, buffer, sizeof(buffer) - 1, 0);
    if (received <= 0) {
        closesocket(clientSocket);
        pthread_exit(NULL);
    }

    buffer[received] = '\0';
    printf("\nRichiesta:\n%s\n", buffer);

    // Gestione CORS per OPTIONS
    if (strstr(buffer, "OPTIONS") == buffer) {
        const char* corsResponse =
            "HTTP/1.1 204 No Content\r\n"
            "Access-Control-Allow-Origin: http://localhost:3000\r\n"
            "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n"
            "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
            "Access-Control-Allow-Credentials: true\r\n"
            "Content-Length: 0\r\n\r\n";
        send(clientSocket, corsResponse, strlen(corsResponse), 0);
        closesocket(clientSocket);
        pthread_exit(NULL);
    }

    // Identifica method e path
    char method[16], path[256];
    if (sscanf(buffer, "%15s %255s", method, path) != 2) {
        send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Richiesta HTTP malformata\"}");
        closesocket(clientSocket);
        pthread_exit(NULL);
    }

    // Determina la route
    char* route = NULL;
    int is_get_route = 0;

    if (strcmp(method, "GET") == 0) {
        is_get_route = 1;
        if (strcmp(path, "/utente/me") == 0) {
            route = "me";
        } else if (strcmp(path, "/film/all") == 0) {
            route = "list";
        }
    } else if (strcmp(method, "PUT") == 0) {
        if (strcmp(path, "/utente/add") == 0) {
            route = "register";
        }
    } else if (strcmp(method, "POST") == 0) {
        if (strcmp(path, "/utente/login") == 0) {
            route = "login";
        } else if (strcmp(path, "/utente/logout") == 0) {
            route = "logout";
        } else if (strcmp(path, "/utente/esiste") == 0) {
            route = "exists";
        } else if (strcmp(path, "/film/add") == 0) {
            route = "addfilm";
        } else if (strcmp(path, "/film/noleggiati") == 0) {
            route = "listnoleggiati";
        } else if (strcmp(path, "/film/noleggia") == 0) {
            route = "noleggiafilm";
        } else if (strcmp(path, "/utente/reset_password") == 0) {
            route = "resetpwd";
        } else if (strcmp(path, "/film/scaduti") == 0) {
            route = "scadutifilm";
        } else if (strcmp(path, "/film/search") == 0) {
            route = "search_films";
        } else if (strcmp(path, "/film/restituisci") == 0) {
            route = "restituiscifilm";
        }
    }

    if (!route) {
        send_json_response(clientSocket, "404 Not Found", "{\"message\":\"Endpoint non trovato\"}");
        closesocket(clientSocket);
        pthread_exit(NULL);
    }


    // GESTIONE ROUTE GET (senza body)
    if (is_get_route) {
        if (strcmp(route, "list") == 0) {
            char* film_list_json = list_all_films();
            send_json_response(clientSocket, "200 OK", film_list_json);
            free(film_list_json);
        } else if (strcmp(route, "me") == 0) {
            char* token = get_token_from_header(buffer);
            if (!token) {
                send_json_response(clientSocket, "401 Unauthorized", "{\"error\":\"Header Authorization mancante o token non valido\"}");
            } else {
                char* email = get_email_from_token(token);
               
                if (email) {
                    char response[256];
                    snprintf(response, sizeof(response), "{\"email\":\"%s\"}", email);
                    send_json_response(clientSocket, "200 OK", response);
                    free(email);
                } else {
                    send_json_response(clientSocket, "401 Unauthorized", "{\"error\":\"Token scaduto o inesistente\"}");
                }
                free(token);
            }
        }
        closesocket(clientSocket);
        pthread_exit(NULL);
    }

    
    // Logout speciale (usa header, non JSON body)
    if (strcmp(route, "logout") == 0) {
        char* authHeader = strstr(buffer, "Authorization:");
        if (!authHeader) {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Header Authorization mancante\"}");
        } else {
            char token[128] = {0};
            if (sscanf(authHeader, "Authorization: Bearer %127s", token) == 1) {
                logout_utente(token);
                send_json_response(clientSocket, "200 OK", "{\"status\":\"success\",\"message\":\"Logout effettuato con successo!\"}");
            } else {
                send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Token non valido\"}");
            }
        }
        closesocket(clientSocket);
        pthread_exit(NULL);
    }

    char* body = strstr(buffer, "\r\n\r\n");
    if (!body) {
        send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Corpo della richiesta mancante.\"}");
        closesocket(clientSocket);
        pthread_exit(NULL);
    }
    body += 4;


    cJSON* json = cJSON_Parse(body);
    if (!json) {
        send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"JSON non valido.\"}");
        closesocket(clientSocket);
        pthread_exit(NULL);
    }

    // TUTTE LE ROUTE POST/PUT CON JSON
    if (strcmp(route, "register") == 0) {
        const cJSON* nome = cJSON_GetObjectItem(json, "nome");
        const cJSON* cognome = cJSON_GetObjectItem(json, "cognome");
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        const cJSON* password = cJSON_GetObjectItem(json, "password");
        if (nome && cognome && email && password) {
            if (user_already_exists(email->valuestring)) {
                send_json_response(clientSocket, "409 Conflict", "{\"message\":\"Utente già registrato.\"}");
            } else {
                save_user(nome->valuestring, cognome->valuestring, email->valuestring, password->valuestring);
                send_json_response(clientSocket, "200 OK", "{\"message\":\"Utente registrato correttamente!\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Campi mancanti nel JSON.\"}");
        }
    }
    else if (strcmp(route, "login") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        const cJSON* password = cJSON_GetObjectItem(json, "password");

        if (email && password) {
            char* token = login_utente(email->valuestring, password->valuestring);
            if (token) {
                char response[512];
                snprintf(response, sizeof(response),
                         "{\"status\":\"success\",\"message\":\"Login effettuato con successo!\",\"token\":\"%s\"}",
                         token);
                send_json_response(clientSocket, "200 OK", response);
                free(token);
            } else {
                send_json_response(clientSocket, "401 Unauthorized", "{\"message\":\"Username e Password non corretti!\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Username o Password mancanti.\"}");
        }
    }
    else if (strcmp(route, "resetpwd") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        const cJSON* new_password = cJSON_GetObjectItem(json, "nuova_password");

        if (email && new_password) {
            int result = reset_password(email->valuestring, new_password->valuestring);
            if (result == 1) {
                send_json_response(clientSocket, "200 OK", "{\"message\":\"Password aggiornata correttamente.\"}");
            } else {
                send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante l'aggiornamento della password.\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Campi mancanti nel JSON.\"}");
        }
    }
    else if (strcmp(route, "exists") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");

        if (email) {
            if (user_already_exists(email->valuestring)) {
                send_json_response(clientSocket, "200 OK", "{\"exists\":true}");
            } else {
                send_json_response(clientSocket, "200 OK", "{\"exists\":false}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Email mancante.\"}");
        }
    }
    else if (strcmp(route, "addfilm") == 0) {
        const cJSON* titolo = cJSON_GetObjectItem(json, "titolo");
        const cJSON* genere = cJSON_GetObjectItem(json, "genere");
        const cJSON* regista = cJSON_GetObjectItem(json, "regista");
        const cJSON* copie_totali = cJSON_GetObjectItem(json, "copie_totali");
        const cJSON* copie_disponibili = cJSON_GetObjectItem(json, "copie_disponibili");

        if (titolo && genere && regista && copie_totali && copie_disponibili) {
            int success = save_movie(titolo->valuestring, genere->valuestring, regista->valuestring,
                                     copie_totali->valueint, copie_disponibili->valueint);
            if (success) {
                send_json_response(clientSocket, "200 OK", "{\"message\":\"Film inserito con successo.\"}");
            } else {
                send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante l'inserimento del film.\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Campi mancanti nel JSON.\"}");
        }
    }
    else if (strcmp(route, "listnoleggiati") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        if (email) {
            char* result_json = list_film_noleggiati_non_restituiti(email->valuestring);
            if (result_json) {
                send_json_response(clientSocket, "200 OK", result_json);
                free(result_json);
            } else {
                send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante il recupero dei film noleggiati.\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Email mancante.\"}");
        }
    }
    else if (strcmp(route, "noleggiafilm") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        const cJSON* idfilm = cJSON_GetObjectItem(json, "film_id");
        const cJSON* quantita_json = cJSON_GetObjectItem(json, "quantita");

        if (email && idfilm) {
            int quantita = 1;
            if (quantita_json && quantita_json->type == cJSON_Number && quantita_json->valueint > 0) {
                quantita = quantita_json->valueint;
            }
            int max_per_film = 3;

            pthread_mutex_lock(&film_mutex);
            int result = noleggia_film(email->valuestring, idfilm->valueint, max_per_film, quantita);
            pthread_mutex_unlock(&film_mutex);

            switch (result) {
                case 1:
                    send_json_response(clientSocket, "200 OK", "{\"success\":true, \"message\":\"Noleggio effettuato con successo!\"}");
                    break;
                case -3:
                    send_json_response(clientSocket, "404 Not Found", "{\"success\":false, \"message\":\"Utente non trovato.\"}");
                    break;
                case -5:
                    send_json_response(clientSocket, "409 Conflict", "{\"success\":false, \"message\":\"Le copie sono terminate,probabilmente sono state noleggiate da un altro utente.\"}");
                    break;
                case -7:
                    send_json_response(clientSocket, "409 Conflict", "{\"success\":false, \"message\":\"Hai raggiunto il numero massimo di copie per questo film.\"}");
                    break;
                case -12:
                    send_json_response(clientSocket, "409 Conflict", "{\"success\":false, \"message\":\"Hai raggiunto il numero massimo di film diversi noleggiati.\"}");
                    break;
                case -11:
                    send_json_response(clientSocket, "500 Internal Server Error", "{\"success\":false, \"message\":\"Errore nel conteggio dei film noleggiati.\"}");
                    break;
                default:
                    send_json_response(clientSocket, "500 Internal Server Error", "{\"success\":false, \"message\":\"Errore durante il noleggio.\"}");
                    break;
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"success\":false, \"message\":\"Campi mancanti nel JSON.\"}");
        }
    }
    else if (strcmp(route, "scadutifilm") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        if (email) {
            char* result_json = controlla_prestiti_scaduti_utente(email->valuestring);
            if (result_json) {
                send_json_response(clientSocket, "200 OK", result_json);
                free(result_json);
            } else {
                send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante il controllo dei film scaduti.\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Email mancante.\"}");
        }
    }
    else if (strcmp(route, "search_films") == 0) {
        const cJSON* search_item = cJSON_GetObjectItemCaseSensitive(json, "search");
        const char* search_term = NULL;
        if (search_item && cJSON_IsString(search_item) && search_item->valuestring) {
            search_term = search_item->valuestring;
        } else {
            // Accetta anche chiave "term" come fallback
            const cJSON* term_item = cJSON_GetObjectItemCaseSensitive(json, "term");
            if (term_item && cJSON_IsString(term_item) && term_item->valuestring)
                search_term = term_item->valuestring;
        }

        if (!search_term) {
            // Campo search mancante: rispondi 400
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Campo search mancante o non valido.\"}");
        } else {
            char* result_json = search_films(search_term);
            if (result_json) {
                send_json_response(clientSocket, "200 OK", result_json);
                free(result_json);
            } else {
                send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante la ricerca.\"}");
            }
        }
    }
    else if (strcmp(route, "restituiscifilm") == 0) {
        const cJSON* email = cJSON_GetObjectItem(json, "email");
        const cJSON* film_id = cJSON_GetObjectItem(json, "film_id");

        if (email && film_id) {
            pthread_mutex_lock(&film_mutex);
            int result = restituisci_film(email->valuestring, film_id->valueint);
            pthread_mutex_unlock(&film_mutex);

            if (result == 1) {
                send_json_response(clientSocket, "200 OK", "{\"message\":\"Film restituito con successo.\"}");
            } else if (result == -5) {
                send_json_response(clientSocket, "404 Not Found", "{\"message\":\"Nessun prestito attivo trovato.\"}");
            } else {
                send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante la restituzione del film.\"}");
            }
        } else {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Campi mancanti nel JSON.\"}");
        }
    }

    cJSON_Delete(json);
    closesocket(clientSocket);
    pthread_exit(NULL);
}
 
 
int main() {
    SOCKET serverSocket, *clientSocket;
    struct sockaddr_in server, client;
    socklen_t clientSize;
 
    serverSocket = socket(AF_INET, SOCK_STREAM, 0); //crea un socket TCP(SOCK_STREAM) per IPv4(AF_INET)
    if (serverSocket == INVALID_SOCKET) {
        perror("Errore nella creazione del socket");
        exit(EXIT_FAILURE);
    }
 
    int opt = 1;
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt)); //verifica che non ci siano errori(INVALID_SOCKET=-1)
 
    server.sin_family = AF_INET;
    server.sin_addr.s_addr = INADDR_ANY;
    server.sin_port = htons(8080); //imposta IP e porta(8080) su cui il server ascolta
    //permette il riuso della porta senza aspettare TIME_WAIT
 
    if (bind(serverSocket, (struct sockaddr*)&server, sizeof(server)) < 0) {
        perror("Errore nella bind");
        close(serverSocket);
        exit(EXIT_FAILURE);
    }
//bind: lega socket alla porta, listen: mette il socket in modalità ascolto, 5:backlog massimo(max client in attesa)
    if (listen(serverSocket, 5) < 0) {
        perror("Errore nella listen");
        close(serverSocket);
        exit(EXIT_FAILURE);
    }
 
    printf("Server C multithread in ascolto su http://localhost:8080\n");
 
    while (1) {
        clientSize = sizeof(client); //accetta una connessione
        clientSocket = malloc(sizeof(SOCKET)); //alloca dinamicamente spazio per il socket client
        *clientSocket = accept(serverSocket, (struct sockaddr*)&client, &clientSize);
        //accetta una connessione in entrata su un socket in ascolto(serverSocket),blocca l'esecuzione finchè un client non si connette,restituisce un nuovo socket oer comunicare con quel client
        if (*clientSocket < 0) {
            perror("Errore nella accept");
            free(clientSocket);
            continue;
        }
 
        pthread_t thread_id;
        if (pthread_create(&thread_id, NULL, handle_client, (void*)clientSocket) != 0) { //avvia un thread per gestire quel client
            perror("Errore nella creazione del thread");
            free(clientSocket);
        } else {
            pthread_detach(thread_id); //pthread_detach:rilascia automaticamente risorse del thread al termine
        }
        //ogni client viene servito da un thread indipendente
        /* ogni chiamata accept() accetta un client socker,crea un thread pthread_create che
         gestisce indipendentemente quella connessione,più client-> più thread attivi in simultanea*/
    }
 
    closesocket(serverSocket);
    return 0;
}