#include <stdio.h>
#include <winsock2.h>
#include <string.h>
#include <mysql.h>
#include "cJSON.h"
#include "db.h"
#include "utente.h"
#include "film.h"

#pragma comment(lib, "ws2_32.lib")
#pragma comment(lib, "libmysql.lib")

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

int main() {
    WSADATA wsaData;
    SOCKET serverSocket, clientSocket;
    struct sockaddr_in server, client;
    char buffer[8192];
    int clientSize;

    WSAStartup(MAKEWORD(2, 2), &wsaData);

    serverSocket = socket(AF_INET, SOCK_STREAM, 0);
    server.sin_family = AF_INET;
    server.sin_addr.s_addr = INADDR_ANY;
    server.sin_port = htons(8080);

    bind(serverSocket, (struct sockaddr*)&server, sizeof(server));
    listen(serverSocket, 5);

    printf("Server C in ascolto su http://localhost:8080\n");

    while (1) {
        clientSize = sizeof(client);
        clientSocket = accept(serverSocket, (struct sockaddr*)&client, &clientSize);
        int received = recv(clientSocket, buffer, sizeof(buffer) - 1, 0);

        if (received <= 0) {
            closesocket(clientSocket);
            continue;
        }

        buffer[received] = '\0';
        printf("\nRichiesta:\n%s\n", buffer);

        // Gestione preflight CORS
        if (strstr(buffer, "OPTIONS") == buffer) {
            const char* corsResponse =
                "HTTP/1.1 204 No Content\r\n"
                "Access-Control-Allow-Origin: *\r\n"
                "Access-Control-Allow-Methods: PUT, POST, GET, OPTIONS\r\n"
                "Access-Control-Allow-Headers: Content-Type\r\n"
                "Content-Length: 0\r\n\r\n";
            send(clientSocket, corsResponse, strlen(corsResponse), 0);
            closesocket(clientSocket);
            continue;
        }

        // Routing
        char* route = strstr(buffer, "PUT /utente/add") ? "register" :
                      strstr(buffer, "POST /utente/login") ? "login" :
                      strstr(buffer, "POST /utente/esiste") ? "exists" :
                      strstr(buffer, "GET /film/all") ? "list" :
                      strstr(buffer, "POST /film/add") ? "addfilm" :
                      strstr(buffer, "POST /film/noleggia") ? "noleggiafilm" :
                      //strstr(buffer, "POST /film/noleggia") ? "noleggiafilm" : 
                     //strstr(buffer, "GET /film/allbyuser") ? "listbyuser" : 
                      strstr(buffer, "POST /utente/reset_password") ? "resetpwd" :
                      strstr(buffer, "POST /film/restituisci") ? "restituiscifilm": NULL;

        if (route && strcmp(route, "list") == 0) {
            char* film_list_json = list_all_films();
            send_json_response(clientSocket, "200 OK", film_list_json);
            free(film_list_json);
            closesocket(clientSocket);
            continue;
        }

        // Estrai corpo JSON
        char* body = strstr(buffer, "\r\n\r\n");
        if (!body) {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Corpo della richiesta mancante.\"}");
            closesocket(clientSocket);
            continue;
        }

        body += 4; // Skip "\r\n\r\n"
        cJSON* json = cJSON_Parse(body);
        if (!json) {
            send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"JSON non valido.\"}");
            closesocket(clientSocket);
            continue;
        }

        // Gestione routes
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

        } /*else if (strcmp(route, "listbyuser") == 0) {
    const cJSON* email = cJSON_GetObjectItem(json, "email");
        
    if (email) {
        char* user_films_json = list_films_by_user(email->valuestring);
        send_json_response(clientSocket, "200 OK", user_films_json);
        free(user_films_json);
        closesocket(clientSocket);
        continue;
    } else {
        send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Email mancante.\"}");
        closesocket(clientSocket);
        continue;
    }
}*/
else if (strcmp(route, "login") == 0) {
            const cJSON* email = cJSON_GetObjectItem(json, "email");
            const cJSON* password = cJSON_GetObjectItem(json, "password");

            if (email && password) {
                if (user_exists(email->valuestring, password->valuestring)) {
                    send_json_response(clientSocket, "200 OK", "{\"status\":\"success\",\"message\":\"Login effettuato con successo!\"}");
                } else {
                    send_json_response(clientSocket, "401 Unauthorized", "{\"message\":\"Username e Password non corretti!\"}");
                }
            } else {
                send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Username o Password mancanti.\"}");
            }

        } else if (strcmp(route, "resetpwd") == 0) {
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
                send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Username mancante.\"}");
            }

        } else if (strcmp(route, "addfilm") == 0) {
            const cJSON* titolo = cJSON_GetObjectItem(json, "titolo");
            const cJSON* genere = cJSON_GetObjectItem(json, "genere");
            const cJSON* regista = cJSON_GetObjectItem(json, "regista");
            const cJSON* copie_totali = cJSON_GetObjectItem(json, "copie_totali");
            const cJSON* copie_disponibili = cJSON_GetObjectItem(json, "copie_disponibili");


            if (titolo && genere && regista && copie_totali && copie_disponibili) {
                int copieTot = copie_totali->valueint;
                int success = save_movie(titolo->valuestring, genere->valuestring, regista->valuestring, copieTot,copie_disponibili->valueint);

                if (success) {
                    send_json_response(clientSocket, "200 OK", "{\"message\":\"Film inserito con successo.\"}");
                } else {
                    send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante l'inserimento del film.\"}");
                }
            } else {
                send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Campi mancanti nel JSON.\"}");
            }
        }/*else if (strcmp(route, "noleggiafilm") == 0) {
            const cJSON* email = cJSON_GetObjectItem(json, "email");
            const cJSON* idfilm = cJSON_GetObjectItem(json, "film_id");
        
            if (email && idfilm) {
                int result = noleggia_film(email->valuestring, idfilm->valueint, 2); // ad esempio massimo 2 copie per utente
        
                switch(result) {
                    case 1:
                        send_json_response(clientSocket, "200 OK", "{\"message\":\"Noleggio effettuato con successo!\"}");
                        break;
                    case -3:
                        send_json_response(clientSocket, "404 Not Found", "{\"message\":\"Utente non trovato.\"}");
                        break;
                    case -5:
                        send_json_response(clientSocket, "409 Conflict", "{\"message\":\"Nessuna copia disponibile.\"}");
                        break;
                    case -6:
                        send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore contando i prestiti attivi.\"}");
                        break;
                    case -7:
                        send_json_response(clientSocket, "409 Conflict", "{\"message\":\"Hai raggiunto il numero massimo di copie per questo film.\"}");
                        break;
                    case -8:
                        send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore durante l'inserimento del prestito.\"}");
                        break;
                    case -9:
                        send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore aggiornando la disponibilità del film.\"}");
                        break;
                    case -10:
                        send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Parametri non validi nella richiesta.\"}");
                        break;
                    case -1:
                        send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore di connessione al database.\"}");
                        break;
                    default:
                        send_json_response(clientSocket, "500 Internal Server Error", "{\"message\":\"Errore sconosciuto durante il noleggio.\"}");
                        break;
                }
                
            } else {
            send_json_response(clientSocket, "404 Not Found", "{\"message\":\"Endpoint non trovato.\"}");
        }
        }*/
        else if (strcmp(route, "noleggiafilm") == 0) {
    const cJSON* email = cJSON_GetObjectItem(json, "email");
    const cJSON* titolo = cJSON_GetObjectItem(json, "titolo");

    if (email && titolo) {
        int result = noleggia_movie(email->valuestring, titolo->valuestring);

        if (result == 1) {
            send_json_response(clientSocket, "200 OK", "{\"message\":\"Noleggio effettuato con successo.\"}");
        } else {
            send_json_response(clientSocket, "409 Conflict", "{\"message\":\"Noleggio fallito: nessuna copia disponibile o dati errati.\"}");
        }
    } else {
        send_json_response(clientSocket, "400 Bad Request", "{\"message\":\"Email o titolo mancanti.\"}");
    }
}


        else if (strcmp(route, "restituiscifilm") == 0) {
            const cJSON* email = cJSON_GetObjectItem(json, "email");
            const cJSON* film_id = cJSON_GetObjectItem(json, "film_id");
        
            if (email && film_id) {
                int result = restituisci_film(email->valuestring, film_id->valueint);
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
    }

    // 🔚 Fuori dal ciclo
    closesocket(serverSocket);
    WSACleanup();
    return 0;
}