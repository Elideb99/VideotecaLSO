FROM gcc:latest

# Installa librerie necessarie
RUN apt-get update && apt-get install -y libmariadb-dev

# Crea directory lavoro
WORKDIR /app

# Copia i file
COPY . .

# Compila
RUN gcc -o server.exe main.c db.c film.c utente.c cJSON.c -lm -lpthread -I/usr/include/mariadb -L/usr/lib/x86_64-linux-gnu -lmariadb

# Avvia il server quando il container parte
CMD ["./server.exe"]