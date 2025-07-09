# 🎬 Videoteca - Applicazione Full Stack

Questo progetto è una **videoteca online** composta da tre componenti principali:

- 🔧 **Backend (C)** – gestisce utenti, noleggi, e prestiti
- 🌐 **Frontend (React/Node.js)** – interfaccia utente web
- 🐬 **Database (MySQL)** – archiviazione dati persistente

Tutti i componenti sono gestiti tramite **Docker Compose**.

---

## 📁 Struttura del progetto

progettolso/
├── client/ # Applicazione frontend (React)
├── server/ # Applicazione backend (C)
│ └── Dockerfile # Dockerfile per compilare ed eseguire il backend
├── docker-compose.yml
└── videoteca_dump.sql


---

## 🚀 Avvio del progetto

Assicurati di avere installato Docker e Docker Compose.

### 1. Avvio del backend e database (Docker)
docker-compose up --build

Questo comando avvia:

-mysql-db: un container MySQL 8 sulla porta 3307
-server-c: il backend sulla porta 8080

### 2. Avvio del client

Il client React viene avviato manualmente (fuori da Docker).
Vai nella cartella client e lancia:

cd client
npm install
npm start

L'applicazione sarà disponibile su http://localhost:3000.


---


## 🔗 Comunicazione tra componenti

| Componente | Porta | Descrizione                        |
| ---------- | ----- | ---------------------------------- |
| Client     | 3000  | Interfaccia utente (React)         |
| Server     | 8080  | API REST (C, via TCP)              |
| MySQL      | 3307  | Database MySQL accessibile da host |


Nel backend, la connessione a MySQL deve avvenire con:
mysql_real_connect(conn, "mysql-db", "root", "passwordmysql2022!", "videoteca_db", 3306, NULL, 0);


---


## 🛠️ Docker Compose – Servizi

📦 server (C backend)
-Build da ./server
-Espone la porta 8080
-Si connette al database MySQL

🌐 client (React frontend)
-Usa immagine Node.js 18
-Esegue npm install && npm start
-Mappa ./client:/app
-Porta 3000

⚠️ Il client non è automatico: deve essere avviato manualmente da terminale

🐬 mysql (Database)
-MySQL 8
-Porta 3306 interna, esposta su localhost:3307
-Database iniziale: videoteca_db
-Volume persistente: mysql_data


---


📥 Importazione schema SQL (opzionale)
Per inizializzare il database, puoi usare uno script SQL:

docker exec -i mysql-db mysql -uroot -ppasswordmysql2022! videoteca_db < init_schema.sql


## ✅ Requisiti

-Docker
-Docker Compose
-Node.js (per avviare il client)
-MySQL client (opzionale, per ispezionare il DB)


