// Pobranie elementów strony
const przycisk = document.getElementById("wczytaj-filmy");
const listaFilmow = document.getElementById("lista-filmow");
const komunikat = document.getElementById("komunikat");
const filtrFilmow = document.getElementById("filtr-filmow");


// Pobieranie filmów z API Django
async function wczytajFilmy() {
    przycisk.disabled = true;
    komunikat.textContent = "Trwa pobieranie filmów...";
    listaFilmow.replaceChildren();

    try {
        // Odczytanie wybranego filtra
        const wybranyFiltr = filtrFilmow.value;

        // Przygotowanie adresu API
        let adresAPI = "/api/filmy/";

        if (wybranyFiltr === "obejrzane") {
            adresAPI += "?obejrzany=true";
        } else if (wybranyFiltr === "nieobejrzane") {
            adresAPI += "?obejrzany=false";
        }

        // Pobranie filmów z odpowiednim filtrem
        const response = await fetch(adresAPI);

        // Sprawdzenie odpowiedzi HTTP
        if (!response.ok) {
            throw new Error("Nie udało się pobrać filmów.");
        }

        // Odczyt danych JSON
        const dane = await response.json();

        // Sprawdzenie, czy API zwróciło listę
        if (!Array.isArray(dane.items)) {
            throw new Error("Nieprawidłowy format danych.");
        }

        // Obsługa pustej listy
        if (dane.items.length === 0) {
            komunikat.textContent = "Brak filmów do wyświetlenia.";
            return;
        }

        // Wyświetlanie filmów na stronie
        dane.items.forEach(function(film) {
            const karta = document.createElement("article");
            karta.classList.add("karta-filmu");

            const tytul = document.createElement("h3");
            tytul.textContent = film.tytul;

            const rezyser = document.createElement("p");
            rezyser.textContent = "Reżyser: " + film.rezyser;

            const gatunek = document.createElement("p");
            gatunek.textContent = "Gatunek: " + film.gatunek;

            const rok = document.createElement("p");
            rok.textContent = "Rok produkcji: " + film.rok_produkcji;

            const opis = document.createElement("p");
            opis.textContent = "Opis: " + (film.opis || "Brak opisu");
            
            // Wyświetlanie oceny filmu
            const ocena = document.createElement("p");
            ocena.textContent = "Ocena: " + (
                film.ocena !== null ? film.ocena + "/10" : "Brak oceny"
            );
            
            // Wyświetlanie czasu trwania filmu
            const czasTrwania = document.createElement("p");
            czasTrwania.textContent = "Czas trwania: " + (
                film.czas_trwania !== null
                    ? film.czas_trwania + " min"
                    : "Brak danych"
            );
            
            // Wyświetlanie statusu obejrzenia
            const status = document.createElement("p");
            status.textContent = film.obejrzany
                ? "Status: Obejrzany"
                : "Status: Nieobejrzany";
            
            // Dodanie wszystkich informacji do karty filmu
            karta.append(
                tytul,
                rezyser,
                gatunek,
                rok,
                opis,
                ocena,
                czasTrwania,
                status
            );

            listaFilmow.appendChild(karta);
        });

        // Usunięcie komunikatu o ładowaniu
        komunikat.textContent = "";

    } catch (error) {
        // Obsługa błędów
        komunikat.textContent = "Błąd: " + error.message;

    } finally {
        // Ponowne włączenie przycisku
        przycisk.disabled = false;
    }
}

// Uruchomienie pobierania po kliknięciu
przycisk.addEventListener("click", wczytajFilmy);


 
// Pobranie formularza dodawania filmu
const formularzFilmu = document.getElementById("film-form");
const komunikatFormularza = document.getElementById("form-message");

// Obsługa wysyłania formularza
formularzFilmu.addEventListener("submit", async function(event) {
    // Zatrzymanie standardowego przeładowania strony
    event.preventDefault();

    komunikatFormularza.textContent = "Trwa dodawanie filmu...";

    // Pobranie danych z formularza
    const dane = {
        tytul: document.getElementById("tytul").value.trim(),
        rezyser: document.getElementById("rezyser").value.trim(),
        gatunek: document.getElementById("gatunek").value.trim(),
        rok_produkcji: Number(document.getElementById("rok_produkcji").value),
        opis: document.getElementById("opis").value.trim(),
        ocena: document.getElementById("ocena").value
            ? Number(document.getElementById("ocena").value)
            : null,
        czas_trwania: document.getElementById("czas_trwania").value
            ? Number(document.getElementById("czas_trwania").value)
            : null,
        obejrzany: document.getElementById("obejrzany").checked
    };

    // Pobranie tokenu CSRF z formularza Django
    const tokenCSRF = formularzFilmu.querySelector(
        'input[name="csrfmiddlewaretoken"]'
    ).value;

    try {
        // Wysłanie danych JSON do API Django
        const response = await fetch("/api/filmy/dodaj/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": tokenCSRF
            },
            body: JSON.stringify(dane)
        });

        const wynik = await response.json();

        // Obsługa błędów zwróconych przez API
        if (!response.ok) {
            throw new Error(wynik.error || "Nie udało się dodać filmu.");
        }

        // Komunikat o poprawnym dodaniu filmu
        komunikatFormularza.textContent = wynik.message;

        // Wyczyszczenie formularza
        formularzFilmu.reset();

        // Odświeżenie listy filmów bez przeładowania strony
        await wczytajFilmy();

    } catch (error) {
        komunikatFormularza.textContent = "Błąd: " + error.message;
    }
});
