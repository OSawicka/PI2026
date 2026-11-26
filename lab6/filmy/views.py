 

import json

from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.core.exceptions import ValidationError

from .models import Film


# Wyświetlanie strony głównej
def strona_glowna(request):
    return render(request, 'filmy/index.html')


# API zwracające listę filmów w formacie JSON
def lista_filmow(request):

    # 1. Pobranie wszystkich filmów posortowanych alfabetycznie
    filmy = Film.objects.all().order_by('tytul')

    # 2. Filtrowanie filmów według statusu obejrzenia
    obejrzany = request.GET.get('obejrzany')

    if obejrzany is not None:
        if obejrzany.lower() == 'true':
            filmy = filmy.filter(obejrzany=True)
        elif obejrzany.lower() == 'false':
            filmy = filmy.filter(obejrzany=False)

    # 3. Ograniczenie wyników do trzech filmów
    limit = request.GET.get('limit')

    if limit == '3':
        filmy = filmy[:3]

    # Przygotowanie danych filmów
    dane = list(filmy.values(
        'id',
        'tytul',
        'rezyser',
        'gatunek',
        'rok_produkcji',
        'opis',
        'obejrzany',
        'ocena',
        'czas_trwania'
    ))

    # Zwrócenie danych w formacie oczekiwanym przez JavaScript
    return JsonResponse({'items': dane})


# API dodawania nowego filmu metodą POST
@require_POST
def dodaj_film(request):

    # Odczytanie danych JSON z żądania
    try:
        dane = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {'error': 'Nieprawidłowy format JSON.'},
            status=400
        )

    # Sprawdzenie, czy przesłano obiekt JSON
    if not isinstance(dane, dict):
        return JsonResponse(
            {'error': 'Dane muszą być obiektem JSON.'},
            status=400
        )

    # Pobranie danych formularza
    tytul = dane.get('tytul')
    rezyser = dane.get('rezyser')
    gatunek = dane.get('gatunek')
    rok_produkcji = dane.get('rok_produkcji')
    opis = dane.get('opis', '')
    ocena = dane.get('ocena')
    czas_trwania = dane.get('czas_trwania')
    obejrzany = dane.get('obejrzany', False)

    # Sprawdzenie wymaganych pól
    if not all([
        isinstance(pole, str) and pole.strip()
        for pole in [tytul, rezyser, gatunek]
    ]) or rok_produkcji in (None, ''):
        return JsonResponse(
            {'error': 'Wypełnij wszystkie wymagane pola.'},
            status=400
        )

    # Utworzenie obiektu filmu
    film = Film(
        tytul=tytul.strip(),
        rezyser=rezyser.strip(),
        gatunek=gatunek.strip(),
        rok_produkcji=rok_produkcji,
        opis=opis,
        ocena=ocena if ocena != '' else None,
        czas_trwania=czas_trwania if czas_trwania != '' else None,
        obejrzany=obejrzany
    )

    # Walidacja danych przed zapisem
    try:
        film.full_clean()
        film.save()
    except (ValidationError, ValueError, TypeError) as blad:
        return JsonResponse(
            {'error': f'Nieprawidłowe dane: {blad}'},
            status=400
        )

    # Odpowiedź po poprawnym dodaniu filmu
    return JsonResponse(
        {
            'message': 'Film został pomyślnie dodany.',
            'id': film.id,
            'tytul': film.tytul
        },
        status=201
    )
