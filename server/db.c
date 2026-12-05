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

MYSQL* connect_to_database() {
    MYSQL *conn = mysql_init(NULL);
    if (!conn) {
        fprintf(stderr, "mysql_init() failed\\n");
        return NULL;
    }

    int ssl_mode = SSL_MODE_DISABLED;
    mysql_options(conn, MYSQL_OPT_SSL_MODE, &ssl_mode);

    const char *host = getenv("DB_HOST");
    const char *user = getenv("DB_USER");
    const char *password = getenv("DB_PASSWORD");
    const char *database = getenv("DB_NAME");
    const char *port_value = getenv("DB_PORT");
    unsigned int port = port_value ? (unsigned int)strtoul(port_value, NULL, 10) : 3306;

    if (!host) host = "127.0.0.1";
    if (!user) user = "root";
    if (!database) database = "videoteca_db";
    if (!password || password[0] == '\0') {
        fprintf(stderr, "DB_PASSWORD environment variable is required\\n");
        mysql_close(conn);
        return NULL;
    }

    if (!mysql_real_connect(conn, host, user, password, database, port, NULL, 0)) {
        fprintf(stderr, "mysql_real_connect() failed: %s\\n", mysql_error(conn));
        mysql_close(conn);
        return NULL;
    }

    printf("Connessione al database riuscita!\\n");
    return conn;
}
