#ifndef FILM_H
#define FILM_H
char* list_all_films();
int save_movie(const char* titolo, const char* genere, const char* regista, int copie_totali,int copie_disponibili);
//int noleggia_film(const char* email, int idfilm, int max_per_film);
int restituisci_film(const char* email, int idfilm);
//char* list_films_by_user(const char* email);
int noleggia_movie(const char* email, const char* titolo);

#endif
