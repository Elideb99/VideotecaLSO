#include <stdio.h>
#include <stdlib.h>
#include <mysql.h>
#include "db.h"
#ifndef MYSQL_OPT_SSL_MODE
#define MYSQL_OPT_SSL_MODE 20008
#endif

#ifndef SSL_MODE_DISABLED
#define SSL_MODE_DISABLED 0
#endif


// Funzione per connettersi al database MySQL
MYSQL* connect_to_database() {
    MYSQL *conn = mysql_init(NULL);
    if (!conn) {
        printf("mysql_init() failed\n");
        return NULL;
    }

    // 🔥 Disabilita SSL prima di connetterti
    int ssl_mode = SSL_MODE_DISABLED;  // Usando un tipo appropriato per SSL_MODE
    mysql_options(conn, MYSQL_OPT_SSL_MODE, &ssl_mode);

    // Sostituisci con i tuoi dati reali
    if (!mysql_real_connect(conn, "mysql-db", "root", "passwordmysql2022!", "videoteca_db", 3306, NULL, 0)) {
        printf("mysql_real_connect() failed: %s\n", mysql_error(conn));
        return NULL;
    }
    printf("Connessione al database riuscita!\n");

    return conn;
}