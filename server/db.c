#include <stdio.h>
#include <stdlib.h>
#include <mysql.h> //libreria del connettore C di MySQL
#include "db.h"
#ifndef MYSQL_OPT_SSL_MODE
#define MYSQL_OPT_SSL_MODE 20008
#endif

#ifndef SSL_MODE_DISABLED
#define SSL_MODE_DISABLED 0
#endif

//definizione dei parametri per disattivare SSL
/* alcune versioni di client MYSQL richiedono di specificare esplicitamente l'uso o meno di SSL
 i #define servono a evitare errori di compilazione se le costanti non sono già definite
 MSQL_OPT_SSL_MODE=20008 e SSL_MODE_DISABLED=0 vengono usati per disattivare l'uso di SSL/TLS*/

 /*La SSL(Secure Sockets Layer) è un protocollo di sicurezza che serve a crittografare la comunicazione
 tra due computer su una rete(esempio tra client e server). Oggi SSL è obsoleto e sostituito dal successore TLS(Transport Layer Security)
 con SSL/TLS i dati vengono cifrati (nessuno può leggerli senza chiave),viene verificata l'identità del server e si prevengono attacchi*/

// Funzione per connettersi al database MySQL
MYSQL* connect_to_database() {
    MYSQL *conn = mysql_init(NULL); //mysql_init(NULL)alloca e inizializza un oggetto MYSQL
    if (!conn) {
        printf("mysql_init() failed\n");
        return NULL;
    }

    // Disabilita SSL prima di connetterti
    int ssl_mode = SSL_MODE_DISABLED;  // Usando un tipo appropriato per SSL_MODE
    mysql_options(conn, MYSQL_OPT_SSL_MODE, &ssl_mode); //imposta il comportamento della connessione prima di chiamare mysql_real_connect

    /*Perchè disabilitare il server MySQL? Perchè MySQL non è configurato per usare SSL e fallirebbe la connessione se usassi una connessione sicura*/

    //127.0.0.1
    if (!mysql_real_connect(conn, "mysql-db", "root", "passwordmysql2022!", "videoteca_db", 3306, NULL, 0)) {
        printf("mysql_real_connect() failed: %s\n", mysql_error(conn));
        return NULL;
    }
    printf("Connessione al database riuscita!\n");

    return conn;
}