#ifndef FILM_H
#define FILM_H


char* list_all_films();
int save_movie(const char* titolo, const char* genere, const char* regista, int copie_totali,int copie_disponibili);
int restituisci_film(const char* email, int idfilm);
int noleggia_film(const char* email, int idfilm, int max_per_film,int quantita);
char* list_film_noleggiati_non_restituiti(const char* email);
char* controlla_prestiti_scaduti_utente(const char* email);
char* search_films(const char* search_term);

#endif
