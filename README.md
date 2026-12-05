# 🎬 Videoteca – Applicazione full stack

Applicazione web per la gestione di una videoteca, composta da un frontend React, un backend in C e un database MySQL. I servizi backend e database vengono avviati con Docker Compose.

## Tecnologie

- **Frontend:** React, JavaScript
- **Backend:** C, API tramite socket TCP
- **Database:** MySQL
- **Container:** Docker, Docker Compose

## Funzionalità

- Registrazione e autenticazione degli utenti
- Consultazione e ricerca dei film
- Gestione dei noleggi e dei prestiti
- Persistenza dei dati su MySQL

## Struttura

```text
client/       # applicazione React
server/       # backend C e Dockerfile
docker-compose.yml
videoteca.sql # dump/schema del database
```

## Avvio

Sono necessari Docker, Docker Compose e Node.js.

1. Crea un file `.env` nella root del progetto, partendo da `.env.example`.
2. Imposta una password MySQL locale sicura nella variabile `MYSQL_ROOT_PASSWORD`.
3. Avvia backend e database:

```bash
docker compose up --build
```

4. In un secondo terminale avvia il frontend:

```bash
cd client
npm install
npm start
```

Il frontend è disponibile su `http://localhost:3000`; il backend espone la porta `8080` e MySQL la porta host `3307`.

Il backend legge la configurazione del database dalle variabili `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e `DB_PORT`, fornite da Docker Compose.

## Importazione manuale del database

Se devi importare lo schema SQL manualmente, usa la password impostata nel tuo file `.env`:

```bash
docker exec -i mysql-db mysql -uroot -p videoteca_db < videoteca.sql
```

Il client MySQL chiederà la password senza inserirla nella cronologia del terminale.

## Note

Non inserire credenziali reali nei sorgenti o nei file versionati. Il file `.env` è escluso da Git; usa `.env.example` come modello.
